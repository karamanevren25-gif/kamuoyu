import { useState, useEffect, useMemo } from "react";
import { dbGet, restoreSession, signOut, localize } from "./lib/api.js";
import { detectLang, guessRegion } from "./lib/i18n.js";
import { LANG_CODES, REGION_CODES } from "../shared/config.js";
import { S, FONTS } from "./styles.js";
import SwipeDeck from "./components/SwipeDeck.jsx";
import AdminPanel from "./components/AdminPanel.jsx";
import LoginForm from "./components/LoginForm.jsx";
import Splash from "./components/Splash.jsx";
import Onboarding from "./components/Onboarding.jsx";

const PREFS_KEY = "reyy_prefs";

function loadPrefs() {
  try {
    const p = JSON.parse(localStorage.getItem(PREFS_KEY) || "null");
    if (p && LANG_CODES.includes(p.lang) && REGION_CODES.includes(p.region)) return p;
  } catch (e) { /* yoksay */ }
  return null;
}
function savePrefs(p) {
  try { localStorage.setItem(PREFS_KEY, JSON.stringify(p)); } catch (e) { /* yoksay */ }
}

// Paylaşılan konu linki: reyyapp.com/k/<id>?l=fr → /?k=<id>&l=fr&r=<bölge>
function readShareParams() {
  try {
    const q = new URLSearchParams(window.location.search);
    const l = q.get("l"), r = q.get("r");
    return {
      focusId: q.get("k"),
      lang: LANG_CODES.includes(l) ? l : null,
      region: REGION_CODES.includes(r) ? r : null,
    };
  } catch (e) { return { focusId: null, lang: null, region: null }; }
}

export default function App() {
  const [mode, setMode] = useState("admin");
  const [allTopics, setAllTopics] = useState([]);
  const [loading, setLoading] = useState(true);
  const [conn, setConn] = useState("loading");
  const [session, setSession] = useState(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [isAdminRoute, setIsAdminRoute] = useState(typeof window !== "undefined" && window.location.hash === "#admin");

  const [share] = useState(readShareParams);
  const [prefs, setPrefs] = useState(loadPrefs); // null → ilk açılış, seçim ekranı gösterilir
  const [settingsOpen, setSettingsOpen] = useState(false);
  // Paylaşılan link başka bir bölgenin konusuysa, bu oturumda o bölge gösterilir (kayıtlı tercih değişmez)
  const [sessionRegion, setSessionRegion] = useState(share.region);
  const lang = (prefs && prefs.lang) || share.lang || detectLang();
  const region = sessionRegion || (prefs && prefs.region) || guessRegion();

  // Açılış animasyonu: ilk ziyarette tam (2,6 sn); sonraki açılışlarda sadece veri gelene kadar (en az 0,7 sn)
  const [firstVisit] = useState(() => {
    try { return !localStorage.getItem("reyy_seen"); } catch (e) { return false; }
  });
  const [minSplashDone, setMinSplashDone] = useState(false);
  const [maxSplashDone, setMaxSplashDone] = useState(false);
  const showSplash = !maxSplashDone && (!minSplashDone || (loading && !!prefs));

  useEffect(() => {
    try { localStorage.setItem("reyy_seen", "1"); } catch (e) {}
    const a = setTimeout(() => setMinSplashDone(true), firstVisit ? 2600 : 700);
    const b = setTimeout(() => setMaxSplashDone(true), 2600);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, []);

  // Paylaşım parametrelerini adres çubuğundan temizle (yenilemede tekrar uygulanmasın)
  useEffect(() => {
    if (share.focusId && window.history && window.history.replaceState) {
      window.history.replaceState(null, "", window.location.pathname + window.location.hash);
    }
  }, []);

  // Sayfa dili (erişilebilirlik ve tarayıcı çevirisi için)
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);

  useEffect(() => {
    const onHash = () => setIsAdminRoute(window.location.hash === "#admin");
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  async function reload() {
    setLoading(true);
    try {
      // Ziyaretçi yalnızca kendi bölgesinin yayındaki konularını çeker; yönetici hepsini
      const rows = isAdminRoute ? await dbGet(null) : await dbGet("live", { region });
      setAllTopics(rows);
      setConn("ok");
    } catch (e) {
      setConn("error");
    } finally { setLoading(false); }
  }

  useEffect(() => {
    (async () => {
      const user = await restoreSession();
      if (user) setSession(user);
      setAuthChecked(true);
    })();
  }, []);

  // Bölge ya da sayfa türü değişince konuları yeniden yükle
  useEffect(() => { reload(); }, [region, isAdminRoute]);

  function handleLogout() {
    signOut();
    setSession(null);
    setMode("admin");
  }

  async function handleLoginSuccess(user) {
    setSession(user);
    await reload();
  }

  function applyPrefs(p) {
    savePrefs(p);
    setPrefs(p);
    setSessionRegion(null); // kullanıcının açık seçimi paylaşım linkinin bölgesinden önce gelir
    setSettingsOpen(false);
  }

  const liveTopics = useMemo(
    () => allTopics.filter(tp => tp.status === "live" && tp.region === region).map(tp => localize(tp, lang)),
    [allTopics, lang, region]
  );

  const deck = (
    <SwipeDeck topics={liveTopics} loading={loading} error={conn === "error"} onRetry={reload}
      focusId={share.focusId} lang={lang} region={region} onOpenSettings={() => setSettingsOpen(true)} />
  );
  const settings = (
    <Onboarding initial={{ lang, region }} onDone={applyPrefs} onCancel={() => setSettingsOpen(false)} />
  );

  // Normal kullanıcı: ilk açılışta dil/bölge seçimi, sonra oylama
  if (!isAdminRoute) {
    return (
      <div style={S.root}>
        <style>{FONTS}</style>
        {showSplash && <Splash quick={!firstVisit} />}
        {!prefs
          ? <Onboarding initial={{ lang, region }} onDone={applyPrefs} />
          : settingsOpen ? settings : deck}
      </div>
    );
  }

  // Yönetici (gizli /#admin adresi): giriş + panel + önizleme
  return (
    <div style={S.root}>
      <style>{FONTS}</style>
      <div style={S.switcher}>
        <button style={{ ...S.switchBtn, ...(mode === "admin" ? S.switchBtnActive : {}) }} onClick={() => setMode("admin")}>🛠 Yönetici</button>
        <button style={{ ...S.switchBtn, ...(mode === "user" ? S.switchBtnActive : {}) }} onClick={() => setMode("user")}>📱 Önizleme</button>
        {session && mode === "admin" && (
          <button style={{ ...S.switchBtn, color: "#F09797", borderColor: "rgba(224,90,90,0.3)" }} onClick={handleLogout}>Çıkış</button>
        )}
      </div>
      {mode === "admin"
        ? (!authChecked
            ? <div style={S.loading}>Kontrol ediliyor…</div>
            : session
              ? <AdminPanel allTopics={allTopics} reload={reload} conn={conn} />
              : <LoginForm onSuccess={handleLoginSuccess} />)
        : (settingsOpen ? settings : deck)}
    </div>
  );
}
