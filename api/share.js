// Konu sayfası: reyyapp.com/k/<id>?l=<dil>
// Google'ın okuyup dizine ekleyebileceği tam içerikli bir sayfa (soru, iki tarafın argümanı, uzman görüşü).
// Link önizlemeleri (WhatsApp, X, Telegram) Open Graph etiketlerini okur.
// Uygulamanın içinden açılırsa doğrudan oylama ekranına geçilir.

import { regionName, categoryName } from "../src/lib/i18n.js";
import { LANGS, REGIONS } from "../shared/config.js";
import { P, SITE, esc, pickLang, sbGet, voteTotal, content, topicUrl, appUrl, layout, topicListItem } from "./_lib/pages.js";

const FIELDS = "id,title,summary,for_text,against_text,expert_role,expert_text,category,region,i18n,source_url,source_name,created_at";

export default async function handler(req, res) {
  const raw = String((req.query && req.query.id) || "");
  const id = /^[A-Za-z0-9-]{1,64}$/.test(raw) ? raw : "";
  const lang = pickLang(String((req.query && req.query.l) || ""));
  const t = P[lang];

  let topic = null;
  if (id) {
    try { topic = (await sbGet(`topics?id=eq.${encodeURIComponent(id)}&status=eq.live&select=${FIELDS}`))[0] || null; }
    catch (e) { /* aşağıda 404 */ }
  }

  if (!topic) {
    const html = layout({
      lang, title: "Reyy", desc: t.tagline, canonical: `${SITE}/topics?l=${lang}`,
      body: `<h1>${esc(t.tagline)}</h1><a class="cta" href="/topics?l=${lang}">${esc(t.all)}</a>`,
    });
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.setHeader("X-Robots-Tag", "noindex");
    return res.status(404).send(html);
  }

  const [total, related] = await Promise.all([
    voteTotal(topic.id),
    sbGet(`topics?status=eq.live&region=eq.${encodeURIComponent(topic.region || "us")}&id=neq.${topic.id}&order=created_at.desc&limit=6&select=id,title,category,region,i18n`).catch(() => []),
  ]);

  const c = content(topic, lang);
  const canonical = topicUrl(topic.id, lang);
  const alternates = [
    ...LANGS.filter((l) => !topic.i18n || topic.i18n[l.code]).map((l) => ({ lang: l.code, href: topicUrl(topic.id, l.code) })),
    { lang: "x-default", href: topicUrl(topic.id, "en") },
  ];
  const regionInfo = REGIONS.find((r) => r.code === topic.region);
  const meta = [regionInfo ? `${regionInfo.flag} ${regionName(lang, topic.region)}` : "", categoryName(lang, topic.category)].filter(Boolean).join(" · ");
  const target = appUrl(topic, lang);
  const countLine = total == null ? "" : `<p class="count">${esc(total > 0 ? t.votes(total) : t.noVotes)}</p>`;

  const body = `
<div class="meta">${esc(meta)}</div>
<h1>${esc(c.title)}</h1>
<p class="summary">${esc(c.summary)}</p>
<a class="cta" href="${esc(target)}">${esc(t.vote)} →</a>
<p class="cta-sub">${esc(t.voteSub)}</p>
${countLine}
<section class="side for"><h2>✓ ${esc(t.caseFor)}</h2><p>${esc(c.forArgument)}</p></section>
<section class="side against"><h2>✗ ${esc(t.caseAgainst)}</h2><p>${esc(c.againstArgument)}</p></section>
${c.expertOpinion ? `<section class="side expert"><h2>${esc(t.expert)}</h2>${c.expertRole ? `<p class="role">${esc(c.expertRole)}</p>` : ""}<p>${esc(c.expertOpinion)}</p></section>` : ""}
${topic.source_url ? `<p class="src">${esc(t.source)}: <a href="${esc(topic.source_url)}" rel="nofollow noopener" target="_blank">${esc(topic.source_name || new URL(topic.source_url).hostname.replace(/^www\./, ""))} ↗</a></p>` : ""}
<a class="cta" href="${esc(target)}">${esc(t.vote)} →</a>
${related.length ? `<h3>${esc(t.more)}</h3><ul class="list">${related.map((r) => topicListItem(r, lang)).join("")}</ul>` : ""}`;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "DiscussionForumPosting",
    headline: c.title,
    text: c.summary,
    url: canonical,
    inLanguage: lang,
    datePublished: topic.created_at,
    author: { "@type": "Organization", name: "Reyy", url: SITE },
    ...(total ? { interactionStatistic: { "@type": "InteractionCounter", interactionType: "https://schema.org/VoteAction", userInteractionCount: total } } : {}),
  };

  const html = layout({
    lang, title: `${c.title} — Reyy`, desc: c.summary || t.tagline, canonical, alternates,
    ogType: "article", jsonLd, body, inAppRedirect: target,
  });

  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.setHeader("Cache-Control", "public, s-maxage=600, stale-while-revalidate=3600");
  res.status(200).send(html);
}
