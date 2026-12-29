// Google'ın okuyabileceği sunucu tarafı sayfalar için ortak parçalar:
// konu sayfası (/k/<id>), konu listesi (/topics) ve site haritası (/sitemap.xml).

import { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } from "./supabase.js";
import { LANGS, LANG_CODES, DEFAULT_LANG, REGIONS } from "../../shared/config.js";
import { regionName, categoryName } from "../../src/lib/i18n.js";

export const SITE = "https://reyyapp.com";
export const OG_IMAGE = `${SITE}/og.png`;
const ADSENSE_CLIENT = "ca-pub-4102662693995171";

export const pickLang = (l) => (LANG_CODES.includes(l) ? l : DEFAULT_LANG);

export const esc = (s) =>
  String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

// Sayfa metinleri (uygulama arayüzü src/lib/i18n.js'te)
export const P = {
  en: {
    tagline: "The day's most divisive questions. The strongest case for each side. Your vote.",
    caseFor: "The case for", caseAgainst: "The case against", expert: "Expert view",
    source: "Source", vote: "Vote now", voteSub: "Swipe to vote and see how others voted.",
    votes: (n) => (n === 1 ? "1 person has voted" : `${n} people have voted`),
    noVotes: "Be the first to vote", more: "More questions", all: "All questions",
    allTitle: "Today's debate questions", allDesc: "Balanced yes/no questions on the latest news, with the strongest case for each side.",
    allRegions: "All regions", about: "About", privacy: "Privacy", open: "Open Reyy",
  },
  fr: {
    tagline: "Les questions qui divisent le plus. Le meilleur argument de chaque camp. Ton vote.",
    caseFor: "Arguments pour", caseAgainst: "Arguments contre", expert: "Avis d'expert",
    source: "Source", vote: "Voter", voteSub: "Glisse pour voter et découvre les résultats.",
    votes: (n) => (n === 1 ? "1 personne a voté" : `${n} personnes ont voté`),
    noVotes: "Sois le premier à voter", more: "Autres questions", all: "Toutes les questions",
    allTitle: "Les questions du jour", allDesc: "Des questions oui/non équilibrées sur l'actualité, avec le meilleur argument de chaque camp.",
    allRegions: "Toutes les régions", about: "À propos", privacy: "Confidentialité", open: "Ouvrir Reyy",
  },
  de: {
    tagline: "Die umstrittensten Fragen des Tages. Das stärkste Argument jeder Seite. Deine Stimme.",
    caseFor: "Das spricht dafür", caseAgainst: "Das spricht dagegen", expert: "Expertensicht",
    source: "Quelle", vote: "Jetzt abstimmen", voteSub: "Wische, um abzustimmen, und sieh, wie andere gestimmt haben.",
    votes: (n) => (n === 1 ? "1 Person hat abgestimmt" : `${n} Personen haben abgestimmt`),
    noVotes: "Stimm als Erste:r ab", more: "Weitere Fragen", all: "Alle Fragen",
    allTitle: "Die Fragen des Tages", allDesc: "Ausgewogene Ja/Nein-Fragen zu aktuellen Nachrichten, mit dem stärksten Argument jeder Seite.",
    allRegions: "Alle Regionen", about: "Über uns", privacy: "Datenschutz", open: "Reyy öffnen",
  },
  es: {
    tagline: "Las preguntas que más dividen. El mejor argumento de cada lado. Tu voto.",
    caseFor: "A favor", caseAgainst: "En contra", expert: "Opinión experta",
    source: "Fuente", vote: "Votar ahora", voteSub: "Desliza para votar y ver cómo votaron los demás.",
    votes: (n) => (n === 1 ? "1 persona ha votado" : `${n} personas han votado`),
    noVotes: "Sé el primero en votar", more: "Más preguntas", all: "Todas las preguntas",
    allTitle: "Las preguntas del día", allDesc: "Preguntas de sí o no equilibradas sobre la actualidad, con el mejor argumento de cada lado.",
    allRegions: "Todas las regiones", about: "Acerca de", privacy: "Privacidad", open: "Abrir Reyy",
  },
};

const sbHeaders = { apikey: SUPABASE_PUBLISHABLE_KEY, Authorization: `Bearer ${SUPABASE_PUBLISHABLE_KEY}` };

export async function sbGet(pathAndQuery) {
  const r = await fetch(`${SUPABASE_URL}/rest/v1/${pathAndQuery}`, { headers: sbHeaders });
  if (!r.ok) throw new Error(`Supabase ${r.status}`);
  return r.json();
}

/** Konunun toplam oy sayısı (yalnızca sayı; yüzdeler oy vermeden gösterilmez). Gizli anahtar yoksa null. */
export async function voteTotal(topicId) {
  const key = process.env.SUPABASE_SERVICE_KEY;
  if (!key) return null;
  try {
    const r = await fetch(`${SUPABASE_URL}/rest/v1/votes?topic_id=eq.${encodeURIComponent(topicId)}&select=topic_id`, {
      method: "HEAD",
      headers: { apikey: key, Authorization: `Bearer ${key}`, Prefer: "count=exact", Range: "0-0" },
    });
    const m = (r.headers.get("content-range") || "").match(/\/(\d+)$/);
    return m ? Number(m[1]) : null;
  } catch (e) { return null; }
}

/** Konunun seçilen dildeki içeriği (yoksa İngilizce, o da yoksa eski tek dilli alanlar). */
export function content(topic, lang) {
  const i = topic.i18n || {};
  return i[lang] || i[DEFAULT_LANG] || {
    title: topic.title, summary: topic.summary, forArgument: topic.for_text,
    againstArgument: topic.against_text, expertRole: topic.expert_role, expertOpinion: topic.expert_text,
  };
}

export const topicUrl = (id, lang) => `${SITE}/k/${encodeURIComponent(id)}?l=${lang}`;

export function appUrl(topic, lang) {
  const q = new URLSearchParams({ k: String(topic.id), l: lang });
  if (topic.region) q.set("r", topic.region);
  return `/?${q.toString()}`;
}

/** Ortak sayfa iskeleti. inAppRedirect: uygulama içinde açılırsa doğrudan oylama ekranına geç. */
export function layout({ lang, title, desc, canonical, alternates = [], ogType = "website", jsonLd, body, inAppRedirect }) {
  const t = P[lang];
  const alt = alternates
    .map((a) => `<link rel="alternate" hreflang="${a.lang}" href="${esc(a.href)}" />`)
    .join("\n");
  const ld = jsonLd ? `<script type="application/ld+json">${JSON.stringify(jsonLd).replace(/</g, "\\u003c")}</script>` : "";
  const redirect = inAppRedirect
    ? `if(inApp){location.replace(${JSON.stringify(inAppRedirect)})}`
    : "";
  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}" />
<link rel="canonical" href="${esc(canonical)}" />
${alt}
<meta property="og:type" content="${ogType}" />
<meta property="og:site_name" content="Reyy" />
<meta property="og:title" content="${esc(title)}" />
<meta property="og:description" content="${esc(desc)}" />
<meta property="og:url" content="${esc(canonical)}" />
<meta property="og:image" content="${OG_IMAGE}" />
<meta property="og:image:width" content="1200" />
<meta property="og:image:height" content="630" />
<meta property="og:locale" content="${lang}" />
<meta name="twitter:card" content="summary_large_image" />
<meta name="theme-color" content="#07111F" />
<link rel="icon" href="/icon-192.png" />
<link rel="manifest" href="/manifest.json" />
${ld}
<script>
(function(){var inApp=false;try{if(document.referrer.indexOf('android-app://')===0)sessionStorage.setItem('reyy-in-app','1');inApp=sessionStorage.getItem('reyy-in-app')==='1'}catch(e){}
inApp=inApp||matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
${redirect}
if(!inApp){var s=document.createElement('script');s.async=true;s.crossOrigin='anonymous';s.src='https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE_CLIENT}';document.head.appendChild(s)}})();
</script>
<style>
*{box-sizing:border-box}body{margin:0;background:#07111F;color:#F0EDE8;font:16px/1.6 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
a{color:#6EB5D8}main{max-width:720px;margin:0 auto;padding:20px 18px 48px}
header{display:flex;align-items:center;justify-content:space-between;max-width:720px;margin:0 auto;padding:16px 18px 0}
.logo{font-weight:900;font-size:22px;color:#F0EDE8;text-decoration:none;letter-spacing:-.5px}
.logo span{display:block;height:3px;background:linear-gradient(90deg,#E05A5A 50%,#4CAF7D 50%);border-radius:2px;margin-top:2px}
.langs a{color:#8893A8;text-decoration:none;font-size:13px;margin-left:10px;font-weight:600}.langs a.on{color:#F0EDE8}
.meta{color:#8893A8;font-size:13px;text-transform:uppercase;letter-spacing:.6px;font-weight:700}
h1{font-size:30px;line-height:1.2;margin:8px 0 14px;letter-spacing:-.4px}
.summary{color:#C9CED8;font-size:17px}
.side{border-radius:14px;padding:16px 18px;margin:14px 0;background:#0E1B2E}
.side h2{font-size:13px;letter-spacing:.8px;text-transform:uppercase;margin:0 0 6px}
.for{border-left:4px solid #4CAF7D}.for h2{color:#4CAF7D}.against{border-left:4px solid #E05A5A}.against h2{color:#E05A5A}
.expert{border-left:4px solid #6EB5D8}.expert h2{color:#6EB5D8}.role{color:#8893A8;font-size:14px;margin:0 0 4px}
.side p{margin:0}
.cta{display:block;text-align:center;background:#F0EDE8;color:#07111F;font-weight:800;font-size:18px;text-decoration:none;border-radius:999px;padding:14px 20px;margin:24px 0 6px}
.cta-sub,.count{text-align:center;color:#8893A8;font-size:14px;margin:0}.count{margin-top:8px;color:#C9CED8;font-weight:600}
.src{font-size:14px;color:#8893A8;margin-top:18px}
h3{font-size:18px;margin:36px 0 10px}
ul.list{list-style:none;padding:0;margin:0}ul.list li{border-top:1px solid #16263D;padding:12px 0}
ul.list a{color:#F0EDE8;text-decoration:none;font-weight:600}ul.list a:hover{text-decoration:underline}
ul.list small{display:block;color:#8893A8;font-size:12px;text-transform:uppercase;letter-spacing:.5px}
.chips a{display:inline-block;border:1px solid #23344F;border-radius:999px;padding:4px 12px;margin:0 6px 8px 0;font-size:14px;text-decoration:none;color:#C9CED8}
.chips a.on{background:#F0EDE8;color:#07111F;border-color:#F0EDE8}
footer{max-width:720px;margin:0 auto;padding:0 18px 40px;color:#8893A8;font-size:13px}footer a{color:#8893A8;margin-right:14px}
</style>
</head>
<body>
<header><a class="logo" href="/">Reyy<span></span></a>
<nav class="langs">${LANGS.map((l) => {
    const href = (alternates.find((a) => a.lang === l.code) || {}).href;
    return href ? `<a class="${l.code === lang ? "on" : ""}" href="${esc(href)}">${l.code.toUpperCase()}</a>` : "";
  }).join("")}</nav></header>
<main>
${body}
</main>
<footer><a href="/topics?l=${lang}">${esc(t.all)}</a><a href="/about">${esc(t.about)}</a><a href="/privacy">${esc(t.privacy)}</a></footer>
</body>
</html>`;
}

export function topicListItem(topic, lang) {
  const c = content(topic, lang);
  const meta = [regionName(lang, topic.region), categoryName(lang, topic.category)].filter(Boolean).join(" · ");
  return `<li><small>${esc(meta)}</small><a href="/k/${encodeURIComponent(topic.id)}?l=${lang}">${esc(c.title)}</a></li>`;
}

export const REGION_CODES_LIVE = REGIONS.map((r) => r.code);
