// Sunucu tarafı Supabase yardımcıları.

export const SUPABASE_URL = "https://mzfnafgmlutucxnpuuzo.supabase.co";
// Genel (publishable) anahtar — tarayıcıdaki ile aynı, gizli değil.
export const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_BdT_E38q0e2Ieb5lrDiUVA_kksMkRhv";

/**
 * İstekteki "Authorization: Bearer <token>" başlığını Supabase'e doğrulatır.
 * ADMIN_EMAILS ortam değişkeni (virgülle ayrılmış) tanımlıysa e-posta da bu listede olmalı.
 * @returns {Promise<object|null>} Geçerliyse kullanıcı, değilse null
 */
export async function verifyAdmin(req) {
  const auth = req.headers.authorization || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";
  if (!token) return null;

  const res = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
    headers: { apikey: SUPABASE_PUBLISHABLE_KEY, Authorization: `Bearer ${token}` },
  });
  if (!res.ok) return null;
  const user = await res.json();
  if (!user || !user.id) return null;

  const allow = (process.env.ADMIN_EMAILS || "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  if (allow.length && !allow.includes(String(user.email || "").toLowerCase())) return null;
  return user;
}
