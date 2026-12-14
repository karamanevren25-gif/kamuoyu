import { useState } from "react";
import { dbInsert, dbUpdate, dbUpdateStatus, dbDelete, getToken, localize } from "../lib/api.js";
import { CATEGORIES, catColor, sourceDomain, DIR } from "../lib/constants.js";
import { LANGS, REGIONS, CONTENT_FIELDS } from "../../shared/config.js";
import { S } from "../styles.js";

// Yönetici paneli bilerek Türkçe: yalnızca yönetici kullanıyor.
const REGION_TR = { us: "ABD", ca: "Kanada", uk: "Birleşik Krallık", eu: "Avrupa Birliği" };
const CATEGORY_TR = { politics: "Siyaset", economy: "Ekonomi", law: "Hukuk", world: "Dünya", health: "Sağlık", education: "Eğitim", environment: "Çevre", tech: "Teknoloji", society: "Toplum", culture: "Kültür", sports: "Spor", other: "Diğer" };
const FIELD_TR = {
  title: "Başlık (soru)", summary: "Özet", forArgument: "✓ Lehte argüman", againstArgument: "✗ Aleyhte argüman",
  expertRole: "Uzman alanı", expertOpinion: "Uzman görüşü",
};
const AUTO = "auto";
const regionLabel = (code) => {
  const r = REGIONS.find(x => x.code === code);
  return r ? `${r.flag} ${REGION_TR[code]}` : `🏳 ${code || "bölgesiz"}`;
};
const emptyContent = () => Object.fromEntries(CONTENT_FIELDS.map(f => [f, ""]));

/* ════════ ADMIN PANEL ════════ */
export default function AdminPanel({ allTopics, reload, conn }) {
  const [input, setInput] = useState("");
  const [genRegion, setGenRegion] = useState(REGIONS[0].code);
  const [category, setCategory] = useState(AUTO);
  const [draft, setDraft] = useState(null); // { id?, originalStatus?, category, region, source, i18n: {en:{...}, ...} }
  const [draftLang, setDraftLang] = useState("en");
  const [generating, setGenerating] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [showRejected, setShowRejected] = useState(false);
  const [listRegion, setListRegion] = useState("all");

  async function generateDraft() {
    if (!input.trim() || generating) return;
    setGenerating(true); setError(null); setDraft(null);
    try {
      const token = getToken();
      const response = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: JSON.stringify({ topic: input.trim(), region: genRegion }),
      });
      const parsed = await response.json();
      if (!response.ok) throw new Error(parsed.error || "Bilinmeyen hata");
      setDraft({
        category: category !== AUTO ? category : (CATEGORIES.includes(parsed.category) ? parsed.category : "other"),
        region: genRegion,
        source: "",
        i18n: parsed.content,
      });
      setDraftLang("en");
    } catch (e) {
      setError("Taslak oluşturulamadı: " + e.message);
    } finally { setGenerating(false); }
  }

  async function saveDraft(status) {
    if (!draft || busy) return;
    const missing = LANGS.filter(l => !(draft.i18n[l.code] && draft.i18n[l.code].title.trim()));
    if (missing.length) { setError("Başlık boş olamaz: " + missing.map(l => l.code.toUpperCase()).join(", ")); return; }
    setBusy(true); setError(null);
    try {
      const card = { category: draft.category, region: draft.region, i18n: draft.i18n, source: draft.source, status };
      if (draft.id) await dbUpdate(draft.id, card);
      else await dbInsert(card);
      setDraft(null); setInput("");
      await reload();
    } catch (e) {
      setError("Veritabanına kaydedilemedi: " + e.message);
    } finally { setBusy(false); }
  }

  function editTopic(tp) {
    setError(null);
    // Eski (tek dilli) kayıtlarda i18n yok: eski metni İngilizce sekmesine koy, diğer diller boş başlar
    const i18n = {};
    for (const l of LANGS) {
      i18n[l.code] = { ...emptyContent(), ...((tp.i18n && tp.i18n[l.code]) || (l.code === "en" && !tp.i18n ? tp.legacy : {})) };
    }
    setDraft({
      id: tp.id, originalStatus: tp.status,
      category: tp.category, region: tp.region || REGIONS[0].code,
      source: tp.source || "", i18n,
    });
    setDraftLang("en");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function changeStatus(id, status) {
    setBusy(true);
    try { await dbUpdateStatus(id, status); await reload(); }
    catch (e) { setError("Güncellenemedi: " + e.message); }
    finally { setBusy(false); }
  }
  async function remove(tp) {
    if (!window.confirm(`"${localize(tp, "en").title}" kalıcı olarak silinsin mi? Bu konuya verilen oylar da etkilenebilir.`)) return;
    setBusy(true);
    try { await dbDelete(tp.id); await reload(); }
    catch (e) { setError("Silinemedi: " + e.message); }
    finally { setBusy(false); }
  }

  const setField = (field) => (e) => setDraft(d => ({ ...d, [field]: e.target.value }));
  const setContent = (field) => (e) => {
    const v = e.target.value;
    setDraft(d => ({ ...d, i18n: { ...d.i18n, [draftLang]: { ...d.i18n[draftLang], [field]: v } } }));
  };

  const inList = (tp) => listRegion === "all" || (tp.region || "none") === listRegion;
  const pending = allTopics.filter(tp => tp.status === "pending" && inList(tp));
  const live = allTopics.filter(tp => tp.status === "live" && inList(tp));
  const rejected = allTopics.filter(tp => tp.status === "rejected" && inList(tp));
  const regionsInData = Array.from(new Set(allTopics.map(tp => tp.region || "none")));

  const en = (tp) => localize(tp, "en");
  const catTag = (c) => (
    <div style={{ ...S.approvedCat, color: catColor(c), background: catColor(c) + "22" }}>{(CATEGORY_TR[c] || c).toUpperCase()}</div>
  );
  const metaRow = (tp) => (
    <div style={S.adminMeta}>
      {catTag(tp.category)}
      <span style={S.adminRegion}>{regionLabel(tp.region)}</span>
      {!tp.i18n && <span style={{ ...S.adminRegion, color: "#E0A85A" }}>tek dilli (eski)</span>}
    </div>
  );
  const sourceTag = (tp) => tp.source ? (
    <a href={tp.source} target="_blank" rel="noreferrer" style={S.adminSource}>
      📰 {tp.sourceName || sourceDomain(tp.source)} ↗
    </a>
  ) : null;

  const dc = draft ? (draft.i18n[draftLang] || emptyContent()) : null;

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
          <label style={S.label}>Haber başlığı / kısa konu (herhangi bir dilde)</label>
          <textarea style={S.textarea} rows={2} placeholder="e.g. Senate passes bill to ban TikTok nationwide" value={input} onChange={e => setInput(e.target.value)} />
          <div style={S.row}>
            <select style={S.select} value={genRegion} onChange={e => setGenRegion(e.target.value)} aria-label="Bölge">
              {REGIONS.map(r => <option key={r.code} value={r.code}>{regionLabel(r.code)}</option>)}
            </select>
            <select style={S.select} value={category} onChange={e => setCategory(e.target.value)} aria-label="Kategori">
              <option value={AUTO}>Kategori: AI seçsin</option>
              {CATEGORIES.map(c => <option key={c} value={c}>{CATEGORY_TR[c]}</option>)}
            </select>
          </div>
          <button style={{ ...S.btn, ...S.btnPrimary, width: "100%", marginTop: 8, opacity: generating || !input.trim() ? 0.5 : 1 }} disabled={generating || !input.trim()} onClick={generateDraft}>
            {generating ? "Oluşturuluyor… (4 dil, ~20 sn)" : "🤖 AI ile Taslak Oluştur"}
          </button>
        </div>
      )}
      {error && <p style={S.errorText}>{error}</p>}

      {/* Taslak / düzenleme */}
      {draft && (
        <div style={S.draftWrap}>
          <div style={S.draftLabel}>{draft.id ? "KONUYU DÜZENLE" : "TASLAK — DÜZENLE VE KAYDET"}</div>
          <div style={S.row}>
            <select style={S.select} value={draft.region} onChange={setField("region")} aria-label="Bölge">
              {REGIONS.map(r => <option key={r.code} value={r.code}>{regionLabel(r.code)}</option>)}
            </select>
            <select style={{ ...S.select, color: catColor(draft.category) }} value={draft.category} onChange={setField("category")} aria-label="Kategori">
              {CATEGORIES.map(c => <option key={c} value={c}>{CATEGORY_TR[c]}</option>)}
            </select>
          </div>

          {/* Dil sekmeleri */}
          <div style={S.langTabs} role="tablist">
            {LANGS.map(l => {
              const filled = draft.i18n[l.code] && draft.i18n[l.code].title.trim();
              return (
                <button key={l.code} role="tab" aria-selected={draftLang === l.code} onClick={() => setDraftLang(l.code)}
                  style={{ ...S.langTab, ...(draftLang === l.code ? S.langTabOn : {}), ...(filled ? {} : { color: "#E0A85A" }) }}>
                  {l.code.toUpperCase()}{!filled && " •"}
                </button>
              );
            })}
          </div>

          {CONTENT_FIELDS.map(f => (
            <div key={f}>
              <div style={S.editArgLabel}>
                <span style={{ color: f === "forArgument" ? DIR.right.color : f === "againstArgument" ? DIR.left.color : undefined }}>{FIELD_TR[f]}</span>
                {f === "title" && <span style={{ float: "right", opacity: 0.6 }}>{dc.title.length}/80</span>}
              </div>
              {f === "expertRole"
                ? <input style={S.editSource} value={dc[f]} onChange={setContent(f)} />
                : <textarea style={f === "title" ? S.editTitle : S.editArg} rows={f === "title" ? 2 : 3} value={dc[f]} onChange={setContent(f)} />}
            </div>
          ))}

          <div style={S.editArgLabel}>📰 KAYNAK LİNKİ <span style={{ opacity: 0.6 }}>(isteğe bağlı)</span></div>
          <input style={S.editSource} type="url" placeholder="https://..." value={draft.source || ""} onChange={setField("source")} />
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

      {/* Bölge filtresi */}
      <div style={{ ...S.filterBar, padding: "0 0 10px" }}>
        {["all", ...REGIONS.map(r => r.code), ...regionsInData.filter(c => c !== "all" && !REGIONS.some(r => r.code === c))].map(c => (
          <button key={c} onClick={() => setListRegion(c)}
            style={{ ...S.chip, ...(listRegion === c ? S.chipAllActive : S.chipInactive) }}>
            {c === "all" ? "Tüm bölgeler" : regionLabel(c)}
          </button>
        ))}
      </div>

      {/* Onay kuyruğu */}
      {pending.length > 0 && (
        <div style={S.adminSection}>
          <label style={S.label}>⏳ Onay bekleyenler ({pending.length})</label>
          {pending.map(tp => {
            const c = en(tp);
            return (
              <div key={tp.id} style={S.queueItem}>
                {metaRow(tp)}
                <div style={S.approvedTitle}>{c.title}</div>
                {/* Yayınlamadan önce AI metnini görebilmek için özet ve argümanlar (İngilizce) */}
                <details style={S.queueDetails}>
                  <summary style={S.queueSummary}>Metni göster (EN)</summary>
                  <p style={S.queueText}>{c.summary}</p>
                  <p style={{ ...S.queueText, color: DIR.right.color }}>✓ {c.for.text}</p>
                  <p style={{ ...S.queueText, color: DIR.left.color }}>✗ {c.against.text}</p>
                  <p style={{ ...S.queueText, opacity: 0.8 }}>{c.expert.author}: {c.expert.text}</p>
                </details>
                {sourceTag(tp)}
                <div style={S.row}>
                  <button style={{ ...S.btnSm, ...S.btnReject }} onClick={() => changeStatus(tp.id, "rejected")} disabled={busy}>✗ Reddet</button>
                  <button style={{ ...S.btnSm, ...S.btnGhost }} onClick={() => editTopic(tp)} disabled={busy}>✎ Düzenle</button>
                  <button style={{ ...S.btnSm, ...S.btnApprove }} onClick={() => changeStatus(tp.id, "live")} disabled={busy || !tp.region || !tp.i18n}
                    title={!tp.i18n ? "Eski tek dilli kayıt: önce düzenleyip diğer dilleri doldurun" : undefined}>✓ Yayınla</button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Yayında */}
      <div style={S.adminSection}>
        <label style={S.label}>✓ Yayında olanlar ({live.length})</label>
        {live.length === 0 && <p style={S.helperNote}>Bu bölgede yayında konu yok.</p>}
        {live.map(tp => (
          <div key={tp.id} style={S.approvedItem}>
            <div style={{ flex: 1 }}>
              {metaRow(tp)}
              <div style={S.approvedTitle}>{en(tp).title}</div>
            </div>
            <button style={S.smallBtn} onClick={() => editTopic(tp)} disabled={busy}>Düzenle</button>
            <button style={S.removeBtn} onClick={() => changeStatus(tp.id, "rejected")} disabled={busy}>Kaldır</button>
          </div>
        ))}
      </div>

      {/* Reddedilenler */}
      {rejected.length > 0 && (
        <div style={S.adminSection}>
          <button style={{ ...S.label, background: "none", border: "none", padding: 0, cursor: "pointer" }} onClick={() => setShowRejected(v => !v)}>
            ✗ Reddedilenler / kaldırılanlar ({rejected.length}) {showRejected ? "▲" : "▼"}
          </button>
          {showRejected && rejected.map(tp => (
            <div key={tp.id} style={S.approvedItem}>
              <div style={{ flex: 1, opacity: 0.7 }}>
                {metaRow(tp)}
                <div style={S.approvedTitle}>{en(tp).title}</div>
              </div>
              <button style={S.smallBtn} onClick={() => changeStatus(tp.id, "pending")} disabled={busy}>Kuyruğa al</button>
              <button style={S.removeBtn} onClick={() => remove(tp)} disabled={busy}>Sil</button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
