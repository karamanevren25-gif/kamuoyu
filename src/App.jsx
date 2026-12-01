import { useState, useEffect } from "react";
import { dbGet, restoreSession, signOut } from "./lib/api.js";
import { S, FONTS } from "./styles.js";
import SwipeDeck from "./components/SwipeDeck.jsx";
import AdminPanel from "./components/AdminPanel.jsx";
import LoginForm from "./components/LoginForm.jsx";
import Splash from "./components/Splash.jsx";

export default function App() {
  const [mode, setMode] = useState("admin");
  const [allTopics, setAllTopics] = useState([]);
  const [loading, setLoading] = useState(true);
  const [conn, setConn] = useState("loading");
  const [session, setSession] = useState(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [isAdminRoute, setIsAdminRoute] = useState(typeof window !== "undefined" && window.location.hash === "#admin");
  // Açılış animasyonu: ilk ziyarette tam (2,6 sn); sonraki açılışlarda sadece veri gelene kadar (en az 0,7 sn)
  const [firstVisit] = useState(() => {
    try { return !localStorage.getItem("reyy_seen"); } catch (e) { return false; }
  });
  const [minSplashDone, setMinSplashDone] = useState(false);
  const [maxSplashDone, setMaxSplashDone] = useState(false);
  const showSplash = !maxSplashDone && (!minSplashDone || loading);
  // Paylaşılan konu linki: reyyapp.com/k/<id> → /?k=<id>
  const [focusId] = useState(() => {
    try { return new URLSearchParams(window.location.search).get("k"); } catch (e) { return null; }
  });

  useEffect(() => {
    try { localStorage.setItem("reyy_seen", "1"); } catch (e) {}
    const a = setTimeout(() => setMinSplashDone(true), firstVisit ? 2600 : 700);
    const b = setTimeout(() => setMaxSplashDone(true), 2600);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, []);

  // Paylaşım parametresini adres çubuğundan temizle (yenilemede tekrar başa almasın)
  useEffect(() => {
    if (focusId && window.history && window.history.replaceState) {
      window.history.replaceState(null, "", window.location.pathname + window.location.hash);
    }
  }, []);

  useEffect(() => {
    const onHash = () => {
      const admin = window.location.hash === "#admin";
      setIsAdminRoute(admin);
      if (admin) reload({ all: true }); // ziyaretçi verisi sadece yayındakileri içerir
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  async function reload(opts = {}) {
    setLoading(true);
    try {
      // Genel ziyaretçi sadece yayındakileri çeker; yönetici panelinde hepsi gerekir
      const wantAll = opts.all !== undefined ? opts.all : isAdminRoute;
      const all = await dbGet(wantAll ? null : "live");
      setAllTopics(all);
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
      await reload();
    })();
  }, []);

  function handleLogout() {
    signOut();
    setSession(null);
    setMode("admin");
    reload();
  }

  async function handleLoginSuccess(user) {
    setSession(user);
    await reload();
  }

  const liveTopics = allTopics.filter(t => t.status === "live");

  // Normal kullanıcı: sadece swipe ekranı, hiçbir yönetici düğmesi yok
  if (!isAdminRoute) {
    return (
      <div style={S.root}>
        <style>{FONTS}</style>
        {showSplash && <Splash quick={!firstVisit} />}
        <SwipeDeck topics={liveTopics} loading={loading} error={conn === "error"} onRetry={reload} focusId={focusId} />
      </div>
    );
  }

  // Yönetici (gizli /#admin adresi): giriş + panel + önizleme
  return (
    <div style={S.root}>
      <style>{FONTS}</style>
      {showSplash && <Splash quick={!firstVisit} />}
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
        : <SwipeDeck topics={liveTopics} loading={loading} error={conn === "error"} onRetry={reload} />}
    </div>
  );
}
