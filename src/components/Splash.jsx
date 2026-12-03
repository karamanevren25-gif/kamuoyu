import { S } from "../styles.js";

/* ════════ AÇILIŞ ANİMASYONU ════════ */
// quick: tekrar açılışlarda kısa sürüm (sadece logo, hızlı kaybolur)
export default function Splash({ quick = false }) {
  if (quick) {
    return (
      <div style={{ ...S.splash, animation: "reyFadeOut 0.8s ease forwards" }}>
        <div style={{ ...S.splashWord, animation: "none" }}>Reyy</div>
      </div>
    );
  }
  const cards = [
    { rot: -9, dx: -14, dy: 6, delay: 0.0, z: 1, faded: 0.5 },
    { rot: 7, dx: 12, dy: 3, delay: 0.24, z: 2, faded: 0.7 },
    { rot: 0, dx: 0, dy: 0, delay: 0.48, z: 3, faded: 1, front: true },
  ];
  return (
    <div style={S.splash}>
      <div style={S.splashStack}>
        {cards.map((c, i) => (
          <div key={i} style={{ ...S.splashDrop, zIndex: c.z, animationDelay: `${c.delay}s` }}>
            <div style={{
              ...S.splashCard,
              opacity: c.faded,
              transform: `translate(${c.dx}px, ${c.dy}px) rotate(${c.rot}deg)`,
              border: c.front ? "1px solid rgba(110,181,216,0.35)" : "1px solid rgba(255,255,255,0.08)",
            }}>
              {c.front && (
                <>
                  <div style={S.splashPill} />
                  <div style={{ ...S.splashLine, width: "80%" }} />
                  <div style={{ ...S.splashLine, width: "60%" }} />
                  <div style={S.splashMiniRow}>
                    <div style={{ ...S.splashMiniBox, borderColor: "rgba(224,90,90,0.4)" }} />
                    <div style={{ ...S.splashMiniBox, borderColor: "rgba(76,175,125,0.4)" }} />
                  </div>
                </>
              )}
            </div>
          </div>
        ))}
      </div>
      <div style={S.splashWord}>Reyy</div>
      <div style={S.splashBarWrap}>
        <div style={S.splashBarRed} />
        <div style={S.splashBarGreen} />
      </div>
    </div>
  );
}
