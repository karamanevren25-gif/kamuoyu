// Konu listesi: reyyapp.com/topics?l=<dil>&r=<bölge>
// Google'ın tüm konu sayfalarını bulabilmesi için en yeni konuların bağlantılı listesi.

import { regionName } from "../src/lib/i18n.js";
import { LANGS, REGIONS } from "../shared/config.js";
import { P, SITE, esc, pickLang, sbGet, layout, topicListItem } from "./_lib/pages.js";

export default async function handler(req, res) {
  const lang = pickLang(String((req.query && req.query.l) || ""));
  const rq = String((req.query && req.query.r) || "");
  const region = REGIONS.some((r) => r.code === rq) ? rq : "";
  const t = P[lang];

  const regionFilter = region ? `region=eq.${region}` : `region=in.(${REGIONS.map((r) => r.code).join(",")})`;
  let topics = [];
  try { topics = await sbGet(`topics?status=eq.live&${regionFilter}&order=created_at.desc&limit=60&select=id,title,category,region,i18n`); }
  catch (e) { /* boş liste */ }

  const qs = (l, r) => `?l=${l}${r ? `&r=${r}` : ""}`;
  const canonical = `${SITE}/topics${qs(lang, region)}`;
  const alternates = [
    ...LANGS.map((l) => ({ lang: l.code, href: `${SITE}/topics${qs(l.code, region)}` })),
    { lang: "x-default", href: `${SITE}/topics${qs("en", region)}` },
  ];
  const heading = region ? `${t.allTitle} · ${regionName(lang, region)}` : t.allTitle;

  const chips = [`<a class="${region ? "" : "on"}" href="/topics${qs(lang, "")}">${esc(t.allRegions)}</a>`]
    .concat(REGIONS.map((r) => `<a class="${r.code === region ? "on" : ""}" href="/topics${qs(lang, r.code)}">${r.flag} ${esc(regionName(lang, r.code))}</a>`))
    .join("");

  const body = `
<h1>${esc(heading)}</h1>
<p class="summary">${esc(t.allDesc)}</p>
<div class="chips">${chips}</div>
<ul class="list">${topics.map((x) => topicListItem(x, lang)).join("")}</ul>
<a class="cta" href="/">${esc(t.open)} →</a>`;

  const html = layout({ lang, title: `${heading} — Reyy`, desc: t.allDesc, canonical, alternates, body });
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.setHeader("Cache-Control", "public, s-maxage=600, stale-while-revalidate=3600");
  res.status(200).send(html);
}
