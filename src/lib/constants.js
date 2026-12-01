export const CATEGORIES = ["HUKUK", "SİYASET", "EKONOMİ", "EĞİTİM", "SAĞLIK", "DIŞ POLİTİKA", "ÇEVRE", "TEKNOLOJİ", "MAGAZİN", "SPOR", "DİĞER"];
// Kategori renkleri — swipe renklerinden (yeşil/kırmızı/gri) kasıtlı olarak ayrı tonlar
export const CAT_COLOR = {
  "HUKUK": "#8B7FD8",        // mor
  "SİYASET": "#C77DBB",      // pembe-mor
  "EKONOMİ": "#5BA3C7",      // mavi
  "EĞİTİM": "#5BC7B0",       // turkuaz
  "SAĞLIK": "#5FB87A",       // yeşilimsi (yumuşak)
  "DIŞ POLİTİKA": "#C79A5B", // koyu altın
  "ÇEVRE": "#7FB85B",        // fıstık yeşili
  "TEKNOLOJİ": "#6E8FD8",    // indigo
  "MAGAZİN": "#D87FA8",      // pembe
  "SPOR": "#D88F5B",         // turuncu
  "DİĞER": "#8893A8",        // nötr gri-mavi
};
export const catColor = (c) => CAT_COLOR[c] || CAT_COLOR["DİĞER"];
// Kaynak linkinden yayıncı adını (domain) çıkar — Google Play'in "orijinal kaynak" şartı için
export function sourceDomain(url) {
  try { return new URL(url).hostname.replace(/^www\./, ""); } catch (e) { return "kaynak"; }
}
export const DIR = {
  right: { label: "DESTEKLE", color: "#4CAF7D", sign: "✓" },
  left: { label: "KARŞIYIM", color: "#E05A5A", sign: "✗" },
  down: { label: "FİKRİM YOK", color: "#6B7280", sign: "—" },
};
export const STATUS_META = {
  pending: { label: "ONAY BEKLİYOR", color: "#E0A85A" },
  live: { label: "YAYINDA", color: "#4CAF7D" },
  rejected: { label: "REDDEDİLDİ", color: "#6B7280" },
};
export const THRESHOLD = 85;
