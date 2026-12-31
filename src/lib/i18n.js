// Arayüz metinleri. Her anahtar her dilde bulunmalı; eksik olursa İngilizce gösterilir.
// {n}, {m}, {pf}, {pa} gibi yer tutucular t() ile doldurulur.

import { LANG_CODES, DEFAULT_LANG, REGIONS } from "../../shared/config.js";

const STRINGS = {
  en: {
    agree: "Agree", disagree: "Disagree", noOpinion: "No opinion",
    all: "All",
    expertView: "EXPERT VIEW",
    source: "Source",
    loading: "Loading topics…",
    loadingShort: "Loading…",
    results: "Results",
    voteSaved: "Your vote is in",
    you: "YOU",
    peopleVoted: "{n} people voted",
    peopleVoted1: "1 person voted",
    resultsUnavailable: "Results can't be shown right now",
    disclaimer: "Results reflect Reyy users' votes. This is not a scientific poll.",
    share: "Share",
    continue: "Next",
    shareWithResult: "{title}\n\n{pf}% agree, {pa}% disagree. Where do you stand? Vote on Reyy 👇",
    shareNoResult: "{title}\n\nWhere do you stand? Vote on Reyy 👇",
    linkCopied: "Link copied ✓",
    shareCta: "Where do you stand?",
    history: "My votes",
    historyEmpty: "You haven't voted yet.\nSwipe a card to start!",
    yourVote: "Your vote: {label}",
    votesCount: "{n} votes",
    back: "← Back to topics",
    offline: "Can't reach the topics right now.\nCheck your connection and try again.",
    noTopics: "No live topics for this region yet.\nNew ones are on the way.",
    retry: "Retry",
    allVoted: "That's all for now — you've voted on everything!\nNew topics will show up here.",
    filterEmpty: "Nothing in this filter.\nPick another category or go back to \"All\".",
    doneTitle: "You're all caught up",
    doneNote: "New topics will show up here. 👋",
    otherCategories: "See other categories",
    counter: "{m} left",
    counterVoted: "{n} voted · {m} left",
    rateLimited: "You're voting too fast. Wait a moment and try again.",
    hintTitle: "How it works",
    hintRight: "Swipe right →",
    hintLeft: "Swipe left →",
    hintDown: "Swipe down →",
    hintNote: "You can also use the buttons below the card (or ← ↓ → on a keyboard). Both sides' best arguments are right under the card.",
    hintBtn: "Got it, let's go →",
    about: "About", privacy: "Privacy",
    settings: "Language & region",
    welcomeTitle: "Pick a side.",
    welcomeSub: "The day's most divisive questions. The strongest case for each side. Your vote.",
    chooseLang: "Language",
    chooseRegion: "Your region",
    start: "Start voting →",
    save: "Save",
  },
  fr: {
    agree: "Pour", disagree: "Contre", noOpinion: "Sans avis",
    all: "Tout",
    expertView: "AVIS D'EXPERT",
    source: "Source",
    loading: "Chargement des sujets…",
    loadingShort: "Chargement…",
    results: "Résultats",
    voteSaved: "Ton vote est enregistré",
    you: "TOI",
    peopleVoted: "{n} personnes ont voté",
    peopleVoted1: "1 personne a voté",
    resultsUnavailable: "Résultats indisponibles pour le moment",
    disclaimer: "Résultats des votes des utilisateurs de Reyy. Ce n'est pas un sondage scientifique.",
    share: "Partager",
    continue: "Suivant",
    shareWithResult: "{title}\n\n{pf} % pour, {pa} % contre. Et toi ? Vote sur Reyy 👇",
    shareNoResult: "{title}\n\nEt toi, tu en penses quoi ? Vote sur Reyy 👇",
    linkCopied: "Lien copié ✓",
    shareCta: "Et toi, tu votes quoi ?",
    history: "Mes votes",
    historyEmpty: "Tu n'as pas encore voté.\nFais glisser une carte pour commencer !",
    yourVote: "Ton vote : {label}",
    votesCount: "{n} votes",
    back: "← Retour aux sujets",
    offline: "Impossible de charger les sujets.\nVérifie ta connexion et réessaie.",
    noTopics: "Aucun sujet en ligne pour cette région.\nD'autres arrivent bientôt.",
    retry: "Réessayer",
    allVoted: "C'est tout pour l'instant — tu as tout voté !\nLes nouveaux sujets apparaîtront ici.",
    filterEmpty: "Rien dans ce filtre.\nChoisis une autre catégorie ou reviens à « Tout ».",
    doneTitle: "Tu es à jour",
    doneNote: "Les nouveaux sujets apparaîtront ici. 👋",
    otherCategories: "Voir d'autres catégories",
    counter: "{m} restants",
    counterVoted: "{n} votés · {m} restants",
    rateLimited: "Tu votes trop vite. Attends un instant et réessaie.",
    hintTitle: "Comment ça marche",
    hintRight: "Glisse à droite →",
    hintLeft: "Glisse à gauche →",
    hintDown: "Glisse vers le bas →",
    hintNote: "Tu peux aussi utiliser les boutons sous la carte (ou ← ↓ → au clavier). Les meilleurs arguments des deux camps sont juste en dessous.",
    hintBtn: "Compris, c'est parti →",
    about: "À propos", privacy: "Confidentialité",
    settings: "Langue et région",
    welcomeTitle: "Choisis ton camp.",
    welcomeSub: "Les questions qui divisent. Le meilleur argument de chaque camp. Ton vote.",
    chooseLang: "Langue",
    chooseRegion: "Ta région",
    start: "Commencer →",
    save: "Enregistrer",
  },
  de: {
    agree: "Dafür", disagree: "Dagegen", noOpinion: "Keine Meinung",
    all: "Alle",
    expertView: "EXPERTENSICHT",
    source: "Quelle",
    loading: "Themen werden geladen…",
    loadingShort: "Lädt…",
    results: "Ergebnis",
    voteSaved: "Deine Stimme zählt",
    you: "DU",
    peopleVoted: "{n} Stimmen abgegeben",
    peopleVoted1: "1 Stimme abgegeben",
    resultsUnavailable: "Ergebnis gerade nicht verfügbar",
    disclaimer: "Ergebnisse der Reyy-Nutzer. Keine repräsentative Umfrage.",
    share: "Teilen",
    continue: "Weiter",
    shareWithResult: "{title}\n\n{pf} % dafür, {pa} % dagegen. Und du? Stimm auf Reyy ab 👇",
    shareNoResult: "{title}\n\nWo stehst du? Stimm auf Reyy ab 👇",
    linkCopied: "Link kopiert ✓",
    shareCta: "Und wo stehst du?",
    history: "Meine Stimmen",
    historyEmpty: "Du hast noch nicht abgestimmt.\nWisch eine Karte, um loszulegen!",
    yourVote: "Deine Stimme: {label}",
    votesCount: "{n} Stimmen",
    back: "← Zurück zu den Themen",
    offline: "Themen können gerade nicht geladen werden.\nPrüf deine Verbindung und versuch es erneut.",
    noTopics: "Noch keine Themen für diese Region.\nNeue sind unterwegs.",
    retry: "Erneut versuchen",
    allVoted: "Das war's fürs Erste — du hast über alles abgestimmt!\nNeue Themen erscheinen hier.",
    filterEmpty: "Nichts in diesem Filter.\nWähl eine andere Kategorie oder geh zurück zu „Alle“.",
    doneTitle: "Du bist auf dem neuesten Stand",
    doneNote: "Neue Themen erscheinen hier. 👋",
    otherCategories: "Andere Kategorien ansehen",
    counter: "noch {m}",
    counterVoted: "{n} abgestimmt · noch {m}",
    rateLimited: "Du stimmst zu schnell ab. Warte kurz und versuch es erneut.",
    hintTitle: "So funktioniert's",
    hintRight: "Nach rechts wischen →",
    hintLeft: "Nach links wischen →",
    hintDown: "Nach unten wischen →",
    hintNote: "Du kannst auch die Buttons unter der Karte nutzen (oder ← ↓ → auf der Tastatur). Die stärksten Argumente beider Seiten stehen direkt darunter.",
    hintBtn: "Verstanden, los geht's →",
    about: "Über uns", privacy: "Datenschutz",
    settings: "Sprache & Region",
    welcomeTitle: "Bezieh Stellung.",
    welcomeSub: "Die Fragen, die spalten. Das stärkste Argument jeder Seite. Deine Stimme.",
    chooseLang: "Sprache",
    chooseRegion: "Deine Region",
    start: "Jetzt abstimmen →",
    save: "Speichern",
  },
  es: {
    agree: "A favor", disagree: "En contra", noOpinion: "Sin opinión",
    all: "Todo",
    expertView: "OPINIÓN EXPERTA",
    source: "Fuente",
    loading: "Cargando temas…",
    loadingShort: "Cargando…",
    results: "Resultados",
    voteSaved: "Tu voto está registrado",
    you: "TÚ",
    peopleVoted: "{n} personas votaron",
    peopleVoted1: "1 persona votó",
    resultsUnavailable: "No se pueden mostrar los resultados ahora",
    disclaimer: "Resultados de los votos de usuarios de Reyy. No es una encuesta científica.",
    share: "Compartir",
    continue: "Siguiente",
    shareWithResult: "{title}\n\n{pf} % a favor, {pa} % en contra. ¿Y tú? Vota en Reyy 👇",
    shareNoResult: "{title}\n\n¿De qué lado estás? Vota en Reyy 👇",
    linkCopied: "Enlace copiado ✓",
    shareCta: "¿Y tú de qué lado estás?",
    history: "Mis votos",
    historyEmpty: "Aún no has votado.\n¡Desliza una tarjeta para empezar!",
    yourVote: "Tu voto: {label}",
    votesCount: "{n} votos",
    back: "← Volver a los temas",
    offline: "No se pueden cargar los temas.\nRevisa tu conexión e inténtalo de nuevo.",
    noTopics: "Todavía no hay temas para esta región.\nPronto habrá más.",
    retry: "Reintentar",
    allVoted: "Eso es todo por ahora: ¡has votado en todo!\nLos nuevos temas aparecerán aquí.",
    filterEmpty: "No hay nada en este filtro.\nElige otra categoría o vuelve a «Todo».",
    doneTitle: "Estás al día",
    doneNote: "Los nuevos temas aparecerán aquí. 👋",
    otherCategories: "Ver otras categorías",
    counter: "quedan {m}",
    counterVoted: "{n} votados · quedan {m}",
    rateLimited: "Estás votando demasiado rápido. Espera un momento y vuelve a intentarlo.",
    hintTitle: "Cómo funciona",
    hintRight: "Desliza a la derecha →",
    hintLeft: "Desliza a la izquierda →",
    hintDown: "Desliza hacia abajo →",
    hintNote: "También puedes usar los botones bajo la tarjeta (o ← ↓ → en el teclado). Los mejores argumentos de ambos lados están justo debajo.",
    hintBtn: "Entendido, vamos →",
    about: "Acerca de", privacy: "Privacidad",
    settings: "Idioma y región",
    welcomeTitle: "Elige un lado.",
    welcomeSub: "Las preguntas que dividen. El mejor argumento de cada lado. Tu voto.",
    chooseLang: "Idioma",
    chooseRegion: "Tu región",
    start: "Empezar a votar →",
    save: "Guardar",
  },
};

const REGION_NAMES = {
  en: { us: "United States", ca: "Canada", uk: "United Kingdom", eu: "European Union" },
  fr: { us: "États-Unis", ca: "Canada", uk: "Royaume-Uni", eu: "Union européenne" },
  de: { us: "USA", ca: "Kanada", uk: "Vereinigtes Königreich", eu: "Europäische Union" },
  es: { us: "Estados Unidos", ca: "Canadá", uk: "Reino Unido", eu: "Unión Europea" },
};

const CATEGORY_NAMES = {
  en: { politics: "Politics", economy: "Economy", law: "Law & Justice", world: "World", health: "Health", education: "Education", environment: "Environment", tech: "Tech", society: "Society", culture: "Culture", sports: "Sports", other: "Other" },
  fr: { politics: "Politique", economy: "Économie", law: "Justice", world: "International", health: "Santé", education: "Éducation", environment: "Environnement", tech: "Tech", society: "Société", culture: "Culture", sports: "Sport", other: "Autre" },
  de: { politics: "Politik", economy: "Wirtschaft", law: "Recht", world: "Welt", health: "Gesundheit", education: "Bildung", environment: "Umwelt", tech: "Technik", society: "Gesellschaft", culture: "Kultur", sports: "Sport", other: "Sonstiges" },
  es: { politics: "Política", economy: "Economía", law: "Justicia", world: "Internacional", health: "Salud", education: "Educación", environment: "Medio ambiente", tech: "Tecnología", society: "Sociedad", culture: "Cultura", sports: "Deportes", other: "Otros" },
};

const pick = (table, lang) => table[lang] || table[DEFAULT_LANG];

/** Arayüz metni: t("fr", "peopleVoted", { n: 12 }) */
export function t(lang, key, vars) {
  let s = pick(STRINGS, lang)[key];
  if (s === undefined) s = STRINGS[DEFAULT_LANG][key];
  if (s === undefined) return key;
  if (vars) s = s.replace(/\{(\w+)\}/g, (m, k) => (vars[k] !== undefined ? String(vars[k]) : m));
  return s;
}

export const regionName = (lang, code) => pick(REGION_NAMES, lang)[code] || code;
export const categoryName = (lang, key) => pick(CATEGORY_NAMES, lang)[key] || key;

/** Tarayıcı dilinden desteklenen bir dil seç. */
export function detectLang() {
  try {
    const list = (navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language]) || [];
    for (const l of list) {
      const code = String(l || "").slice(0, 2).toLowerCase();
      if (LANG_CODES.includes(code)) return code;
    }
  } catch (e) { /* yoksay */ }
  return DEFAULT_LANG;
}

/** Saat dilimi ve tarayıcı dilinden muhtemel bölgeyi tahmin et (kullanıcı değiştirebilir). */
export function guessRegion() {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
    const locale = (navigator.language || "").toUpperCase();
    if (locale.endsWith("-CA") || /^America\/(Toronto|Vancouver|Edmonton|Winnipeg|Halifax|St_Johns|Regina|Montreal)/.test(tz)) return "ca";
    if (locale.endsWith("-GB") || tz === "Europe/London") return "uk";
    if (tz.startsWith("Europe/")) return "eu";
    if (tz.startsWith("America/") || tz.startsWith("US/") || tz.startsWith("Pacific/Honolulu")) return "us";
  } catch (e) { /* yoksay */ }
  return REGIONS[0].code;
}
