/* ════════ SUPABASE BAĞLANTISI ════════ */
export const SUPABASE_URL = "https://mzfnafgmlutucxnpuuzo.supabase.co";
export const SUPABASE_KEY = "sb_publishable_BdT_E38q0e2Ieb5lrDiUVA_kksMkRhv";
const REST = `${SUPABASE_URL}/rest/v1`;
const AUTH = `${SUPABASE_URL}/auth/v1`;

// Giriş yapılınca buraya yöneticinin oturum anahtarı (token) yazılır.
// Yoksa genel (publishable) anahtar kullanılır — sadece yayındakiler okunabilir.
let currentToken = null;

export function authHeaders() {
  return {
    apikey: SUPABASE_KEY,
    Authorization: `Bearer ${currentToken || SUPABASE_KEY}`,
    "Content-Type": "application/json",
  };
}

/* ── Giriş / Oturum işlemleri ── */
export async function signIn(email, password) {
  const res = await fetch(`${AUTH}/token?grant_type=password`, {
    method: "POST",
    headers: { apikey: SUPABASE_KEY, "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error_description || data.msg || "Giriş başarısız");
  currentToken = data.access_token;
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
    if (!res.ok) throw new Error("oturum süresi dolmuş");
    currentToken = data.access_token;
    try { localStorage.setItem("kamuoyu_refresh", data.refresh_token); } catch (e) {}
    return data.user;
  } catch (e) {
    try { localStorage.removeItem("kamuoyu_refresh"); } catch (e2) {}
    return null;
  }
}

export function signOut() {
  currentToken = null;
  try { localStorage.removeItem("kamuoyu_refresh"); } catch (e) {}
}

// Veritabanı satırını arayüz biçimine çevir
const fromRow = (r) => ({
  id: r.id,
  category: r.category,
  title: r.title,
  summary: r.summary,
  status: r.status,
  source: r.source_url || "",
  for: { text: r.for_text || "" },
  against: { text: r.against_text || "" },
  expert: { author: r.expert_role || "Uzman Değerlendirmesi", text: r.expert_text || "" },
});

export async function dbGet(status) {
  const url = status
    ? `${REST}/topics?status=eq.${status}&select=*&order=created_at.desc`
    : `${REST}/topics?select=*&order=created_at.desc`;
  const res = await fetch(url, { headers: authHeaders() });
  if (!res.ok) throw new Error(`GET ${res.status}`);
  return (await res.json()).map(fromRow);
}

export async function dbInsert(topic) {
  const body = {
    category: topic.category,
    title: topic.title,
    summary: topic.summary,
    for_text: topic.for.text,
    against_text: topic.against.text,
    expert_role: topic.expert.author,
    expert_text: topic.expert.text,
    source_url: topic.source ? topic.source.trim() : null,
    status: topic.status || "pending",
  };
  const res = await fetch(`${REST}/topics`, {
    method: "POST",
    headers: { ...authHeaders(), Prefer: "return=representation" },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`INSERT ${res.status}`);
  return fromRow((await res.json())[0]);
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
  if (!res.ok) throw new Error(`VOTE ${res.status}`);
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
