// Cloudflare Workers girişi: statik siteyi (dist/) sunar, /api/* uç noktalarını ve
// zamanlanmış görevleri (haber ajanı + günlük rapor) çalıştırır.
// api/*.js dosyaları Vercel biçiminde (req, res) yazıldı; aşağıdaki küçük adaptör
// onları değiştirmeden burada çalıştırır, böylece kod iki platformda da aynı kalır.

import generate from "../api/generate.js";
import ingest from "../api/ingest.js";
import report from "../api/report.js";
import share from "../api/share.js";
import topics from "../api/topics.js";
import sitemap from "../api/sitemap.js";

const ROUTES = { "/api/generate": generate, "/api/ingest": ingest, "/api/report": report, "/api/share": share, "/topics": topics, "/sitemap.xml": sitemap };

const REDIRECTS = { "/gizlilik.html": "/privacy", "/gizlilik": "/privacy", "/hakkinda.html": "/about", "/hakkinda": "/about" };

// Zamanlanmış görevler (UTC). wrangler.jsonc içindeki "crons" ile aynı olmalı.
const CRONS = {
  "0 11 * * *": "/api/ingest?region=us",
  "10 11 * * *": "/api/ingest?region=ca",
  "0 6 * * *": "/api/ingest?region=uk",
  "10 6 * * *": "/api/ingest?region=eu",
  "0 15 * * *": "/api/report",
};

/** Web Request'i Vercel tarzı (req, res) çiftine çevirip işleyiciyi çalıştırır. */
async function runHandler(handler, request, url, extraQuery = {}) {
  const headers = {};
  request.headers.forEach((v, k) => { headers[k] = v; });
  const query = { ...Object.fromEntries(url.searchParams), ...extraQuery };
  let body;
  if (request.method !== "GET" && request.method !== "HEAD") {
    const text = await request.text();
    try { body = text ? JSON.parse(text) : undefined; } catch { body = text; }
  }
  const req = { method: request.method, headers, query, body, url: url.pathname + url.search };

  let status = 200, payload = null;
  const outHeaders = new Headers();
  const res = {
    status(n) { status = n; return res; },
    setHeader(k, v) { outHeaders.set(k, v); return res; },
    json(obj) {
      if (!outHeaders.has("Content-Type")) outHeaders.set("Content-Type", "application/json; charset=utf-8");
      payload = JSON.stringify(obj); return res;
    },
    send(data) { payload = data; return res; },
    end(data) { if (data !== undefined) payload = data; return res; },
  };
  await handler(req, res);
  return new Response(payload, { status, headers: outHeaders });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, "") || "/";

    // www → çıplak alan adı
    if (url.hostname === "www.reyyapp.com") {
      url.hostname = "reyyapp.com";
      return Response.redirect(url.toString(), 301);
    }
    if (REDIRECTS[path]) return Response.redirect(new URL(REDIRECTS[path], url).toString(), 301);

    // AdSense site doğrulaması: yayıncı kimliği Cloudflare'de ADSENSE_PUB_ID gizli değişkeninde (ca-pub-… ya da pub-…)
    if (path === "/ads.txt") {
      const id = String(env.ADSENSE_PUB_ID || "").trim().replace(/^ca-/, "");
      if (!/^pub-\d{10,20}$/.test(id)) return new Response("Not found", { status: 404 });
      return new Response(`google.com, ${id}, DIRECT, f08c47fec0942fa0\n`, {
        headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "public, max-age=3600" },
      });
    }
    if (path === "/.well-known/assetlinks.json") {
      const r = await env.ASSETS.fetch(new URL("/assetlinks-android.json", url));
      return new Response(r.body, { status: r.status, headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" } });
    }

    const share_ = path.match(/^\/k\/([^/]+)$/);
    if (share_) return runHandler(share, request, url, { id: decodeURIComponent(share_[1]) });

    const handler = ROUTES[path];
    if (handler) {
      try { return await runHandler(handler, request, url); }
      catch (e) { return Response.json({ error: "Server error: " + e.message }, { status: 500 }); }
    }
    if (path.startsWith("/api/")) return Response.json({ error: "Not found" }, { status: 404 });

    return env.ASSETS.fetch(request);
  },

  async scheduled(event, env, ctx) {
    const target = CRONS[event.cron];
    if (!target) { console.log("Bilinmeyen cron:", event.cron); return; }
    const url = new URL(target, "https://reyyapp.com");
    const handler = ROUTES[url.pathname];
    const request = new Request(url, { headers: { Authorization: `Bearer ${env.CRON_SECRET}` } });
    const res = await runHandler(handler, request, url);
    console.log(event.cron, target, res.status, (await res.text()).slice(0, 2000));
  },
};
