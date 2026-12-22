// Ortak AI modülü: haber başlığını tüm dillerde dengeli ama keskin bir tartışma kartına dönüştürür.
// /api/generate (yönetici) ve /api/ingest (otomatik besleme) aynı istemi kullanır.
// "_" ile başlayan klasör Vercel tarafından API adresi olarak yayınlanmaz.

import Anthropic from "@anthropic-ai/sdk";
import { CATEGORIES, LANGS, CONTENT_FIELDS } from "../../shared/config.js";

// Model, ortam değişkeniyle değiştirilebilir (ANTHROPIC_MODEL).
// İstemci ilk kullanımda oluşturulur: Cloudflare Workers'ta ortam değişkenleri
// modül yüklenirken değil, istek sırasında kesin olarak hazırdır.
let client;
const getClient = () => (client ||= new Anthropic()); // ANTHROPIC_API_KEY ortam değişkenini okur

const REGION_CONTEXT = {
  us: "United States (federal and state politics, US courts, US economy, US culture wars)",
  ca: "Canada (federal and provincial politics, including Quebec; Canadian economy and society)",
  uk: "United Kingdom (Westminster politics, devolved governments, UK economy and society)",
  eu: "European Union (EU institutions and policy, and debates shared across EU member states)",
};

const contentSchema = {
  type: "object",
  properties: Object.fromEntries(CONTENT_FIELDS.map((f) => [f, { type: "string" }])),
  required: CONTENT_FIELDS,
  additionalProperties: false,
};

// Yanıt biçimi API tarafından garanti edilir; JSON.parse hataları ortadan kalkar.
const CARD_SCHEMA = {
  type: "object",
  properties: {
    skip: { type: "boolean" },
    category: { type: "string", enum: CATEGORIES },
    content: {
      type: "object",
      properties: Object.fromEntries(LANGS.map((l) => [l.code, contentSchema])),
      required: LANGS.map((l) => l.code),
      additionalProperties: false,
    },
  },
  required: ["skip", "category", "content"],
  additionalProperties: false,
};

function buildPrompt(topic, region, { allowSkip }) {
  const langList = LANGS.map((l) => `${l.code} (${l.name})`).join(", ");
  const skipRule = allowSkip
    ? `Set skip=true (and leave every text field empty) if the headline is not debatable — a match score, weather, celebrity gossip, a single crime with no policy angle — or if it is fundamentally an unproven accusation against a named person that cannot be reframed as a policy question. Debatable sports or entertainment issues (rule changes, ethics, regulation) are fine.`
    : `Always set skip=false.`;

  return `You write debate cards for Reyy, a voting app. People see a sharp yes/no question, the strongest case for each side, and then vote.

REGION: ${REGION_CONTEXT[region] || region}
NEWS HEADLINE: "${topic}"

VOICE — bold and punchy, not bland:
- Write like a top op-ed headline writer. Confident, direct, zero hedging, zero filler.
- The title is a provocative yes/no question that makes people want to vote immediately (max 80 characters).
- Each argument hits hard: concrete stakes, real consequences, the line a passionate supporter or opponent would actually say. Max 2 short sentences.
- The summary gives the facts in 1–2 tight sentences: what happened and why it matters.
- The expert view adds a sharp, non-partisan insight (a trade-off, a number, a precedent). It must not quietly pick a side.

BALANCE — non-negotiable:
- Both sides get the strongest, most persuasive version of their case (steelman). Equal punch, equal length.
- "Sharp" applies equally to both sides. No strawmen, no sneering, no loaded labels for one side only.
- The title must not presuppose the answer.

LEGAL & SAFETY LIMITS (sharp tone never overrides these):
- Never present unproven allegations about a named person as fact. If the story is about an accusation against someone, reframe it as a policy or principle question.
- Respect the presumption of innocence in ongoing cases.
- No slurs, no dehumanising language, no mockery of protected groups. Attack ideas and policies, not identities.
- No private-life or health speculation about individuals.
- Expert role is a field of expertise (e.g. "Constitutional law scholar"), never a real person's name.

FIELDS (for every language):
- title, summary, forArgument (the case for "yes"), againstArgument (the case for "no"), expertRole, expertOpinion.

LANGUAGES: write the card natively in each of: ${langList}. Each version must read as if written by a native journalist for that audience — not a literal translation. Keep the meaning, the punch and the balance identical across languages. Use the local conventions for names of institutions where they exist.

category: the single best fit from the list.

${skipRule}`;
}

/**
 * @param {string} topic   Haber başlığı veya kısa konu
 * @param {string} region  Bölge kodu (us, ca, uk, eu)
 * @param {{ allowSkip?: boolean }} opts  allowSkip: uygun olmayan haberleri atlamaya izin ver (otomatik besleme)
 * @returns {Promise<{ skip: boolean, category: string, content: Record<string, Record<string,string>> }>}
 */
export async function generateCard(topic, region, { allowSkip = false } = {}) {
  const response = await getClient().messages.create({
    model: process.env.ANTHROPIC_MODEL || "claude-sonnet-4-6",
    max_tokens: 6000,
    messages: [{ role: "user", content: buildPrompt(topic, region, { allowSkip }) }],
    output_config: { format: { type: "json_schema", schema: CARD_SCHEMA } },
  });

  if (response.stop_reason === "refusal") throw new Error("AI declined this topic");
  if (response.stop_reason === "max_tokens") throw new Error("AI response was cut off");
  const textBlock = response.content.find((b) => b.type === "text");
  if (!textBlock) throw new Error("AI returned an empty response");
  return JSON.parse(textBlock.text);
}

export { Anthropic };
