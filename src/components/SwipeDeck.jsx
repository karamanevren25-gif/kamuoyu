import { useState, useEffect, useRef } from "react";
import { makeShareImage } from "../lib/shareImage.js";
import { castVote, getVotedTopics, getMyVotes, getVoterId, DIR_TO_VOTE } from "../lib/api.js";
import { CATEGORIES, catColor, sourceDomain, DIR, THRESHOLD } from "../lib/constants.js";
import { t, categoryName, regionName } from "../lib/i18n.js";
import { REGIONS, normalizeCategory } from "../../shared/config.js";
import { S } from "../styles.js";

const SITE = "https://reyyapp.com";

/* ════════ SWIPE DECK ════════ */
export default function SwipeDeck({ topics, loading, error, onRetry, focusId, lang, region, onOpenSettings }) {
  const [idx, setIdx] = useState(0);
  const [drag, setDrag] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const [swipeDir, setSwipeDir] = useState(null);
  const [history, setHistory] = useState([]);
  const [notice, setNotice] = useState(null); // kısa uyarı (ör. hız sınırı)
  const [expertOpen, setExpertOpen] = useState(false);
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
  const L = (key, vars) => t(lang, key, vars);
  const dirLabel = (d) => L(DIR[d].labelKey);

  // Açılışta: bu ziyaretçinin daha önce oyladığı konuları öğren (oylananlar tekrar gösterilmez)
  useEffect(() => {
    getVotedTopics(voterId.current)
      .then((ids) => setVotedIds(new Set(ids)))
      .catch(() => {});
  }, []);

  // Bölge değişince filtre ve geçmiş sıfırlanır
  useEffect(() => { setFilter([]); setHistory([]); }, [region]);

  // Filtreye göre gösterilecek konular (daha önce oylananlar hariç)
  const baseDeck = (filter.length ? topics.filter(tp => filter.includes(tp.category)) : topics).filter(tp => !votedIds.has(tp.id));
  // Paylaşılan linkle gelindiyse (reyyapp.com/k/<id>) o konu en başta gösterilir
  const focusIdx = focusId ? baseDeck.findIndex(tp => String(tp.id) === String(focusId)) : -1;
  const deck = focusIdx > 0 ? [baseDeck[focusIdx], ...baseDeck.filter((_, i) => i !== focusIdx)] : baseDeck;
  // Filtre çubuğunda gösterilecek mevcut kategoriler (yayındaki konulardan, sabit sıra)
  const availableCats = CATEGORIES.filter(c => topics.some(tp => tp.category === c));
  const toggleCat = (c) => setFilter(f => (f.includes(c) ? f.filter(x => x !== c) : [...f, c]));

  useEffect(() => { setIdx(0); setVoted(null); }, [topics, filter.join(",")]);

  const topic = deck[idx];
  const getDir = (x, y) => {
    if (y > 50 && Math.abs(x) < y * 0.9) return "down";
    if (Math.abs(x) > 35) return x > 0 ? "right" : "left";
    return null;
  };
  const onStart = (cx, cy) => { if (flying.current || voted) return; start.current = { x: cx, y: cy }; setDragging(true); setDrag({ x: 0, y: 0 }); setExpertOpen(false); };
  const onMove = (cx, cy) => { if (!dragging || flying.current) return; const x = cx - start.current.x, y = cy - start.current.y; setDrag({ x, y }); setSwipeDir(getDir(x, y)); };
  const onEnd = () => {
    if (!dragging) return;
    setDragging(false);
    const dir = getDir(drag.x, drag.y);
    const over = dir === "down" ? drag.y > THRESHOLD : Math.abs(drag.x) > THRESHOLD;
    if (dir && over) commit(dir); else { setDrag({ x: 0, y: 0 }); setSwipeDir(null); }
  };
  const showNotice = (msg) => { setNotice(msg); setTimeout(() => setNotice(null), 3500); };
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
          showNotice(L("rateLimited"));
          return;
        }
        setTimeout(() => { flying.current = false; setVoted({ dir, counts: null }); setDrag({ x: 0, y: 0 }); setSwipeDir(null); }, 380);
      });
  };
  const proceed = () => {
    setHistory(h => [...h, { id: topic.id, dir: voted.dir }]);
    setVoted(null);
    // Bu konuyu kalıcı olarak "oylandı" işaretle — desteden düşer, tekrar gösterilmez
    const newLen = deck.length - 1;
    setVotedIds(s => { const n = new Set(s); n.add(topic.id); return n; });
    if (newLen <= 0) return; // deste boşalınca özet ekranı otomatik gösterilir
    if (idx >= newLen) setIdx(0);
  };

  // Klavye: ← karşı, → destek, ↓ fikrim yok; oy sonrası Enter/Boşluk ile devam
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
    const url = `${SITE}/k/${topic.id}?l=${lang}`;
    const counts = voted && voted.counts;
    let text, tot = 0;
    if (counts) {
      tot = counts.for + counts.against + counts.neutral;
      const pf = tot ? Math.round((counts.for / tot) * 100) : 0;
      const pa = tot ? Math.round((counts.against / tot) * 100) : 0;
      text = L("shareWithResult", { title: topic.title, pf, pa });
    } else {
      text = L("shareNoResult", { title: topic.title });
    }
    try {
      // Sonuç varsa soruyu ve yüzdeleri gösteren bir görsel kartla paylaş (destekleyen cihazlarda)
      if (counts && tot > 0 && navigator.share && navigator.canShare) {
        const pct = (n) => Math.round((n / tot) * 100);
        const myVote = DIR_TO_VOTE[voted.dir];
        const blob = await makeShareImage({
          title: topic.title,
          category: categoryName(lang, normalizeCategory(topic.category)),
          catColor: catColor(topic.category),
          rows: [
            { key: "for", dir: "right", n: counts.for },
            { key: "against", dir: "left", n: counts.against },
            { key: "neutral", dir: "down", n: counts.neutral },
          ].map((r) => ({ label: `${DIR[r.dir].sign} ${dirLabel(r.dir).toUpperCase()}`, color: DIR[r.dir].color, pct: pct(r.n), mine: r.key === myVote })),
          total: L(tot === 1 ? "peopleVoted1" : "peopleVoted", { n: tot }),
          cta: L("shareCta"),
          youLabel: L("you"),
        });
        if (blob) {
          const file = new File([blob], `reyy-${topic.id}.png`, { type: "image/png" });
          if (navigator.canShare({ files: [file] })) {
            await navigator.share({ files: [file], title: "Reyy", text: `${text} ${url}` });
            return;
          }
        }
      }
      if (navigator.share) {
        await navigator.share({ title: "Reyy", text, url });
      } else {
        await navigator.clipboard.writeText(`${text} ${url}`);
        setShareMsg(L("linkCopied"));
        setTimeout(() => setShareMsg(null), 2000);
      }
    } catch (e) { /* kullanıcı vazgeçti veya desteklenmiyor */ }
  }

  /* ── Ortak parçalar ── */
  const regionInfo = REGIONS.find(r => r.code === region);
  const topBar = (
    <div style={S.topBar}>
      <span style={S.topBrand}>Reyy</span>
      <button style={S.topRegionBtn} onClick={onOpenSettings} aria-label={L("settings")}>
        <span style={{ fontSize: 15 }}>{regionInfo ? regionInfo.flag : "🌐"}</span>
        {regionName(lang, region)} · {lang.toUpperCase()} <span style={{ opacity: 0.5 }}>▾</span>
      </button>
    </div>
  );
  const footerLinks = (
    <div style={S.footerLinks}>
      <a href="/about.html" target="_blank" rel="noreferrer" style={S.footerLink}>{L("about")}</a>
      <span style={{ opacity: 0.3 }}>·</span>
      <a href="/privacy.html" target="_blank" rel="noreferrer" style={S.footerLink}>{L("privacy")}</a>
    </div>
  );
  const catTag = (c, style = S.categoryTag) => (
    <div style={{ ...style, color: catColor(c), background: catColor(c) + "22" }}>{categoryName(lang, normalizeCategory(c)).toUpperCase()}</div>
  );

  // Webde fare tekerleğini yatay kaydırmaya çevir
  const onWheelScroll = (e) => { if (e.deltaY !== 0) e.currentTarget.scrollLeft += e.deltaY; };
  const filterBar = availableCats.length > 1 ? (
    <div style={S.filterBar} onWheel={onWheelScroll}>
      <button style={{ ...S.chip, ...(filter.length === 0 ? S.chipAllActive : S.chipInactive) }} onClick={() => setFilter([])}>{L("all")}</button>
      {availableCats.map((c) => {
        const on = filter.includes(c);
        return (
          <button key={c} onClick={() => toggleCat(c)}
            style={{ ...S.chip, color: on ? "#0A0F1A" : catColor(c), background: on ? catColor(c) : catColor(c) + "1A", borderColor: catColor(c) + "55", fontWeight: on ? 800 : 700 }}>
            {categoryName(lang, c)}
          </button>
        );
      })}
    </div>
  ) : null;

  if (loading && !topics.length) return <div style={S.deckRoot}>{topBar}<div style={S.loading}>{L("loading")}</div></div>;

  const sourceLabel = (tp) => tp.sourceName || sourceDomain(tp.source) || L("source");
  const votedThisSession = history.length;
  const progressBlock = (
    <>
      <div style={S.bar}><div style={{ ...S.fill, width: `${(votedThisSession / Math.max(votedThisSession + deck.length, 1)) * 100}%` }} /></div>
      <div style={S.counter}>
        {votedThisSession > 0 ? L("counterVoted", { n: votedThisSession, m: deck.length }) : L("counter", { m: deck.length })}
      </div>
    </>
  );
  const noticeEl = notice ? <div style={S.notice} role="status">{notice}</div> : null;
  const multiline = (s) => s.split("\n").map((line, i) => <span key={i}>{i > 0 && <br />}{line}</span>);

  /* ── OY GEÇMİŞİM ── */
  const openHistory = () => {
    setShowHistory(true);
    getMyVotes(voterId.current).then(setMyVotes).catch(() => setMyVotes(v => v || []));
  };
  const histBtn = (
    <button style={S.histLink} onClick={openHistory}>🗳 {L("history")}</button>
  );

  if (showHistory) {
    const DIRV = { for: "right", against: "left", neutral: "down" };
    // Geçmişteki konuların başlığını seçili dilde göster (yüklü konulardan); yoksa veritabanının döndürdüğü başlık
    const byId = new Map(topics.map(tp => [String(tp.id), tp]));
    return (
      <div style={S.deckRoot}>
        {topBar}
        <div style={S.histWrap}>
          <h2 style={S.histTitle}>🗳 {L("history")}</h2>
          {myVotes === null && <div style={S.loading}>{L("loadingShort")}</div>}
          {Array.isArray(myVotes) && myVotes.length === 0 && (
            <p style={S.emptyText}>{multiline(L("historyEmpty"))}</p>
          )}
          {Array.isArray(myVotes) && myVotes.map((v) => {
            const d = DIRV[v.direction] || "down";
            const tot = (Number(v.for_count) || 0) + (Number(v.against_count) || 0) + (Number(v.neutral_count) || 0);
            const pct = (n) => (tot ? Math.round(((Number(n) || 0) / tot) * 100) : 0);
            const loaded = byId.get(String(v.topic_id));
            return (
              <div key={v.topic_id} style={S.histCard}>
                {catTag(v.category, S.approvedCat)}
                <div style={S.histCardTitle}>{loaded ? loaded.title : v.title}</div>
                <div style={S.histRow}>
                  <span style={{ color: DIR[d].color, fontWeight: 800 }}>{DIR[d].sign} {L("yourVote", { label: dirLabel(d) })}</span>
                </div>
                <div style={S.histPcts}>
                  <span style={{ color: DIR.right.color, fontWeight: v.direction === "for" ? 800 : 600 }}>✓ {pct(v.for_count)}%</span>
                  <span style={{ color: DIR.left.color, fontWeight: v.direction === "against" ? 800 : 600 }}>✗ {pct(v.against_count)}%</span>
                  <span style={{ color: DIR.down.color, fontWeight: v.direction === "neutral" ? 800 : 600 }}>— {pct(v.neutral_count)}%</span>
                  <span style={{ color: "#4B5563", marginLeft: "auto" }}>{L("votesCount", { n: tot })}</span>
                </div>
              </div>
            );
          })}
          <button style={{ ...S.resetBtn, marginTop: 16 }} onClick={() => setShowHistory(false)}>{L("back")}</button>
        </div>
      </div>
    );
  }

  if (!topics.length) return (
    <div style={S.deckRoot}>
      {topBar}
      <div style={S.emptyState}>
        <div style={{ fontSize: 40, marginBottom: 12 }}>{error ? "📡" : "📭"}</div>
        <p style={S.emptyText}>{multiline(error ? L("offline") : L("noTopics"))}</p>
        {error && onRetry && (
          <button style={{ ...S.resetBtn, width: "auto", padding: "11px 28px" }} onClick={() => onRetry()}>{L("retry")}</button>
        )}
        {!error && histBtn}
        {footerLinks}
      </div>
    </div>
  );

  // Deste boş: ya tüm konular oylandı ya da filtre daralttı
  if (!deck.length) {
    const filteredAll = filter.length ? topics.filter(tp => filter.includes(tp.category)) : topics;
    const allVoted = filteredAll.length > 0 && filteredAll.every(tp => votedIds.has(tp.id));
    if (allVoted && history.length > 0) {
      const c = { right: 0, left: 0, down: 0 };
      history.forEach(h => c[h.dir]++);
      return (
        <div style={S.deckRoot}>
          {topBar}
          <div style={S.resultWrap}>
            <div style={S.resultEmoji}>📊</div>
            <h2 style={S.resultHeading}>{L("doneTitle")}</h2>
            {["right", "left", "down"].map(d => (
              <div key={d} style={S.resultRow}>
                <span style={{ color: DIR[d].color }}>{DIR[d].sign} {dirLabel(d)}</span>
                <strong style={{ color: "#F9FAFB", fontSize: 18 }}>{c[d]}</strong>
              </div>
            ))}
            <p style={{ color: "#6B7280", fontSize: 12.5, textAlign: "center", lineHeight: 1.6, marginTop: 18 }}>{L("doneNote")}</p>
            {filter.length > 0 && <button style={S.histLink} onClick={() => setFilter([])}>{L("otherCategories")}</button>}
            {histBtn}
            {footerLinks}
          </div>
        </div>
      );
    }
    return (
      <div style={S.deckRoot}>
        {topBar}
        {filterBar}
        <div style={S.emptyState}>
          <div style={{ fontSize: 36, marginBottom: 12 }}>{allVoted ? "🎉" : "🔍"}</div>
          <p style={S.emptyText}>{multiline(allVoted ? L("allVoted") : L("filterEmpty"))}</p>
          {allVoted && histBtn}
          {footerLinks}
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
        {topBar}
        {filterBar}
        <div style={S.arena}>
          <div style={{ ...S.card, cursor: "default" }}>
            {catTag(topic.category)}
            <h1 style={{ ...S.cardTitle, marginBottom: 18 }}>{topic.title}</h1>
            <div style={S.voteResultLabel}>{counts ? L("results") : L("voteSaved")}</div>
            {rows.map((r) => {
              const isMine = r.key === myVote;
              const p = pct(r.value);
              return (
                <div key={r.key} style={{ marginBottom: 12 }}>
                  <div style={S.voteRowTop}>
                    <span style={{ color: DIR[r.dir].color, fontWeight: isMine ? 800 : 600 }}>
                      {DIR[r.dir].sign} {dirLabel(r.dir).toUpperCase()} {isMine && <span style={S.youTag}>· {L("you")}</span>}
                    </span>
                    <span style={{ color: "#F9FAFB", fontWeight: 700 }}>{counts ? `${p}%` : (isMine ? "✓" : "—")}</span>
                  </div>
                  <div style={S.voteBarBg}>
                    <div style={{ ...S.voteBarFill, width: counts ? `${p}%` : (isMine ? "100%" : "0%"), background: DIR[r.dir].color, opacity: isMine ? 1 : 0.55 }} />
                  </div>
                </div>
              );
            })}
            <div style={S.voteTotal}>{counts ? L(total === 1 ? "peopleVoted1" : "peopleVoted", { n: total }) : L("resultsUnavailable")}</div>
            {counts && <div style={S.disclaimer}>{L("disclaimer")}</div>}
            {topic.source && (
              <a href={topic.source} target="_blank" rel="noreferrer" style={{ ...S.sourceLink, display: "block", textAlign: "center", marginTop: 12, marginBottom: 0 }}>
                📰 {L("source")}: {sourceLabel(topic)} ↗
              </a>
            )}
            <div style={S.voteActions}>
              <button style={S.shareBtn} onClick={shareTopic}>↗ {L("share")}</button>
              <button style={S.continueBtnFlex} onClick={proceed} autoFocus>{L("continue")} →</button>
            </div>
            {shareMsg && <div style={S.shareMsg}>{shareMsg}</div>}
          </div>
        </div>
        <div style={S.footer}>
          {progressBlock}
          {histBtn}
          {footerLinks}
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
            <div style={S.hintTitle}>🗳 {L("hintTitle")}</div>
            <div style={{ ...S.hintRow, color: DIR.right.color }}>{L("hintRight")} <strong>{dirLabel("right")}</strong></div>
            <div style={{ ...S.hintRow, color: DIR.left.color }}>{L("hintLeft")} <strong>{dirLabel("left")}</strong></div>
            <div style={{ ...S.hintRow, color: "#9CA3AF" }}>{L("hintDown")} <strong>{dirLabel("down")}</strong></div>
            <p style={S.hintNote}>{L("hintNote")}</p>
            <button style={S.hintBtn} onClick={dismissHint}>{L("hintBtn")}</button>
          </div>
        </div>
      )}
      {topBar}
      {filterBar}
      {topic.expert.text && (
        <div style={S.expertBar} onClick={() => setExpertOpen(o => !o)}>
          <div style={S.expertLabel}>
            {L("expertView")}{topic.expert.author && <> · <span style={S.expertAuthor}>{topic.expert.author}</span></>}
            <span style={{ marginLeft: "auto", opacity: 0.5 }}>{expertOpen ? "▲" : "▼"}</span>
          </div>
          {expertOpen && <p style={S.expertBody}>{topic.expert.text}</p>}
        </div>
      )}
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
            {swipeDir === "right" && dOpacity > 0.1 && <div style={{ ...S.badge, color: DIR.right.color, borderColor: DIR.right.color, left: 18, top: 18, opacity: dOpacity }}>✓ {dirLabel("right").toUpperCase()}</div>}
            {swipeDir === "left" && dOpacity > 0.1 && <div style={{ ...S.badge, color: DIR.left.color, borderColor: DIR.left.color, right: 18, top: 18, left: "auto", opacity: dOpacity }}>✗ {dirLabel("left").toUpperCase()}</div>}
            {swipeDir === "down" && drag.y > 30 && <div style={{ ...S.badge, color: DIR.down.color, borderColor: DIR.down.color, top: "50%", left: "50%", transform: "translate(-50%,-50%)", opacity: Math.min(drag.y / THRESHOLD, 1) }}>— {dirLabel("down").toUpperCase()}</div>}
            {catTag(topic.category)}
            <h1 style={S.cardTitle}>{topic.title}</h1>
            <p style={S.cardBody}>{topic.summary}</p>
            {topic.source && (
              <a href={topic.source} target="_blank" rel="noreferrer" style={S.sourceLink}
                onMouseDown={e => e.stopPropagation()}
                onTouchStart={e => e.stopPropagation()}
                onClick={e => e.stopPropagation()}>
                📰 {L("source")}: {sourceLabel(topic)} ↗
              </a>
            )}
            <div style={S.hints}>
              <span style={{ color: DIR.left.color }}>← {dirLabel("left")}</span>
              <span style={{ color: DIR.down.color }}>↓ {dirLabel("down")}</span>
              <span style={{ color: DIR.right.color }}>{dirLabel("right")} →</span>
            </div>
          </div>

          {/* İki görüş — okunabilir kutular */}
          <div style={S.viewsRow}>
            <div style={{ ...S.viewBox, borderColor: `${DIR.left.color}33` }}>
              <div style={{ ...S.viewTag, color: DIR.left.color }}>✗ {dirLabel("left").toUpperCase()}</div>
              <p style={S.viewText}>{topic.against.text}</p>
            </div>
            <div style={{ ...S.viewBox, borderColor: `${DIR.right.color}33` }}>
              <div style={{ ...S.viewTag, color: DIR.right.color }}>✓ {dirLabel("right").toUpperCase()}</div>
              <p style={S.viewText}>{topic.for.text}</p>
            </div>
          </div>

          {/* Kaydıramayanlar (masaüstü, erişilebilirlik) için oy düğmeleri */}
          <div style={S.voteBtnRow}>
            {["left", "down", "right"].map((d) => (
              <button key={d} aria-label={dirLabel(d)} onClick={() => !flying.current && commit(d)}
                style={{ ...S.voteBtn, color: DIR[d].color, borderColor: DIR[d].color + "55", background: DIR[d].color + "14" }}>
                <span style={{ fontSize: 16 }}>{DIR[d].sign}</span> {dirLabel(d)}
              </button>
            ))}
          </div>
        </div>
      </div>
      {noticeEl}
      <div style={S.footer}>
        {progressBlock}
        {histBtn}
        {footerLinks}
      </div>
    </div>
  );
}
