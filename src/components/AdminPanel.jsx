import { useState } from "react";
import { dbInsert, dbUpdateStatus, dbDelete } from "../lib/api.js";
import { CATEGORIES, catColor, DIR } from "../lib/constants.js";
import { S } from "../styles.js";

/* ════════ ADMIN PANEL ════════ */
export default function AdminPanel({ allTopics, reload, conn }) {
  const [input, setInput] = useState("");
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [draft, setDraft] = useState(null);
  const [generating, setGenerating] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  async function generateDraft() {
    if (!input.trim() || generating) return;
    setGenerating(true); setError(null); setDraft(null);
    try {
      const response = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topic: input.trim(), category }),
      });
      const parsed = await response.json();
      if (!response.ok) {
        throw new Error(parsed.error || "Bilinmeyen hata");
      }
      setDraft({
        category, title: parsed.title || "", summary: parsed.summary || "",
        for: { text: parsed.forArgument || "" }, against: { text: parsed.againstArgument || "" },
        expert: { author: parsed.expertRole || "Uzman Değerlendirmesi", text: parsed.expertOpinion || "" },
        source: "",
      });
    } catch (e) {
      setError("Taslak oluşturulamadı: " + e.message);
    } finally { setGenerating(false); }
  }

  async function saveDraft(status) {
    if (!draft || busy) return;
    setBusy(true); setError(null);
    try {
      await dbInsert({ ...draft, status });
      setDraft(null); setInput("");
      await reload();
    } catch (e) {
      setError("Veritabanına kaydedilemedi: " + e.message);
    } finally { setBusy(false); }
  }

  async function changeStatus(id, status) {
    setBusy(true);
    try { await dbUpdateStatus(id, status); await reload(); }
    catch (e) { setError("Güncellenemedi: " + e.message); }
    finally { setBusy(false); }
  }
  async function remove(id) {
    setBusy(true);
    try { await dbDelete(id); await reload(); }
    catch (e) { setError("Silinemedi: " + e.message); }
    finally { setBusy(false); }
  }

  const editField = (field, sub) => (e) =>
    setDraft(d => sub ? { ...d, [field]: { ...d[field], text: e.target.value } } : { ...d, [field]: e.target.value });

  const pending = allTopics.filter(t => t.status === "pending");
  const live = allTopics.filter(t => t.status === "live");

  return (
    <div style={S.adminRoot}>
      {/* Bağlantı durumu */}
      <div style={{ ...S.connBar, borderColor: conn === "ok" ? "rgba(76,175,125,0.3)" : conn === "error" ? "rgba(224,90,90,0.3)" : "rgba(255,255,255,0.1)" }}>
        <span style={{ color: conn === "ok" ? "#7ADCA8" : conn === "error" ? "#F09797" : "#9CA3AF" }}>
          {conn === "ok" ? "● Veritabanı bağlı" : conn === "error" ? "● Veritabanına bağlanılamadı" : "● Bağlanıyor…"}
        </span>
      </div>

      {/* Üretim */}
      <div style={S.adminSection}>
        <label style={S.label}>Haber başlığı / kısa konu</label>
        <textarea style={S.textarea} rows={2} placeholder="örn: Hükümet KDV oranını %20'ye çıkarmayı planlıyor" value={input} onChange={e => setInput(e.target.value)} />
        <div style={S.row}>
          <select style={S.select} value={category} onChange={e => setCategory(e.target.value)}>
            {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
          <button style={{ ...S.btn, ...S.btnPrimary, opacity: generating || !input.trim() ? 0.5 : 1 }} disabled={generating || !input.trim()} onClick={generateDraft}>
            {generating ? "Oluşturuluyor…" : "🤖 AI ile Taslak Oluştur"}
          </button>
        </div>
        {error && <p style={S.errorText}>{error}</p>}
      </div>

      {/* Taslak */}
      {draft && (
        <div style={S.draftWrap}>
          <div style={S.draftLabel}>TASLAK — DÜZENLE VE KAYDET</div>
          <div style={{ ...S.draftCategory, color: catColor(draft.category), background: catColor(draft.category) + "22" }}>{draft.category}</div>
          <textarea style={S.editTitle} rows={2} value={draft.title} onChange={editField("title")} />
          <textarea style={S.editBody} rows={3} value={draft.summary} onChange={editField("summary")} />
          <div style={S.editArgLabel}><span style={{ color: DIR.right.color }}>✓ DESTEKLEYEN GÖRÜŞ</span></div>
          <textarea style={S.editArg} rows={3} value={draft.for.text} onChange={editField("for", true)} />
          <div style={S.editArgLabel}><span style={{ color: DIR.left.color }}>✗ KARŞI GÖRÜŞ</span></div>
          <textarea style={S.editArg} rows={3} value={draft.against.text} onChange={editField("against", true)} />
          <div style={S.editArgLabel}>↑ UZMAN — <span style={{ opacity: 0.6 }}>{draft.expert.author}</span></div>
          <textarea style={S.editArg} rows={3} value={draft.expert.text} onChange={editField("expert", true)} />
          <div style={S.editArgLabel}>📰 KAYNAK LİNKİ <span style={{ opacity: 0.6 }}>(isteğe bağlı)</span></div>
          <input style={S.editSource} type="url" placeholder="https://haberkaynagi.com/haber..." value={draft.source || ""} onChange={editField("source")} />
          <div style={S.row}>
            <button style={{ ...S.btn, ...S.btnReject }} onClick={() => setDraft(null)} disabled={busy}>✗ İptal</button>
            <button style={{ ...S.btn, ...S.btnGhost }} onClick={() => saveDraft("pending")} disabled={busy}>⏳ Kuyruğa At</button>
            <button style={{ ...S.btn, ...S.btnApprove }} onClick={() => saveDraft("live")} disabled={busy}>✓ Onayla &amp; Yayınla</button>
          </div>
        </div>
      )}

      {/* Onay kuyruğu */}
      {pending.length > 0 && (
        <div style={S.adminSection}>
          <label style={S.label}>⏳ Onay bekleyenler ({pending.length})</label>
          {pending.map(t => (
            <div key={t.id} style={S.queueItem}>
              <div style={{ ...S.approvedCat, color: catColor(t.category), background: catColor(t.category) + "22" }}>{t.category}</div>
              <div style={S.approvedTitle}>{t.title}</div>
              <div style={S.row}>
                <button style={{ ...S.btnSm, ...S.btnReject }} onClick={() => changeStatus(t.id, "rejected")} disabled={busy}>✗ Reddet</button>
                <button style={{ ...S.btnSm, ...S.btnApprove }} onClick={() => changeStatus(t.id, "live")} disabled={busy}>✓ Yayınla</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Yayında */}
      <div style={S.adminSection}>
        <label style={S.label}>✓ Yayında olanlar ({live.length})</label>
        {live.length === 0 && <p style={S.helperNote}>Henüz yayında konu yok.</p>}
        {live.map(t => (
          <div key={t.id} style={S.approvedItem}>
            <div style={{ flex: 1 }}>
              <div style={{ ...S.approvedCat, color: catColor(t.category), background: catColor(t.category) + "22" }}>{t.category}</div>
              <div style={S.approvedTitle}>{t.title}</div>
            </div>
            <button style={S.removeBtn} onClick={() => changeStatus(t.id, "rejected")} disabled={busy}>Kaldır</button>
          </div>
        ))}
      </div>
    </div>
  );
}
