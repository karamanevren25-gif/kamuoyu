import { useState } from "react";
import { signIn } from "../lib/api.js";
import { S } from "../styles.js";

/* ════════ GİRİŞ FORMU ════════ */
export default function LoginForm({ onSuccess }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  async function submit() {
    if (!email.trim() || !password || busy) return;
    setBusy(true); setError(null);
    try {
      const user = await signIn(email.trim(), password);
      onSuccess(user);
    } catch (e) {
      setError(e.message || "Giriş başarısız");
      setBusy(false);
    }
  }

  return (
    <div style={S.adminRoot}>
      <div style={S.adminSection}>
        <label style={S.label}>🔒 Yönetici Girişi</label>
        <p style={S.helperNote}>Bu alan yalnızca yöneticiye açıktır. İçerik eklemek/onaylamak için giriş yap.</p>
        <input style={{ ...S.textarea, marginTop: 12 }} type="email" placeholder="E-posta" value={email}
          onChange={e => setEmail(e.target.value)} onKeyDown={e => e.key === "Enter" && submit()} />
        <input style={{ ...S.textarea, marginTop: 10 }} type="password" placeholder="Şifre" value={password}
          onChange={e => setPassword(e.target.value)} onKeyDown={e => e.key === "Enter" && submit()} />
        <button style={{ ...S.btn, ...S.btnPrimary, marginTop: 12, width: "100%", opacity: busy ? 0.6 : 1 }}
          disabled={busy} onClick={submit}>
          {busy ? "Giriş yapılıyor…" : "Giriş Yap"}
        </button>
        {error && <p style={S.errorText}>{error}</p>}
      </div>
    </div>
  );
}
