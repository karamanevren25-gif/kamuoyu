import { useState } from "react";
import { dbInsert, dbUpdate, dbUpdateStatus, dbDelete, getToken } from "../lib/api.js";
import { CATEGORIES, catColor, sourceDomain, DIR } from "../lib/constants.js";
import { S } from "../styles.js";

const AUTO = "OTOMATİK";

/* ════════ ADMIN PANEL ════════ */
export default function AdminPanel({ allTopics, reload, conn }) {
  const [input, setInput] = useState("");
  const [category, setCategory] = useState(AUTO);
  const [draft, setDraft] = useState(null); // draft.id varsa mevcut konuyu düzenliyoruz
  const [generating, setGenerating] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [showRejected, setShowRejected] = useState(false);

  async function generateDraft() {
    if (!input.trim() || generating) return;
    setGenerating(true); setError(null); setDraft(null);
    try {
      const token = getToken();
      const response = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: JSON.stringify({ topic: input.trim() }),
      });
      const parsed = await response.json();
      if (!response.ok) {
        throw new Error(parsed.error || "Bilinmeyen hata");
      }
      setDraft({
        category: category !== AUTO ? category : (CATEGORIES.includes(parsed.category) ? parsed.category : "DİĞER"),
        title: parsed.title || "", summary: parsed.summary || "",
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
    if (!draft.title.trim()) { setError("Başlık boş olamaz"); return; }
    setBusy(true); setError(null);
    try {
      if (draft.id) await dbUpdate(draft.id, { ...draft, status });
      else await dbInsert({ ...draft, status });
      setDraft(null); setInput("");
      await reload();
    } catch (e) {
      setError("Veritabanına kaydedilemedi: " + e.message);
    } finally { setBusy(false); }
  }

  function editTopic(t) {
    setError(null);
    setDraft({
      id: t.id,
      originalStatus: t.status,
      category: t.category,
      title: t.title || "",
      summary: t.summary || "",
      for: { text: t.for.text },
      against: { text: t.against.text },
      expert: { author: t.expert.author, text: t.expert.text },
      source: t.source || "",
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function changeStatus(id, status) {
    setBusy(true);
    try { await dbUpdateStatus(id, status); await reload(); }
    catch (e) { setError("Güncellenemedi: " + e.message); }
    finally { setBusy(false); }
  }
  async function remove(t) {
    if (!window.confirm(`"${t.title}" kalıcı olarak silinsin mi? Bu konuya verilen oylar da etkilenebilir.`)) return;
    setBusy(true);
    try { await dbDelete(t.id); await reload(); }
    catch (e) { setError("Silinemedi: " + e.message); }
    finally { setBusy(false); }
  }

  const editField = (field, sub) => (e) =>
    setDraft(d => sub ? { ...d, [field]: { ...d[field], text: e.target.value } } : { ...d, [field]: e.target.value });
  const editExpertRole = (e) => setDraft(d => ({ ...d, expert: { ...d.expert, author: e.target.value } }));

  const pending = allTopics.filter(t => t.status === "pending");
  const live = allTopics.filter(t => t.status === "live");
  const rejected = allTopics.filter(t => t.status === "rejected");

  const sourceTag = (t) => t.source ? (
    <a href={t.source} target="_blank" rel="noreferrer" style={S.adminSource}>
      📰 {t.sourceName || sourceDomain(t.source)} ↗
    </a>
  ) : null;

  return (
    <div style={S.adminRoot}>
      {/* Bağlantı durumu */}
      <div style={{ ...S.connBar, borderColor: conn === "ok" ? "rgba(76,175,125,0.3)" : conn === "error" ? "rgba(224,90,90,0.3)" : "rgba(255,255,255,0.1)" }}>
        <span style={{ color: conn === "ok" ? "#7ADCA8" : conn === "error" ? "#F09797" : "#9CA3AF" }}>
          {conn === "ok" ? "● Veritabanı bağlı" : conn === "error" ? "● Veritabanına bağlanılamadı" : "● Bağlanıyor…"}
        </span>
      </div>

      {/* Üretim */}
      {!draft && (
        <div style={S.adminSection}>
          <label style={S.label}>Haber başlığı / kısa konu</label>
          <textarea style={S.textarea} rows={2} placeholder="örn: Hükümet KDV oranını %20'ye çıkarmayı planlıyor" value={input} onChange={e => setInput(e.target.value)} />
          <div style={S.row}>
            <select style={S.select} value={category} onChange={e => setCategory(e.target.value)} aria-label="Kategori">
              <option value={AUTO}>Kategori: AI seçsin</option>
              {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
            <button style={{ ...S.btn, ...S.btnPrimary, opacity: generating || !input.trim() ? 0.5 : 1 }} disabled={generating || !input.trim()} onClick={generateDraft}>
              {generating ? "Oluşturuluyor…" : "🤖 AI ile Taslak Oluştur"}
            </button>
          </div>
        </div>
      )}
      {error && <p style={S.errorText}>{error}</p>}

      {/* Taslak / düzenleme */}
      {draft && (
        <div style={S.draftWrap}>
          <div style={S.draftLabel}>{draft.id ? "KONUYU DÜZENLE" : "TASLAK — DÜZENLE VE KAYDET"}</div>
          <select style={{ ...S.select, color: catColor(draft.category), marginBottom: 10 }} value={draft.category} onChange={editField("category")} aria-label="Kategori">
            {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
          <textarea style={S.editTitle} rows={2} value={draft.title} onChange={editField("title")} aria-label="Başlık" />
          <div style={S.charCount}>{draft.title.length}/70</div>
          <textarea style={S.editBody} rows={3} value={draft.summary} onChange={editField("summary")} aria-label="Özet" />
          <div style={S.editArgLabel}><span style={{ color: DIR.right.color }}>✓ DESTEKLEYEN GÖRÜŞ</span></div>
          <textarea style={S.editArg} rows={3} value={draft.for.text} onChange={editField("for", true)} />
          <div style={S.editArgLabel}><span style={{ color: DIR.left.color }}>✗ KARŞI GÖRÜŞ</span></div>
          <textarea style={S.editArg} rows={3} value={draft.against.text} onChange={editField("against", true)} />
          <div style={S.editArgLabel}>↑ UZMAN ALANI</div>
          <input style={S.editSource} value={draft.expert.author} onChange={editExpertRole} />
          <div style={S.editArgLabel}>↑ UZMAN GÖRÜŞÜ</div>
          <textarea style={S.editArg} rows={3} value={draft.expert.text} onChange={editField("expert", true)} />
          <div style={S.editArgLabel}>📰 KAYNAK LİNKİ <span style={{ opacity: 0.6 }}>(isteğe bağlı)</span></div>
          <input style={S.editSource} type="url" placeholder="https://haberkaynagi.com/haber..." value={draft.source || ""} onChange={editField("source")} />
          <div style={S.row}>
            <button style={{ ...S.btn, ...S.btnReject }} onClick={() => setDraft(null)} disabled={busy}>✗ İptal</button>
            {draft.originalStatus !== "live" && (
              <button style={{ ...S.btn, ...S.btnGhost }} onClick={() => saveDraft("pending")} disabled={busy}>⏳ Kuyruğa Kaydet</button>
            )}
            <button style={{ ...S.btn, ...S.btnApprove }} onClick={() => saveDraft("live")} disabled={busy}>
              {draft.originalStatus === "live" ? "✓ Kaydet" : "✓ Onayla & Yayınla"}
            </button>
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
              {/* Yayınlamadan önce AI metnini görebilmek için özet ve argümanlar */}
              <details style={S.queueDetails}>
                <summary style={S.queueSummary}>Metni göster</summary>
                <p style={S.queueText}>{t.summary}</p>
                <p style={{ ...S.queueText, color: DIR.right.color }}>✓ {t.for.text}</p>
                <p style={{ ...S.queueText, color: DIR.left.color }}>✗ {t.against.text}</p>
                <p style={{ ...S.queueText, opacity: 0.8 }}>↑ {t.expert.author}: {t.expert.text}</p>
              </details>
              {sourceTag(t)}
              <div style={S.row}>
                <button style={{ ...S.btnSm, ...S.btnReject }} onClick={() => changeStatus(t.id, "rejected")} disabled={busy}>✗ Reddet</button>
                <button style={{ ...S.btnSm, ...S.btnGhost }} onClick={() => editTopic(t)} disabled={busy}>✎ Düzenle</button>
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
            <button style={S.smallBtn} onClick={() => editTopic(t)} disabled={busy}>Düzenle</button>
            <button style={S.removeBtn} onClick={() => changeStatus(t.id, "rejected")} disabled={busy}>Kaldır</button>
          </div>
        ))}
      </div>

      {/* Reddedilenler */}
      {rejected.length > 0 && (
        <div style={S.adminSection}>
          <button style={{ ...S.label, background: "none", border: "none", padding: 0, cursor: "pointer" }} onClick={() => setShowRejected(v => !v)}>
            ✗ Reddedilenler / kaldırılanlar ({rejected.length}) {showRejected ? "▲" : "▼"}
          </button>
          {showRejected && rejected.map(t => (
            <div key={t.id} style={S.approvedItem}>
              <div style={{ flex: 1, opacity: 0.7 }}>
                <div style={{ ...S.approvedCat, color: catColor(t.category), background: catColor(t.category) + "22" }}>{t.category}</div>
                <div style={S.approvedTitle}>{t.title}</div>
              </div>
              <button style={S.smallBtn} onClick={() => changeStatus(t.id, "pending")} disabled={busy}>Kuyruğa al</button>
              <button style={S.removeBtn} onClick={() => remove(t)} disabled={busy}>Sil</button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
