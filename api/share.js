// Konuya özel paylaşım sayfası: reyyapp.com/k/<id>?l=<dil>
// WhatsApp, X, Telegram gibi uygulamalar link önizlemesi için bu sayfadaki
// Open Graph etiketlerini okur; gerçek ziyaretçi ise hemen uygulamaya yönlendirilir.

import { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } from "./_lib/supabase.js";
import { LANG_CODES, DEFAULT_LANG } from "../shared/config.js";

const SITE = "https://reyyapp.com";

const TAGLINE = {
  en: "See the strongest case for each side, then cast your vote.",
  fr: "Découvre le meilleur argument de chaque camp, puis vote.",
  de: "Sieh dir das stärkste Argument jeder Seite an – und stimm ab.",
  es: "Mira el mejor argumento de cada lado y vota.",
};

const esc = (s) =>
  String(s || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

export default async function handler(req, res) {
  const raw = String((req.query && req.query.id) || "");
  // id sayı veya uuid olabilir; yalnızca güvenli karakterlere izin ver
  const id = /^[A-Za-z0-9-]{1,64}$/.test(raw) ? raw : "";
  const reqLang = String((req.query && req.query.l) || "");
  const lang = LANG_CODES.includes(reqLang) ? reqLang : DEFAULT_LANG;

  let topic = null;
  if (id) {
    try {
      const r = await fetch(
        `${SUPABASE_URL}/rest/v1/topics?id=eq.${encodeURIComponent(id)}&status=eq.live&select=id,title,summary,region,i18n`,
        { headers: { apikey: SUPABASE_PUBLISHABLE_KEY, Authorization: `Bearer ${SUPABASE_PUBLISHABLE_KEY}` } }
      );
      if (r.ok) topic = (await r.json())[0] || null;
    } catch (e) { /* önizlemesiz devam */ }
  }

  const c = topic ? ((topic.i18n && (topic.i18n[lang] || topic.i18n[DEFAULT_LANG])) || { title: topic.title, summary: topic.summary }) : null;
  const params = new URLSearchParams();
  if (topic) {
    params.set("k", String(topic.id));
    params.set("l", lang);
    if (topic.region) params.set("r", topic.region);
  }
  const target = topic ? `/?${params.toString()}` : "/";
  const title = c ? `${c.title} — Reyy` : "Reyy";
  const desc = c ? `${c.summary || ""} ${TAGLINE[lang]}`.trim() : TAGLINE[lang];

  const html = `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}" />
<meta property="og:type" content="article" />
<meta property="og:site_name" content="Reyy" />
<meta property="og:title" content="${esc(c ? c.title : "Reyy")}" />
<meta property="og:description" content="${esc(desc)}" />
<meta property="og:url" content="${SITE}/k/${esc(id)}?l=${lang}" />
<meta property="og:image" content="${SITE}/icon-512.png" />
<meta property="og:locale" content="${lang}" />
<meta name="twitter:card" content="summary" />
<meta http-equiv="refresh" content="0; url=${esc(target)}" />
<link rel="canonical" href="${SITE}${esc(target)}" />
</head>
<body style="background:#07111F;color:#F0EDE8;font-family:system-ui,sans-serif;text-align:center;padding:60px 20px">
<p><a style="color:#6EB5D8" href="${esc(target)}">Reyy →</a></p>
<script>location.replace(${JSON.stringify(target)});</script>
</body>
</html>`;

  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.setHeader("Cache-Control", "public, s-maxage=300, stale-while-revalidate=3600");
  res.status(topic ? 200 : 404).send(html);
}
