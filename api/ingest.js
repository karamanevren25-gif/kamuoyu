// Otomatik haber besleme: RSS'ten başlıkları çeker, her birini AI ile
// dengeli karta dönüştürür ve veritabanına "pending" (onay bekliyor) olarak yazar.
// Vercel her gün bir kez (cron) bu adresi çağırır.
// Manuel test: Authorization: Bearer <CRON_SECRET> başlığıyla (ya da ?secret=...) çağır.

import { generateCard, CATEGORIES } from "./_lib/card.js";
import { SUPABASE_URL } from "./_lib/supabase.js";

const DEFAULT_FEED = "https://news.google.com/rss?hl=tr&gl=TR&ceid=TR:tr";
const MAX_PER_RUN = 6; // her çalışmada en fazla kaç haber işlensin (zaman/maliyet sınırı)
const DEDUPE_WINDOW = 1000; // tekrar kontrolü için bakılan son kayıt sayısı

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
    // Linkler news.google.com yönlendirmesi olduğu için yayıncı adını buradan alıyoruz.
    const sourceMatch = block.match(/<source[^>]*>([\s\S]*?)<\/source>/i);
    if (!titleMatch) continue;

    let title = decodeEntities(titleMatch[1]);
    let sourceName = sourceMatch ? decodeEntities(sourceMatch[1]) : "";
    // Google News başlık sonuna " - Kaynak" ekler; kırp ama yayıncı adını kaybetme
    const tail = title.match(/\s+-\s+([^-]{2,40})$/);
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

export default async function handler(req, res) {
  // Güvenlik: sadece Vercel cron (Authorization header) veya doğru ?secret= ile çalışır
  const cronSecret = process.env.CRON_SECRET;
  const authHeader = req.headers.authorization || "";
  const querySecret = (req.query && req.query.secret) || "";
  const allowed = cronSecret && (authHeader === `Bearer ${cronSecret}` || querySecret === cronSecret);
  if (!allowed) {
    res.status(401).json({ error: "Yetkisiz istek" });
    return;
  }

  const serviceKey = process.env.SUPABASE_SERVICE_KEY;
  if (!serviceKey) {
    res.status(500).json({ error: "SUPABASE_SERVICE_KEY ayarlanmamış" });
    return;
  }
  const sbHeaders = {
    apikey: serviceKey,
    Authorization: `Bearer ${serviceKey}`,
    "Content-Type": "application/json",
  };

  try {
    // 1) RSS'i çek ve başlıkları ayıkla
    const feedUrl = process.env.NEWS_RSS_URL || DEFAULT_FEED;
    const feedRes = await fetch(feedUrl, { headers: { "User-Agent": "ReyyBot/1.0" } });
    if (!feedRes.ok) throw new Error(`RSS ${feedRes.status}`);
    const xml = await feedRes.text();
    const items = parseItems(xml, MAX_PER_RUN * 4); // biraz fazla al, tekrarları eleyince azalır

    // 2) Son eklenenleri topla (tekrar engelleme) — tüm tabloyu değil, son N kaydı
    const existRes = await fetch(
      `${SUPABASE_URL}/rest/v1/topics?select=source_url&order=created_at.desc&limit=${DEDUPE_WINDOW}`,
      { headers: sbHeaders }
    );
    const existing = existRes.ok ? await existRes.json() : [];
    const seen = new Set(existing.map((r) => r.source_url).filter(Boolean));

    // 3) Yeni başlıkları işle
    const results = { added: 0, skipped: 0, errors: 0, titles: [] };
    let hasSourceNameColumn = true; // source_name sütunu yoksa bir kez düşer, sonra onsuz yazar
    for (const item of items) {
      if (results.added >= MAX_PER_RUN) break;
      if (!item.link || seen.has(item.link)) { results.skipped++; continue; }

      try {
        const card = await generateCard(item.title, { allowSkip: true });
        if (card.skip) { results.skipped++; seen.add(item.link); continue; }

        const row = {
          category: CATEGORIES.includes(card.category) ? card.category : "DİĞER",
          title: card.title || item.title,
          summary: card.summary || "",
          for_text: card.forArgument || "",
          against_text: card.againstArgument || "",
          expert_role: card.expertRole || "Uzman Değerlendirmesi",
          expert_text: card.expertOpinion || "",
          status: "pending",
          source_url: item.link,
        };
        const insert = (body) => fetch(`${SUPABASE_URL}/rest/v1/topics`, {
          method: "POST",
          headers: { ...sbHeaders, Prefer: "return=minimal" },
          body: JSON.stringify(body),
        });

        let insertRes = await insert(hasSourceNameColumn && item.sourceName ? { ...row, source_name: item.sourceName } : row);
        if (!insertRes.ok && hasSourceNameColumn && item.sourceName && insertRes.status === 400) {
          // Büyük ihtimalle source_name sütunu henüz eklenmemiş (bkz. supabase/migrations)
          hasSourceNameColumn = false;
          insertRes = await insert(row);
        }
        if (!insertRes.ok) { results.errors++; continue; }
        results.added++;
        results.titles.push(row.title);
        seen.add(item.link);
      } catch (e) {
        results.errors++;
      }
    }

    res.status(200).json({ ok: true, sourceNameColumn: hasSourceNameColumn, ...results });
  } catch (e) {
    res.status(500).json({ error: "Beslenme hatası: " + e.message });
  }
}
