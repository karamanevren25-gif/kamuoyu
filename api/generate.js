// Yönetici paneli için AI taslak üretimi.
// Yalnızca giriş yapmış yönetici çağırabilir (Supabase oturum anahtarı doğrulanır);
// aksi halde adresi bilen herkes API kredisini harcayabilirdi.

import { generateCard, Anthropic } from "./_lib/card.js";
import { verifyAdmin } from "./_lib/supabase.js";
import { REGION_CODES } from "../shared/config.js";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.status(405).json({ error: "Yalnızca POST destekleniyor" });
    return;
  }

  const user = await verifyAdmin(req).catch(() => null);
  if (!user) {
    res.status(401).json({ error: "Yetkisiz istek — yönetici girişi gerekli" });
    return;
  }

  const { topic, region } = req.body || {};
  if (!REGION_CODES.includes(region)) {
    res.status(400).json({ error: "Geçersiz bölge" });
    return;
  }
  if (!topic || typeof topic !== "string" || !topic.trim()) {
    res.status(400).json({ error: "Konu boş olamaz" });
    return;
  }
  if (topic.length > 1000) {
    res.status(400).json({ error: "Konu çok uzun (en fazla 1000 karakter)" });
    return;
  }

  if (!process.env.ANTHROPIC_API_KEY) {
    res.status(500).json({ error: "Sunucuda API anahtarı ayarlanmamış (ANTHROPIC_API_KEY)" });
    return;
  }

  try {
    const card = await generateCard(topic.trim(), region);
    res.status(200).json(card);
  } catch (e) {
    if (e instanceof Anthropic.RateLimitError) {
      res.status(429).json({ error: "AI servisi yoğun, biraz sonra tekrar dene" });
    } else if (e instanceof Anthropic.APIError) {
      res.status(502).json({ error: "AI servisi hatası", detail: e.message });
    } else {
      res.status(500).json({ error: "Beklenmeyen hata: " + e.message });
    }
  }
}
