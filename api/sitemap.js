// Site haritası: reyyapp.com/sitemap.xml — her canlı konunun 4 dildeki sayfası ve konu listeleri.

import { LANGS, REGIONS } from "../shared/config.js";
import { SITE, esc, sbGet } from "./_lib/pages.js";

export default async function handler(req, res) {
  let topics = [];
  try {
    topics = await sbGet(`topics?status=eq.live&region=in.(${REGIONS.map((r) => r.code).join(",")})&order=created_at.desc&limit=5000&select=id,created_at,i18n`);
  } catch (e) { /* yalnızca sabit sayfalar */ }

  const urls = [];
  const add = (loc, lastmod, alts) => urls.push({ loc, lastmod, alts });
  const listAlts = (r) => LANGS.map((l) => ({ lang: l.code, href: `${SITE}/topics?l=${l.code}${r ? `&r=${r}` : ""}` }));
  for (const r of ["", ...REGIONS.map((x) => x.code)]) {
    for (const a of listAlts(r)) add(a.href, null, listAlts(r));
  }
  for (const tp of topics) {
    const langs = LANGS.filter((l) => !tp.i18n || tp.i18n[l.code]);
    const alts = langs.map((l) => ({ lang: l.code, href: `${SITE}/k/${tp.id}?l=${l.code}` }));
    for (const a of alts) add(a.href, tp.created_at, alts);
  }

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls.map((u) => `<url><loc>${esc(u.loc)}</loc>${u.lastmod ? `<lastmod>${String(u.lastmod).slice(0, 10)}</lastmod>` : ""}${u.alts.map((a) => `<xhtml:link rel="alternate" hreflang="${a.lang}" href="${esc(a.href)}"/>`).join("")}</url>`).join("\n")}
</urlset>`;
  res.setHeader("Content-Type", "application/xml; charset=utf-8");
  res.setHeader("Cache-Control", "public, s-maxage=3600");
  res.status(200).send(xml);
}
