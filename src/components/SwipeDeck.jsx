import { useState, useEffect, useRef } from "react";
import { castVote, getVotedTopics, getMyVotes, getVoterId, DIR_TO_VOTE } from "../lib/api.js";
import { CATEGORIES, catColor, sourceDomain, DIR, THRESHOLD } from "../lib/constants.js";
import { S } from "../styles.js";

/* ════════ SWIPE DECK ════════ */
export default function SwipeDeck({ topics, loading, error, onRetry, focusId }) {
  const [idx, setIdx] = useState(0);
  const [drag, setDrag] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const [swipeDir, setSwipeDir] = useState(null);
  const [history, setHistory] = useState([]);
  const [notice, setNotice] = useState(null); // kısa uyarı (ör. hız sınırı)
  const [expertOpen, setExpertOpen] = useState(false);
  const [panelOpen, setPanelOpen] = useState(null);
  const [voted, setVoted] = useState(null); // { dir, counts } — oy sonrası sonuç ekranı
  const [shareMsg, setShareMsg] = useState(null);
  const [filter, setFilter] = useState([]); // seçili kategoriler; boşsa hepsi
  const [votedIds, setVotedIds] = useState(() => new Set()); // bu cihazın daha önce oyladığı konular
  const [showHistory, setShowHistory] = useState(false);
  const [myVotes, setMyVotes] = useState(null); // null = yüklenmedi
  const [showHint, setShowHint] = useState(() => {
    try { return !localStorage.getItem("reyy_hint_seen"); } catch (e) { return false; }
  });
  const dismissHint = () => {
    setShowHint(false);
    try { localStorage.setItem("reyy_hint_seen", "1"); } catch (e) {}
  };
  const flying = useRef(false);
  const start = useRef({ x: 0, y: 0 });
  const voterId = useRef(getVoterId());

  // Açılışta: bu ziyaretçinin daha önce oyladığı konuları öğren (oylananlar tekrar gösterilmez)
  useEffect(() => {
    getVotedTopics(voterId.current)
      .then((ids) => setVotedIds(new Set(ids)))
      .catch(() => {});
  }, []);

  // Filtreye göre gösterilecek konular (daha önce oylananlar hariç)
  const baseDeck = (filter.length ? topics.filter(t => filter.includes(t.category)) : topics).filter(t => !votedIds.has(t.id));
  // Paylaşılan linkle gelindiyse (reyyapp.com/k/<id>) o konu en başta gösterilir
  const focusIdx = focusId ? baseDeck.findIndex(t => String(t.id) === String(focusId)) : -1;
  const deck = focusIdx > 0 ? [baseDeck[focusIdx], ...baseDeck.filter((_, i) => i !== focusIdx)] : baseDeck;
  // Filtre çubuğunda gösterilecek mevcut kategoriler (yayındaki konulardan, sabit sıra)
  const availableCats = CATEGORIES.filter(c => topics.some(t => t.category === c));
  const toggleCat = (c) => setFilter(f => (f.includes(c) ? f.filter(x => x !== c) : [...f, c]));

  useEffect(() => { setIdx(0); setVoted(null); }, [topics, filter.join(",")]);

  const topic = deck[idx];
  const getDir = (x, y) => {
    if (y > 50 && Math.abs(x) < y * 0.9) return "down";
    if (Math.abs(x) > 35) return x > 0 ? "right" : "left";
    return null;
  };
  const onStart = (cx, cy) => { if (flying.current || voted) return; start.current = { x: cx, y: cy }; setDragging(true); setDrag({ x: 0, y: 0 }); setPanelOpen(null); setExpertOpen(false); };
  const onMove = (cx, cy) => { if (!dragging || flying.current) return; const x = cx - start.current.x, y = cy - start.current.y; setDrag({ x, y }); setSwipeDir(getDir(x, y)); };
  const onEnd = () => {
    if (!dragging) return;
    setDragging(false);
    const dir = getDir(drag.x, drag.y);
    const over = dir === "down" ? drag.y > THRESHOLD : Math.abs(drag.x) > THRESHOLD;
    if (dir && over) commit(dir); else { setDrag({ x: 0, y: 0 }); setSwipeDir(null); }
  };
  const commit = (dir) => {
    flying.current = true;
    setDrag({ x: dir === "right" ? 500 : dir === "left" ? -500 : 0, y: dir === "down" ? 500 : 0 });
    castVote(topic.id, voterId.current, DIR_TO_VOTE[dir])
      .then((counts) => {
        setTimeout(() => { flying.current = false; setVoted({ dir, counts }); setDrag({ x: 0, y: 0 }); setSwipeDir(null); }, 380);
      })
      .catch((err) => {
        if (err && err.code === "rate_limited") {
          // Oy kaydedilmedi: kartı geri getir ve kullanıcıyı uyar
          setTimeout(() => { flying.current = false; setDrag({ x: 0, y: 0 }); setSwipeDir(null); }, 380);
          showNotice("Çok hızlı oy veriyorsun. Biraz bekleyip tekrar dene.");
          return;
        }
        setTimeout(() => { flying.current = false; setVoted({ dir, counts: null }); setDrag({ x: 0, y: 0 }); setSwipeDir(null); }, 380);
      });
  };
  const showNotice = (msg) => { setNotice(msg); setTimeout(() => setNotice(null), 3500); };
  const proceed = () => {
    setHistory(h => [...h, { title: topic.title, dir: voted.dir }]);
    setVoted(null);
    // Bu konuyu kalıcı olarak "oylandı" işaretle — desteden düşer, tekrar gösterilmez
    const newLen = deck.length - 1; // bu konu çıkınca kalan sayı
    setVotedIds(s => { const n = new Set(s); n.add(topic.id); return n; });
    if (newLen <= 0) return; // deste boşalınca özet ekranı otomatik gösterilir
    // Konu desteden çıktığı için sıradaki konu aynı indekse kayar; sadece taşmayı önle
    if (idx >= newLen) setIdx(0);
  };

  // Klavye: ← karşıyım, → destekle, ↓ fikrim yok; oy sonrası Enter/Boşluk ile devam
  useEffect(() => {
    const onKey = (e) => {
      if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
      if (showHistory || showHint || !topic) return;
      if (voted) {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); proceed(); }
        return;
      }
      if (flying.current) return;
      const dir = { ArrowRight: "right", ArrowLeft: "left", ArrowDown: "down" }[e.key];
      if (dir) { e.preventDefault(); commit(dir); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  async function shareTopic() {
    const url = `https://reyyapp.com/k/${topic.id}`;
    const counts = voted && voted.counts;
    let text;
    if (counts) {
      const tot = counts.for + counts.against + counts.neutral;
      const pf = tot ? Math.round((counts.for / tot) * 100) : 0;
      const pa = tot ? Math.round((counts.against / tot) * 100) : 0;
      text = `${topic.title}\n\n%${pf} destekliyor, %${pa} karşı çıkıyor. Sen ne dersin? Reyy'de oyla 👇`;
    } else {
      text = `${topic.title}\n\nSen ne düşünüyorsun? Reyy'de oyla 👇`;
    }
    try {
      if (navigator.share) {
        await navigator.share({ title: "Reyy", text, url });
      } else {
        await navigator.clipboard.writeText(`${text} ${url}`);
        setShareMsg("Bağlantı kopyalandı ✓");
        setTimeout(() => setShareMsg(null), 2000);
      }
    } catch (e) { /* kullanıcı vazgeçti veya desteklenmiyor */ }
  }

  // Filtre çubuğu (birden fazla kategori varsa göster)
  const onWheelScroll = (e) => {
    // Webde fare tekerleğini yatay kaydırmaya çevir
    if (e.deltaY !== 0) {
      e.currentTarget.scrollLeft += e.deltaY;
    }
  };
  const filterBar = availableCats.length > 1 ? (
    <div style={S.filterBar} onWheel={onWheelScroll}>
      <button style={{ ...S.chip, ...(filter.length === 0 ? S.chipAllActive : S.chipInactive) }} onClick={() => setFilter([])}>Tümü</button>
      {availableCats.map((c) => {
        const on = filter.includes(c);
        return (
          <button key={c} onClick={() => toggleCat(c)}
            style={{ ...S.chip, color: on ? "#0A0F1A" : catColor(c), background: on ? catColor(c) : catColor(c) + "1A", borderColor: catColor(c) + "55", fontWeight: on ? 800 : 700 }}>
            {c}
          </button>
        );
      })}
    </div>
  ) : null;

  if (loading && !topics.length) return <div style={S.loading}>Konular yükleniyor…</div>;

  const sourceLabel = (t) => t.sourceName || sourceDomain(t.source);
  const votedThisSession = history.length;
  const progressBlock = (
    <>
      <div style={S.bar}><div style={{ ...S.fill, width: `${(votedThisSession / Math.max(votedThisSession + deck.length, 1)) * 100}%` }} /></div>
      <div style={S.counter}>
        {votedThisSession > 0 ? `${votedThisSession} oy verdin · ` : ""}{deck.length} konu kaldı
      </div>
    </>
  );
  const noticeEl = notice ? <div style={S.notice} role="status">{notice}</div> : null;

  /* ── OY GEÇMİŞİM ── */
  const openHistory = () => {
    setShowHistory(true);
    if (myVotes === null) {
      getMyVotes(voterId.current).then(setMyVotes).catch(() => setMyVotes([]));
    } else {
      // her açılışta tazele (yeni oylar eklenmiş olabilir)
      getMyVotes(voterId.current).then(setMyVotes).catch(() => {});
    }
  };
  const histBtn = (
    <button style={S.histLink} onClick={openHistory}>🗳 Oy Geçmişim</button>
  );

  if (showHistory) {
    const DIRV = { for: DIR.right, against: DIR.left, neutral: DIR.down };
    return (
      <div style={S.deckRoot}>
        <div style={S.histWrap}>
          <h2 style={S.histTitle}>🗳 Oy Geçmişim</h2>
          {myVotes === null && <div style={S.loading}>Yükleniyor…</div>}
          {Array.isArray(myVotes) && myVotes.length === 0 && (
            <p style={{ color: "#9CA3AF", fontSize: 14, textAlign: "center", lineHeight: 1.6 }}>Henüz oy vermedin.<br />Bir konuyu kaydırarak başla!</p>
          )}
          {Array.isArray(myVotes) && myVotes.map((v) => {
            const my = DIRV[v.direction] || DIR.down;
            const tot = (Number(v.for_count) || 0) + (Number(v.against_count) || 0) + (Number(v.neutral_count) || 0);
            const pct = (n) => (tot ? Math.round(((Number(n) || 0) / tot) * 100) : 0);
            return (
              <div key={v.topic_id} style={S.histCard}>
                <div style={{ ...S.approvedCat, color: catColor(v.category), background: catColor(v.category) + "22" }}>{v.category}</div>
                <div style={S.histCardTitle}>{v.title}</div>
                <div style={S.histRow}>
                  <span style={{ color: my.color, fontWeight: 800 }}>{my.sign} Senin oyun: {my.label}</span>
                </div>
                <div style={S.histPcts}>
                  <span style={{ color: DIR.right.color, fontWeight: v.direction === "for" ? 800 : 600 }}>✓ %{pct(v.for_count)}</span>
                  <span style={{ color: DIR.left.color, fontWeight: v.direction === "against" ? 800 : 600 }}>✗ %{pct(v.against_count)}</span>
                  <span style={{ color: DIR.down.color, fontWeight: v.direction === "neutral" ? 800 : 600 }}>— %{pct(v.neutral_count)}</span>
                  <span style={{ color: "#4B5563", marginLeft: "auto" }}>{tot} oy</span>
                </div>
              </div>
            );
          })}
          <button style={{ ...S.resetBtn, marginTop: 16 }} onClick={() => setShowHistory(false)}>← Konulara Dön</button>
        </div>
      </div>
    );
  }
  if (!topics.length) return (
    <div style={S.emptyState}>
      <div style={{ fontSize: 40, marginBottom: 12 }}>{error ? "📡" : "📭"}</div>
      <p style={{ color: "#9CA3AF", fontSize: 14, textAlign: "center", lineHeight: 1.6 }}>
        {error
          ? <>Şu an konulara ulaşılamıyor.<br />İnternet bağlantını kontrol edip tekrar dene.</>
          : <>Henüz yayında konu yok.<br />Yakında yeni konular eklenecek.</>}
      </p>
      {error && onRetry && (
        <button style={{ ...S.resetBtn, width: "auto", padding: "11px 28px" }} onClick={onRetry}>Yenile</button>
      )}
      <div style={S.footerLinks}>
        <a href="/hakkinda.html" target="_blank" rel="noreferrer" style={S.footerLink}>Hakkında</a>
        <span style={{ opacity: 0.3 }}>·</span>
        <a href="/gizlilik.html" target="_blank" rel="noreferrer" style={S.footerLink}>Gizlilik</a>
      </div>
    </div>
  );

  // Deste boş: ya tüm konular oylandı ya da filtre daralttı
  if (!deck.length) {
    const filteredAll = filter.length ? topics.filter(t => filter.includes(t.category)) : topics;
    const allVoted = filteredAll.length > 0 && filteredAll.every(t => votedIds.has(t.id));
    if (allVoted && history.length > 0) {
      const c = { right: 0, left: 0, down: 0 };
      history.forEach(h => c[h.dir]++);
      return (
        <div style={S.resultWrap}>
          <div style={S.resultEmoji}>📊</div>
          <h2 style={S.resultHeading}>Oylamalar Tamamlandı</h2>
          {["right", "left", "down"].map(d => (
            <div key={d} style={S.resultRow}>
              <span style={{ color: DIR[d].color }}>{DIR[d].sign} {DIR[d].label}</span>
              <strong style={{ color: "#F9FAFB", fontSize: 18 }}>{c[d]}</strong>
            </div>
          ))}
          <p style={{ color: "#6B7280", fontSize: 12.5, textAlign: "center", lineHeight: 1.6, marginTop: 18 }}>
            Yeni konular eklendikçe burada olacak. 👋
          </p>
          {filter.length > 0 && <button style={S.histLink} onClick={() => setFilter([])}>Diğer kategorilere bak</button>}
          {histBtn}
          <div style={S.footerLinks}>
            <a href="/hakkinda.html" target="_blank" rel="noreferrer" style={S.footerLink}>Hakkında</a>
            <span style={{ opacity: 0.3 }}>·</span>
            <a href="/gizlilik.html" target="_blank" rel="noreferrer" style={S.footerLink}>Gizlilik</a>
          </div>
        </div>
      );
    }
    return (
      <div style={S.deckRoot}>
        {filterBar}
        <div style={S.emptyState}>
          <div style={{ fontSize: 36, marginBottom: 12 }}>{allVoted ? "🎉" : "🔍"}</div>
          <p style={{ color: "#9CA3AF", fontSize: 14, textAlign: "center", lineHeight: 1.6 }}>
            {allVoted
              ? <>Şimdilik hepsi bu kadar — tüm konuları oyladın!<br />Yeni konular eklendikçe burada olacak.</>
              : <>Bu filtreye uygun konu yok.<br />Başka bir kategori seç veya "Tümü"ne dön.</>}
          </p>
          {allVoted && histBtn}
          <div style={S.footerLinks}>
            <a href="/hakkinda.html" target="_blank" rel="noreferrer" style={S.footerLink}>Hakkında</a>
            <span style={{ opacity: 0.3 }}>·</span>
            <a href="/gizlilik.html" target="_blank" rel="noreferrer" style={S.footerLink}>Gizlilik</a>
          </div>
        </div>
      </div>
    );
  }

  /* ── OY SONRASI SONUÇ EKRANI ── */
  if (voted) {
    const counts = voted.counts;
    const total = counts ? counts.for + counts.against + counts.neutral : 0;
    const pct = (n) => (total ? Math.round((n / total) * 100) : 0);
    const rows = [
      { key: "for", dir: "right", value: counts ? counts.for : 0 },
      { key: "against", dir: "left", value: counts ? counts.against : 0 },
      { key: "neutral", dir: "down", value: counts ? counts.neutral : 0 },
    ];
    const myVote = DIR_TO_VOTE[voted.dir];
    return (
      <div style={S.deckRoot}>
        {filterBar}
        <div style={S.expertBar}>
          <div style={S.expertLabel}><span style={S.expertIcon}>↑</span> UZMAN GÖRÜŞÜ · <span style={S.expertAuthor}>{topic.expert.author}</span></div>
        </div>
        <div style={S.arena}>
          <div style={{ ...S.card, cursor: "default" }}>
            <div style={{ ...S.categoryTag, color: catColor(topic.category), background: catColor(topic.category) + "22" }}>{topic.category}</div>
            <h1 style={{ ...S.cardTitle, marginBottom: 18 }}>{topic.title}</h1>
            <div style={S.voteResultLabel}>{counts ? "Sonuçlar" : "Senin oyun kaydedildi"}</div>
            {rows.map((r) => {
              const isMine = r.key === myVote;
              const p = pct(r.value);
              return (
                <div key={r.key} style={{ marginBottom: 12 }}>
                  <div style={S.voteRowTop}>
                    <span style={{ color: DIR[r.dir].color, fontWeight: isMine ? 800 : 600 }}>
                      {DIR[r.dir].sign} {DIR[r.dir].label} {isMine && <span style={S.youTag}>· SEN</span>}
                    </span>
                    <span style={{ color: "#F9FAFB", fontWeight: 700 }}>{counts ? `%${p}` : (isMine ? "✓" : "—")}</span>
                  </div>
                  <div style={S.voteBarBg}>
                    <div style={{ ...S.voteBarFill, width: counts ? `${p}%` : (isMine ? "100%" : "0%"), background: DIR[r.dir].color, opacity: isMine ? 1 : 0.55 }} />
                  </div>
                </div>
              );
            })}
            <div style={S.voteTotal}>{counts ? `${total} kişi oyladı` : "Sonuç şu an gösterilemiyor"}</div>
            {counts && <div style={S.disclaimer}>Sonuçlar Reyy kullanıcılarının oylarıdır; temsili bir kamuoyu araştırması değildir.</div>}
            {topic.source && (
              <a href={topic.source} target="_blank" rel="noreferrer" style={{ ...S.sourceLink, display: "block", textAlign: "center", marginTop: 12, marginBottom: 0 }}>
                📰 Kaynak: {sourceLabel(topic)} ↗
              </a>
            )}
            <div style={S.voteActions}>
              <button style={S.shareBtn} onClick={shareTopic}>↗ Paylaş</button>
              <button style={S.continueBtnFlex} onClick={proceed} autoFocus>Devam →</button>
            </div>
            {shareMsg && <div style={S.shareMsg}>{shareMsg}</div>}
          </div>
        </div>
        <div style={S.footer}>
          {progressBlock}
          {histBtn}
          <div style={S.footerLinks}>
            <a href="/hakkinda.html" target="_blank" rel="noreferrer" style={S.footerLink}>Hakkında</a>
            <span style={{ opacity: 0.3 }}>·</span>
            <a href="/gizlilik.html" target="_blank" rel="noreferrer" style={S.footerLink}>Gizlilik</a>
          </div>
        </div>
      </div>
    );
  }

  const rotation = drag.x / 22;
  const dOpacity = Math.min(Math.abs(drag.x) / THRESHOLD, 1);
  const activeColor = swipeDir ? DIR[swipeDir].color : null;

  return (
    <div style={S.deckRoot}
      onMouseMove={e => onMove(e.clientX, e.clientY)} onMouseUp={onEnd} onMouseLeave={onEnd}
      onTouchMove={e => onMove(e.touches[0].clientX, e.touches[0].clientY)} onTouchEnd={onEnd} onTouchCancel={onEnd}>
      {activeColor && <div style={{ ...S.glow, background: `radial-gradient(ellipse at ${swipeDir === "right" ? "80%" : swipeDir === "left" ? "20%" : "50%"} 50%, ${activeColor}22 0%, transparent 65%)` }} />}
      {showHint && (
        <div style={S.hintOverlay}>
          <div style={S.hintBox}>
            <div style={S.hintTitle}>🗳 Nasıl çalışır?</div>
            <div style={{ ...S.hintRow, color: DIR.right.color }}>Sağa kaydır → <strong>Destekle</strong></div>
            <div style={{ ...S.hintRow, color: DIR.left.color }}>Sola kaydır → <strong>Karşıyım</strong></div>
            <div style={{ ...S.hintRow, color: "#9CA3AF" }}>Aşağı kaydır → <strong>Fikrim yok</strong></div>
            <p style={S.hintNote}>Kaydırmak yerine alttaki düğmeleri (veya klavyede ← ↓ → tuşlarını) da kullanabilirsin. Kartın altındaki kutularda iki tarafın gerekçesini bulabilirsin.</p>
            <button style={S.hintBtn} onClick={dismissHint}>Anladım, başla →</button>
          </div>
        </div>
      )}
      {filterBar}
      <div style={S.expertBar} onClick={() => setExpertOpen(o => !o)}>
        <div style={S.expertLabel}>
          <span style={S.expertIcon}>↑</span>
          UZMAN GÖRÜŞÜ · <span style={S.expertAuthor}>{topic.expert.author}</span>
          <span style={{ marginLeft: "auto", opacity: 0.5 }}>{expertOpen ? "▲" : "▼"}</span>
        </div>
        {expertOpen && <p style={S.expertBody}>{topic.expert.text}</p>}
      </div>
      <div style={S.arena}>
        <div style={S.cardGroup}>
          <div style={{
            ...S.card,
            transform: `translateX(${drag.x}px) translateY(${Math.max(drag.y * 0.35, 0)}px) rotate(${rotation}deg)`,
            transition: dragging || flying.current ? (flying.current ? "transform 0.38s cubic-bezier(0.4,0,1,1)" : "box-shadow 0.1s") : "transform 0.35s cubic-bezier(0.175,0.885,0.32,1.275)",
            boxShadow: activeColor ? `0 24px 72px ${activeColor}55` : "0 20px 60px rgba(0,0,0,0.55)",
            borderColor: activeColor ? `${activeColor}50` : "rgba(255,255,255,0.07)",
            cursor: dragging ? "grabbing" : "grab",
            touchAction: "none", // kaydırırken sayfa kaymasın
          }}
            onMouseDown={e => onStart(e.clientX, e.clientY)} onTouchStart={e => onStart(e.touches[0].clientX, e.touches[0].clientY)}>
            {swipeDir === "right" && dOpacity > 0.1 && <div style={{ ...S.badge, color: DIR.right.color, borderColor: DIR.right.color, left: 18, top: 18, opacity: dOpacity }}>✓ DESTEKLE</div>}
            {swipeDir === "left" && dOpacity > 0.1 && <div style={{ ...S.badge, color: DIR.left.color, borderColor: DIR.left.color, right: 18, top: 18, left: "auto", opacity: dOpacity }}>✗ KARŞIYIM</div>}
            {swipeDir === "down" && drag.y > 30 && <div style={{ ...S.badge, color: DIR.down.color, borderColor: DIR.down.color, top: "50%", left: "50%", transform: "translate(-50%,-50%)", opacity: Math.min(drag.y / THRESHOLD, 1) }}>— FİKRİM YOK</div>}
            <div style={{ ...S.categoryTag, color: catColor(topic.category), background: catColor(topic.category) + "22" }}>{topic.category}</div>
            <h1 style={S.cardTitle}>{topic.title}</h1>
            <p style={S.cardBody}>{topic.summary}</p>
            {topic.source && (
              <a href={topic.source} target="_blank" rel="noreferrer" style={S.sourceLink}
                onMouseDown={e => e.stopPropagation()}
                onTouchStart={e => e.stopPropagation()}
                onClick={e => e.stopPropagation()}>
                📰 Kaynak: {sourceLabel(topic)} ↗
              </a>
            )}
            <div style={S.hints}>
              <span style={{ color: DIR.left.color }}>← Karşıyım</span>
              <span style={{ color: DIR.down.color }}>↓ Fikrim yok</span>
              <span style={{ color: DIR.right.color }}>Destekle →</span>
            </div>
          </div>

          {/* İki görüş — okunabilir kutular */}
          <div style={S.viewsRow}>
            <div style={{ ...S.viewBox, borderColor: `${DIR.left.color}33` }}>
              <div style={{ ...S.viewTag, color: DIR.left.color }}>✗ KARŞIYIM</div>
              <p style={S.viewText}>{topic.against.text}</p>
            </div>
            <div style={{ ...S.viewBox, borderColor: `${DIR.right.color}33` }}>
              <div style={{ ...S.viewTag, color: DIR.right.color }}>✓ DESTEKLE</div>
              <p style={S.viewText}>{topic.for.text}</p>
            </div>
          </div>

          {/* Kaydıramayanlar (masaüstü, erişilebilirlik) için oy düğmeleri */}
          <div style={S.voteBtnRow}>
            {[["left", "Karşıyım"], ["down", "Fikrim yok"], ["right", "Destekle"]].map(([d, label]) => (
              <button key={d} aria-label={label} onClick={() => !flying.current && commit(d)}
                style={{ ...S.voteBtn, color: DIR[d].color, borderColor: DIR[d].color + "55", background: DIR[d].color + "14" }}>
                <span style={{ fontSize: 16 }}>{DIR[d].sign}</span> {label}
              </button>
            ))}
          </div>
        </div>
      </div>
      {noticeEl}
      <div style={S.footer}>
        {progressBlock}
        {histBtn}
        <div style={S.footerLinks}>
          <a href="/hakkinda.html" target="_blank" rel="noreferrer" style={S.footerLink}>Hakkında</a>
          <span style={{ opacity: 0.3 }}>·</span>
          <a href="/gizlilik.html" target="_blank" rel="noreferrer" style={S.footerLink}>Gizlilik</a>
        </div>
      </div>
    </div>
  );
}
