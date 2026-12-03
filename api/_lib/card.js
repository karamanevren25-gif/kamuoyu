// Ortak AI modülü: haber başlığını dengeli bir tartışma kartına dönüştürür.
// /api/generate (yönetici) ve /api/ingest (otomatik besleme) aynı istemi kullanır.
// "_" ile başlayan klasör Vercel tarafından API adresi olarak yayınlanmaz.

import Anthropic from "@anthropic-ai/sdk";

export const CATEGORIES = ["HUKUK", "SİYASET", "EKONOMİ", "EĞİTİM", "SAĞLIK", "DIŞ POLİTİKA", "ÇEVRE", "TEKNOLOJİ", "MAGAZİN", "SPOR", "DİĞER"];

// Model, Vercel ortam değişkeniyle değiştirilebilir (ANTHROPIC_MODEL).
const MODEL = process.env.ANTHROPIC_MODEL || "claude-sonnet-4-6";

const client = new Anthropic(); // ANTHROPIC_API_KEY ortam değişkenini okur

// Yanıt biçimi API tarafından garanti edilir; JSON.parse hataları ortadan kalkar.
const CARD_SCHEMA = {
  type: "object",
  properties: {
    skip: { type: "boolean" },
    category: { type: "string", enum: CATEGORIES },
    title: { type: "string" },
    summary: { type: "string" },
    forArgument: { type: "string" },
    againstArgument: { type: "string" },
    expertRole: { type: "string" },
    expertOpinion: { type: "string" },
  },
  required: ["skip", "category", "title", "summary", "forArgument", "againstArgument", "expertRole", "expertOpinion"],
  additionalProperties: false,
};

function buildPrompt(topic, { allowSkip }) {
  const skipRule = allowSkip
    ? `Eğer başlık bir tartışmaya HİÇ uygun değilse (yalnızca maç skoru, hava durumu, dedikodu, tarafların olmadığı bireysel/adli vakalar gibi) VEYA temelde belirli bir kişiyi hedef alan kanıtlanmamış bir suçlama/iddiaysa ve genel bir ilke tartışmasına çevrilemiyorsa, skip=true döndür ve diğer alanları boş bırak. Tartışılabilir spor veya magazin konuları (kural değişikliği, etik tartışma, politika gibi) UYGUNDUR.`
    : `skip alanını her zaman false döndür.`;

  return `Sen tarafsız bir haber editörü asistanısın. Aşağıdaki gündem konusunu dengeli ve KISA bir tartışma kartına dönüştür.

KONU: "${topic}"

ÜSLUP KURALLARI (çok önemli):
- Kısa, net, yalın cümleler kur. Gereksiz sıfat ve dolgu kelime kullanma.
- Her alan EN FAZLA 2 kısa cümle olsun. Mümkünse tek cümle.
- Akıcı, doğrudan ve anlaşılır yaz. Mobil ekranda hızlı okunmalı.

DENGE DENETİMİ (yayınlamadan önce KENDİ KENDİNE yap):
- İki taraf (destekleyen ve karşı) EŞİT GÜÇTE mi? Her iki argümanı da en güçlü, en makul haliyle yaz (steelman). Bir tarafı zayıf, gülünç veya kolay çürütülür biçimde sunma.
- İki argümanın uzunluğu ve tonu benzer mi?
- Yanlı, küçümseyici, alaycı veya yönlendirici dil var mı? Varsa nötrle.
- Özet ve uzman görüşü tarafsız mı? Uzman görüşü gizliden bir tarafı desteklemesin.

HASSASİYET KURALLARI (hukuki risk — çok önemli):
- Kanıtlanmamış kişisel suçlama veya iddiaları GERÇEK gibi sunma. Belirli bir kişiyi (isimle) suçlayan veya hakkında kanıtlanmamış iddia içeren bir konuysa, başlığı kişiyi hedef almadan GENEL POLİTİKA/İLKE tartışmasına çevir.
  Örnek: "X kişisi rüşvet aldı mı?" yerine "Kamu görevlilerinin denetimi nasıl olmalı?"
- Devam eden yargı sürecini "suçlu/masum" diye sunma; masumiyet karinesini koru.
- Kişilerin özel hayatı, sağlığı, cinsel yönelimi gibi konuları işleme.

ALANLAR:
- category: Listeden EN UYGUN tek kategori
- title: Tarafsız, net başlık, soru biçiminde (en fazla 70 karakter)
- summary: Konunun özü, tarafsız, en fazla 2 kısa cümle
- forArgument: DESTEKLEYENLERİN en güçlü argümanı, en fazla 2 kısa cümle
- againstArgument: KARŞI ÇIKANLARIN en güçlü argümanı, en fazla 2 kısa cümle
- expertRole: Genel uzmanlık alanı (GERÇEK KİŞİ İSMİ KULLANMA, örn: "Anayasa Hukuku Akademisyeni")
- expertOpinion: Tarafsız, dengeleyici değerlendirme, en fazla 2 kısa cümle

${skipRule}`;
}

/**
 * @param {string} topic  Haber başlığı veya kısa konu
 * @param {{ allowSkip?: boolean }} opts  allowSkip: uygun olmayan haberleri atlamaya izin ver (otomatik besleme)
 * @returns {Promise<{skip:boolean, category:string, title:string, summary:string, forArgument:string, againstArgument:string, expertRole:string, expertOpinion:string}>}
 */
export async function generateCard(topic, { allowSkip = false } = {}) {
  const response = await client.messages.create({
    model: MODEL,
    max_tokens: 2000,
    messages: [{ role: "user", content: buildPrompt(topic, { allowSkip }) }],
    output_config: { format: { type: "json_schema", schema: CARD_SCHEMA } },
  });

  if (response.stop_reason === "refusal") throw new Error("AI bu konuyu işlemeyi reddetti");
  if (response.stop_reason === "max_tokens") throw new Error("AI yanıtı yarıda kesildi");
  const textBlock = response.content.find((b) => b.type === "text");
  if (!textBlock) throw new Error("AI boş yanıt döndü");
  return JSON.parse(textBlock.text);
}

export { Anthropic };
