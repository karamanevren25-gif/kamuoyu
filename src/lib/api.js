import { cardToRow, normalizeCategory, DEFAULT_LANG } from "../../shared/config.js";

/* ════════ SUPABASE BAĞLANTISI ════════ */
export const SUPABASE_URL = "https://mzfnafgmlutucxnpuuzo.supabase.co";
export const SUPABASE_KEY = "sb_publishable_BdT_E38q0e2Ieb5lrDiUVA_kksMkRhv";
const REST = `${SUPABASE_URL}/rest/v1`;
const AUTH = `${SUPABASE_URL}/auth/v1`;

// Giriş yapılınca buraya yöneticinin oturum anahtarı (token) yazılır.
// Yoksa genel (publishable) anahtar kullanılır — sadece yayındakiler okunabilir.
let currentToken = null;

// /api/generate gibi kendi sunucu fonksiyonlarımıza yönetici kimliğini iletmek için
export function getToken() {
  return currentToken;
}

export function authHeaders() {
  return {
    apikey: SUPABASE_KEY,
    Authorization: `Bearer ${currentToken || SUPABASE_KEY}`,
    "Content-Type": "application/json",
  };
}

/* ── Giriş / Oturum işlemleri ── */
// Erişim anahtarı ~1 saatte dolar; dolmadan önce sessizce yenile.
let refreshTimer = null;
function scheduleRefresh(expiresIn) {
  clearTimeout(refreshTimer);
  const sec = Number(expiresIn) || 3600;
  refreshTimer = setTimeout(() => { restoreSession(); }, Math.max(sec - 120, 30) * 1000);
}

export async function signIn(email, password) {
  const res = await fetch(`${AUTH}/token?grant_type=password`, {
    method: "POST",
    headers: { apikey: SUPABASE_KEY, "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error_description || data.msg || "Giriş başarısız");
  currentToken = data.access_token;
  scheduleRefresh(data.expires_in);
  try { localStorage.setItem("kamuoyu_refresh", data.refresh_token); } catch (e) {}
  return data.user;
}

export async function restoreSession() {
  let refresh = null;
  try { refresh = localStorage.getItem("kamuoyu_refresh"); } catch (e) {}
  if (!refresh) return null;
  try {
    const res = await fetch(`${AUTH}/token?grant_type=refresh_token`, {
      method: "POST",
      headers: { apikey: SUPABASE_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({ refresh_token: refresh }),
    });
    const data = await res.json();
    if (!res.ok) {
      // Sunucu reddetti: oturum gerçekten bitmiş
      try { localStorage.removeItem("kamuoyu_refresh"); } catch (e2) {}
      return null;
    }
    currentToken = data.access_token;
    scheduleRefresh(data.expires_in);
    try { localStorage.setItem("kamuoyu_refresh", data.refresh_token); } catch (e) {}
    return data.user;
  } catch (e) {
    // Ağ hatası: oturumu silme, kısa süre sonra tekrar dene
    if (currentToken) scheduleRefresh(150);
    return null;
  }
}

export function signOut() {
  currentToken = null;
  clearTimeout(refreshTimer);
  try { localStorage.removeItem("kamuoyu_refresh"); } catch (e) {}
}

// Veritabanı satırı. Çok dilli içerik i18n sütununda; arayüze localize() ile seçilen dilde verilir.
const fromRow = (r) => ({
  id: r.id,
  category: normalizeCategory(r.category),
  region: r.region || null,
  status: r.status,
  source: r.source_url || "",
  sourceName: r.source_name || "",
  i18n: r.i18n && typeof r.i18n === "object" ? r.i18n : null,
  // eski tek dilli sütunlar (i18n yoksa yedek olarak)
  legacy: {
    title: r.title || "", summary: r.summary || "",
    forArgument: r.for_text || "", againstArgument: r.against_text || "",
    expertRole: r.expert_role || "", expertOpinion: r.expert_text || "",
  },
});

/** Konuyu seçilen dilde arayüz biçimine çevir (dil yoksa İngilizce, o da yoksa eski sütunlar). */
export function localize(topic, lang) {
  const c = (topic.i18n && (topic.i18n[lang] || topic.i18n[DEFAULT_LANG])) || topic.legacy;
  return {
    ...topic,
    title: c.title || "",
    summary: c.summary || "",
    for: { text: c.forArgument || "" },
    against: { text: c.againstArgument || "" },
    expert: { author: c.expertRole || "", text: c.expertOpinion || "" },
  };
}

/**
 * Konuları getir.
 * status: "live" (ziyaretçi) veya null (yönetici: hepsi)
 * region: verilirse yalnızca o bölgenin konuları
 */
export async function dbGet(status, { region = null, limit = 300 } = {}) {
  const q = ["select=*", "order=created_at.desc", `limit=${limit}`];
  if (status) q.push(`status=eq.${status}`);
  if (region) q.push(`region=eq.${encodeURIComponent(region)}`);
  const res = await fetch(`${REST}/topics?${q.join("&")}`, { headers: authHeaders() });
  if (!res.ok) throw new Error(`GET ${res.status}`);
  return (await res.json()).map(fromRow);
}

/** Yeni konu ekle. card: { category, region, i18n, source, status } */
export async function dbInsert(card) {
  const res = await fetch(`${REST}/topics`, {
    method: "POST",
    headers: { ...authHeaders(), Prefer: "return=representation" },
    body: JSON.stringify(cardToRow({ ...card, status: card.status || "pending" })),
  });
  if (!res.ok) throw new Error(`INSERT ${res.status}`);
  return fromRow((await res.json())[0]);
}

/** Mevcut konuyu güncelle (kuyruktaki AI taslaklarını düzenlemek için) */
export async function dbUpdate(id, card) {
  const res = await fetch(`${REST}/topics?id=eq.${id}`, {
    method: "PATCH",
    headers: { ...authHeaders(), Prefer: "return=minimal" },
    body: JSON.stringify(cardToRow(card)),
  });
  if (!res.ok) throw new Error(`UPDATE ${res.status}`);
}

export async function dbUpdateStatus(id, status) {
  const res = await fetch(`${REST}/topics?id=eq.${id}`, {
    method: "PATCH",
    headers: { ...authHeaders(), Prefer: "return=representation" },
    body: JSON.stringify({ status }),
  });
  if (!res.ok) throw new Error(`UPDATE ${res.status}`);
}

export async function dbDelete(id) {
  const res = await fetch(`${REST}/topics?id=eq.${id}`, { method: "DELETE", headers: authHeaders() });
  if (!res.ok) throw new Error(`DELETE ${res.status}`);
}

/* ── Oylama ── */
export const DIR_TO_VOTE = { right: "for", left: "against", down: "neutral" };

export function getVoterId() {
  try {
    let id = localStorage.getItem("kamuoyu_voter");
    if (!id) {
      id = "v_" + Math.random().toString(36).slice(2) + Date.now().toString(36);
      localStorage.setItem("kamuoyu_voter", id);
    }
    return id;
  } catch (e) {
    return "v_" + Math.random().toString(36).slice(2);
  }
}

export async function castVote(topicId, voterId, direction) {
  const res = await fetch(`${REST}/rpc/cast_vote`, {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify({ p_topic_id: topicId, p_voter_id: voterId, p_direction: direction }),
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    const err = new Error(`VOTE ${res.status}`);
    // Veritabanındaki hız sınırı (supabase/migrations) devreye girdiyse
    if (text.includes("rate_limited")) err.code = "rate_limited";
    throw err;
  }
  const rows = await res.json();
  const r = Array.isArray(rows) ? rows[0] : rows;
  return {
    for: Number(r.for_count) || 0,
    against: Number(r.against_count) || 0,
    neutral: Number(r.neutral_count) || 0,
    alreadyVoted: !!r.already_voted,
  };
}

export async function getVotedTopics(voterId) {
  const res = await fetch(`${REST}/rpc/get_voted_topics`, {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify({ p_voter_id: voterId }),
  });
  if (!res.ok) return [];
  const rows = await res.json();
  return (Array.isArray(rows) ? rows : []).map((r) => (r && typeof r === "object" ? r.topic_id : r));
}

export async function getMyVotes(voterId) {
  const res = await fetch(`${REST}/rpc/get_my_votes`, {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify({ p_voter_id: voterId }),
  });
  if (!res.ok) throw new Error(`HISTORY ${res.status}`);
  return await res.json(); // [{topic_id,title,category,direction,voted_at,for_count,against_count,neutral_count}]
}
