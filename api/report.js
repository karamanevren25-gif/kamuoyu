// Günlük rapor: son 24 saatte her bölgeye kaç konu eklendi, kaç oy verildi, en çok oylanan konular.
// Vercel cron her gün çağırır. E-posta (Resend) ve/veya Telegram ile gönderir; hangisinin
// ortam değişkenleri tanımlıysa o kanal kullanılır.
//
// Ortam değişkenleri:
//   CRON_SECRET, SUPABASE_SERVICE_KEY          (zaten var)
//   RESEND_API_KEY, REPORT_EMAIL               e-posta için (REPORT_FROM isteğe bağlı)
//   TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID       Telegram mesajı için
//
// Manuel deneme: /api/report?secret=<CRON_SECRET>   (&dry=1 → göndermeden sadece göster)

import { SUPABASE_URL } from "./_lib/supabase.js";
import { REGIONS } from "../shared/config.js";

const SITE = "https://reyyapp.com";
const REGION_TR = { us: "🇺🇸 ABD", ca: "🇨🇦 Kanada", uk: "🇬🇧 Birleşik Krallık", eu: "🇪🇺 Avrupa Birliği" };
const fmt = (n) => Number(n || 0).toLocaleString("tr-TR");

async function rpc(name, body, key) {
  const r = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${name}`, {
    method: "POST",
    headers: { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!r.ok) throw new Error(`${name}: ${r.status} ${(await r.text()).slice(0, 200)}`);
  return r.json();
}

/** Rapor verisini metin (Telegram) ve HTML (e-posta) olarak hazırlar */
export function buildReport(regions, top, date) {
  const byCode = Object.fromEntries(regions.map((r) => [r.region, r]));
  const sum = (k) => regions.reduce((a, r) => a + Number(r[k] || 0), 0);
  const day = date.toLocaleDateString("tr-TR", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Istanbul" });

  const lines = [`📊 Reyy günlük rapor — ${day}`, ""];
  const htmlRows = [];
  for (const { code } of REGIONS) {
    const r = byCode[code] || { live: 0, pending: 0, new_topics: 0, votes_period: 0, votes_total: 0 };
    const warn = Number(r.new_topics) === 0 ? " ⚠️" : "";
    lines.push(`${REGION_TR[code]}${warn}`);
    lines.push(`  Yeni konu: ${fmt(r.new_topics)} · Son 24 saat oy: ${fmt(r.votes_period)}`);
    lines.push(`  Yayında: ${fmt(r.live)} konu · Toplam oy: ${fmt(r.votes_total)}${Number(r.pending) ? ` · Onay bekleyen: ${fmt(r.pending)}` : ""}`);
    const tops = top.filter((t) => t.region === code);
    for (const t of tops) lines.push(`  🔥 ${t.title} (${fmt(t.votes)} oy)`);
    lines.push("");

    htmlRows.push(`<tr><td style="padding:10px 8px;border-top:1px solid #eee"><b>${REGION_TR[code]}</b>${warn}
      ${tops.map((t) => `<div style="color:#666;font-size:13px;margin-top:4px">🔥 ${esc(t.title)} <b>(${fmt(t.votes)})</b></div>`).join("")}</td>
      <td style="padding:10px 8px;border-top:1px solid #eee;text-align:right">${fmt(r.new_topics)}</td>
      <td style="padding:10px 8px;border-top:1px solid #eee;text-align:right"><b>${fmt(r.votes_period)}</b></td>
      <td style="padding:10px 8px;border-top:1px solid #eee;text-align:right">${fmt(r.live)}</td></tr>`);
  }
  lines.push(`Toplam: ${fmt(sum("new_topics"))} yeni konu, son 24 saatte ${fmt(sum("votes_period"))} oy`);
  lines.push(`Kontrol: ${SITE}/#admin`);

  const subject = `Reyy · ${fmt(sum("new_topics"))} yeni konu, ${fmt(sum("votes_period"))} oy (${day})`;
  const html = `<div style="font-family:-apple-system,Segoe UI,Roboto,sans-serif;max-width:600px">
    <h2 style="margin:0 0 4px">📊 Reyy günlük rapor</h2><div style="color:#888;margin-bottom:16px">${day} · son 24 saat</div>
    <table style="width:100%;border-collapse:collapse;font-size:14px">
      <tr style="color:#888;font-size:12px;text-align:right"><th style="text-align:left;padding:6px 8px">Bölge</th><th style="padding:6px 8px">Yeni konu</th><th style="padding:6px 8px">Oy (24s)</th><th style="padding:6px 8px">Yayında</th></tr>
      ${htmlRows.join("")}
      <tr style="text-align:right"><td style="text-align:left;padding:10px 8px;border-top:2px solid #333"><b>Toplam</b></td>
        <td style="padding:10px 8px;border-top:2px solid #333">${fmt(sum("new_topics"))}</td>
        <td style="padding:10px 8px;border-top:2px solid #333"><b>${fmt(sum("votes_period"))}</b></td>
        <td style="padding:10px 8px;border-top:2px solid #333">${fmt(sum("live"))}</td></tr>
    </table>
    <p style="color:#888;font-size:12px">⚠️ = o bölgeye bugün konu eklenmedi (haber kaynağı veya AI hatası olabilir).</p>
    <p><a href="${SITE}/#admin" style="background:#111;color:#fff;padding:10px 16px;border-radius:8px;text-decoration:none">Konuları kontrol et →</a></p>
  </div>`;
  return { subject, text: lines.join("\n"), html };
}

function esc(s) {
  return String(s || "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
}

async function sendEmail({ subject, text, html }) {
  const key = process.env.RESEND_API_KEY, to = process.env.REPORT_EMAIL;
  if (!key || !to) return "not configured";
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: process.env.REPORT_FROM || "Reyy <onboarding@resend.dev>",
      to: to.split(",").map((s) => s.trim()).filter(Boolean),
      subject, text, html,
    }),
  });
  return r.ok ? "sent" : `error ${r.status} ${(await r.text()).slice(0, 200)}`;
}

async function sendTelegram({ text }) {
  const token = process.env.TELEGRAM_BOT_TOKEN, chat = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chat) return "not configured";
  const r = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chat_id: chat, text: text.slice(0, 4000), disable_web_page_preview: true }),
  });
  return r.ok ? "sent" : `error ${r.status} ${(await r.text()).slice(0, 200)}`;
}

export default async function handler(req, res) {
  const cronSecret = process.env.CRON_SECRET;
  const auth = req.headers.authorization || "";
  const q = req.query || {};
  if (!cronSecret || (auth !== `Bearer ${cronSecret}` && q.secret !== cronSecret)) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const key = process.env.SUPABASE_SERVICE_KEY;
  if (!key) {
    res.status(500).json({ error: "SUPABASE_SERVICE_KEY is not set" });
    return;
  }

  try {
    const now = new Date();
    const since = new Date(now.getTime() - 24 * 3600 * 1000).toISOString();
    const [regions, top] = await Promise.all([
      rpc("reyy_report_regions", { p_since: since }, key),
      rpc("reyy_report_top", { p_since: since, p_per_region: 3 }, key),
    ]);
    const report = buildReport(regions, top, now);
    if (q.dry) {
      res.status(200).json({ ok: true, dry: true, ...report });
      return;
    }
    const [email, telegram] = await Promise.all([sendEmail(report), sendTelegram(report)]);
    res.status(200).json({ ok: true, email, telegram, text: report.text });
  } catch (e) {
    res.status(500).json({ error: "Report failed: " + e.message });
  }
}
