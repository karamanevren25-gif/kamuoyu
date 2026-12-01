// Konuya özel paylaşım sayfası: reyyapp.com/k/<id>
// WhatsApp, X, Telegram gibi uygulamalar link önizlemesi için bu sayfadaki
// Open Graph etiketlerini okur; gerçek ziyaretçi ise hemen uygulamaya (/?k=<id>) yönlendirilir.

import { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } from "./_lib/supabase.js";

const SITE = "https://reyyapp.com";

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

  let topic = null;
  if (id) {
    try {
      const r = await fetch(
        `${SUPABASE_URL}/rest/v1/topics?id=eq.${encodeURIComponent(id)}&status=eq.live&select=id,title,summary,category`,
        { headers: { apikey: SUPABASE_PUBLISHABLE_KEY, Authorization: `Bearer ${SUPABASE_PUBLISHABLE_KEY}` } }
      );
      if (r.ok) topic = (await r.json())[0] || null;
    } catch (e) { /* önizlemesiz devam */ }
  }

  const target = topic ? `/?k=${encodeURIComponent(topic.id)}` : "/";
  const title = topic ? `${topic.title} — Reyy` : "Reyy";
  const desc = topic
    ? `${topic.summary || ""} İki tarafın argümanlarını oku, oyunu kullan.`.trim()
    : "Gündemdeki konulara dair iki tarafı da gör, oyunu kullan.";

  const html = `<!doctype html>
<html lang="tr">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}" />
<meta property="og:type" content="article" />
<meta property="og:site_name" content="Reyy" />
<meta property="og:title" content="${esc(topic ? topic.title : "Reyy")}" />
<meta property="og:description" content="${esc(desc)}" />
<meta property="og:url" content="${SITE}/k/${esc(id)}" />
<meta property="og:image" content="${SITE}/icon-512.png" />
<meta name="twitter:card" content="summary" />
<meta http-equiv="refresh" content="0; url=${esc(target)}" />
<link rel="canonical" href="${SITE}${esc(target)}" />
</head>
<body style="background:#07111F;color:#F0EDE8;font-family:system-ui,sans-serif;text-align:center;padding:60px 20px">
<p>Reyy açılıyor… <a style="color:#6EB5D8" href="${esc(target)}">Açılmazsa dokun</a></p>
<script>location.replace(${JSON.stringify(target)});</script>
</body>
</html>`;

  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.setHeader("Cache-Control", "public, s-maxage=300, stale-while-revalidate=3600");
  res.status(topic ? 200 : 404).send(html);
}
