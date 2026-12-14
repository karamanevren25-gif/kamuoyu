import { CATEGORIES, normalizeCategory } from "../../shared/config.js";

export { CATEGORIES };

// Kategori renkleri — oy renklerinden kasıtlı olarak ayrı tonlar
export const CAT_COLOR = {
  politics: "#C77DBB",
  economy: "#5BA3C7",
  law: "#8B7FD8",
  world: "#C79A5B",
  health: "#5FB87A",
  education: "#5BC7B0",
  environment: "#7FB85B",
  tech: "#6E8FD8",
  society: "#B8A05B",
  culture: "#D87FA8",
  sports: "#D88F5B",
  other: "#8893A8",
};
export const catColor = (c) => CAT_COLOR[normalizeCategory(c)] || CAT_COLOR.other;

// Kaynak linkinden yayıncı adını (domain) çıkar
export function sourceDomain(url) {
  try { return new URL(url).hostname.replace(/^www\./, ""); } catch (e) { return ""; }
}

// Oy yönleri. labelKey → src/lib/i18n.js
export const DIR = {
  right: { labelKey: "agree", color: "#4CAF7D", sign: "✓" },
  left: { labelKey: "disagree", color: "#E05A5A", sign: "✗" },
  down: { labelKey: "noOpinion", color: "#6B7280", sign: "—" },
};
export const THRESHOLD = 85;
