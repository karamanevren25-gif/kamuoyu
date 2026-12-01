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
  const [showSplash, setShowSplash] = useState(true);

  useEffect(() => {
    const t = setTimeout(() => setShowSplash(false), 2600);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    const onHash = () => setIsAdminRoute(window.location.hash === "#admin");
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  async function reload() {
    setLoading(true);
    try {
      const all = await dbGet(null);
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
        {showSplash && <Splash />}
        <SwipeDeck topics={liveTopics} loading={loading} error={conn === "error"} onRetry={reload} />
      </div>
    );
  }

  // Yönetici (gizli /#admin adresi): giriş + panel + önizleme
  return (
    <div style={S.root}>
      <style>{FONTS}</style>
      {showSplash && <Splash />}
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
