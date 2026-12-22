# Reyy — Play Console rehberi (uluslararası sürüm)

Yeni AAB **gerekmez**: uygulama adı, ikon ve paket aynı; içerik web'den geliyor.
Aşağıdaki sırayla ilerle. Her adımın sonunda **Save** (Kaydet) de; en sonda değişiklikleri incelemeye gönder.

Dosyalar:
- `screenshots/` — her dil için 4 telefon ekran görüntüsü (1080×1920): `xx-1-welcome`, `xx-2-how`, `xx-3-card`, `xx-4-result`
- `feature-graphic-xx.png` — 1024×500 tanıtım görseli (her dil için)

> Not: Sonuç ekranı görüntülerindeki oy yüzdeleri ve sayıları **örnek** değerlerdir (gerçek oy göndermemek için). İstersen bu görselleri gerçek sonuçlar oluşunca yenileriz.

---

## 1) Ülkeler

**Test and release → Production → Countries / regions → Edit countries**

Seç:
- United States, Canada, United Kingdom
- AB'nin 27 ülkesi: Austria, Belgium, Bulgaria, Croatia, Cyprus, Czechia, Denmark, Estonia, Finland, France, Germany, Greece, Hungary, Ireland, Italy, Latvia, Lithuania, Luxembourg, Malta, Netherlands, Poland, Portugal, Romania, Slovakia, Slovenia, Spain, Sweden
- İsteğe bağlı (AB içeriği onlara da uyar): Norway, Iceland, Liechtenstein, Switzerland

Türkiye: içerik artık Türkiye için değil. Listeden çıkarırsan Türkiye'de yeni indirme olmaz (mevcut kullanıcılarda uygulama kalır). Karar senin.

## 2) Mağaza sayfası — varsayılan dil

**Grow users → Store presence → Main store listing**

1. Sayfanın üstündeki **Manage translations → Change default language** ile varsayılan dili **English (United States) – en-US** yap.
2. Aşağıdaki **EN** metinlerini ilgili kutulara yapıştır.
3. **Graphics** bölümünde: Feature graphic → `feature-graphic-en.png`; Phone screenshots → eski Türkçe görselleri sil, `en-1…en-4` yükle.

## 3) Çeviriler

**Manage translations → Add your own translations** ile şu dilleri ekle ve her birine ilgili metni + görselleri koy:

| Play dili | Metin | Görseller |
|---|---|---|
| French (France) – fr-FR | FR | `fr-*`, `feature-graphic-fr` |
| French (Canada) – fr-CA | FR | `fr-*`, `feature-graphic-fr` |
| German – de-DE | DE | `de-*`, `feature-graphic-de` |
| Spanish (Spain) – es-ES | ES | `es-*`, `feature-graphic-es` |
| Spanish (United States) – es-US | ES | `es-*`, `feature-graphic-es` |
| English (United Kingdom) – en-GB | EN | `en-*`, `feature-graphic-en` |

Türkçe (tr-TR) çeviri varsa sil — yoksa Türk kullanıcılar eski açıklamayı görür.

---

## EN

**App name** (max 30)
```
Reyy: Pick a Side
```

**Short description** (max 80)
```
Today's most divisive news as one sharp question. Both sides. Your vote.
```

**Full description**
```
Every day, the most divisive stories in the news become one sharp yes-or-no question.

Should the White House be allowed to stall congressional investigations? Should Canada impose life sentences without parole? Should the EU get tougher on Big Tech?

Reyy gives you the strongest case for each side, no spin and no strawmen, plus a short expert take. Then it's your call: swipe right to agree, left to disagree, down if you're not sure. The moment you vote, you see how everyone else voted.

WHY REYY
• Fresh debates every day from the United States, Canada, the United Kingdom and the European Union
• Both sides argued at full strength, side by side
• Instant results after every vote
• English, French, German and Spanish
• No account, no sign-up
• Look back at everything you've voted on

YOUR VOTE, YOUR BUSINESS
Reyy never asks for your name, email or phone number. Votes are linked to a random device ID, not to you.

Results show how Reyy users voted. They are not a scientific poll.

Pick a side.
```

## FR

**Nom de l'application**
```
Reyy : Choisis ton camp
```

**Description courte**
```
L'actu qui divise, en une question tranchée. Les deux camps. Ton vote.
```

**Description complète**
```
Chaque jour, les sujets d'actualité les plus clivants deviennent une question simple : oui ou non ?

La Maison-Blanche peut-elle bloquer les enquêtes du Congrès ? Le Canada doit-il imposer la perpétuité sans libération conditionnelle ? L'UE doit-elle frapper plus fort sur les géants de la tech ?

Reyy te donne le meilleur argument de chaque camp, sans parti pris ni caricature, plus l'éclairage rapide d'un expert. Ensuite, c'est à toi : glisse à droite pour être pour, à gauche pour être contre, vers le bas si tu hésites. Dès que tu votes, tu découvres ce que les autres ont voté.

POURQUOI REYY
• De nouveaux débats chaque jour : États-Unis, Canada, Royaume-Uni et Union européenne
• Les deux camps défendus avec la même force, côte à côte
• Les résultats dès ton vote
• En français, anglais, allemand et espagnol
• Sans compte, sans inscription
• Retrouve tous tes votes

TON VOTE T'APPARTIENT
Reyy ne te demande jamais ton nom, ton e-mail ou ton numéro. Les votes sont liés à un identifiant d'appareil aléatoire, pas à toi.

Les résultats reflètent les votes des utilisateurs de Reyy. Ce n'est pas un sondage scientifique.

Choisis ton camp.
```

## DE

**App-Name**
```
Reyy: Bezieh Stellung
```

**Kurzbeschreibung**
```
Die strittigsten News als eine klare Frage. Beide Seiten. Deine Stimme.
```

**Vollständige Beschreibung**
```
Jeden Tag werden die strittigsten Themen aus den Nachrichten zu einer klaren Frage: Ja oder Nein?

Darf das Weiße Haus Untersuchungen des Kongresses ausbremsen? Soll Kanada lebenslange Haft ohne Bewährung verhängen? Soll die EU härter gegen Big Tech vorgehen?

Reyy zeigt dir das stärkste Argument jeder Seite, ohne Spin und ohne Strohmann, dazu eine kurze Experteneinschätzung. Dann entscheidest du: nach rechts wischen für Dafür, nach links für Dagegen, nach unten, wenn du unsicher bist. Sobald du abstimmst, siehst du, wie alle anderen abgestimmt haben.

WARUM REYY
• Jeden Tag neue Debatten aus den USA, Kanada, Großbritannien und der Europäischen Union
• Beide Seiten mit voller Kraft, direkt nebeneinander
• Ergebnisse sofort nach jeder Abstimmung
• Auf Deutsch, Englisch, Französisch und Spanisch
• Kein Konto, keine Anmeldung
• Alle deine Abstimmungen im Überblick

DEINE STIMME GEHÖRT DIR
Reyy fragt nie nach deinem Namen, deiner E-Mail-Adresse oder Telefonnummer. Stimmen sind mit einer zufälligen Geräte-ID verknüpft, nicht mit dir.

Die Ergebnisse zeigen, wie Reyy-Nutzer abgestimmt haben. Sie sind keine repräsentative Umfrage.

Bezieh Stellung.
```

## ES

**Nombre de la aplicación**
```
Reyy: Elige un lado
```

**Descripción breve**
```
Las noticias que más dividen, en una pregunta directa. Dos lados. Tu voto.
```

**Descripción completa**
```
Cada día, las noticias que más dividen se convierten en una pregunta directa: ¿sí o no?

¿Puede la Casa Blanca frenar las investigaciones del Congreso? ¿Debe Canadá imponer la cadena perpetua sin libertad condicional? ¿Debe la UE ser más dura con las grandes tecnológicas?

Reyy te da el argumento más fuerte de cada lado, sin manipulación ni caricaturas, y una breve opinión experta. Después decides tú: desliza a la derecha para estar a favor, a la izquierda para estar en contra, hacia abajo si no lo tienes claro. En cuanto votas, ves cómo han votado los demás.

POR QUÉ REYY
• Debates nuevos cada día de Estados Unidos, Canadá, Reino Unido y la Unión Europea
• Los dos lados defendidos con la misma fuerza, uno junto al otro
• Resultados al instante después de cada voto
• En español, inglés, francés y alemán
• Sin cuenta, sin registro
• Consulta todo lo que has votado

TU VOTO ES TUYO
Reyy nunca te pide tu nombre, correo electrónico ni teléfono. Los votos se vinculan a un identificador aleatorio del dispositivo, no a ti.

Los resultados muestran cómo han votado los usuarios de Reyy. No son una encuesta científica.

Elige un lado.
```

---

## 4) Uygulama içeriği (App content)

**Policy and programs → App content**

### Privacy policy
`https://reyyapp.com/privacy.html`

### Target audience and content
- Hedef yaş: **18 and over** (gizlilik politikası 16 yaş altını kapsam dışı tutuyor; siyasi içerik nedeniyle 18+ en güvenlisi).
- "Appeals to children": **No**.

### Content rating
Anketi yeniden doldur (kategori: **News / Reference** veya mevcut kategori). Kullanıcılar birbirleriyle iletişim kurmuyor, kullanıcı içeriği paylaşmıyor, konum paylaşımı yok. Haber/siyasi tartışma içeriği var.

### News app
Soru gelirse: Reyy haber yayıncısı değil; haberleri tartışma sorusuna dönüştürür ve kaynağı gösterir. "Is your app a news app?" sorusuna **No** cevabı uygun; kategori "News & Magazines" ise Google "Yes" isteyebilir, o durumda yayıncı iletişim bilgisi (reyyappmedia@gmail.com, web sitesi) gerekir.

### Data safety

**Data collection and security**
- Does your app collect or share any of the required user data types? → **Yes**
- Is all of the user data collected by your app encrypted in transit? → **Yes**
- Which of the following methods of account creation does your app support? → **My app does not allow users to create an account** (yönetici girişi kullanıcıya açık değil)
- Do you provide a way for users to request that their data is deleted? → **Yes** (gizlilik politikasındaki e-posta ile)

**Data types** — sadece şunları işaretle:

| Kategori → Tür | Collected | Shared | Ephemeral | Required / Optional | Amaç (Purpose) |
|---|---|---|---|---|---|
| Personal info → **Political or religious beliefs** | Yes | No | No | Optional | App functionality, Analytics |
| App activity → **App interactions** | Yes | No | No | Required | App functionality, Analytics, Fraud prevention, security, and compliance |
| Device or other IDs → **Device or other IDs** | Yes | No | No | Required | App functionality, Fraud prevention, security, and compliance |

Açıklamalar:
- *Political beliefs*: kullanıcının bir tartışma sorusuna verdiği oy siyasi görüş sayılır. "Optional" çünkü oy vermek kullanıcının seçimi.
- *App interactions*: oylar ve sayfa görüntüleme istatistikleri (Vercel Analytics, çerezsiz).
- *Device or other IDs*: tarayıcıda üretilen rastgele cihaz kimliği. IP adresi kötüye kullanımı önlemek için ~24 saat tutulup siliniyor; Google bunu bu kategori altında beyan etmeyi kabul ediyor.
- **Shared = No**: Supabase, Vercel ve Anthropic "hizmet sağlayıcı" (processor) olarak çalışıyor; Google'ın tanımına göre bu "paylaşım" sayılmaz. Veriler satılmıyor ve reklam için kullanılmıyor.

İşaretlenmeyecekler: konum, kişi bilgileri (ad, e-posta, telefon), finans, sağlık, mesajlar, fotoğraf/video, ses, dosyalar, takvim, kişiler, web geçmişi, çökme kayıtları.

### Ads
Uygulamada reklam yoksa → **No, my app does not contain ads**.

---

## 5) Yayına gönder

**Publishing overview → Send changes for review** (sol menüde). İnceleme genelde 1–3 gün sürer; mağaza metni ve ülke değişiklikleri için yeni sürüm yüklemen gerekmez.
