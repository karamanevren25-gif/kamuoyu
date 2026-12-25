// Otomatik haber ajanı: her bölgenin RSS akışından başlıkları çeker, her birini AI ile
// tüm dillerde tartışma kartına dönüştürür ve doğrudan yayınlar ("live").
// INGEST_AUTO_PUBLISH=0 ise yayınlamaz, yönetici onayı için kuyruğa ("pending") yazar.
// Vercel her gün her bölge için ayrı ayrı (cron, ?region=xx) bu adresi çağırır;
// böylece her çağrı 60 sn sınırının rahatça altında kalır.
// Manuel test: Authorization: Bearer <CRON_SECRET> başlığıyla (ya da ?secret=...) çağır.
// Tek bölge için: ?region=us

import { generateCard } from "./_lib/card.js";
import { SUPABASE_URL } from "./_lib/supabase.js";
import { REGIONS, cardToRow } from "../shared/config.js";

const CONCURRENCY = 5;        // aynı anda en fazla kaç AI çağrısı (tek bölgede tüm adaylar tek turda)
const TIME_BUDGET_MS = 45000; // Vercel'in 60 sn sınırına takılmamak için yeni iş başlatma süresi
const DEDUPE_WINDOW = 2000;   // tekrar kontrolü için bakılan son kayıt sayısı

function decodeEntities(s) {
  return s
    .replace(/<!\[CDATA\[|\]\]>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#x27;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(parseInt(n, 10)))
    .trim();
}

export function parseItems(xml, limit) {
  const items = [];
  const blocks = xml.split(/<item>/i).slice(1);
  for (const block of blocks) {
    const titleMatch = block.match(/<title>([\s\S]*?)<\/title>/i);
    const linkMatch = block.match(/<link>([\s\S]*?)<\/link>/i);
    // Google News her habere gerçek yayıncıyı <source url="...">Ad</source> olarak ekler.
    const sourceMatch = block.match(/<source[^>]*>([\s\S]*?)<\/source>/i);
    if (!titleMatch) continue;

    let title = decodeEntities(titleMatch[1]);
    let sourceName = sourceMatch ? decodeEntities(sourceMatch[1]) : "";
    // Google News başlık sonuna " - Yayıncı" ekler; kırp ama yayıncı adını kaybetme
    const tail = title.match(/\s+[-–]\s+([^-–]{2,50})$/);
    if (tail) {
      if (!sourceName) sourceName = tail[1].trim();
      title = title.slice(0, tail.index).trim();
    }
    const link = linkMatch ? decodeEntities(linkMatch[1]) : "";
    if (title.length < 10) continue;
    items.push({ title, link, sourceName });
    if (items.length >= limit) break;
  }
  return items;
}

const FEED_HEADERS = {
  "User-Agent": "Mozilla/5.0 (compatible; ReyyBot/1.0; +https://reyyapp.com)",
  Accept: "application/rss+xml, application/xml;q=0.9, text/xml;q=0.8, */*;q=0.5",
};

/** Bölgenin ana akışını, olmazsa yedek akışlarını sırayla dener; ilk dolu sonucu döndürür. */
async function fetchRegionItems(region, limit) {
  const feeds = [
    { url: process.env[`NEWS_RSS_${region.code.toUpperCase()}`] || region.feed, source: "" },
    ...(region.fallbacks || []),
  ];
  const failures = [];
  for (const feed of feeds) {
    try {
      const res = await fetch(feed.url, { headers: FEED_HEADERS, signal: AbortSignal.timeout(10000) });
      if (!res.ok) { failures.push(`${new URL(feed.url).hostname} ${res.status}`); continue; }
      const items = parseItems(await res.text(), limit);
      if (!items.length) { failures.push(`${new URL(feed.url).hostname} boş`); continue; }
      for (const it of items) if (!it.sourceName && feed.source) it.sourceName = feed.source;
      return items;
    } catch (e) {
      failures.push(`${new URL(feed.url).hostname} ${e.message}`);
    }
  }
  throw new Error("RSS: " + failures.join("; "));
}

/** Basit eşzamanlılık sınırlayıcı */
async function runPool(tasks, limit) {
  const results = [];
  let i = 0;
  const workers = Array.from({ length: Math.min(limit, tasks.length) }, async () => {
    while (i < tasks.length) {
      const idx = i++;
      results[idx] = await tasks[idx]();
    }
  });
  await Promise.all(workers);
  return results;
}

export default async function handler(req, res) {
  const startedAt = Date.now();
  const PER_REGION = Number(process.env.INGEST_PER_REGION) || 3; // bölge başına en fazla yeni konu
  const AUTO_PUBLISH = process.env.INGEST_AUTO_PUBLISH !== "0";
  // Güvenlik: sadece Vercel cron (Authorization header) veya doğru ?secret= ile çalışır
  const cronSecret = process.env.CRON_SECRET;
  const authHeader = req.headers.authorization || "";
  const querySecret = (req.query && req.query.secret) || "";
  const allowed = cronSecret && (authHeader === `Bearer ${cronSecret}` || querySecret === cronSecret);
  if (!allowed) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const serviceKey = process.env.SUPABASE_SERVICE_KEY;
  if (!serviceKey) {
    res.status(500).json({ error: "SUPABASE_SERVICE_KEY is not set" });
    return;
  }
  const sbHeaders = {
    apikey: serviceKey,
    Authorization: `Bearer ${serviceKey}`,
    "Content-Type": "application/json",
  };

  const onlyRegion = req.query && req.query.region;
  const regions = REGIONS.filter((r) => !onlyRegion || r.code === onlyRegion);

  try {
    // 1) Son eklenenleri topla (tekrar engelleme)
    const existRes = await fetch(
      `${SUPABASE_URL}/rest/v1/topics?select=source_url&order=created_at.desc&limit=${DEDUPE_WINDOW}`,
      { headers: sbHeaders }
    );
    const existing = existRes.ok ? await existRes.json() : [];
    const seen = new Set(existing.map((r) => r.source_url).filter(Boolean));

    // 2) Her bölgenin akışını paralel çek, aday haberleri seç
    const report = {};
    const candidates = [];
    await Promise.all(regions.map(async (region) => {
      report[region.code] = { added: 0, skipped: 0, errors: 0, titles: [] };
      try {
        const items = await fetchRegionItems(region, PER_REGION * 5);
        // Her bölgeden PER_REGION'ın biraz fazlası aday: bir kısmı "skip" dönebilir
        const fresh = items.filter((it) => it.link && !seen.has(it.link)).slice(0, PER_REGION + 2);
        report[region.code].skipped += items.length - fresh.length;
        for (const item of fresh) candidates.push({ region: region.code, item });
      } catch (e) {
        report[region.code].errors++;
        report[region.code].feedError = e.message;
      }
    }));

    // 3) Adayları sırayla bölgeler arasında dağıtarak işle (bir bölge diğerlerini aç bırakmasın)
    const byRegion = {};
    for (const c of candidates) (byRegion[c.region] = byRegion[c.region] || []).push(c);
    const interleaved = [];
    for (let i = 0; Object.values(byRegion).some((l) => l[i]); i++) {
      for (const list of Object.values(byRegion)) if (list[i]) interleaved.push(list[i]);
    }

    let hasSourceNameColumn = true;
    const tasks = interleaved.map(({ region, item }) => async () => {
      const r = report[region];
      if (r.added >= PER_REGION) return;
      if (Date.now() - startedAt > TIME_BUDGET_MS) { r.deferred = (r.deferred || 0) + 1; return; }
      let reserved = false;
      try {
        const card = await generateCard(item.title, region, { allowSkip: true });
        seen.add(item.link);
        if (card.skip) { r.skipped++; return; }
        // Aynı anda biten iki çağrı sınırı aşmasın diye yeri önceden ayır
        if (r.added + (r.inflight || 0) >= PER_REGION) return;
        r.inflight = (r.inflight || 0) + 1;
        reserved = true;

        const row = cardToRow({
          category: card.category, region, i18n: card.content,
          source: item.link, sourceName: hasSourceNameColumn ? item.sourceName : undefined,
          status: AUTO_PUBLISH ? "live" : "pending",
        });
        const insert = (body) => fetch(`${SUPABASE_URL}/rest/v1/topics`, {
          method: "POST",
          headers: { ...sbHeaders, Prefer: "return=minimal" },
          body: JSON.stringify(body),
        });
        let insertRes = await insert(row);
        if (!insertRes.ok && "source_name" in row && insertRes.status === 400) {
          // source_name sütunu yoksa onsuz dene
          hasSourceNameColumn = false;
          delete row.source_name;
          insertRes = await insert(row);
        }
        if (!insertRes.ok) {
          r.errors++;
          r.dbError = `${insertRes.status} ${(await insertRes.text()).slice(0, 200)}`;
          return;
        }
        r.added++;
        r.titles.push(row.title);
      } catch (e) {
        r.errors++;
        r.aiError = e.message;
      } finally {
        if (reserved) r.inflight--;
      }
    });
    await runPool(tasks, CONCURRENCY);

    res.status(200).json({ ok: true, published: AUTO_PUBLISH, ms: Date.now() - startedAt, regions: report });
  } catch (e) {
    res.status(500).json({ error: "Ingest failed: " + e.message });
  }
}
