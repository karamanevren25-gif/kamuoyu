// Paylaşım kartı: oy verdikten sonra "Paylaş"a basınca soruyu ve sonuçları gösteren 1080×1350 bir görsel üretir.
// Tamamen tarayıcıda (canvas) çizilir; sunucu maliyeti yok. Instagram, WhatsApp vb. görsel olarak paylaşılır.

const W = 1080, H = 1350, PAD = 90;
const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';

function wrap(ctx, text, maxWidth) {
  const words = String(text || "").split(/\s+/).filter(Boolean);
  const lines = [];
  let line = "";
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) { lines.push(line); line = w; }
    else line = test;
  }
  if (line) lines.push(line);
  return lines;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/**
 * @param {{ title: string, category: string, catColor: string, rows: {label:string,color:string,pct:number,mine:boolean}[],
 *           total: string, cta: string, youLabel: string }} d
 * @returns {Promise<Blob|null>}
 */
export async function makeShareImage(d) {
  try {
    const canvas = document.createElement("canvas");
    canvas.width = W; canvas.height = H;
    const ctx = canvas.getContext("2d");

    ctx.fillStyle = "#07111F";
    ctx.fillRect(0, 0, W, H);

    // Logo
    ctx.fillStyle = "#F0EDE8";
    ctx.font = `900 64px ${FONT}`;
    ctx.textBaseline = "alphabetic";
    ctx.fillText("Reyy", PAD, 150);
    const logoW = ctx.measureText("Reyy").width;
    ctx.fillStyle = "#E05A5A"; roundRect(ctx, PAD, 170, logoW / 2, 8, 4); ctx.fill();
    ctx.fillStyle = "#4CAF7D"; roundRect(ctx, PAD + logoW / 2, 170, logoW / 2, 8, 4); ctx.fill();

    // Kategori
    ctx.fillStyle = d.catColor || "#8893A8";
    ctx.font = `800 30px ${FONT}`;
    ctx.fillText(String(d.category || "").toUpperCase(), PAD, 290);

    // Soru (en fazla 5 satır; sığmazsa yazı küçülür)
    let size = 68, lines;
    for (; size >= 44; size -= 4) {
      ctx.font = `800 ${size}px ${FONT}`;
      lines = wrap(ctx, d.title, W - PAD * 2);
      if (lines.length <= 5) break;
    }
    if (lines.length > 5) { lines = lines.slice(0, 5); lines[4] = lines[4].replace(/\s*\S*$/, "…"); }
    ctx.fillStyle = "#F0EDE8";
    let y = 290 + size * 1.35;
    for (const l of lines) { ctx.fillText(l, PAD, y); y += size * 1.2; }

    // Sonuç çubukları
    y = Math.max(y + 50, 760);
    for (const r of d.rows) {
      ctx.font = `800 36px ${FONT}`;
      ctx.fillStyle = r.color;
      const label = r.mine ? `${r.label} · ${d.youLabel}` : r.label;
      ctx.fillText(label, PAD, y);
      ctx.fillStyle = "#F0EDE8";
      const pctText = `${r.pct}%`;
      ctx.fillText(pctText, W - PAD - ctx.measureText(pctText).width, y);
      y += 24;
      ctx.fillStyle = "#16263D"; roundRect(ctx, PAD, y, W - PAD * 2, 22, 11); ctx.fill();
      if (r.pct > 0) {
        ctx.globalAlpha = r.mine ? 1 : 0.6;
        ctx.fillStyle = r.color; roundRect(ctx, PAD, y, Math.max(22, (W - PAD * 2) * r.pct / 100), 22, 11); ctx.fill();
        ctx.globalAlpha = 1;
      }
      y += 82;
    }
    ctx.fillStyle = "#8893A8";
    ctx.font = `600 30px ${FONT}`;
    ctx.fillText(d.total, PAD, y - 10);

    // Alt bant
    ctx.fillStyle = "#0E1B2E";
    ctx.fillRect(0, H - 150, W, 150);
    ctx.fillStyle = "#F0EDE8";
    ctx.font = `800 40px ${FONT}`;
    ctx.fillText(d.cta, PAD, H - 62);
    ctx.fillStyle = "#6EB5D8";
    ctx.font = `700 34px ${FONT}`;
    const site = "reyyapp.com";
    ctx.fillText(site, W - PAD - ctx.measureText(site).width, H - 62);

    return await new Promise((res) => canvas.toBlob(res, "image/png"));
  } catch (e) {
    return null;
  }
}
