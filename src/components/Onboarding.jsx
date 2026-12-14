import { useState } from "react";
import { LANGS, REGIONS } from "../../shared/config.js";
import { t, regionName } from "../lib/i18n.js";
import { S } from "../styles.js";

/**
 * Dil ve bölge seçimi. İlk açılışta karşılama ekranı olarak, sonra "Dil ve bölge" ayarı olarak kullanılır.
 * initial: { lang, region } — önerilen ya da mevcut seçim
 * onDone({ lang, region })
 * onCancel: verilirse (ayar modu) kapatma düğmesi gösterilir
 */
export default function Onboarding({ initial, onDone, onCancel }) {
  const [lang, setLang] = useState(initial.lang);
  const [region, setRegion] = useState(initial.region);
  const isSettings = !!onCancel;

  return (
    <div style={S.onbWrap}>
      {isSettings && <button style={S.onbClose} onClick={onCancel} aria-label="Close">✕</button>}
      {!isSettings && (
        <>
          <div style={S.onbLogo}>Reyy</div>
          <h1 style={S.onbTitle}>{t(lang, "welcomeTitle")}</h1>
          <p style={S.onbSub}>{t(lang, "welcomeSub")}</p>
        </>
      )}
      {isSettings && <h2 style={{ ...S.onbTitle, fontSize: 22 }}>{t(lang, "settings")}</h2>}

      <div style={S.onbLabel}>{t(lang, "chooseLang")}</div>
      <div style={S.onbGrid} role="radiogroup" aria-label={t(lang, "chooseLang")}>
        {LANGS.map((l) => (
          <button key={l.code} role="radio" aria-checked={lang === l.code} onClick={() => setLang(l.code)}
            style={{ ...S.onbOption, ...(lang === l.code ? S.onbOptionOn : {}) }}>
            {l.name}
          </button>
        ))}
      </div>

      <div style={S.onbLabel}>{t(lang, "chooseRegion")}</div>
      <div style={S.onbGrid} role="radiogroup" aria-label={t(lang, "chooseRegion")}>
        {REGIONS.map((r) => (
          <button key={r.code} role="radio" aria-checked={region === r.code} onClick={() => setRegion(r.code)}
            style={{ ...S.onbOption, ...(region === r.code ? S.onbOptionOn : {}) }}>
            <span style={{ fontSize: 20 }}>{r.flag}</span> {regionName(lang, r.code)}
          </button>
        ))}
      </div>

      <button style={S.onbStart} onClick={() => onDone({ lang, region })}>
        {isSettings ? t(lang, "save") : t(lang, "start")}
      </button>

      <div style={S.footerLinks}>
        <a href="/about.html" target="_blank" rel="noreferrer" style={S.footerLink}>{t(lang, "about")}</a>
        <span style={{ opacity: 0.3 }}>·</span>
        <a href="/privacy.html" target="_blank" rel="noreferrer" style={S.footerLink}>{t(lang, "privacy")}</a>
      </div>
    </div>
  );
}
