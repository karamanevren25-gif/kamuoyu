// Reyy — uygulama ve sunucu fonksiyonlarının ortak yapılandırması.
// Yeni dil ya da bölge eklemek için yalnızca bu dosyayı (ve src/lib/i18n.js'teki arayüz metinlerini) güncelle.

/** Desteklenen içerik ve arayüz dilleri. Her konu AI tarafından bu dillerin hepsinde üretilir. */
export const LANGS = [
  { code: "en", name: "English" },
  { code: "fr", name: "Français" },
  { code: "de", name: "Deutsch" },
  { code: "es", name: "Español" },
];
export const LANG_CODES = LANGS.map((l) => l.code);
export const DEFAULT_LANG = "en";

/**
 * Bölgeler. Her konu tek bir bölgeye aittir; kullanıcı yalnızca seçtiği bölgenin konularını görür.
 * feed: otomatik beslemenin haber başlıklarını çektiği RSS (NEWS_RSS_<KOD> ortam değişkeniyle değiştirilebilir).
 * fallbacks: ana akış hata verirse ya da boş dönerse sırayla denenen yedek akışlar
 *   (Google News bazı sunuculardan, örneğin Cloudflare'den gelen istekleri engelleyebiliyor).
 * langs: o bölgede en çok konuşulan diller (dil seçiminde öne çıkarılır).
 */
export const REGIONS = [
  {
    code: "us", flag: "🇺🇸", langs: ["en", "es"],
    feed: "https://news.google.com/rss?hl=en-US&gl=US&ceid=US:en",
    fallbacks: [
      { url: "https://feeds.npr.org/1014/rss.xml", source: "NPR" },
      { url: "https://rss.nytimes.com/services/xml/rss/nyt/Politics.xml", source: "The New York Times" },
    ],
  },
  {
    code: "ca", flag: "🇨🇦", langs: ["en", "fr"],
    feed: "https://news.google.com/rss?hl=en-CA&gl=CA&ceid=CA:en",
    fallbacks: [
      { url: "https://globalnews.ca/politics/feed/", source: "Global News" },
      { url: "https://www.cbc.ca/webfeed/rss/rss-politics", source: "CBC News" },
      { url: "https://globalnews.ca/canada/feed/", source: "Global News" },
    ],
  },
  {
    code: "uk", flag: "🇬🇧", langs: ["en"],
    feed: "https://news.google.com/rss?hl=en-GB&gl=GB&ceid=GB:en",
    fallbacks: [
      { url: "https://feeds.bbci.co.uk/news/politics/rss.xml", source: "BBC News" },
      { url: "https://feeds.skynews.com/feeds/rss/politics.xml", source: "Sky News" },
      { url: "https://www.theguardian.com/politics/rss", source: "The Guardian" },
    ],
  },
  {
    code: "eu", flag: "🇪🇺", langs: ["en", "de", "fr", "es"],
    // Google News'in AB baskısı yok; AB gündemini konu araması üzerinden alıyoruz
    feed: "https://news.google.com/rss/search?q=%22European%20Union%22%20OR%20Brussels%20OR%20%22European%20Commission%22&hl=en-GB&gl=GB&ceid=GB:en",
    fallbacks: [
      { url: "https://www.euronews.com/rss?level=theme&name=news", source: "Euronews" },
      { url: "https://www.eureporter.co/feed/", source: "EU Reporter" },
    ],
  },
];
export const REGION_CODES = REGIONS.map((r) => r.code);

/** Kategori anahtarları (veritabanında bu anahtarlar saklanır; görünen adlar src/lib/i18n.js'te). */
export const CATEGORIES = ["politics", "economy", "law", "world", "health", "education", "environment", "tech", "society", "culture", "sports", "other"];

/** Eski Türkçe kategori adlarından yeni anahtarlara (eski kayıtlar için). */
export const LEGACY_CATEGORY = {
  "HUKUK": "law", "SİYASET": "politics", "EKONOMİ": "economy", "EĞİTİM": "education",
  "SAĞLIK": "health", "DIŞ POLİTİKA": "world", "ÇEVRE": "environment", "TEKNOLOJİ": "tech",
  "MAGAZİN": "culture", "SPOR": "sports", "DİĞER": "other",
};
export const normalizeCategory = (c) =>
  CATEGORIES.includes(c) ? c : (LEGACY_CATEGORY[c] || "other");

/** Tek bir dildeki kart alanları. */
export const CONTENT_FIELDS = ["title", "summary", "forArgument", "againstArgument", "expertRole", "expertOpinion"];

/**
 * Çok dilli kartı veritabanı satırına çevirir.
 * i18n sütunu tüm dilleri tutar; eski tek dilli sütunlar (title, summary…) İngilizce ile doldurulur
 * ki oy geçmişi gibi eski RPC'ler de anlamlı bir metin döndürsün.
 */
export function cardToRow({ category, region, i18n, source, sourceName, status }) {
  const en = (i18n && (i18n.en || i18n[Object.keys(i18n)[0]])) || {};
  const row = {
    category: normalizeCategory(category),
    region,
    i18n,
    title: en.title || "",
    summary: en.summary || "",
    for_text: en.forArgument || "",
    against_text: en.againstArgument || "",
    expert_role: en.expertRole || "",
    expert_text: en.expertOpinion || "",
  };
  if (source !== undefined) row.source_url = source ? String(source).trim() : null;
  if (sourceName !== undefined) row.source_name = sourceName || null;
  if (status) row.status = status;
  return row;
}
