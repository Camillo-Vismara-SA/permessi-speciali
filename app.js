"use strict";

/* ============================================================================
   Portale Vismara — portale tecnico aziendale di Camillo Vismara SA
   (permessi speciali, veicoli, combinazioni carichi, libro tecnico…)
   Frontend statico (GitHub Pages) + Supabase (Auth, database, Storage).
   La sicurezza vera è nel database (RLS): qui la UI nasconde solo ciò che
   il ruolo "viewer" (solo visualizzazione) non può fare comunque.
   Tre ruoli: amministratore (tutto, anche Impostazioni/accessi),
   gestore (veicoli, permessi, file, lettura automatica) e
   solo visualizzazione (consulta, non modifica).
   ============================================================================ */

const COMPANY_NAME = "Camillo Vismara SA";
const APP_NAME = "Portale Vismara";
const APP_SUBTITLE = "Portale tecnico aziendale";
const COPYRIGHT_TEXT = `© ${new Date().getFullYear()} Portale Vismara · Camillo Vismara SA — Sacha Vismara · Tutti i diritti riservati`;
function copyrightFooter() {
  return `<footer class="app-footer">${COPYRIGHT_TEXT}</footer>`;
}
// Logo aziendale fornito da Sacha (PNG ottimizzato, incorporato come data URI:
// la pubblicazione via snapshot GitHub accetta solo file di testo).
const LOGO_DATA_URI = "data:image/png;base64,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";
const LOGO_SYMBOL_DATA_URI = "data:image/png;base64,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";

const STORAGE_BUCKET = "permit-files";
const DEFAULT_ORANGE_THRESHOLD = 30;
const DEFAULT_WARNING_DAYS = [30, 14, 7, 3];
const BOOK_MAX_BYTES = 50 * 1024 * 1024; // libro tecnico: 50 MB (52428800 byte, max piano gratuito)

/* ============================================================================
   Logica date pura (testabile anche con Node, senza browser).
   Confronto per giorno civile nel fuso Europe/Zurich: un permesso che
   scade "oggi" è ancora valido oggi (in scadenza), scaduto da domani.
   ============================================================================ */

// Data civile odierna a Zurigo, come "YYYY-MM-DD".
function todayZurichISO(now = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Zurich",
    year: "numeric", month: "2-digit", day: "2-digit",
  }).formatToParts(now);
  const get = (type) => parts.find((p) => p.type === type).value;
  return `${get("year")}-${get("month")}-${get("day")}`;
}

// Accetta "YYYY-MM-DD" (anche con ora, viene presa la parte data) oppure
// un oggetto Date (convertito nel giorno civile di Zurigo).
// Restituisce { y, m, d } oppure null se non valida.
function parseCivilDate(value) {
  if (!value) return null;
  let iso;
  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) return null;
    iso = todayZurichISO(value);
  } else {
    iso = String(value).slice(0, 10);
  }
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) return null;
  const y = Number(match[1]), m = Number(match[2]), d = Number(match[3]);
  const check = new Date(Date.UTC(y, m - 1, d));
  if (check.getUTCFullYear() !== y || check.getUTCMonth() !== m - 1 || check.getUTCDate() !== d) {
    return null;
  }
  return { y, m, d };
}

function civilDayNumber({ y, m, d }) {
  return Math.floor(Date.UTC(y, m - 1, d) / 86400000);
}

// Giorni civili da `today` alla scadenza: 0 = scade oggi, -1 = scaduto ieri.
// `today` è opzionale (default: oggi a Zurigo); nei test si passa una data finta.
function daysUntil(expiry, today) {
  const exp = parseCivilDate(expiry);
  if (!exp) return null;
  const ref = parseCivilDate(today || todayZurichISO());
  if (!ref) return null;
  return civilDayNumber(exp) - civilDayNumber(ref);
}

// Stato scadenza: 'scaduto' | 'in-scadenza' | 'valido'.
// In scadenza = scade entro `threshold` giorni (incluso oggi e il giorno
// esatto della soglia). Senza data valida: 'valido' (la scadenza è
// obbligatoria nel form, qui è solo una rete di sicurezza).
function permitStatus(expiry, threshold = DEFAULT_ORANGE_THRESHOLD, today) {
  const days = daysUntil(expiry, today);
  if (days === null) return "valido";
  if (days < 0) return "scaduto";
  const limit = Number.isFinite(Number(threshold)) ? Number(threshold) : DEFAULT_ORANGE_THRESHOLD;
  if (days <= limit) return "in-scadenza";
  return "valido";
}

// Esportazione per i test Node (nel browser `module` non esiste).
if (typeof module !== "undefined" && module.exports) {
  module.exports = { daysUntil, permitStatus, todayZurichISO, parseCivilDate, parsePermitText,
    bulkPlateKey, classifyBulkRows, bulkSummary, serializeBulkDraft, deserializeBulkDraft, matchBulkFiles,
    activityVerb, activityEntityLabel, activityActorLabel, formatActivityDateTime,
    activityDetailLines, activityMatches,
    routeHashFor, parseRouteHash, isPortalHistoryEntry, sameHistoryScreen,
    BOOK_MAX_BYTES, bookFileTooBig, normalizeBookText, bookSearchTerms,
    bookSnippetHTML, isBooksTableMissing, comboResult, seedComboRule };
}
/* ============================================================================
   Lettura automatica GRATUITA dei permessi (OCR nel browser).
   Nessun servizio a pagamento, nessuna chiave API, nessun documento
   inviato a terzi: pdf.js estrae il testo dai PDF, Tesseract.js fa OCR
   su foto/scansioni, tutto sul dispositivo dell'admin.
   Il parser qui sotto è puro (testabile con Node): dal testo letto
   propone i campi, ma NON salva mai da solo — l'admin conferma/corregge.
   Calibrato sul formato reale "Permesso speciale" Cantone Ticino
   (Validità con due date, Permesso n°, Targa CH TI ..., deroghe in
   tabella con "n" = normale/nessuna eccezione) + varianti DE/FR.
   ============================================================================ */

const OCR_CANTONS = ["AG","AI","AR","BE","BL","BS","FR","GE","GL","GR","JU","LU","NE","NW","OW","SG","SH","SO","SZ","TG","TI","UR","VD","VS","ZG","ZH"];
const OCR_CANTON_NAMES = {
  ticino: "Cantone Ticino", zurigo: "Cantone Zurigo", zürich: "Cantone Zurigo",
  berna: "Cantone Berna", bern: "Cantone Berna", lucerna: "Cantone Lucerna",
  luzern: "Cantone Lucerna", grigioni: "Cantone Grigioni", graubünden: "Cantone Grigioni",
  "san gallo": "Cantone San Gallo", "st. gallen": "Cantone San Gallo",
  argovia: "Cantone Argovia", aargau: "Cantone Argovia", valles: "Cantone Vallese",
  valais: "Cantone Vallese", wallis: "Cantone Vallese", vaud: "Cantone Vaud",
  friburgo: "Cantone Friburgo", fribourg: "Cantone Friburgo", neuchâtel: "Cantone Neuchâtel",
  ginevra: "Cantone Ginevra", genève: "Cantone Ginevra", uri: "Cantone Uri",
  schwyz: "Cantone Svitto", svitto: "Cantone Svitto", zug: "Cantone Zugo",
  soletta: "Cantone Soletta", solothurn: "Cantone Soletta", turgovia: "Cantone Turgovia",
  thurgau: "Cantone Turgovia", giura: "Cantone Giura", jura: "Cantone Giura",
};
const OCR_KNOWN_BRANDS = [
  "Liebherr", "Rigaudo", "Goldhofer", "Faymonville", "Nooteboom", "Scheuerle",
  "Broshuis", "Kässbohrer", "Schmitz", "Krone", "Fliegl", "Meiller", "Palfinger",
  "Hiab", "Fassi", "Tadano", "Grove", "Kato", "Terex", "Scania", "Volvo",
  "Mercedes-Benz", "Mercedes", "Iveco", "Renault", "MAN", "DAF", "Caterpillar",
  "Komatsu", "Hitachi", "JCB", "Manitou", "Merlo", "Dieci", "Faresin",
];

function ocrCleanText(text) {
  return String(text || "")
    .replace(/\r/g, "\n")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

// "30.00" / "30,00" / "1'234.5" -> numero, oppure null.
function ocrNumber(raw) {
  if (raw === null || raw === undefined) return null;
  const cleaned = String(raw).replace(/['’\s]/g, "").replace(",", ".");
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : null;
}

const OCR_MONTHS = {
  gennaio: 1, gen: 1, januar: 1, jan: 1, janvier: 1, janv: 1,
  febbraio: 2, feb: 2, februar: 2, février: 2, févr: 2, fevr: 2,
  marzo: 3, mar: 3, märz: 3, mars: 3,
  aprile: 4, apr: 4, april: 4, avril: 4, avr: 4,
  maggio: 5, mag: 5, mai: 5,
  giugno: 6, giu: 6, juni: 6, jun: 6, juin: 6,
  luglio: 7, lug: 7, juli: 7, jul: 7, juillet: 7, juil: 7,
  agosto: 8, ago: 8, august: 8, aug: 8, août: 8, aout: 8,
  settembre: 9, set: 9, september: 9, sep: 9, septembre: 9, sept: 9,
  ottobre: 10, ott: 10, oktober: 10, okt: 10, octobre: 10, oct: 10,
  novembre: 11, nov: 11, november: 11, novembre_fr: 11,
  dicembre: 12, dic: 12, dezember: 12, dez: 12, décembre: 12, déc: 12, dec: 12,
};

// Tutte le date nel testo, con posizione: [{iso, index, raw}]
function ocrFindDates(text) {
  const found = [];
  const push = (y, m, d, index, raw) => {
    const iso = `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    if (parseCivilDate(iso)) found.push({ iso, index, raw });
  };
  let match;
  const numeric = /\b(\d{1,2})[.\/-](\d{1,2})[.\/-](\d{4})\b/g;
  while ((match = numeric.exec(text)) !== null) {
    push(Number(match[3]), Number(match[2]), Number(match[1]), match.index, match[0]);
  }
  const isoRe = /\b(\d{4})-(\d{2})-(\d{2})\b/g;
  while ((match = isoRe.exec(text)) !== null) {
    push(Number(match[1]), Number(match[2]), Number(match[3]), match.index, match[0]);
  }
  const monthNames = Object.keys(OCR_MONTHS).filter((k) => !k.endsWith("_fr")).join("|");
  const named = new RegExp(`\\b(\\d{1,2})\\.?\\s+(${monthNames})\\.?\\s+(\\d{4})\\b`, "gi");
  while ((match = named.exec(text)) !== null) {
    const m = OCR_MONTHS[match[2].toLowerCase()];
    if (m) push(Number(match[3]), m, Number(match[1]), match.index, match[0]);
  }
  return found.sort((a, b) => a.index - b.index);
}

// Prima data dopo una delle etichette (entro `window` caratteri).
function ocrDateAfterLabel(text, dates, labelRe, window = 90) {
  const m = labelRe.exec(text);
  if (!m) return null;
  const from = m.index + m[0].length;
  return dates.find((d) => d.index >= from && d.index <= from + window) || null;
}

// Numero con unità dopo un'etichetta deroghe. "n" (= normale) -> null.
// Cerca solo nella stessa "cella": si ferma alla prossima etichetta nota.
function ocrDerogation(text, labelRe, unitRe, min, max) {
  // Prova tutte le occorrenze: la prima può essere la riga "Genere
  // dell'eccezione: Lunghezza, larghezza, peso" senza valori.
  const globalRe = new RegExp(labelRe.source, labelRe.flags.includes("g") ? labelRe.flags : labelRe.flags + "g");
  let m;
  while ((m = globalRe.exec(text)) !== null) {
    const value = ocrDerogationAt(text, m, unitRe, min, max);
    if (value !== null) return value;
  }
  return null;
}

function ocrDerogationAt(text, m, unitRe, min, max) {
  const rest = text.slice(m.index + m[0].length, m.index + m[0].length + 90);
  // Taglia alla prossima etichetta di campo, per non rubare il suo valore.
  const cut = rest.search(/\b(lunghezza|larghezza|altezza|sporgenza|velocit|peso|carico|länge|breite|höhe|gewicht|achslast|longueur|largeur|hauteur|poids|charge)\b/i);
  const segment = cut > 0 ? rest.slice(0, cut) : rest;
  const numRe = new RegExp(`(\\d{1,3}(?:[.,]\\d{1,2})?)\\s*${unitRe}\\b`, "i");
  const nm = numRe.exec(segment);
  if (!nm) return null;
  const value = ocrNumber(nm[1]);
  if (value === null || value < min || value > max) return null;
  return value;
}

function parsePermitText(rawText) {
  const text = ocrCleanText(rawText);
  const lower = text.toLowerCase();
  const fields = {
    plate: "", brand: "", model: "", vehicleType: "", vehicleName: "",
    permitName: "", issuer: "", permitNumber: "",
    issueDate: "", expiryDate: "", validityStart: "",
    length_m: null, width_m: null, height_m: null,
    weight_t: null, axle_load_t: null,
    otherDerogations: "", notes: "",
  };
  const found = [];
  const mark = (key, label) => { if (!found.includes(label)) found.push(label); };

  /* ---- Date: validità (due date), scadenza, rilascio ---- */
  const dates = ocrFindDates(text);
  // "Validità 06.02.2026 05.02.2027" (formato Ticino): inizio + scadenza.
  const validityMatch = /validit[aà]|gültigkeit|validité/i.exec(text);
  if (validityMatch) {
    const after = dates.filter(
      (d) => d.index > validityMatch.index && d.index < validityMatch.index + 120);
    if (after.length >= 2) {
      fields.validityStart = after[0].iso;
      fields.expiryDate = after[1].iso;
      mark("expiryDate", "Scadenza");
    } else if (after.length === 1) {
      fields.expiryDate = after[0].iso;
      mark("expiryDate", "Scadenza");
    }
  }
  if (!fields.expiryDate) {
    const expiry = ocrDateAfterLabel(text, dates,
      /scadenza|valido\s+fino(?:\s+al)?|gültig\s+bis|ablauf(?:datum)?|valable\s+jusqu(?:'au|au)|échéance|echeance/i);
    if (expiry) { fields.expiryDate = expiry.iso; mark("expiryDate", "Scadenza"); }
  }
  // Rilascio: etichetta esplicita, altrimenti "Luogo, data" (es. Camorino, 04.02.2026).
  const issue = ocrDateAfterLabel(text, dates,
    /rilasciat[oa](?:\s+il)?|data\s+(?:di\s+)?rilascio|ausgestellt(?:\s+am)?|délivré(?:\s+le)?|delivre(?:\s+le)?/i);
  if (issue && issue.iso !== fields.expiryDate) {
    fields.issueDate = issue.iso; mark("issueDate", "Data rilascio");
  }
  if (!fields.issueDate) {
    const placeDate = /\b[A-ZÀ-Þ][a-zà-ÿ' -]{2,30},\s*(\d{1,2}[.\/-]\d{1,2}[.\/-]\d{4})/.exec(text);
    if (placeDate) {
      const d = dates.find((x) => x.raw === placeDate[1]);
      if (d && d.iso !== fields.expiryDate) {
        fields.issueDate = d.iso; mark("issueDate", "Data rilascio");
      }
    }
  }
  if (!fields.issueDate && fields.validityStart) {
    fields.issueDate = fields.validityStart;
  }
  // Ultima rete: se restano date plausibili non spiegate, la più lontana
  // nel futuro è probabilmente la scadenza (mai date di footer vecchie).
  if (!fields.expiryDate && dates.length) {
    const today = todayZurichISO();
    const future = dates.filter((d) => d.iso >= today);
    if (future.length) {
      fields.expiryDate = future[future.length - 1].iso;
      mark("expiryDate", "Scadenza (da verificare)");
    }
  }

  /* ---- Targa svizzera: CH TI 283867 / TI 283867 / TI-283867 ---- */
  const plateRe = new RegExp(
    `\\b(?:CH\\s*)?(${OCR_CANTONS.join("|")})[\\s-]?(\\d{3,6})\\b`);
  const plateMatch = plateRe.exec(text.toUpperCase());
  if (plateMatch) {
    fields.plate = `${plateMatch[1]} ${plateMatch[2]}`;
    mark("plate", "Targa");
  }

  /* ---- Numero permesso: "Permesso n° D 000381 2026" ---- */
  const numberMatch =
    /(?:permesso\s*n[°ºo.]?|n[°ºo.]\s*permesso|bewilligung\s*(?:nr\.?|n[°ºo.])|autorisation\s*n[°ºo.]?)[^A-Z0-9]{0,3}([A-Z]?\s?\d[\d\s/-]{3,14}\d)/i
      .exec(text);
  if (numberMatch) {
    fields.permitNumber = numberMatch[1].replace(/\s+/g, " ").trim();
    mark("permitNumber", "Numero permesso");
  }

  /* ---- Ente / cantone ---- */
  if (/sezione della circolazione/i.test(text) && /ticino/i.test(text)) {
    fields.issuer = "Cantone Ticino — Sezione della circolazione";
    mark("issuer", "Ente");
  } else {
    for (const [name, label] of Object.entries(OCR_CANTON_NAMES)) {
      if (lower.includes(name)) { fields.issuer = label; mark("issuer", "Ente"); break; }
    }
    if (!fields.issuer) {
      const ustra = /ufficio federale delle strade|bundesamt für strassen|astra|ustra/i.exec(text);
      if (ustra) { fields.issuer = "USTRA (federale)"; mark("issuer", "Ente"); }
    }
  }

  /* ---- Tipo veicolo, marca, modello ---- */
  const typeRules = [
    // Autogru PRIMA di rimorchio/semirimorchio: sul documento è spesso
    // «macchina semovente» e nel testo compare anche «rimorchio» generico,
    // che altrimenti vinceva e categorizzava le autogru come rimorchi.
    [/gru\s+(?:a\s+torre|da\s+cantiere)|turmdrehkran|grue\s+à\s+tour/i, "gru-torre"],
    [/auto[-\s]?gru|autogrù|gru\s+(?:semovente|mobile)|(?:macchina|veicolo|mezzo)\s+semovente|kranwagen|mobilkran|fahrzeugkran|autokran|grue\s+(?:mobile|automotrice)/i, "autogru"],
    [/sollevatore|carrello elevatore|gabelstapler|chariot élévateur/i, "sollevatore"],
    [/escavatore|bagger|pelleteuse/i, "escavatore"],
    // «semovente» da solo (OCR può perdere «macchina»): dopo sollevatore/
    // escavatore espliciti, prima di rimorchio/semirimorchio generici.
    [/semovente/i, "autogru"],
    [/semirimorchio|sattelanhänger|sattelanhanger|semi-remorque/i, "semirimorchio"],
    [/rimorchio|anhänger|anhanger|remorque/i, "rimorchio"],
    [/autocarro|lastwagen|camion/i, "autocarro"],
    [/furgone|lieferwagen|fourgon/i, "furgone"],
  ];
  for (const [re, type] of typeRules) {
    if (re.test(text)) { fields.vehicleType = type; mark("vehicleType", "Tipo veicolo"); break; }
  }
  // Marca: valore dopo "Marca/Marke/Marque" (stessa riga o riga dopo),
  // altrimenti marca nota presente nel testo.
  const brandLabel = /marca|marke|marque/i.exec(text);
  if (brandLabel) {
    const after = text.slice(brandLabel.index + brandLabel[0].length,
      brandLabel.index + brandLabel[0].length + 120);
    const candidate = after
      .split("\n").map((s) => s.trim())
      .find((s) => /^[A-ZÀ-Þ][A-ZÀ-Þ0-9&.' -]{1,30}$/.test(s) && !/^(targa|schild|plaque|genere|art|genre)$/i.test(s));
    if (candidate) { fields.brand = candidate; mark("brand", "Marca"); }
  }
  if (!fields.brand) {
    const known = OCR_KNOWN_BRANDS.find((b) =>
      new RegExp(`\\b${b.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i").test(text));
    if (known) { fields.brand = known; mark("brand", "Marca"); }
  }
  const modelMatch = /(?:modello|modell|modèle|modele|typ)\s*[:.]?\s+([A-Z0-9][A-Z0-9 .\/-]{1,24})/i.exec(text);
  if (modelMatch && !/^(di|del|della|trasporto)/i.test(modelMatch[1].trim())) {
    fields.model = modelMatch[1].trim();
    mark("model", "Modello");
  }
  if (fields.brand || fields.vehicleType) {
    const typeLabel = fields.vehicleType === "gru-torre" ? "Gru a torre"
      : fields.vehicleType
        ? fields.vehicleType.charAt(0).toUpperCase() + fields.vehicleType.slice(1) : "";
    fields.vehicleName = [typeLabel, fields.brand, fields.model].filter(Boolean).join(" ").trim();
  }

  /* ---- Deroghe (tabella Ticino: "n" = normale, si ignora) ---- */
  fields.length_m = ocrDerogation(text, /lunghezza|länge|longueur/i, "m", 5, 60);
  if (fields.length_m !== null) mark("length_m", "Lunghezza");
  fields.width_m = ocrDerogation(text, /larghezza|breite|largeur/i, "m", 2, 6);
  if (fields.width_m !== null) mark("width_m", "Larghezza");
  fields.height_m = ocrDerogation(text, /altezza|höhe|hauteur/i, "m", 2.5, 6);
  if (fields.height_m !== null) mark("height_m", "Altezza");
  fields.weight_t = ocrDerogation(text,
    /peso\s+del\s+convoglio|peso\s+totale|gesamtgewicht|poids\s+total|peso/i, "(?:t|ton|1(?=[\\s:]))", 10, 300);
  if (fields.weight_t !== null) mark("weight_t", "Peso");
  fields.axle_load_t = ocrDerogation(text,
    /carico\s+sull'asse|carico\s+assi|achslast|achslast|charge\s+par\s+essieu/i, "t", 5, 30);
  if (fields.axle_load_t !== null) mark("axle_load_t", "Carico asse");

  /* ---- Nome permesso, eccezione, ore autorizzate ---- */
  if (/permesso\s+speciale|sonderbewilligung|autorisation\s+spéciale/i.test(text)) {
    fields.permitName = "Permesso speciale";
    mark("permitName", "Nome permesso");
  }
  const otherBits = [];
  const exceptionAt = /genere\s+dell'eccezione/i.exec(text);
  if (exceptionAt) {
    const segment = text.slice(exceptionAt.index, exceptionAt.index + 220);
    const kindLine = segment.split("\n").find((line) =>
      ["lunghezza", "larghezza", "altezza", "peso"].filter((k) =>
        new RegExp(`\\b${k}\\b`, "i").test(line)).length >= 2) || "";
    const kinds = ["lunghezza", "larghezza", "altezza", "peso", "sporgenza"]
      .filter((k) => new RegExp(`\\b${k}\\b`, "i").test(kindLine));
    if (kinds.length) otherBits.push(`Eccezione: ${kinds.join(", ")}`);
  }
  const hoursMatch = /(?:ore\s+)?autorizzate\s*[:.]?\s*(\d{1,2}[:.]\d{2})\s+(\d{1,2}[:.]\d{2})/i.exec(text);
  if (hoursMatch) otherBits.push(`Ore autorizzate ${hoursMatch[1]}–${hoursMatch[2]}`);
  if (otherBits.length) {
    fields.otherDerogations = otherBits.join("; ");
    mark("otherDerogations", "Altre deroghe");
  }

  return { fields, found, text };
}

/* ============================================================================
   Caricamento multiplo: logica pura di controllo (testabile con Node).
   Classifica ogni riga letta prima del salvataggio: pronta, da
   controllare, targa già esistente (aggancia), possibile doppione nel
   gruppo o già nel portale, non valida (es. scadenza mancante).
   Niente viene salvato in automatico: l'utente controlla e conferma.
   ============================================================================ */

const BULK_MAX_FILES = 50;

function bulkPlateKey(plate) {
  return String(plate || "").toUpperCase().replace(/^CH\s*/, "").replace(/[\s-]/g, "");
}

function bulkPermitNumberKey(number) {
  return String(number || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
}

function bulkRowVehicleName(row) {
  const f = (row && row.fields) || {};
  if (f.vehicleName && String(f.vehicleName).trim()) return String(f.vehicleName).trim();
  const bits = [f.vehicleType, f.brand, f.model].filter(Boolean).join(" ").trim();
  if (bits) return bits.charAt(0).toUpperCase() + bits.slice(1);
  const fromFile = String((row && row.fileName) || "")
    .replace(/\.[a-z0-9]{2,5}$/i, "").replace(/[_-]+/g, " ").trim();
  return fromFile || "";
}

// Bozza del caricamento multiplo salvata sul dispositivo (solo dati
// letti, MAI i file): se la finestra si chiude o la pagina si ricarica,
// riaprendo si riprende il controllo e si riselezionano i file originali.
function serializeBulkDraft(rows, savedAt) {
  const pending = (rows || []).filter((r) => r && !r.saved);
  if (!pending.length) return null;
  return {
    version: 1,
    savedAt: savedAt || new Date().toISOString(),
    rows: pending.map((r) => ({
      fileName: r.fileName || (r.file && r.file.name) || "permesso",
      fileSize: r.file ? r.file.size : (r.fileSize || null),
      fields: { ...(r.fields || {}) },
      found: Array.isArray(r.found) ? [...r.found] : [],
      readError: r.readError || "",
      // L'errore "file da riselezionare" non va salvato: al ripristino
      // viene rimesso finché il file non è riagganciato.
      fileError: r.fileMissing ? "" : (r.fileError || ""),
      included: r.included !== false,
      saveError: r.saveError || "",
    })),
  };
}

function deserializeBulkDraft(draft) {
  if (!draft || draft.version !== 1 || !Array.isArray(draft.rows)) return null;
  const rows = draft.rows.filter((r) => r && typeof r === "object").map((r) => ({
    file: null,
    fileName: String(r.fileName || "permesso"),
    fileSize: r.fileSize || null,
    fields: { ...(r.fields || {}) },
    found: Array.isArray(r.found) ? r.found : [],
    readError: r.readError || "",
    fileError: r.fileError || "File originale da riselezionare per poter salvare",
    fileMissing: !r.fileError,
    included: r.included !== false,
    saved: false,
    saveError: r.saveError || "",
    savedVehicleId: null, savedPermitId: null,
    createdVehicle: false, attachKind: "", uploadedPath: null,
  }));
  return rows.length ? rows : null;
}

// Riaggancia i file riselezionati alle righe della bozza, per nome
// (e dimensione se nota). Restituisce quante righe hanno ritrovato il file.
function matchBulkFiles(rows, files) {
  const pool = Array.from(files || []);
  let matched = 0;
  for (const row of rows || []) {
    if (!row || row.saved || row.file) continue;
    let idx = pool.findIndex((f) => f.name === row.fileName
      && (!row.fileSize || f.size === row.fileSize));
    if (idx < 0) idx = pool.findIndex((f) => f.name === row.fileName);
    if (idx < 0) continue;
    const [file] = pool.splice(idx, 1);
    row.file = file;
    row.fileSize = file.size;
    row.fileMissing = false;
    if (/riselezionare/i.test(row.fileError || "")) row.fileError = "";
    matched += 1;
  }
  return matched;
}

// rows: [{ fileName, fields, included?, readError?, fileError?, saved? }]
// Restituisce un array parallelo: { code, label, reasons, valid,
// existingVehicleId, plateKey }.
function classifyBulkRows(rows, existingVehicles = [], existingPermits = []) {
  const vehicleByPlate = new Map();
  for (const v of existingVehicles || []) {
    if (v && !v.is_archived && bulkPlateKey(v.plate)) {
      vehicleByPlate.set(bulkPlateKey(v.plate), v);
    }
  }
  const existingPermitKeys = new Set();
  for (const p of existingPermits || []) {
    const vehicle = (existingVehicles || []).find((v) => v && v.id === p.vehicle_id);
    const plateKey = vehicle ? bulkPlateKey(vehicle.plate) : "";
    const numberKey = bulkPermitNumberKey(p.permit_number);
    if (plateKey && numberKey) existingPermitKeys.add(`${plateKey}|${numberKey}`);
  }

  const seenPlateExpiry = new Map();
  const seenNumber = new Map();

  return (rows || []).map((row, index) => {
    const f = (row && row.fields) || {};
    const plateKey = bulkPlateKey(f.plate);
    const numberKey = bulkPermitNumberKey(f.permitNumber);
    const reasons = [];
    let invalid = false;
    let duplicate = false;

    if (row && row.fileError) { invalid = true; reasons.push(row.fileError); }
    if (!parseCivilDate(f.expiryDate)) {
      invalid = true;
      reasons.push("Scadenza mancante o non letta: inseriscila a mano");
    }
    if (f.issueDate && f.expiryDate && f.issueDate > f.expiryDate) {
      invalid = true;
      reasons.push("Data di rilascio dopo la scadenza: controlla le date");
    }
    if (!bulkRowVehicleName(row)) {
      invalid = true;
      reasons.push("Nome veicolo mancante");
    }
    if (!plateKey) reasons.push("Targa non letta: verrà creato un veicolo nuovo senza targa");
    if (row && row.readError) reasons.push(`Lettura non riuscita (${row.readError}): compila a mano`);

    const existing = plateKey ? vehicleByPlate.get(plateKey) || null : null;
    if (existing) {
      reasons.push(`Targa già registrata: aggancia a «${existing.name || "veicolo esistente"}»`);
    }
    if (plateKey && numberKey && existingPermitKeys.has(`${plateKey}|${numberKey}`)) {
      duplicate = true;
      reasons.push("Possibile doppione: questo numero permesso è già nel portale per questa targa");
    }

    // Doppioni nel gruppo: stessa targa+scadenza oppure stesso numero.
    // Solo le righe incluse (o già salvate) "occupano" il posto: se
    // escludi la prima, la seconda torna utilizzabile.
    const participates = !row || row.included !== false || row.saved;
    if (plateKey && parseCivilDate(f.expiryDate)) {
      const key = `${plateKey}|${f.expiryDate}`;
      if (seenPlateExpiry.has(key) && seenPlateExpiry.get(key) !== index) {
        duplicate = true;
        reasons.push("Possibile doppione nel gruppo: stessa targa e stessa scadenza di un altro file");
      } else if (participates) {
        seenPlateExpiry.set(key, index);
      }
    }
    if (numberKey) {
      if (seenNumber.has(numberKey) && seenNumber.get(numberKey) !== index) {
        duplicate = true;
        reasons.push("Possibile doppione nel gruppo: stesso numero permesso di un altro file");
      } else if (participates) {
        seenNumber.set(numberKey, index);
      }
    }

    let code, label;
    if (invalid) { code = "invalid"; label = "⚠️ Da correggere"; }
    else if (duplicate) { code = "duplicate"; label = "⚠️ Possibile doppione"; }
    else if (existing) { code = "existing"; label = "🚛 Veicolo già esistente"; }
    else if (!plateKey || (row && row.readError)) { code = "check"; label = "👀 Da controllare"; }
    else { code = "ready"; label = "✅ Pronto"; }

    return {
      code, label, reasons,
      valid: !invalid && !duplicate,
      existingVehicleId: existing ? existing.id : null,
      plateKey,
    };
  });
}

function bulkSummary(rows, classifications) {
  const summary = {
    total: (rows || []).length, includedValid: 0, newVehicles: 0,
    attached: 0, duplicates: 0, invalid: 0, excluded: 0, saved: 0, errors: 0,
  };
  const newPlates = new Set();
  (rows || []).forEach((row, i) => {
    const c = classifications[i] || {};
    if (row.saved) summary.saved += 1;
    if (row.saveError) summary.errors += 1;
    if (c.code === "duplicate") summary.duplicates += 1;
    if (c.code === "invalid") summary.invalid += 1;
    if (row.included === false) { summary.excluded += 1; return; }
    if (!c.valid || row.saved) return;
    summary.includedValid += 1;
    if (c.existingVehicleId) summary.attached += 1;
    else if (c.plateKey) newPlates.add(c.plateKey);
    else summary.newVehicles += 1; // senza targa: un veicolo per riga
  });
  summary.newVehicles += newPlates.size;
  return summary;
}



/* ============================================================================
   Tipi veicolo e icone SVG disegnate inline.
   Stile coerente: tratto antracite, carrozzeria giallo RAL 1007,
   vetri azzurro chiaro, su fondo giallo chiaro (vedi styles.css).
   ============================================================================ */

const VEHICLE_TYPES = [
  { value: "autogru", label: "Autogru" },
  { value: "gru-torre", label: "Gru a torre" },
  { value: "autocarro", label: "Autocarro" },
  { value: "semirimorchio", label: "Semirimorchio" },
  { value: "rimorchio", label: "Rimorchio" },
  { value: "sollevatore", label: "Sollevatore" },
  { value: "escavatore", label: "Escavatore" },
  { value: "furgone", label: "Furgone" },
];
const VEHICLE_TYPE_LABELS = Object.fromEntries(VEHICLE_TYPES.map((t) => [t.value, t.label]));

function vehicleTypeLabel(type) {
  if (!type) return "Altro";
  const cat = (typeof state!=="undefined"&&state.categories)?state.categories.find(c=>c.slug===type):null;
  if (cat) return cat.label;
  if (VEHICLE_TYPE_LABELS[type]) return VEHICLE_TYPE_LABELS[type];
  // Tipo personalizzato scritto dall'admin: prima lettera maiuscola.
  const custom = String(type).trim();
  return custom.charAt(0).toUpperCase() + custom.slice(1);
}

/* Categorie veicoli modificabili dall'admin (Impostazioni -> Personalizza).
   Finche la migrazione personalizza non e eseguita valgono queste. */
const DEFAULT_CATEGORIES = VEHICLE_TYPES.map((t,i)=>({id:"seed-"+t.value,slug:t.value,label:t.label,icon:t.value,sort_order:i}));
function vehicleCategories(){
  const rows=(typeof state!=="undefined"&&state.categories&&state.categories.length)?state.categories:DEFAULT_CATEGORIES;
  return [...rows].sort((a,b)=>(a.sort_order??0)-(b.sort_order??0));
}
function vehicleTypes(){ return vehicleCategories().map(c=>({value:c.slug,label:c.label})); }
function categoryBySlug(slug){ return vehicleCategories().find(c=>c.slug===slug)||null; }

/* Menu personalizzabile: ordine/visibilita salvati in DB dall'admin. */
const MENU_SECTIONS=[
  {view:"panoramica",label:"Scadenze permessi",shortLabel:"Scadenze",icon:"📋",
   description:"Permessi speciali in scadenza, scaduti e validi, dal più urgente."},
  {view:"veicoli",label:"Veicoli",shortLabel:"Veicoli",icon:"🚛",
   description:"Registro mezzi, schede tecniche, permessi e file di ogni veicolo."},
  {view:"combinazioni",label:"Combinazioni carichi utili",shortLabel:"Combinazioni",icon:"combinazioni",
   description:"Trattore + semirimorchio: carico utile, limiti e combinazioni vietate."},
  {view:"libro-tecnico",label:"Libro tecnico",shortLabel:"Libro tecnico",icon:"📖",
   description:"Documenti tecnici PDF con ricerca parole chiave per pagina."},
  {view:"ttpcp",label:"Pesi TTPCP",shortLabel:"TTPCP",icon:"⚖️",
   description:"Peso totale per veicolo, ricercabile per numero o nome."},
  {view:"numeri",label:"Numeri e picchetto",shortLabel:"Numeri",icon:"📞",
   description:"Picchetto officina, soccorso stradale ed emergenze: chiama diretto."},
  {view:"cronologia",label:"Cronologia",shortLabel:"Cronologia",icon:"🕘",
   description:"Chi ha creato, modificato o eliminato cosa nel portale."},
];
const HOME_SECTION={view:"home",label:"Home",shortLabel:"Home",icon:"🏠",
  description:"La schermata iniziale del Portale Vismara."};
const SETTINGS_SECTION={view:"impostazioni",label:"Impostazioni",shortLabel:"Impostazioni",icon:"⚙️",
  description:"Notifiche, persone con accesso e personalizzazione del portale."};
const PROFILE_SECTION={view:"profilo",label:"Profilo",shortLabel:"Profilo",icon:"👤",
  description:"I tuoi dati, la vista semplice e la password."};
const DEFAULT_MENU_CONFIG=MENU_SECTIONS.map(m=>({view:m.view,visible:true}));
function normalizeMenuConfig(cfg){
  const out=[]; const seen=new Set();
  (Array.isArray(cfg)?cfg:[]).forEach(r=>{ if(r&&MENU_SECTIONS.some(m=>m.view===r.view)&&!seen.has(r.view)){seen.add(r.view);out.push({view:r.view,visible:r.visible!==false});} });
  // Sezioni nuove (non ancora nella config salvata): inserite dopo la
  // sezione precedente nell'ordine di default, non in fondo al menu.
  MENU_SECTIONS.forEach((m,i)=>{
    if(seen.has(m.view)) return;
    let at=0;
    for(let j=i-1;j>=0;j--){
      const k=out.findIndex(r=>r.view===MENU_SECTIONS[j].view);
      if(k>=0){ at=k+1; break; }
    }
    out.splice(at,0,{view:m.view,visible:true});
  });
  return out;
}
function menuConfig(){ return normalizeMenuConfig(typeof state!=="undefined"?state.menuConfig:null); }
function menuSectionVisible(view){ const r=menuConfig().find(x=>x.view===view); return !r||r.visible; }
/* Sezioni visibili a questo utente, nell'ordine scelto in Personalizza.
   Home, Impostazioni (solo admin) e Profilo non sono personalizzabili:
   restano sempre raggiungibili, cosi nessuno resta fuori. */
function visibleMenuSections(){
  return menuConfig().filter(r=>r.visible).map(r=>MENU_SECTIONS.find(m=>m.view===r.view))
    .filter(m=>m && (m.view!=="cronologia" || canViewHistory()));
}
function portalSections(){
  const out=[HOME_SECTION,...visibleMenuSections()];
  if(isAdmin()) out.push(SETTINGS_SECTION);
  out.push(PROFILE_SECTION);
  return out;
}
/* Barra in basso (telefono): Home, Scadenze, Veicoli, Combinazioni
   se visibili; gli spazi liberi si riempiono con le altre sezioni
   visibili, e l'ultima voce e sempre «Altro» (elenco completo). */
function bottomNavSections(){
  const preferred=["home","panoramica","veicoli","combinazioni"];
  const all=portalSections();
  const picked=[];
  preferred.forEach(v=>{ const m=all.find(x=>x.view===v); if(m) picked.push(m); });
  all.forEach(m=>{ if(picked.length<4 && !picked.includes(m)) picked.push(m); });
  return picked.slice(0,4);
}

/* Combinazioni carichi utili: replica sezione CARICO VismarAPP.
   Seed incorporato; admin puo modificarlo in Personalizza (DB). */
const COMBO_TRACTORS=[
 ["t-109","Volvo FMX","109",8540,false],["t-072","Volvo FMX","072",8560,false],
 ["t-217","Volvo FMX","217",8715,false],["t-220","Renault Linea","220",8000,false],
 ["t-027","Volvo FH500","027",10300],["t-289","Volvo FH650","289",10420],
 ["t-273","Mercedes SLT","273",14610],["t-121","Scania R500","121",15615],
 ["t-043","Volvo FH750 no gru","043",13480],["t-0431","Volvo FH750 con gru","043.1",20140],
].map((r,i)=>({id:r[0],kind:"tractor",name:r[1],code:r[2],tare_kg:r[3],permit44:false,sort_order:i}));
/* Flag "puo andare a 44 ton": sta sul SEMIRIMORCHIO (correzione Sacha
   2026-12-23), non sul trattore. Default acceso tranne Biga e Muller (36t);
   l'admin lo corregge in Personalizza. */
const COMBO_TRAILERS=[
 ["s-zorzi125","Zorzi 12.5m","Tutti",6060,true],["s-zorzi13","Zorzi 13m","106",5850,true],
 ["s-merker","Merker 13m","033",7120,true],["s-biga-corta","Biga corta","097",4900,false],
 ["s-biga-lunga","Biga lunga","050",5600,false],["s-sans-corto","Sansavini corto","85",4820,true],
 ["s-sans-lungo","Sansavini lungo","081",6020,true],["s-carlux","Carlux Telonato","049",7900,true],
 ["s-muller","Müller","067",3100,false],["s-bertoja1","Bertoja 1","222",9600,true],
 ["s-bertoja2","Bertoja 2","232",9200,true],["s-gold1","Goldhofer 1","052",11920,true],
 ["s-gold2","Goldhofer 2","100",9900,true],["s-rigaudo1","Rigaudo 1","040",14920,true],
 ["s-rigaudo2","Rigaudo 2","131",9400,true],["s-rigaudo3","Rigaudo 3","113",12660,true],
 ["s-fay1","Faymonville 1","073",14640,true],["s-fay2","Faymonville 2","283",17400,true],
 ["s-nooteboom","Nooteboom","277",29300,true],
].map((r,i)=>({id:r[0],kind:"trailer",name:r[1],code:r[2],tare_kg:r[3],permit44:r[4],sort_order:i}));
function seedComboRule(tractorId,trailerId){
  const light=["t-109","t-072","t-217","t-220"], fh750=["t-043","t-0431"];
  const mid=["t-027","t-289","t-273"];
  if(trailerId==="s-biga-corta"||trailerId==="s-biga-lunga") return {status:"allowed",limit_tons:36};
  if(trailerId==="s-fay1") return {status:"allowed",limit_tons:light.includes(tractorId)?36:40};
  if(trailerId==="s-muller"){
    if(tractorId==="t-109"||tractorId==="t-220"||mid.includes(tractorId)) return {status:"forbidden",limit_tons:40};
    return {status:"allowed",limit_tons:36};
  }
  if(trailerId==="s-gold1"||trailerId==="s-nooteboom")
    return fh750.includes(tractorId)?{status:"allowed",limit_tons:40}:{status:"forbidden",limit_tons:40};
  if((trailerId==="s-zorzi13"||trailerId==="s-merker")&&fh750.includes(tractorId))
    return {status:"forbidden",limit_tons:40};
  return {status:"allowed",limit_tons:40};
}
const SEED_COMBO_RULES=[];
COMBO_TRACTORS.forEach(t=>COMBO_TRAILERS.forEach(tr=>{
  const r=seedComboRule(t.id,tr.id);
  SEED_COMBO_RULES.push({tractor_id:t.id,trailer_id:tr.id,status:r.status,limit_tons:r.limit_tons});
}));
function comboVehicles(kind){
  const rows=(typeof state!=="undefined"&&state.comboVehicles&&state.comboVehicles.length)?state.comboVehicles:[...COMBO_TRACTORS,...COMBO_TRAILERS];
  return rows.filter(v=>v.kind===kind).sort((a,b)=>(a.sort_order??0)-(b.sort_order??0));
}
function comboRule(tractorId,trailerId){
  const rules=(typeof state!=="undefined"&&state.comboRules&&state.comboRules.length)?state.comboRules:SEED_COMBO_RULES;
  return rules.find(r=>r.tractor_id===tractorId&&r.trailer_id===trailerId)||{status:"allowed",limit_tons:40};
}
function comboResult(tractor,trailer,permit44Checked){
  if(!tractor||!trailer) return null;
  const rule=comboRule(tractor.id,trailer.id);
  const tara=Number(tractor.tare_kg||0)+Number(trailer.tare_kg||0);
  if(rule.status==="forbidden") return {forbidden:true,tara,limitTons:null,useful:null,permit44Eligible:false};
  const baseLimit=Number(rule.limit_tons)===36?36:40;
  const eligible=Boolean(trailer.permit44)&&baseLimit!==36;
  const limitTons=eligible&&permit44Checked?44:baseLimit;
  return {forbidden:false,tara,baseLimit,limitTons,useful:limitTons*1000-tara,permit44Eligible:eligible};
}
/* Pesi TTPCP e Numeri/picchetto: dati esatti dalla VismarAPP di Sacha.
   Seed incorporato; admin puo modificarli in Personalizza (DB). */
const TTPCP_SEED=[
  [19,"Volvo 4 assi",32],[21,"Renault Lander",18],[27,"Volvo FH12 500",26],
  [33,"Merker",36],[40,"Rigaudo 1",46],[43,"Volvo Fassi",26],
  [49,"Carlux telonato",36],[50,"Biga lunga",29],[52,"Goldhofer 1",47],
  [67,"Müller",18],[72,"Volvo FMX",18],[73,"Faymonville 1",43],
  [80,"Scania 4 assi",32],[81,"Sansavini 1",36],[85,"Sansavini 2",38],
  [97,"Biga corta",29],[100,"Goldhofer 2",40],[106,"Zorzi",37.5],
  [109,"Volvo FMX",18],[113,"Rigaudo 3",47],[121,"Scania Palfinger",26],
  [123,"Zorzi",37.5],[124,"Zorzi",37.5],[129,"Zorzi",37.5],
  [131,"Rigaudo 2",42],[132,"Iveco 5ton",5],[133,"Zorzi",37.5],
  [134,"Zorzi",37.5],[161,"Zorzi",37.5],[162,"Zorzi",37.5],
  [163,"Zorzi",37.5],[216,"Volvo FM 3 assi",26],[217,"Volvo FMX",18],
  [220,"Volvo linea",18],[222,"Bertoja 1",36],[232,"Bertoja 2",36],
  [272,"Man Palfinger",32],[273,"Mercedes 4 assi",32],
  [277,"Nooteboom 4+2",78],[283,"Faymonville 2",82],
].map((r,i)=>({id:"seed-ttpcp-"+r[0],fleet_number:String(r[0]),vehicle_name:r[1],
  weight_tons:r[2],sort_order:i}));
const CONTACT_SEED=[
  ["officina","Picchetto Officina","Assistenza tecnica 24/7","+41 79 528 03 41"],
  ["officina","Soccorso Stradale Agustoni","Recupero mezzi pesanti","+41 91 604 20 00"],
  ["officina","Wolfi Soccorso Stradale","Officina mobile / Recupero","+41 91 880 55 55"],
  ["emergenza","Polizia","","117"],
  ["emergenza","Pompieri","","118"],
  ["emergenza","Ambulanza","","144"],
].map((r,i)=>({id:"seed-contact-"+i,group_key:r[0],name:r[1],description:r[2],
  phone:r[3],sort_order:i}));
function ttpcpRows(){
  const rows=(typeof state!=="undefined"&&state.ttpcpWeights&&state.ttpcpWeights.length)
    ?state.ttpcpWeights:TTPCP_SEED;
  return [...rows].sort((a,b)=>
    (parseInt(a.fleet_number,10)||0)-(parseInt(b.fleet_number,10)||0)
    || String(a.vehicle_name).localeCompare(String(b.vehicle_name),"it"));
}
function contactRows(){
  const rows=(typeof state!=="undefined"&&state.contacts&&state.contacts.length)
    ?state.contacts:CONTACT_SEED;
  return [...rows].sort((a,b)=>(a.sort_order??0)-(b.sort_order??0));
}
function ttpcpFilter(rows,query){
  const q=normalizeText(query||"").trim();
  if(!q) return rows;
  return rows.filter(r=>q.split(/\s+/).every(w=>
    normalizeText(`${r.fleet_number} ${r.vehicle_name}`).includes(w)));
}
function contactTelHref(contact){
  const raw=String(contact.phone||"").replace(/[^+0-9]/g,"");
  return "tel:"+raw;
}
function fmtTons(value){
  const n=Number(value);
  return (Number.isFinite(n)?String(n).replace(".",","):String(value))+" t";
}
if (typeof module !== "undefined" && module.exports) {
  module.exports = { ...module.exports, COMBO_TRACTORS, COMBO_TRAILERS, SEED_COMBO_RULES, DEFAULT_CATEGORIES, APP_NAME, MENU_SECTIONS, normalizeMenuConfig, TTPCP_SEED, CONTACT_SEED, ttpcpFilter, contactTelHref, fmtTons };
}
function isCustomizeTableMissing(error){
  const text=`${error&&error.code?error.code:""} ${error&&error.message?error.message:""}`;
  return /42P01|PGRST205|portal_customization|vehicle_categories|combination_vehicles|combination_rules/i.test(text);
}
function isReferenceTableMissing(error){
  const text=`${error&&error.code?error.code:""} ${error&&error.message?error.message:""}`;
  return /42P01|PGRST205|ttpcp_weights|portal_contacts/i.test(text);
}

const ICON_INK = "#232323";
const ICON_BODY = "#E49E00";
const ICON_BODY_LIGHT = "#F5C542";
const ICON_GLASS = "#D9EDF7";

function svgWheel(cx, cy = 56, r = 7) {
  return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${ICON_INK}"/>
    <circle cx="${cx}" cy="${cy}" r="${(r * 0.45).toFixed(1)}" fill="#FFFFFF"/>
    <circle cx="${cx}" cy="${cy}" r="${(r * 0.18).toFixed(1)}" fill="${ICON_INK}"/>`;
}
const SVG_GROUND = `<line x1="4" y1="64" x2="116" y2="64" stroke="${ICON_INK}" stroke-width="2.5" stroke-linecap="round" opacity="0.35"/>`;
const SVG_STROKE = `stroke="${ICON_INK}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"`;

const VEHICLE_ICONS = {
  // Autogru: telaio con cabina, stabilizzatori, ralla e braccio
  // telescopico sollevato con cavo e gancio.
  autogru: `
    ${SVG_GROUND}
    <line x1="20" y1="52" x2="13" y2="62" ${SVG_STROKE}/>
    <line x1="68" y1="52" x2="75" y2="62" ${SVG_STROKE}/>
    <line x1="8" y1="63" x2="18" y2="63" ${SVG_STROKE}/>
    <line x1="70" y1="63" x2="80" y2="63" ${SVG_STROKE}/>
    <rect x="8" y="45" width="88" height="8" rx="2" fill="${ICON_BODY}" ${SVG_STROKE}/>
    <path d="M78 45 V31 h11 l9 9 v5 z" fill="${ICON_BODY}" ${SVG_STROKE}/>
    <path d="M82 35 h6 l6 6 h-12 z" fill="${ICON_GLASS}" ${SVG_STROKE}/>
    <rect x="24" y="34" width="12" height="11" rx="2" fill="${ICON_INK}"/>
    <rect x="36" y="37" width="18" height="8" rx="2" fill="${ICON_BODY_LIGHT}" ${SVG_STROKE}/>
    <polygon points="43,40 100,7 105,13 49,44" fill="${ICON_BODY}" ${SVG_STROKE}/>
    <line x1="62" y1="29" x2="97" y2="10" stroke="${ICON_INK}" stroke-width="2"/>
    <line x1="102" y1="11" x2="102" y2="30" stroke="${ICON_INK}" stroke-width="2.5"/>
    <path d="M102 30 v4 a4 4 0 1 1 -4 -4" fill="none" ${SVG_STROKE}/>
    ${svgWheel(26)}${svgWheel(58)}${svgWheel(88)}`,

  // Gru a torre da cantiere: base a croce, torre a traliccio, braccio
  // orizzontale con tiranti, controbraccio con contrappesi, carrello,
  // cavo e gancio.
  "gru-torre": `
    ${SVG_GROUND}
    <line x1="26" y1="63" x2="58" y2="63" ${SVG_STROKE}/>
    <line x1="32" y1="63" x2="38" y2="56" stroke="${ICON_INK}" stroke-width="2.5"/>
    <line x1="52" y1="63" x2="46" y2="56" stroke="${ICON_INK}" stroke-width="2.5"/>
    <rect x="34" y="52" width="16" height="6" fill="${ICON_BODY}" ${SVG_STROKE}/>
    <line x1="37" y1="52" x2="37" y2="18" ${SVG_STROKE}/>
    <line x1="47" y1="52" x2="47" y2="18" ${SVG_STROKE}/>
    <path d="M37 48 l10 -6 l-10 -6 l10 -6 l-10 -6 l10 -6" fill="none" stroke="${ICON_INK}" stroke-width="2"/>
    <polygon points="37,18 47,18 42,7" fill="${ICON_BODY}" ${SVG_STROKE}/>
    <rect x="48" y="18" width="9" height="9" fill="${ICON_GLASS}" ${SVG_STROKE}/>
    <line x1="14" y1="16" x2="112" y2="16" ${SVG_STROKE}/>
    <line x1="47" y1="21" x2="112" y2="21" stroke="${ICON_INK}" stroke-width="2.5"/>
    <path d="M52 21 l8 -5 l8 5 l8 -5 l8 5 l8 -5 l8 5 l8 -5" fill="none" stroke="${ICON_INK}" stroke-width="1.8"/>
    <line x1="14" y1="21" x2="37" y2="21" stroke="${ICON_INK}" stroke-width="2.5"/>
    <line x1="42" y1="7" x2="110" y2="16" stroke="${ICON_INK}" stroke-width="2"/>
    <line x1="42" y1="7" x2="16" y2="16" stroke="${ICON_INK}" stroke-width="2"/>
    <rect x="10" y="21" width="9" height="14" fill="${ICON_INK}"/>
    <line x1="10" y1="26" x2="19" y2="26" stroke="#FFFFFF" stroke-width="1.8"/>
    <line x1="10" y1="31" x2="19" y2="31" stroke="#FFFFFF" stroke-width="1.8"/>
    <rect x="88" y="19" width="8" height="5" fill="${ICON_BODY}" ${SVG_STROKE}/>
    <line x1="92" y1="24" x2="92" y2="44" stroke="${ICON_INK}" stroke-width="2.5"/>
    <path d="M92 44 v4 a4 4 0 1 1 -4 -4" fill="none" ${SVG_STROKE}/>`,

  // Autocarro: cassone con sponde e cabina.
  autocarro: `
    ${SVG_GROUND}
    <rect x="6" y="17" width="62" height="29" rx="2" fill="${ICON_BODY}" ${SVG_STROKE}/>
    <line x1="6" y1="27" x2="68" y2="27" stroke="${ICON_INK}" stroke-width="2"/>
    <line x1="21" y1="17" x2="21" y2="46" stroke="${ICON_INK}" stroke-width="2"/>
    <line x1="37" y1="17" x2="37" y2="46" stroke="${ICON_INK}" stroke-width="2"/>
    <line x1="53" y1="17" x2="53" y2="46" stroke="${ICON_INK}" stroke-width="2"/>
    <path d="M72 46 V27 h15 l13 11 v8 z" fill="${ICON_BODY}" ${SVG_STROKE}/>
    <path d="M76 31 h9 l9 8 H76 z" fill="${ICON_GLASS}" ${SVG_STROKE}/>
    <line x1="6" y1="50" x2="104" y2="50" ${SVG_STROKE}/>
    ${svgWheel(24)}${svgWheel(44)}${svgWheel(90)}`,

  // Semirimorchio stradale: lungo cassone, ralla davanti sotto il piano,
  // carrelli (piedini) e tandem posteriore. Nessuna cabina, non roulotte.
  semirimorchio: `
    ${SVG_GROUND}
    <rect x="8" y="13" width="102" height="33" rx="2" fill="${ICON_BODY}" ${SVG_STROKE}/>
    <line x1="8" y1="23" x2="110" y2="23" stroke="${ICON_INK}" stroke-width="2"/>
    <line x1="32" y1="13" x2="32" y2="46" stroke="${ICON_INK}" stroke-width="2"/>
    <line x1="56" y1="13" x2="56" y2="46" stroke="${ICON_INK}" stroke-width="2"/>
    <line x1="80" y1="13" x2="80" y2="46" stroke="${ICON_INK}" stroke-width="2"/>
    <line x1="100" y1="13" x2="100" y2="46" stroke="${ICON_INK}" stroke-width="2.5"/>
    <rect x="14" y="46" width="22" height="4" fill="${ICON_INK}"/>
    <line x1="25" y1="50" x2="25" y2="55" ${SVG_STROKE}/>
    <line x1="38" y1="46" x2="38" y2="60" ${SVG_STROKE}/>
    <line x1="44" y1="46" x2="44" y2="60" ${SVG_STROKE}/>
    <line x1="34" y1="61" x2="48" y2="61" ${SVG_STROKE}/>
    <line x1="8" y1="50" x2="110" y2="50" ${SVG_STROKE}/>
    ${svgWheel(84)}${svgWheel(100)}`,

  // Rimorchio: cassone più corto con timone e occhione davanti.
  rimorchio: `
    ${SVG_GROUND}
    <line x1="32" y1="40" x2="10" y2="52" ${SVG_STROKE}/>
    <line x1="32" y1="48" x2="10" y2="52" ${SVG_STROKE}/>
    <circle cx="8" cy="52" r="3.5" fill="#FFFFFF" ${SVG_STROKE}/>
    <rect x="32" y="27" width="72" height="19" rx="2" fill="${ICON_BODY}" ${SVG_STROKE}/>
    <line x1="32" y1="35" x2="104" y2="35" stroke="${ICON_INK}" stroke-width="2"/>
    <line x1="50" y1="27" x2="50" y2="46" stroke="${ICON_INK}" stroke-width="2"/>
    <line x1="68" y1="27" x2="68" y2="46" stroke="${ICON_INK}" stroke-width="2"/>
    <line x1="86" y1="27" x2="86" y2="46" stroke="${ICON_INK}" stroke-width="2"/>
    <line x1="32" y1="50" x2="104" y2="50" ${SVG_STROKE}/>
    <line x1="98" y1="50" x2="98" y2="60" ${SVG_STROKE}/>
    <line x1="93" y1="61" x2="103" y2="61" ${SVG_STROKE}/>
    ${svgWheel(58)}${svgWheel(76)}`,

  // Sollevatore telescopico: corpo basso, cabina, braccio con piastra
  // portaf forche e forche.
  sollevatore: `
    ${SVG_GROUND}
    <path d="M18 50 v-9 a5 5 0 0 1 5 -5 h46 a5 5 0 0 1 5 5 v9 z" fill="${ICON_BODY}" ${SVG_STROKE}/>
    <path d="M32 36 V20 a4 4 0 0 1 4 -4 h18 a4 4 0 0 1 4 4 v16 z" fill="${ICON_BODY}" ${SVG_STROKE}/>
    <rect x="37" y="20" width="16" height="12" fill="${ICON_GLASS}" ${SVG_STROKE}/>
    <polygon points="62,38 100,15 104,21 68,42" fill="${ICON_BODY_LIGHT}" ${SVG_STROKE}/>
    <line x1="106" y1="13" x2="106" y2="36" ${SVG_STROKE}/>
    <line x1="106" y1="36" x2="117" y2="36" ${SVG_STROKE}/>
    <line x1="106" y1="29" x2="114" y2="29" stroke="${ICON_INK}" stroke-width="2.5" stroke-linecap="round"/>
    ${svgWheel(32, 55, 9)}${svgWheel(66, 55, 9)}`,

  // Escavatore: cingoli, torretta con cabina, braccio, avambraccio e benna.
  escavatore: `
    ${SVG_GROUND}
    <rect x="16" y="51" width="54" height="12" rx="6" fill="${ICON_INK}"/>
    <circle cx="26" cy="57" r="3.5" fill="#FFFFFF"/>
    <circle cx="43" cy="57" r="3.5" fill="#FFFFFF"/>
    <circle cx="60" cy="57" r="3.5" fill="#FFFFFF"/>
    <path d="M24 51 v-11 a4 4 0 0 1 4 -4 h34 a4 4 0 0 1 4 4 v11 z" fill="${ICON_BODY}" ${SVG_STROKE}/>
    <path d="M29 36 V19 a4 4 0 0 1 4 -4 h14 a4 4 0 0 1 4 4 v17 z" fill="${ICON_BODY}" ${SVG_STROKE}/>
    <rect x="34" y="19" width="12" height="13" fill="${ICON_GLASS}" ${SVG_STROKE}/>
    <polygon points="60,40 86,15 91,20 67,44" fill="${ICON_BODY}" ${SVG_STROKE}/>
    <polygon points="88,17 104,36 99,40 84,22" fill="${ICON_BODY_LIGHT}" ${SVG_STROKE}/>
    <path d="M99 38 q12 1 11 11 q-8 3 -14 -3 q-2 -5 3 -8 z" fill="${ICON_INK}"/>
    <line x1="66" y1="34" x2="84" y2="22" stroke="${ICON_INK}" stroke-width="2"/>`,

  // Furgone.
  furgone: `
    ${SVG_GROUND}
    <path d="M8 52 V25 a6 6 0 0 1 6 -6 h48 l21 13 q15 4 19 12 v8 z" fill="${ICON_BODY}" ${SVG_STROKE}/>
    <path d="M68 23 l13 8 q9 3 12 9 H68 z" fill="${ICON_GLASS}" ${SVG_STROKE}/>
    <rect x="40" y="24" width="20" height="24" fill="none" stroke="${ICON_INK}" stroke-width="2"/>
    <line x1="8" y1="36" x2="40" y2="36" stroke="${ICON_INK}" stroke-width="2"/>
    <line x1="8" y1="52" x2="102" y2="52" ${SVG_STROKE}/>
    ${svgWheel(28)}${svgWheel(86)}`,

  // Altro / generico: mezzo stilizzato con punto interrogativo.
  altro: `
    ${SVG_GROUND}
    <rect x="8" y="24" width="64" height="24" rx="3" fill="${ICON_BODY_LIGHT}" stroke="${ICON_INK}" stroke-width="3" stroke-dasharray="7 5" stroke-linejoin="round"/>
    <path d="M76 48 V31 h12 l11 10 v7 z" fill="${ICON_BODY}" ${SVG_STROKE}/>
    <path d="M80 35 h6 l7 6 H80 z" fill="${ICON_GLASS}" ${SVG_STROKE}/>
    <text x="40" y="43" text-anchor="middle" font-size="22" font-weight="900" fill="${ICON_INK}" font-family="inherit">?</text>
    <line x1="8" y1="52" x2="103" y2="52" ${SVG_STROKE}/>
    ${svgWheel(26)}${svgWheel(56)}${svgWheel(88)}`,
};

const ICON_OPTIONS = [
  { value: "autogru", label: "Autogru" },
  { value: "gru-torre", label: "Gru a torre" },
  { value: "autocarro", label: "Autocarro" },
  { value: "semirimorchio", label: "Semirimorchio" },
  { value: "rimorchio", label: "Rimorchio" },
  { value: "sollevatore", label: "Sollevatore" },
  { value: "escavatore", label: "Escavatore" },
  { value: "furgone", label: "Furgone" },
  { value: "altro", label: "Altro" },
];

/* Icona Combinazioni: trattore a sella + segno + + semirimorchio,
   disegno SVG nello stile delle icone veicolo, chiaro anche piccolo. */
function comboIconSVG(label = "Combinazioni carichi utili") {
  return `<svg class="combo-icon" viewBox="0 0 120 72" role="img" aria-label="${esc(label)}" focusable="false"><title>${esc(label)}</title>
    ${SVG_GROUND}
    <path d="M4 50 V30 a4 4 0 0 1 4 -4 h13 l9 10 v14 z" fill="${ICON_BODY}" ${SVG_STROKE}/>
    <path d="M9 31 h10 l7 8 H9 z" fill="${ICON_GLASS}" ${SVG_STROKE}/>
    <line x1="4" y1="50" x2="42" y2="50" ${SVG_STROKE}/>
    <rect x="30" y="42" width="12" height="5" rx="2" fill="${ICON_INK}"/>
    ${svgWheel(13)}${svgWheel(34)}
    <line x1="54" y1="24" x2="54" y2="42" stroke="${ICON_INK}" stroke-width="5" stroke-linecap="round"/>
    <line x1="45" y1="33" x2="63" y2="33" stroke="${ICON_INK}" stroke-width="5" stroke-linecap="round"/>
    <rect x="70" y="20" width="46" height="26" rx="2" fill="${ICON_BODY}" ${SVG_STROKE}/>
    <line x1="70" y1="29" x2="116" y2="29" stroke="${ICON_INK}" stroke-width="2"/>
    <line x1="85" y1="20" x2="85" y2="46" stroke="${ICON_INK}" stroke-width="2"/>
    <line x1="100" y1="20" x2="100" y2="46" stroke="${ICON_INK}" stroke-width="2"/>
    <line x1="74" y1="46" x2="74" y2="58" ${SVG_STROKE}/>
    <line x1="70" y1="59" x2="78" y2="59" ${SVG_STROKE}/>
    <line x1="70" y1="50" x2="116" y2="50" ${SVG_STROKE}/>
    ${svgWheel(96)}${svgWheel(110)}
  </svg>`;
}
function sectionIconHTML(section) {
  if (section && section.view === "combinazioni") return comboIconSVG(section.label);
  return section ? section.icon : "";
}

function vehicleIconSVG(icon, label = "") {
  const art = VEHICLE_ICONS[icon] || VEHICLE_ICONS.altro;
  const title = label ? `<title>${esc(label)}</title>` : "";
  return `<svg viewBox="0 0 120 72" role="img" aria-label="${esc(label || "Veicolo")}" focusable="false">${title}${art}</svg>`;
}

function defaultIconForType(type) {
  const cat = categoryBySlug(type);
  if (cat && VEHICLE_ICONS[cat.icon]) return cat.icon;
  return VEHICLE_ICONS[type] ? type : "altro";
}

/* ------------------------------ Stato ------------------------------ */

const $app = typeof document !== "undefined" ? document.getElementById("app") : null;
const $modalRoot = typeof document !== "undefined" ? document.getElementById("modal-root") : null;
const $toastRoot = typeof document !== "undefined" ? document.getElementById("toast-root") : null;

const state = {
  supabase: null,
  session: null,
  profile: null,            // profilo dell'utente loggato
  profiles: [],             // admin: tutti i profili (per Impostazioni)
  vehicles: [],
  permits: [],
  documents: [],            // schede tecniche/documenti veicolo (senza scadenza)
  documentsMissing: false,  // true finché la migrazione schede tecniche non è eseguita
  documentsError: "",
  books: [],                // libri tecnici (PDF grandi con ricerca parole)
  booksMissing: false,      // true finché la migrazione libro tecnico non è eseguita
  booksError: "",
  categories: [], menuConfig: null, comboVehicles: [], comboRules: [],
  customizeMissing: false, customizeError: "",
  ttpcpWeights: [], contacts: [], referenceMissing: false, referenceError: "",
  ttpcpSearch: "",
  comboTractorId: "", comboTrailerId: "", comboPermit44: false,
  comboRuleTractorId: "",
  bookSearch: "",
  bookSearchBookId: "tutti",
  bookResults: [],
  bookSearched: false,
  bookSearchBusy: false,
  bookTab: "oggetti",       // oggetti | libro (schede nella sezione Libro tecnico)
  bookObjectSearch: "",
  bookObjectCategory: "tutte",
  bookObjectChapter: "tutti",
  settings: {               // notification_settings (singleton id=1)
    id: 1,
    enabled: true,
    warning_days: [...DEFAULT_WARNING_DAYS],
    recipients: [],
    orange_threshold_days: DEFAULT_ORANGE_THRESHOLD,
    expired_reminders_enabled: true,
  },
  view: "home",             // home | panoramica | veicoli | veicolo | combinazioni | libro-tecnico | ttpcp | numeri | cronologia | impostazioni | profilo
  activity: {               // cronologia eventi (solo admin, caricata su richiesta)
    items: [], loaded: false, loading: false, missing: false, error: "",
    hasMore: false, search: "", actionFilter: "tutti", entityFilter: "tutti",
  },
  simpleView: null,         // null = preferenza salvata/default per ruolo e schermo
  simpleFilter: "tutti",    // tutti | scaduto | in-scadenza | valido
  simpleSearch: "",
  selectedVehicleId: null,
  panoramicaFilter: "tutti", // tutti | scaduto | in-scadenza | valido
  vehicleSearch: "",
  vehicleTypeFilter: "tutti",
  vehicleStatusFilter: "tutti",
  showArchivedVehicles: false,
  authMode: "login",        // login | forgot
  needsPasswordSetup: false,
  booting: true,
};

// Cache in memoria delle URL firmate delle foto veicolo (path -> {url, expiresAt}).
const signedUrlCache = new Map();

const MONTHS_IT = ["Gennaio", "Febbraio", "Marzo", "Aprile", "Maggio", "Giugno",
                   "Luglio", "Agosto", "Settembre", "Ottobre", "Novembre", "Dicembre"];

/* ------------------------------ Utility ------------------------------ */

function esc(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;").replaceAll("'", "&#39;");
}

function fmtDate(iso) {
  const p = parseCivilDate(iso);
  if (!p) return "—";
  return `${p.d} ${MONTHS_IT[p.m - 1].slice(0, 3).toLowerCase()} ${p.y}`;
}

// Numeri con virgola decimale italiana: 16.5 -> "16,5", 40 -> "40".
function fmtNum(value) {
  if (value === null || value === undefined || value === "") return "";
  const n = Number(value);
  if (!Number.isFinite(n)) return String(value);
  const rounded = Math.round(n * 100) / 100;
  return String(rounded).replace(".", ",");
}

function initials(name, email) {
  const base = (name || email || "?").trim();
  const parts = base.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return base.slice(0, 2).toUpperCase();
}

function normalizeText(value) {
  return String(value ?? "")
    .toLowerCase()
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

function isAdmin() { return Boolean(state.profile && state.profile.role === "admin"); }
// Cronologia: l'amministratore la vede sempre; gestore e solo
// visualizzazione solo se l'admin ha acceso per loro il flag
// «🕘 Vede la Cronologia» (profiles.can_view_history, default spento).
// Prima della migrazione SQL la colonna non c'è: select("*") la lascia
// undefined e il flag risulta spento, senza rompere il login.
function canViewHistory() {
  return Boolean(state.profile && state.profile.is_active &&
    (state.profile.role === "admin" || state.profile.can_view_history === true));
}
// Gestore: gestisce veicoli/permessi/file/OCR come l'admin, ma NON
// Impostazioni, inviti, ruoli e notifiche (solo amministratore).
function canEdit() {
  return Boolean(state.profile && (state.profile.role === "admin" || state.profile.role === "manager"));
}
function roleLabel(role) {
  if (role === "admin") return "Amministratore";
  if (role === "manager") return "Gestore";
  return "Solo visualizzazione";
}
function roleBadgeClass(role) {
  if (role === "admin") return "role-admin";
  if (role === "manager") return "role-manager";
  return "role-viewer";
}

/* Vista semplice smartphone: preferenza per dispositivo e utente in
   localStorage. Default senza preferenza: attiva su schermi <= 820px
   per gestore e solo visualizzazione; l'amministratore parte dalla
   vista completa anche sul telefono e la accende lui se vuole. */
function simpleViewStorageKey() {
  const me = state.profile || {};
  return `permessi-speciali:vista-semplice:${me.id || me.email || "utente"}`;
}
function storedSimpleViewPreference() {
  try {
    if (typeof localStorage === "undefined") return null;
    const value = localStorage.getItem(simpleViewStorageKey());
    if (value === "1") return true;
    if (value === "0") return false;
  } catch (e) { /* localStorage non disponibile: si usa il default */ }
  return null;
}
function isSimpleView() {
  if (state.simpleView !== null && state.simpleView !== undefined) return Boolean(state.simpleView);
  const stored = storedSimpleViewPreference();
  if (stored !== null) return stored;
  const width = typeof window !== "undefined" && window.innerWidth ? window.innerWidth : 1024;
  return width <= 820 && !isAdmin();
}
function setSimpleView(enabled) {
  state.simpleView = Boolean(enabled);
  try {
    if (typeof localStorage !== "undefined") {
      localStorage.setItem(simpleViewStorageKey(), enabled ? "1" : "0");
    }
  } catch (e) { /* la scelta vale comunque per questa sessione */ }
}
function simpleViewToggleHTML(extraClass = "") {
  const active = isSimpleView();
  return `<button type="button" class="simple-toggle ${active ? "active" : ""} ${extraClass}"
            data-action="toggle-simple" aria-pressed="${active}"
            title="${active ? "Torna alla vista completa" : "Passa alla vista semplice per smartphone"}">
            📱 Vista semplice <span class="simple-toggle-state">${active ? "Attiva" : "Disattiva"}</span>
          </button>`;
}


/* ---------------- Navigazione e tasto Indietro ----------------
   History API della SPA: ogni schermata principale è una voce nella
   cronologia del browser (hash leggero #/veicoli, #/veicolo/<id>...),
   così il tasto Indietro di Android/browser torna al passaggio
   precedente dentro il portale invece di uscire dal sito.

   Sotto la prima schermata c'è una voce «sentinella»: Indietro dalla
   schermata iniziale arriva lì e il portale chiede «Vuoi uscire dal
   sito?» (Resta / Esci) invece di uscire subito.

   Le finestre modali NON creano voci: se Indietro viene premuto con
   una finestra aperta, la voce corrente viene ripristinata e la
   finestra si chiude rispettando la protezione anti-chiusura
   («Chiudere senza salvare?»); se l'utente resta, la cronologia è
   già a posto. Filtri e ricerca non creano voci. */

const HISTORY_VIEWS = ["home", "panoramica", "veicoli", "veicolo", "combinazioni", "libro-tecnico", "ttpcp", "numeri", "cronologia", "impostazioni", "profilo"];

function routeHashFor(view, vehicleId) {
  if (view === "veicolo" && vehicleId) return `#/veicolo/${encodeURIComponent(vehicleId)}`;
  return `#/${HISTORY_VIEWS.includes(view) ? view : "home"}`;
}

// Solo i nostri hash (#/...): l'hash di invito/reset Supabase
// (#access_token=...&type=invite) non viene mai interpretato come rotta.
function parseRouteHash(hash) {
  if (hash === "#/" || hash === "#/home") return { view: "home", vehicleId: null };
  const match = /^#\/(panoramica|veicoli|combinazioni|libro-tecnico|ttpcp|numeri|cronologia|impostazioni|profilo)$/.exec(hash || "");
  if (match) return { view: match[1], vehicleId: null };
  const vehicle = /^#\/veicolo\/([^/]+)$/.exec(hash || "");
  if (vehicle) {
    try { return { view: "veicolo", vehicleId: decodeURIComponent(vehicle[1]) }; }
    catch (e) { return { view: "veicoli", vehicleId: null }; }
  }
  return null;
}

function isPortalHistoryEntry(entry) {
  return Boolean(entry && entry.ps === 1 && ["view", "exit", "login"].includes(entry.kind));
}

function sameHistoryScreen(a, b) {
  return Boolean(a && b && a.kind === "view" && b.kind === "view"
    && a.view === b.view
    && (a.vehicleId || null) === (b.vehicleId || null)
    && Boolean(a.simple) === Boolean(b.simple));
}

let historyReady = false;
let historyCurrentEntry = null;
let historySeq = 0;
let exitConfirmOpen = false;
let exitingSite = false;
let historyGuardArmed = false;

function historyBaseUrl() {
  return window.location.pathname + window.location.search;
}
function historyUrlForEntry(entry) {
  if (!entry || entry.kind !== "view") return historyBaseUrl();
  return historyBaseUrl() + routeHashFor(entry.view, entry.vehicleId);
}
function makeViewEntry(view, vehicleId, simple) {
  historySeq += 1;
  return {
    ps: 1, kind: "view", view,
    vehicleId: view === "veicolo" ? (vehicleId || null) : null,
    simple: Boolean(simple), scroll: 0, seq: historySeq,
  };
}
function pushHistoryEntry(entry) {
  window.history.pushState(entry, "", historyUrlForEntry(entry));
  historyCurrentEntry = entry;
}
function replaceHistoryEntry(entry) {
  window.history.replaceState(entry, "", historyUrlForEntry(entry));
  historyCurrentEntry = entry;
}

// Schermate non consentite per il ruolo (o veicolo inesistente)
// ricadono su una schermata valida, anche arrivando da Indietro/Avanti
// o da un link diretto.
function validatedView(view, vehicleId, trustVehicle = false) {
  if (!HISTORY_VIEWS.includes(view)) return { view: "home", vehicleId: null };
  if (view === "impostazioni" && !isAdmin()) return { view: "home", vehicleId: null };
  if (view === "cronologia" && !canViewHistory()) return { view: "home", vehicleId: null };
  if (MENU_SECTIONS.some(m=>m.view===view) && !menuSectionVisible(view))
    return { view: "home", vehicleId: null };
  if (view === "veicolo") {
    if (!vehicleId) return { view: "veicoli", vehicleId: null };
    if (!trustVehicle && state.vehicles.length && !vehicleById(vehicleId)) {
      return { view: "veicoli", vehicleId: null };
    }
    return { view, vehicleId };
  }
  return { view, vehicleId: null };
}

function applyHistoryEntry(entry, { render = true, replaceAdjusted = true } = {}) {
  const target = validatedView(entry.view, entry.vehicleId);
  state.view = target.view;
  state.selectedVehicleId = target.vehicleId;
  if (typeof entry.simple === "boolean") setSimpleView(entry.simple);
  historyCurrentEntry = { ...entry, view: target.view, vehicleId: target.vehicleId };
  if (replaceAdjusted && historyReady
      && (target.view !== entry.view || target.vehicleId !== (entry.vehicleId || null))) {
    replaceHistoryEntry(historyCurrentEntry);
  }
  if (render) {
    renderApp();
    window.scrollTo({ top: entry.scroll || 0 });
  }
  if (target.view === "cronologia" && canViewHistory() && !state.activity.loaded) {
    loadActivityLog(true);
  }
  return historyCurrentEntry;
}

// Da chiamare quando l'utente è dentro il portale (profilo attivo).
// - Ricarica pagina: la voce corrente è già nostra, la si adotta e si
//   ripristina la schermata, senza toccare il resto della cronologia.
// - Primo ingresso / link diretto / dopo login o impostazione password:
//   la voce iniziale diventa la sentinella di uscita e sopra si spinge
//   la prima schermata (da hash #/... se presente e valida).
function initHistoryNavigation() {
  if (typeof window === "undefined" || historyReady) return;
  try { window.history.scrollRestoration = "manual"; } catch (e) { /* non supportato */ }
  const current = window.history.state;
  if (isPortalHistoryEntry(current) && current.kind === "view") {
    historySeq = Math.max(historySeq, current.seq || 0);
    const applied = applyHistoryEntry(current, { render: false });
    if (applied.view !== current.view || applied.vehicleId !== current.vehicleId) {
      replaceHistoryEntry(applied);
    }
    historyReady = true;
    // Ricarica sulla Home: sotto la voce adottata potrebbe non esserci
    // (più) la sentinella (scheda ripristinata, cronologia ripulita).
    // Una voce Home «guardia» sopra garantisce che Indietro arrivi su
    // una Home duplicata e chieda conferma, invece di uscire.
    if (applied.view === "home") restoreCurrentHistoryEntry();
    return;
  }
  if (isPortalHistoryEntry(current) && current.kind === "exit") {
    // Ricarica proprio sulla sentinella (conferma uscita aperta):
    // la sentinella resta sotto, sopra torna la schermata iniziale.
    historySeq = Math.max(historySeq, current.seq || 0);
    const target = validatedView(state.view, state.selectedVehicleId);
    state.view = target.view;
    state.selectedVehicleId = target.vehicleId;
    pushHistoryEntry(makeViewEntry(target.view, target.vehicleId, isSimpleView()));
    historyReady = true;
    if (target.view === "home") restoreCurrentHistoryEntry();
    return;
  }
  const fromHash = parseRouteHash(window.location.hash || "");
  const target = validatedView(
    fromHash ? fromHash.view : state.view,
    fromHash ? fromHash.vehicleId : state.selectedVehicleId);
  state.view = target.view;
  state.selectedVehicleId = target.vehicleId;
  historySeq += 1;
  window.history.replaceState(
    { ps: 1, kind: "exit", seq: historySeq }, "", historyBaseUrl());
  // La Home e la radice: anche arrivando da un link diretto a una
  // sezione, Indietro torna prima alla Home e solo da li chiede
  // conferma di uscita.
  if (target.view !== "home") {
    pushHistoryEntry(makeViewEntry("home", null, isSimpleView()));
  }
  pushHistoryEntry(makeViewEntry(target.view, target.vehicleId, isSimpleView()));
  historyReady = true;
  // Doppia protezione alla radice: sopra la Home iniziale una voce
  // Home «guardia». Indietro dalla Home arriva sulla Home sotto e
  // chiede conferma; la sentinella resta come seconda rete.
  if (target.view === "home") restoreCurrentHistoryEntry();
}

// Primo tocco/click nel portale: se siamo alla Home, spingi una voce
// guardia creata da un gesto vero dell'utente. Alcuni browser Android
// saltano con Indietro le voci create senza interazione (sentinella e
// Home create al caricamento/login): la guardia da gesto non viene
// saltata e garantisce la conferma di uscita.
function armHistoryGuardOnGesture() {
  if (historyGuardArmed || !historyReady || exitConfirmOpen || exitingSite) return;
  if (!state.session || !state.profile || !state.profile.is_active) return;
  if (state.view !== "home" || !historyCurrentEntry
      || historyCurrentEntry.view !== "home") return;
  historyGuardArmed = true;
  restoreCurrentHistoryEntry();
}

// Cambio schermata principale: una voce in cronologia, mai doppioni
// per la stessa schermata (re-render, filtri e ricerca non passano di qui).
function navigateTo(view, vehicleId = null, opts = {}) {
  const target = validatedView(view, vehicleId, Boolean(opts.trustVehicle));
  const simple = opts.simple !== undefined ? Boolean(opts.simple) : isSimpleView();
  const sameScreen = state.view === target.view
    && (target.view !== "veicolo" || state.selectedVehicleId === target.vehicleId)
    && simple === isSimpleView();
  if (sameScreen && !opts.force) {
    if (opts.render !== false) {
      renderApp();
      window.scrollTo({ top: 0 });
    }
    return;
  }
  if (historyReady && historyCurrentEntry && typeof window !== "undefined") {
    // Ricorda lo scorrimento della schermata che si lascia.
    replaceHistoryEntry({ ...historyCurrentEntry, scroll: window.scrollY || 0 });
  }
  state.view = target.view;
  state.selectedVehicleId = target.vehicleId;
  if (opts.simple !== undefined) setSimpleView(simple);
  const entry = makeViewEntry(target.view, target.vehicleId, simple);
  if (historyReady && typeof window !== "undefined") pushHistoryEntry(entry);
  else historyCurrentEntry = entry;
  if (opts.render !== false) {
    renderApp();
    window.scrollTo({ top: 0 });
  }
  if (target.view === "cronologia" && canViewHistory() && !state.activity.loaded) {
    loadActivityLog(true);
  }
}

// Ripristina la voce della schermata corrente dopo un Indietro
// intercettato (finestra aperta, dati non salvati, conferma uscita):
// la cronologia torna com'era, senza desincronizzarsi.
function restoreCurrentHistoryEntry() {
  if (!historyCurrentEntry) return;
  const entry = { ...historyCurrentEntry, seq: ++historySeq };
  pushHistoryEntry(entry);
}

function resetHistoryForLogout() {
  historyReady = false;
  exitConfirmOpen = false;
  exitingSite = false;
  historyGuardArmed = false;
  const overlay = typeof document !== "undefined"
    ? document.getElementById("exit-overlay") : null;
  if (overlay) overlay.remove();
  if (typeof window !== "undefined") {
    historySeq += 1;
    window.history.replaceState(
      { ps: 1, kind: "login", seq: historySeq }, "", historyBaseUrl());
  }
  historyCurrentEntry = null;
}

// Conferma di uscita dalla schermata iniziale, in stile portale.
function askExitConfirm() {
  if (exitConfirmOpen) return;
  exitConfirmOpen = true;
  const overlay = document.createElement("div");
  overlay.className = "modal-backdrop confirm-backdrop";
  overlay.id = "exit-overlay";
  overlay.innerHTML = `
    <div class="modal" role="alertdialog" aria-modal="true" aria-labelledby="exit-title">
      <h3 id="exit-title">Vuoi uscire dal sito?</h3>
      <p class="modal-sub">Sei alla schermata iniziale del portale: con Indietro esci dal sito.</p>
      <div class="btn-row">
        <button class="btn btn-primary" type="button" id="exit-stay">Resta</button>
        <button class="btn btn-red" type="button" id="exit-leave">Esci</button>
      </div>
    </div>`;
  document.body.appendChild(overlay);
  const stay = () => {
    exitConfirmOpen = false;
    overlay.remove();
  };
  overlay.querySelector("#exit-stay").addEventListener("click", stay);
  overlay.querySelector("#exit-leave").addEventListener("click", () => {
    exitConfirmOpen = false;
    overlay.remove();
    exitSite();
  });
  // Click fuori dalla conferma = resta, mai uscita a sorpresa.
  overlay.addEventListener("click", (event) => {
    if (event.target === overlay) stay();
  });
  overlay.querySelector("#exit-stay").focus();
}

// Uscita vera: indietro oltre la sentinella. Se il portale è stato
// aperto direttamente (nessuna pagina prima nella scheda), alcuni
// browser non permettono di uscire via codice: in quel caso, dopo i
// tentativi con la cronologia, si lascia il sito con una pagina vuota
// invece di restare intrappolati nella conferma.
function exitSite() {
  exitingSite = true;
  pageFormDirty = "";
  // Indietro a ripetizione: handlePopState continua a tornare indietro
  // finché atterra su voci del portale (guardie Home, sentinella),
  // poi il browser lascia il sito. Se non c'è nessuna pagina prima
  // nella scheda, alla fine pagina vuota invece di restare intrappolati.
  let attempts = 0;
  const step = () => {
    if (!exitingSite) return;
    attempts += 1;
    if (attempts > 12) { window.location.replace("about:blank"); return; }
    window.history.back();
    setTimeout(step, 300);
  };
  step();
}

async function handlePopState(event) {
  const entry = event.state;
  if (exitingSite) {
    // Uscita confermata in corso: finché si atterra su voci del
    // portale (guardie Home, sentinella, sezioni) si continua
    // indietro senza chiedere di nuovo; su voce estranea si è fuori.
    if (isPortalHistoryEntry(entry)) window.history.back();
    else exitingSite = false;
    return;
  }
  // Indietro con la conferma di uscita aperta: si resta nella
  // conferma e la voce corrente viene sempre ripristinata sopra,
  // qualunque voce ci sia sotto (Home duplicata o sentinella):
  // premere Indietro a ripetizione non deve mai far uscire.
  if (exitConfirmOpen) {
    restoreCurrentHistoryEntry();
    return;
  }
  // Sessione presente ma profilo ancora in caricamento (o navigazione
  // non ancora inizializzata): mai uscire in silenzio. Si ripristina
  // una voce guardia; il prossimo Indietro chiederà conferma.
  if (state.session && !state.needsPasswordSetup
      && (!historyReady || !state.profile || !state.profile.is_active)) {
    if (!isPortalHistoryEntry(entry) || entry.kind !== "view") {
      if (historyCurrentEntry) restoreCurrentHistoryEntry();
      else pushHistoryEntry(makeViewEntry("home", null, isSimpleView()));
    }
    return;
  }
  // Fuori dal portale (login, impostazione password da link invito):
  // nessuna conferma di uscita, Indietro si comporta normalmente.
  if (!state.session || !state.profile || !state.profile.is_active
      || state.needsPasswordSetup) {
    return;
  }
  if (!historyReady) return;
  // Indietro con «Chiudere senza salvare?» aperta: vale come «resta».
  if (confirmOverlayResolve) {
    restoreCurrentHistoryEntry();
    const overlay = document.getElementById("confirm-overlay");
    if (overlay) overlay.click();
    return;
  }
  // Finestra aperta: Indietro chiude prima la finestra, con la solita
  // protezione anti-chiusura. La voce corrente viene ripristinata
  // subito: se l'utente sceglie di restare, non si è perso niente.
  if ($modalRoot && $modalRoot.innerHTML) {
    restoreCurrentHistoryEntry();
    if (confirmModalResolve) {
      closeModal();
      confirmModalResolve(false);
      return;
    }
    await requestCloseModal();
    return;
  }
  // Sentinella, voce login o voce estranea sotto la prima schermata:
  // conferma di uscita, schermata corrente già ripristinata sopra.
  if (!isPortalHistoryEntry(entry) || entry.kind === "exit"
      || entry.kind === "login") {
    restoreCurrentHistoryEntry();
    askExitConfirm();
    return;
  }
  // Doppione della schermata corrente (guardia Home o ripristino dopo
  // un Indietro intercettato). Alla Home, Indietro su una Home
  // duplicata È la richiesta di uscita: conferma, mai salto sotto la
  // radice. Nelle sezioni il doppione si salta nella stessa direzione.
  if (sameHistoryScreen(entry, historyCurrentEntry)
      && entry.seq !== (historyCurrentEntry && historyCurrentEntry.seq)) {
    if ((entry.seq || 0) < (historyCurrentEntry.seq || 0)) {
      if (entry.view === "home") {
        restoreCurrentHistoryEntry();
        askExitConfirm();
      } else {
        window.history.back();
      }
    } else {
      window.history.forward();
    }
    return;
  }
  // Modulo in pagina non salvato: conferma prima di cambiare schermata.
  if (pageFormDirty) {
    const target = entry;
    restoreCurrentHistoryEntry();
    const discard = await askDiscardConfirm(
      `Hai modificato ${pageFormDirty} e non hai salvato: cambiando sezione le modifiche andranno perse.`);
    if (!discard) return;
    pageFormDirty = "";
    const applied = applyHistoryEntry(target, { replaceAdjusted: false });
    pushHistoryEntry({ ...applied, seq: ++historySeq });
    return;
  }
  applyHistoryEntry(entry);
}

function orangeThreshold() {
  const n = Number(state.settings && state.settings.orange_threshold_days);
  return Number.isFinite(n) && n >= 0 ? n : DEFAULT_ORANGE_THRESHOLD;
}

function statusOfPermit(permit) {
  return permitStatus(permit.expiry_date, orangeThreshold());
}

function statusLabel(status) {
  return {
    "valido": "Valido",
    "in-scadenza": "In scadenza",
    "scaduto": "Scaduto",
    "archiviato": "Archiviato",
    "nessuno": "Senza permessi",
  }[status] || status;
}

function statusPill(status) {
  return `<span class="status-pill status-${esc(status)}">${esc(statusLabel(status))}</span>`;
}

// "scade oggi" / "validità 281 giorni" / "scaduto da 5 giorni"
function daysLabel(days) {
  if (days === null || days === undefined) return "";
  if (days === 0) return "scade oggi";
  if (days === 1) return "validità 1 giorno";
  if (days > 1) return `validità ${days} giorni`;
  if (days === -1) return "scaduto ieri";
  return `scaduto da ${Math.abs(days)} giorni`;
}

function vehicleById(id) { return state.vehicles.find((v) => v.id === id) || null; }
function permitsOfVehicle(vehicleId, status = null) {
  return state.permits
    .filter((p) => p.vehicle_id === vehicleId && (!status || p.status === status))
    .sort((a, b) => String(a.expiry_date).localeCompare(String(b.expiry_date)));
}
function documentsOfVehicle(vehicleId) {
  return state.documents
    .filter((d) => d.vehicle_id === vehicleId)
    .sort((a, b) => String(a.name || a.file_name || "").localeCompare(String(b.name || b.file_name || ""), "it"));
}

/* ------------------------- Libro tecnico -------------------------
   PDF tecnici grandi (fino a 50 MB, limite piano gratuito Supabase)
   con ricerca parole chiave dentro il testo. All'upload il browser
   estrae il testo pagina per pagina con pdf.js e lo salva nell'indice
   (technical_book_pages); la ricerca interroga quell'indice e apre il
   PDF alla pagina giusta. Se il PDF è una scansione senza testo, il
   libro si carica e si apre comunque, ma la ricerca non può trovare
   parole (OCR di un libro intero nel browser non è realistico).
   Tabelle: supabase/migrazione-libro-tecnico.sql; file nel bucket
   privato permit-files sotto technical-books/. Admin e gestore
   caricano/rinominano/eliminano; solo visualizzazione cerca e apre. */


function bookFileTooBig(size) {
  return Number(size) > BOOK_MAX_BYTES;
}

// Testo normalizzato per la ricerca: minuscolo e senza accenti, così
// «qualita» trova «qualità». Stessa normalizzazione in indice e query.
function normalizeBookText(value) {
  return normalizeText(value).replace(/\s+/g, " ").trim();
}

function bookSearchTerms(query) {
  return normalizeBookText(query).split(" ").filter((w) => w.length >= 2);
}

function isBooksTableMissing(error) {
  const text = `${error && error.code ? error.code : ""} ${error && error.message ? error.message : ""}`;
  return /42P01|PGRST205|technical_books.*(does not exist|not.*schema cache)|technical_book_pages.*(does not exist|not.*schema cache)|relation .* does not exist/i.test(text);
}

// Anteprima frase attorno alla prima parola trovata, con evidenziazione.
// Lavora sul testo originale; la posizione si cerca sul testo
// normalizzato (stessa lunghezza per lettere accentate comuni).
function bookSnippetHTML(pageText, query) {
  const text = String(pageText || "").replace(/\s+/g, " ").trim();
  if (!text) return "";
  const terms = bookSearchTerms(query);
  const norm = normalizeText(text);
  let pos = -1;
  let term = "";
  for (const t of terms) {
    const i = norm.indexOf(t);
    if (i >= 0 && (pos < 0 || i < pos)) { pos = i; term = t; }
  }
  if (pos < 0) {
    const cut = text.slice(0, 220);
    return esc(cut) + (text.length > 220 ? "…" : "");
  }
  const start = Math.max(0, pos - 90);
  const end = Math.min(text.length, pos + term.length + 130);
  let snippet = text.slice(start, end);
  // Evidenzia tutte le parole cercate presenti nell'anteprima.
  for (const t of terms) {
    const pattern = new RegExp(`(${t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})`, "gi");
    // Evidenziazione sul testo già escapato: le parole sono alfanumeriche
    // normalizzate, ma nel testo originale possono avere accenti/maiuscole:
    // si cerca quindi con una regex tollerante costruita lettera per lettera.
    const tolerant = t.split("").map((ch) => {
      const variants = { a: "[aàáâä]", e: "[eèéêë]", i: "[iìíîï]", o: "[oòóôö]", u: "[uùúûü]", c: "[cç]", n: "[nñ]" };
      return variants[ch] || ch.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    }).join("");
    snippet = snippet.replace(new RegExp(`(${tolerant})`, "gi"), "\u0001$1\u0002");
    void pattern;
  }
  return (start > 0 ? "…" : "")
    + esc(snippet).replaceAll("\u0001", "<mark>").replaceAll("\u0002", "</mark>")
    + (end < text.length ? "…" : "");
}


/* Oggetti del Libro tecnico Vismara 2027 (316 pagine): indice incorporato
   ricavato dal sommario/intestazioni del PDF, con foto miniatura in
   oggetti-foto.js (caricate solo aprendo la vista Oggetti, lazy loading;
   data URI perché la pubblicazione GitHub accetta solo file di testo).
   Nessuna tabella DB: per una nuova versione del libro vanno rigenerati
   questo indice e le miniature (vedi README, sezione Libro tecnico).
   Toccando una card si apre il visualizzatore esistente alla prima
   pagina dell'oggetto, con Prec./Succ. dentro le sue pagine. */
const BOOK_OBJECTS = [["Jekko 527","Mini gru","Sollevamenti",4,5,"001-jekko-527.webp"],["Jekko 1040","Mini gru","Sollevamenti",6,7,"002-jekko-1040.webp"],["ORMIG 5","Gru semoventi","Sollevamenti",8,9,"003-ormig-5.webp"],["ORMIG 35iE","Gru semoventi","Sollevamenti",10,13,"004-ormig-35ie.webp"],["Liebherr LTM 1040","Autogru","Sollevamenti",14,19,"005-liebherr-ltm-1040.webp"],["Liebherr LTC 1050","Autogru","Sollevamenti",20,30,"006-liebherr-ltc-1050.webp"],["Liebherr LTM 1070","Autogru","Sollevamenti",31,40,"007-liebherr-ltm-1070.webp"],["Liebherr LTM 1100-4.2","Autogru","Sollevamenti",41,51,"008-liebherr-ltm-1100-4-2.webp"],["Liebherr LTM 1150.5","Autogru","Sollevamenti",52,62,"009-liebherr-ltm-1150-5.webp"],["Liebherr LTM 1220.5","Autogru","Sollevamenti",63,74,"010-liebherr-ltm-1220-5.webp"],["LiebherrMK80","Gru automontanti","Sollevamenti",75,77,"011-liebherrmk80.webp"],["ISUZU","Camion gru","Sollevamenti",78,78,"012-isuzu.webp"],["Scania R 500 Palfinger 27000 6x4 N°121","Camion gru","Sollevamenti",79,86,"013-scania-r-500-palfinger-27000-6x4-n121.webp"],["VOLVO FH 750 FASSI 6x4 N°043","Camion gru","Sollevamenti",87,90,"014-volvo-fh-750-fassi-6x4-n043.webp"],["Man TGS 8x2 Palfinger 92000 N°272","Camion gru","Sollevamenti",91,113,"015-man-tgs-8x2-palfinger-92000-n272.webp"],["MERCEDES SLT 8x4","Trattori a sella","Trasporti",115,115,"016-mercedes-slt-8x4.webp"],["VOLVO FH 500 6x4 N°027","Trattori a sella","Trasporti",116,116,"017-volvo-fh-500-6x4-n027.webp"],["VOLVO FMX 500 4x2 XTrack N°217","Trattori a sella","Trasporti",117,117,"018-volvo-fmx-500-4x2-xtrack-n217.webp"],["RENAUL Lander 4x2","Trattori a sella","Trasporti",118,118,"019-renaul-lander-4x2.webp"],["Volvo FM 6x2 - PLE N°216","Motrici","Trasporti",119,119,"020-volvo-fm-6x2-ple-n216.webp"],["Auwaerter TI 80678","Rimorchi","Trasporti",120,120,"021-auwaerter-ti-80678.webp"],["Muller/Mitteltal","Rimorchi","Trasporti",121,121,"022-muller-mitteltal.webp"],["ZORZI pianale semplice","Semirimorchi","Trasporti",122,122,"023-zorzi-pianale-semplice.webp"],["SANSAVINI N° 081","Semirimorchi","Trasporti",123,123,"024-sansavini-n-081.webp"],["SANSAVINI N° 085","Semirimorchi","Trasporti",124,124,"025-sansavini-n-085.webp"],["ZORZI pianale semplice N° 106","Semirimorchi","Trasporti",125,125,"026-zorzi-pianale-semplice-n-106.webp"],["MERKER pianale semplice N° 33","Semirimorchi","Trasporti",126,126,"027-merker-pianale-semplice-n-33.webp"],["BERTOJA N° 232","Semirimorchi","Trasporti",127,127,"028-bertoja-n-232.webp"],["GOLDHOFER N°100","Semirimorchi","Trasporti",128,128,"029-goldhofer-n100.webp"],["GOLDHOFER N°52","Semirimorchi","Trasporti",129,129,"030-goldhofer-n52.webp"],["RIGAUDO N° 113","Semirimorchi","Trasporti",130,130,"031-rigaudo-n-113.webp"],["RIGAUDO N° 131","Semirimorchi","Trasporti",131,131,"032-rigaudo-n-131.webp"],["BERTOJA N° 222","Semirimorchi","Trasporti",132,132,"033-bertoja-n-222.webp"],["FAYMONVILLE N°283","Semirimorchi","Trasporti",133,134,"034-faymonville-n283.webp"],["FAYMONVILLE N°073","Semirimorchi","Trasporti",135,135,"035-faymonville-n073.webp"],["NOOTEBOOM 0+4+T1","Semirimorchi","Trasporti",137,138,"036-nooteboom-0-4-t1.webp"],["NOOTEBOOM 2+4+T1","Semirimorchi","Trasporti",139,140,"037-nooteboom-2-4-t1.webp"],["NOOTEBOOM 0+4+T2","Semirimorchi","Trasporti",141,142,"038-nooteboom-0-4-t2.webp"],["NOOTEBOOM 2+4+T2","Semirimorchi","Trasporti",143,144,"039-nooteboom-2-4-t2.webp"],["Lanz Marti SAZ-29 N° 50","Semirimorchi","Trasporti",145,145,"040-lanz-marti-saz-29-n-50.webp"],["Lanz Marti SAZ-29 N° 97","Semirimorchi","Trasporti",146,146,"041-lanz-marti-saz-29-n-97.webp"],["CARLUX N° 49","Semirimorchi","Trasporti",147,147,"042-carlux-n-49.webp"],["Ancoraggio del carico","Fissaggio del carico","Trasporti",148,148,"043-ancoraggio-del-carico.webp"],["Sporgenze","Sporgenze del carico","Trasporti",149,149,"044-sporgenze.webp"],["Jekko JVM 800 R","Ventosa","Ventose",151,151,"045-jekko-jvm-800-r.webp"],["Jekko MR 800.4","Ventosa","Ventose",152,152,"046-jekko-mr-800-4.webp"],["Levo DSMH2/12V","Ventosa","Ventose",153,153,"047-levo-dsmh2-12v.webp"],["Jekko MPK 06","Ventosa","Ventose",154,160,"048-jekko-mpk-06.webp"],["Ventosa Jekko","Ventosa","Ventose",161,161,"049-ventosa-jekko.webp"],["Piastre/Legni di ripartizione","Piastre di ripartizione","Movimentazione e accessori",163,163,"050-piastre-legni-di-ripartizione.webp"],["Piastre carrabile 80 t","Piastre di ripartizione","Movimentazione e accessori",164,164,"051-piastre-carrabile-80-t.webp"],["CAVALLETTE IDRAULICHE","Cavallette","Movimentazione e accessori",165,165,"052-cavallette-idrauliche.webp"],["CARRELI PUTRELLE","Cavallette","Movimentazione e accessori",166,166,"053-carreli-putrelle.webp"],["CAVALLETTE MANUALE 3 t","Cavallette","Movimentazione e accessori",167,167,"054-cavallette-manuale-3-t.webp"],["CAPRETTA 2 T","Cavallette","Movimentazione e accessori",168,168,"055-capretta-2-t.webp"],["BARELLA DI SOLLEVAMENTO","Barella di sollevamento","Movimentazione e accessori",169,169,"056-barella-di-sollevamento.webp"],["SICUREZZA","Barella di sollevamento","Movimentazione e accessori",170,170,"057-sicurezza.webp"],["BARELLA DI SOLLEVAMENTO","Barella di sollevamento","Movimentazione e accessori",171,171,"058-barella-di-sollevamento.webp"],["Cassa mobile","Casse intercambiabili","Movimentazione e accessori",172,172,"059-cassa-mobile.webp"],["Distanziali","Distanziali","Movimentazione e accessori",173,173,"060-distanziali.webp"],["Portata 10 t","Distanziali","Movimentazione e accessori",174,174,"061-portata-10-t.webp"],["Distanziali 50 Modulift","Distanziali","Movimentazione e accessori",175,175,"062-distanziali-50-modulift.webp"],["Distanziali 50 Modulift In magazzino 1 pz. 8 m totali componibili","Distanziali","Movimentazione e accessori",176,176,"063-distanziali-50-modulift-in-magazzino-1-pz-8-m-to.webp"],["Distanziali 34 Modulift","Distanziali","Movimentazione e accessori",177,177,"064-distanziali-34-modulift.webp"],["Distanziali 34 In magazzino 2 pz. 6 m totali componibili","Distanziali","Movimentazione e accessori",178,178,"065-distanziali-34-in-magazzino-2-pz-6-m-totali-comp.webp"],["Carri elettrici 8 t","Carrelli spostamento macchinari","Movimentazione e accessori",179,179,"066-carri-elettrici-8-t.webp"],["Carri elettrici 15 t","Carrelli spostamento macchinari","Movimentazione e accessori",180,180,"067-carri-elettrici-15-t.webp"],["Carri manuali girevoli 6 t","Carrelli spostamento macchinari","Movimentazione e accessori",181,181,"068-carri-manuali-girevoli-6-t.webp"],["Carri manuali 6 t","Carrelli spostamento macchinari","Movimentazione e accessori",182,182,"069-carri-manuali-6-t.webp"],["Carri manuali 20 t","Carrelli spostamento macchinari","Movimentazione e accessori",183,183,"070-carri-manuali-20-t.webp"],["Cuscini ad Aria","Carrelli spostamento macchinari","Movimentazione e accessori",184,184,"071-cuscini-ad-aria.webp"],["Compressore Atlas","Compressore","Movimentazione e accessori",185,185,"072-compressore-atlas.webp"],["Martinetto 5 t","Martinetti","Movimentazione e accessori",186,187,"073-martinetto-5-t.webp"],["Martinetto 10 t","Martinetti","Movimentazione e accessori",188,188,"074-martinetto-10-t.webp"],["Martinetto 15 t","Martinetti","Movimentazione e accessori",189,189,"075-martinetto-15-t.webp"],["Martinetti a cilindro 10/50 t","Martinetti","Movimentazione e accessori",190,190,"076-martinetti-a-cilindro-10-50-t.webp"],["Martinetti ad aria 9.5 t","Martinetti","Movimentazione e accessori",191,191,"077-martinetti-ad-aria-9-5-t.webp"],["Carrelli casse forti","Martinetti","Movimentazione e accessori",192,192,"078-carrelli-casse-forti.webp"],["Grilli e golfari","Grilli","Movimentazione e accessori",193,193,"079-grilli-e-golfari.webp"],["Profili portate","Putrelle","Movimentazione e accessori",194,194,"080-profili-portate.webp"],["Gancio per forche","Sollevatori","Sollevatori",196,196,"081-gancio-per-forche.webp"],["Transpallet","Sollevatori","Sollevatori",197,197,"082-transpallet.webp"],["Sollevatore a colonna manuale","Sollevatori","Sollevatori",198,198,"083-sollevatore-a-colonna-manuale.webp"],["Still EXV 16 l","Sollevatori","Sollevatori",199,199,"084-still-exv-16-l.webp"],["Linde 50 elettrico","Sollevatori","Sollevatori",200,200,"085-linde-50-elettrico.webp"],["Linde 80 termico","Sollevatori","Sollevatori",201,201,"086-linde-80-termico.webp"],["Rubag 3.5 Elettrico","Sollevatori","Sollevatori",202,202,"087-rubag-3-5-elettrico.webp"],["Rubag 3.5 Termico","Sollevatori","Sollevatori",203,203,"088-rubag-3-5-termico.webp"],["Dieci apollo 25.6","Sollevatori","Sollevatori",204,204,"089-dieci-apollo-25-6.webp"],["JCB 535 – 140","Sollevatori","Sollevatori",205,208,"090-jcb-535-140.webp"],["DIECI Pegasus 50.21","Sollevatori","Sollevatori",209,210,"091-dieci-pegasus-50-21.webp"],["ATLAS QAS 14 LT","Torri faro","Generatori e illuminazione",212,212,"092-atlas-qas-14-lt.webp"],["LUX M11 Plus x1","Torri faro","Generatori e illuminazione",213,214,"093-lux-m11-plus-x1.webp"],["LUX C10 x 2","Torri faro","Generatori e illuminazione",215,215,"094-lux-c10-x-2.webp"],["LUX S10 x 1","Torri faro","Generatori e illuminazione",216,216,"095-lux-s10-x-1.webp"],["PAGLIERO 145 ALU","Navicelle autocarrate","Navicelle",217,217,"096-pagliero-145-alu.webp"],["MULTITEL 145 ALU – MITSUBISHI","Navicelle autocarrate","Navicelle",218,218,"097-multitel-145-alu-mitsubishi.webp"],["PAGLIERO MJ 201","Navicelle autocarrate","Navicelle",219,220,"098-pagliero-mj-201.webp"],["PAGLIERO MT204EX","Navicelle autocarrate","Navicelle",221,222,"099-pagliero-mt204ex.webp"],["RUTHMANN TBR 220","Navicelle autocarrate","Navicelle",223,224,"100-ruthmann-tbr-220.webp"],["PAGLIERO MX 250","Navicelle autocarrate","Navicelle",225,225,"101-pagliero-mx-250.webp"],["PAGLIERO MX 250 NISSAN","Navicelle autocarrate","Navicelle",226,227,"102-pagliero-mx-250-nissan.webp"],["MULTITEL MX 250 – IVECO","Navicelle autocarrate","Navicelle",228,228,"103-multitel-mx-250-iveco.webp"],["MULTITEL MTE 270","Navicelle autocarrate","Navicelle",229,232,"104-multitel-mte-270.webp"],["RUTHMANN TB 270","Navicelle autocarrate","Navicelle",233,234,"105-ruthmann-tb-270.webp"],["RUTHMANN TB 270 PRO","Navicelle autocarrate","Navicelle",235,236,"106-ruthmann-tb-270-pro.webp"],["VERSALIFT VTX-240 – IVECO DAILY","Navicelle autocarrate","Navicelle",237,243,"107-versalift-vtx-240-iveco-daily.webp"],["PALFINGER WUMAG","Navicelle autocarrate","Navicelle",244,246,"108-palfinger-wumag.webp"],["JLG TOUCAN 10 E","Navicelle a braccio","Navicelle",247,247,"109-jlg-toucan-10-e.webp"],["ML10EJ SINOBOOM","Navicelle a braccio","Navicelle",248,248,"110-ml10ej-sinoboom.webp"],["JLG TOUCAN 12E Plus","Navicelle a braccio","Navicelle",249,249,"111-jlg-toucan-12e-plus.webp"],["JLG E300 AJP","Navicelle a braccio","Navicelle",250,250,"112-jlg-e300-ajp.webp"],["JLG M450 AJ – ELETTRICA","Navicelle a braccio","Navicelle",251,251,"113-jlg-m450-aj-elettrica.webp"],["JLG M450 AJ MOTORE","Navicelle a braccio","Navicelle",252,252,"114-jlg-m450-aj-motore.webp"],["JLG 510 AJ","Navicelle a braccio","Navicelle",253,253,"115-jlg-510-aj.webp"],["JLG 520 AJ","Navicelle a braccio","Navicelle",254,254,"116-jlg-520-aj.webp"],["JLG 600 AJ","Navicelle a braccio","Navicelle",255,255,"117-jlg-600-aj.webp"],["JLG 660 SJ","Navicelle a braccio","Navicelle",256,256,"118-jlg-660-sj.webp"],["JLG 800 AJ","Navicelle a braccio","Navicelle",257,257,"119-jlg-800-aj.webp"],["JLG 860 SJ","Navicelle a braccio","Navicelle",258,258,"120-jlg-860-sj.webp"],["JLG 20 AM","Navicelle a pantografo","Navicelle",259,259,"121-jlg-20-am.webp"],["JLG 30 AM","Navicelle a pantografo","Navicelle",260,260,"122-jlg-30-am.webp"],["BRAVI LEONARDO HD","Navicelle a pantografo","Navicelle",261,261,"123-bravi-leonardo-hd.webp"],["MANTALL XE60 MINI/ED PLUS","Navicelle a pantografo","Navicelle",262,262,"124-mantall-xe60-mini-ed-plus.webp"],["JLG 1230 ES","Navicelle a pantografo","Navicelle",263,263,"125-jlg-1230-es.webp"],["JLG 1930 ES","Navicelle a pantografo","Navicelle",264,264,"126-jlg-1930-es.webp"],["SINOBOOM 1932 ME","Navicelle a pantografo","Navicelle",265,265,"127-sinoboom-1932-me.webp"],["HAULOTTE OPTIMUM 8","Navicelle a pantografo","Navicelle",266,266,"128-haulotte-optimum-8.webp"],["JLG 2030 ES","Navicelle a pantografo","Navicelle",267,267,"129-jlg-2030-es.webp"],["JLG 2630 ES","Navicelle a pantografo","Navicelle",268,268,"130-jlg-2630-es.webp"],["SINOBOOM 2732","Navicelle a pantografo","Navicelle",269,269,"131-sinoboom-2732.webp"],["MANTALL XE 80 W","Navicelle a pantografo","Navicelle",270,270,"132-mantall-xe-80-w.webp"],["JLG 2646 ES","Navicelle a pantografo","Navicelle",271,271,"133-jlg-2646-es.webp"],["JLG 3246 ES","Navicelle a pantografo","Navicelle",272,272,"134-jlg-3246-es.webp"],["SINOBOOM 3346 E","Navicelle a pantografo","Navicelle",273,273,"135-sinoboom-3346-e.webp"],["HAULOTTE COMPACT 12","Navicelle a pantografo","Navicelle",274,274,"136-haulotte-compact-12.webp"],["SINOBOOM 4047 E","Navicelle a pantografo","Navicelle",275,275,"137-sinoboom-4047-e.webp"],["MANTALL XE 140 W","Navicelle a pantografo","Navicelle",276,276,"138-mantall-xe-140-w.webp"],["MANTALL XE 160 W","Navicelle a pantografo","Navicelle",277,277,"139-mantall-xe-160-w.webp"],["JLG 3369 LE","Navicelle a pantografo","Navicelle",278,278,"140-jlg-3369-le.webp"],["JLG M 4069","Navicelle a pantografo","Navicelle",279,279,"141-jlg-m-4069.webp"],["BIBI 870 BL EVO","Navicelle a pantografo","Navicelle",280,280,"142-bibi-870-bl-evo.webp"],["SNORKEL SL 30 RT","Navicelle a pantografo","Navicelle",281,281,"143-snorkel-sl-30-rt.webp"],["JLG 330 LRT","Navicelle a pantografo","Navicelle",282,282,"144-jlg-330-lrt.webp"],["JLG 530 LRT","Navicelle a pantografo","Navicelle",283,283,"145-jlg-530-lrt.webp"],["AIRO XL 19 RTD","Navicelle a pantografo","Navicelle",284,284,"146-airo-xl-19-rtd.webp"],["JLG X14 J","Navicelle a ragno","Navicelle",285,285,"147-jlg-x14-j.webp"],["JLG X20 J PLUS","Navicelle a ragno","Navicelle",286,286,"148-jlg-x20-j-plus.webp"],["MULTITEL SMX 250","Navicelle a ragno","Navicelle",287,287,"149-multitel-smx-250.webp"],["Segnaletica di cantiere (schemi)","Segnaletica di cantiere","Segnaletica di cantiere",288,315,"150-segnaletica-di-cantiere-schemi.webp"]];

const BOOK_OBJECTS_PAGES = 316;

function bookObjects() {
  return BOOK_OBJECTS.map((r, i) => ({
    index: i, title: r[0], chapter: r[1], category: r[2],
    start: r[3], end: r[4], img: r[5],
  }));
}

function filteredBookObjects() {
  const terms = normalizeText(state.bookObjectSearch).split(/\s+/).filter(Boolean);
  return bookObjects().filter((o) => {
    if (state.bookObjectCategory !== "tutte" && o.category !== state.bookObjectCategory) return false;
    if (state.bookObjectChapter !== "tutti" && o.chapter !== state.bookObjectChapter) return false;
    if (!terms.length) return true;
    const hay = normalizeText(`${o.title} ${o.chapter} ${o.category}`);
    return terms.every((t) => hay.includes(t));
  });
}

// Libro principale per gli oggetti: quello da 316 pagine; in mancanza,
// il più recente (created_at) tra quelli caricati.
function mainTechnicalBook() {
  if (!state.books.length) return null;
  const exact = state.books.filter((b) => Number(b.page_count) === BOOK_OBJECTS_PAGES);
  const pool = exact.length ? exact : state.books;
  return [...pool].sort((a, b) =>
    String(b.created_at || "").localeCompare(String(a.created_at || "")))[0];
}

function bookObjectCardHTML(o) {
  const pages = o.start === o.end ? `Pagina ${o.start}` : `Pagine ${o.start}–${o.end}`;
  return `
    <button type="button" class="book-object-card" data-action="open-book-object" data-index="${o.index}"
            aria-label="Apri ${esc(o.title)}, ${pages}">
      <img class="book-object-img" src="${esc((typeof window !== "undefined" && window.BOOK_OBJECT_PHOTOS && window.BOOK_OBJECT_PHOTOS[o.img]) || "")}" alt="" loading="lazy" decoding="async" />
      <span class="book-object-body">
        <span class="book-object-title">${esc(o.title)}</span>
        <span class="book-object-meta">${esc(o.chapter)}</span>
        <span class="book-object-pages">${pages}</span>
      </span>
    </button>`;
}

function bookObjectsGridHTML() {
  const list = filteredBookObjects();
  if (!list.length) {
    return emptyHTML("Nessun oggetto trovato. Prova con un altro nome o togli i filtri.");
  }
  return `
    <p class="book-results-count"><strong>${list.length}</strong> ${list.length === 1 ? "oggetto" : "oggetti"}</p>
    <div class="book-objects-grid">${list.map(bookObjectCardHTML).join("")}</div>`;
}

function refreshBookObjects() {
  const box = document.getElementById("book-objects-results");
  if (box) box.innerHTML = bookObjectsGridHTML();
}

function bookObjectsHTML() {
  if (typeof document !== "undefined" && !(window.BOOK_OBJECT_PHOTOS)) {
    loadScriptOnce("oggetti-foto.js?v=28").then(() => refreshBookObjects()).catch(() => {});
  }
  const categories = [...new Set(bookObjects().map((o) => o.category))];
  const chapters = [...new Set(bookObjects()
    .filter((o) => state.bookObjectCategory === "tutte" || o.category === state.bookObjectCategory)
    .map((o) => o.chapter))];
  const main = mainTechnicalBook();
  return `
    <div class="card book-search-card">
      <div class="field">
        <label for="book-object-search">🔎 Cerca oggetto o veicolo</label>
        <input class="input book-search-input" id="book-object-search" type="search" autocomplete="off"
               placeholder="Es. Liebherr, Rigaudo, navicella, ventosa…"
               value="${esc(state.bookObjectSearch)}" />
      </div>
      <div class="book-search-row">
        <div class="field">
          <label for="book-object-category">Categoria</label>
          <select class="input" id="book-object-category">
            <option value="tutte" ${state.bookObjectCategory === "tutte" ? "selected" : ""}>Tutte le categorie</option>
            ${categories.map((c) => `<option value="${esc(c)}" ${state.bookObjectCategory === c ? "selected" : ""}>${esc(c)}</option>`).join("")}
          </select>
        </div>
        <div class="field">
          <label for="book-object-chapter">Capitolo</label>
          <select class="input" id="book-object-chapter">
            <option value="tutti" ${state.bookObjectChapter === "tutti" ? "selected" : ""}>Tutti i capitoli</option>
            ${chapters.map((c) => `<option value="${esc(c)}" ${state.bookObjectChapter === c ? "selected" : ""}>${esc(c)}</option>`).join("")}
          </select>
        </div>
      </div>
      ${main ? `<p class="hint">Tocca una card: il libro si apre alle pagine di quell'oggetto.</p>`
        : `<p class="hint">⚠️ Il libro tecnico non è ancora caricato nel portale: le card si vedono, ma per aprire le pagine va caricato il PDF nella scheda «Libro e ricerca».</p>`}
      <div id="book-objects-results">${bookObjectsGridHTML()}</div>
    </div>`;
}

function bookTabsHTML() {
  const tab = state.bookTab === "libro" ? "libro" : "oggetti";
  return `
    <div class="book-tabs" role="tablist" aria-label="Libro tecnico">
      <button type="button" role="tab" aria-selected="${tab === "oggetti"}"
              class="book-tab ${tab === "oggetti" ? "active" : ""}" data-action="book-tab" data-tab="oggetti">🧰 Oggetti</button>
      <button type="button" role="tab" aria-selected="${tab === "libro"}"
              class="book-tab ${tab === "libro" ? "active" : ""}" data-action="book-tab" data-tab="libro">📖 Libro e ricerca</button>
    </div>`;
}

function bookById(id) { return state.books.find((b) => b.id === id) || null; }

function bookCardHTML(book) {
  const admin = canEdit(); // admin o gestore
  const metaBits = [];
  if (book.file_name && book.file_name !== book.title) metaBits.push(book.file_name);
  if (book.file_size) metaBits.push(fmtFileSize(book.file_size));
  if (book.page_count) metaBits.push(`${book.page_count} pagine`);
  if (book.created_at) metaBits.push(`Caricato il ${fmtDate(String(book.created_at).slice(0, 10))}`);
  metaBits.push(book.has_text
    ? "🔎 Ricerca parole attiva"
    : "⚠️ Senza testo: ricerca parole non disponibile (scansione)");
  return `
    <article class="document-card">
      <div class="document-card-main">
        <div class="document-card-title">📖 ${esc(book.title || book.file_name || "Libro tecnico")}</div>
        <div class="document-card-meta">${esc(metaBits.join(" · "))}</div>
      </div>
      <div class="document-card-actions">
        <button class="btn btn-ghost btn-sm" data-action="open-book-file" data-id="${esc(book.id)}">📄 Apri PDF</button>
        ${admin ? `
          <button class="btn btn-ghost btn-sm" data-action="rename-book" data-id="${esc(book.id)}">✏️ Rinomina</button>
          <button class="btn btn-ghost btn-sm" data-action="delete-book" data-id="${esc(book.id)}">🗑️ Elimina</button>` : ""}
      </div>
    </article>`;
}

function bookResultsHTML() {
  if (state.bookSearchBusy) return `<p class="hint">Cerco nel libro tecnico…</p>`;
  if (!state.bookSearched) {
    return `<p class="hint">Scrivi una parola chiave qui sopra: ti mostro le pagine dove compare, con la frase evidenziata. Tocca un risultato e il PDF si apre proprio a quella pagina.</p>`;
  }
  const query = state.bookSearch.trim();
  if (!state.bookResults.length) {
    return emptyHTML(`Nessun risultato per «${query}». Prova con una parola più corta o controlla l'ortografia.`);
  }
  const total = state.bookResults.length;
  return `
    <p class="book-results-count"><strong>${total}</strong> ${total === 1 ? "pagina trovata" : "pagine trovate"} per «${esc(query)}»${total >= 100 ? " (prime 100)" : ""}</p>
    <div class="book-results">
      ${state.bookResults.map((row) => {
        const book = bookById(row.book_id);
        return `
        <button type="button" class="book-result"
                data-action="open-book-page" data-id="${esc(row.book_id)}" data-page="${esc(row.page_number)}">
          <span class="book-result-head">
            <strong>📖 ${esc(book ? (book.title || book.file_name) : "Libro tecnico")}</strong>
            <span class="book-result-page">Pagina ${esc(row.page_number)}</span>
          </span>
          <span class="book-result-snippet">${bookSnippetHTML(row.page_text, query)}</span>
        </button>`;
      }).join("")}
    </div>`;
}

function refreshBookResults() {
  const box = document.getElementById("book-results");
  if (box) box.innerHTML = bookResultsHTML();
}

function viewTechnicalBooks() {
  const admin = canEdit(); // admin o gestore
  const tab = state.bookTab === "libro" ? "libro" : "oggetti";
  const head = `
    <div class="page-head">
      <div>
        <h2>📖 Libro tecnico</h2>
        <p class="lead">${tab === "oggetti"
          ? "Tutti gli oggetti e veicoli del libro, con foto: tocca una card e si apre alle sue pagine."
          : "Cerca una parola chiave dentro i PDF tecnici e apri subito la pagina giusta."}</p>
      </div>
      ${admin && tab === "libro" ? `<span class="head-actions">
        <button class="btn btn-primary" data-action="add-book">➕ Carica libro tecnico (PDF)</button>
      </span>` : ""}
    </div>
    ${bookTabsHTML()}`;
  if (tab === "oggetti") return head + bookObjectsHTML();
  if (state.booksMissing) {
    return head + `
      <div class="card">
        <h3>Sezione da accendere</h3>
        <p class="card-sub">La sezione è pronta nel portale, ma va accesa una volta
        sola su Supabase con un passaggio SQL (migrazione-libro-tecnico.sql).
        Finché non è attiva, il resto del portale funziona normalmente.</p>
      </div>`;
  }
  return head + viewBookSearch();
}

function viewBookSearch() {
  const admin = canEdit(); // admin o gestore
  const bookOptions = [
    `<option value="tutti" ${state.bookSearchBookId === "tutti" ? "selected" : ""}>Tutti i libri</option>`,
    ...state.books.map((b) =>
      `<option value="${esc(b.id)}" ${state.bookSearchBookId === b.id ? "selected" : ""}>${esc(b.title || b.file_name || "Libro tecnico")}</option>`),
  ].join("");
  return `
    <div class="page-head">
      <div>
        <h2>📖 Libro tecnico</h2>
        <p class="lead">Cerca una parola chiave dentro i PDF tecnici e apri subito la pagina giusta.</p>
      </div>
      ${admin ? `<span class="head-actions">
        <button class="btn btn-primary" data-action="add-book">➕ Carica libro tecnico (PDF)</button>
      </span>` : ""}
    </div>

    <div class="card book-search-card">
      <div class="field">
        <label for="book-search">🔎 Cerca parola chiave nel libro tecnico</label>
        <input class="input book-search-input" id="book-search" type="search" autocomplete="off"
               placeholder="Es. coppia di serraggio, stabilizzatori, errore E42…"
               value="${esc(state.bookSearch)}" />
      </div>
      <div class="book-search-row">
        <div class="field">
          <label for="book-search-book">Libro</label>
          <select class="input" id="book-search-book">${bookOptions}</select>
        </div>
        <button class="btn btn-primary book-search-btn" type="button" data-action="book-search-run">🔎 Cerca</button>
      </div>
      <div id="book-results">${bookResultsHTML()}</div>
    </div>

    <div class="card">
      <h3>Libri tecnici caricati (${state.books.length})</h3>
      ${state.booksError ? emptyHTML(`Non riesco a leggere i libri tecnici: ${state.booksError}`) : ""}
      ${state.books.length ? state.books.map(bookCardHTML).join("")
        : emptyHTML("Nessun libro tecnico caricato." + (admin
            ? " Caricalo con «Carica libro tecnico»: PDF fino a 50 MB. Se il tuo PDF è più grande va prima compresso."
            : ""))}
    </div>`;
}


function isDocumentsTableMissing(error) {
  const text = `${error && error.code ? error.code : ""} ${error && error.message ? error.message : ""}`;
  return /42P01|PGRST205|vehicle_documents.*(does not exist|not.*schema cache)|relation .* does not exist/i.test(text);
}

function fmtFileSize(bytes) {
  const n = Number(bytes);
  if (!Number.isFinite(n) || n <= 0) return "";
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${fmtNum(n / 1024)} KB`;
  return `${fmtNum(n / (1024 * 1024))} MB`;
}

function activePermits() {
  // Permessi attivi di veicoli non archiviati, ordinati per scadenza.
  const archivedIds = new Set(state.vehicles.filter((v) => v.is_archived).map((v) => v.id));
  return state.permits
    .filter((p) => p.status === "active" && !archivedIds.has(p.vehicle_id))
    .sort((a, b) => String(a.expiry_date).localeCompare(String(b.expiry_date)));
}
// Permesso attivo più urgente del veicolo (scadenza più vicina/passata).
function urgentPermitOf(vehicleId) {
  const list = permitsOfVehicle(vehicleId, "active");
  return list.length ? list[0] : null;
}
function vehicleStatus(vehicle) {
  const urgent = urgentPermitOf(vehicle.id);
  return urgent ? statusOfPermit(urgent) : "nessuno";
}

function toast(message, kind = "") {
  if (!$toastRoot) return;
  const el = document.createElement("div");
  el.className = `toast ${kind}`;
  el.textContent = message;
  $toastRoot.appendChild(el);
  setTimeout(() => el.remove(), 4500);
}

function friendlyError(error) {
  const msg = (error && error.message) || String(error || "Errore sconosciuto");
  if (/invalid login credentials/i.test(msg)) return "Email o password non corretti.";
  if (/email not confirmed/i.test(msg)) return "Email non ancora confermata: controlla la posta e clicca il link di conferma.";
  if (/user already registered|already been registered/i.test(msg)) return "Esiste già un account con questa email.";
  if (/password should be at least|weak password/i.test(msg)) return "Password troppo corta o debole: usa almeno 8 caratteri.";
  if (/rate limit|too many requests/i.test(msg)) return "Troppe richieste in poco tempo: aspetta qualche minuto e riprova.";
  if (/jwt expired|invalid jwt|session.*expired/i.test(msg)) return "Sessione scaduta: esci e accedi di nuovo.";
  if (/row-level security|permission denied|not authorized|unauthorized/i.test(msg)) {
    return "Operazione non consentita per il tuo profilo: veicoli e permessi li modificano amministratore e gestore; impostazioni e accessi solo l'amministratore.";
  }
  if (/duplicate key|unique/i.test(msg)) return "Esiste già un elemento con lo stesso valore univoco.";
  if (/foreign key/i.test(msg)) return "Operazione non possibile: l'elemento è collegato ad altri dati.";
  if (/bucket not found/i.test(msg)) return "Archivio file non ancora creato su Supabase (bucket \"permit-files\").";
  if (/payload too large|entity too large|file size/i.test(msg)) return "File troppo grande: prova con un file più leggero.";
  if (/mime type|invalid file type/i.test(msg)) return "Tipo di file non accettato: usa PDF o una foto (JPG/PNG).";
  if (/failed to fetch|network/i.test(msg)) return "Problema di connessione: controlla la rete e riprova.";
  return msg;
}

function siteUrl() {
  const cfg = (typeof window !== "undefined" && window.APP_CONFIG) || {};
  if (cfg.SITE_URL && !cfg.SITE_URL.includes("INSERIRE")) return cfg.SITE_URL;
  return window.location.origin + window.location.pathname;
}

/* ------------------------------ Avvio / auth ------------------------------ */

function isConfigured() {
  const cfg = (typeof window !== "undefined" && window.APP_CONFIG) || {};
  return Boolean(
    cfg.SUPABASE_URL && cfg.SUPABASE_ANON_KEY
    && !cfg.SUPABASE_URL.includes("INSERIRE")
    && !cfg.SUPABASE_ANON_KEY.includes("INSERIRE")
    && /^https:\/\/.+\.supabase\.co\/?$/.test(String(cfg.SUPABASE_URL).trim())
    && String(cfg.SUPABASE_ANON_KEY).trim().length >= 20
  );
}

async function init() {
  // Link di invito / recupero password: dopo l'accesso via link,
  // l'utente deve impostare la propria password.
  const hash = window.location.hash || "";
  if (/type=(invite|recovery)/.test(hash)) state.needsPasswordSetup = true;
  const hashParams = new URLSearchParams(hash.replace(/^#/, ""));
  const hashError = hashParams.get("error_description");

  if (!isConfigured()) { renderSetup(); return; }
  if (!window.supabase || !window.supabase.createClient) {
    renderFatal("Impossibile caricare la libreria Supabase. Controlla la connessione e ricarica la pagina.");
    return;
  }

  state.supabase = window.supabase.createClient(
    window.APP_CONFIG.SUPABASE_URL.trim(),
    window.APP_CONFIG.SUPABASE_ANON_KEY.trim()
  );

  const { data } = await state.supabase.auth.getSession();
  state.session = data.session;

  state.supabase.auth.onAuthStateChange(async (event, session) => {
    if (state.booting) return;
    if (event === "PASSWORD_RECOVERY") state.needsPasswordSetup = true;
    const wasLogged = Boolean(state.session);
    state.session = session;
    if (session && !wasLogged) await loadAndRender();
    if (!session && wasLogged) {
      resetHistoryForLogout();
      state.profile = null;
      state.vehicles = [];
      state.permits = [];
      state.documents = [];
      state.books = [];
      state.bookResults = [];
      state.bookSearched = false;
      signedUrlCache.clear();
      renderLogin();
    }
  });

  state.booting = false;
  if (!state.session) {
    renderLogin(hashError ? `Link non valido o scaduto: ${hashError}` : "");
    return;
  }
  await loadAndRender();
}

async function loadAndRender() {
  renderLoading();
  try {
    await loadData();
  } catch (error) {
    renderFatal(friendlyError(error));
    return;
  }
  if (state.needsPasswordSetup) { renderSetPassword(); return; }
  if (!state.profile) { renderNoProfile(); return; }
  if (!state.profile.is_active) { renderInactive(); return; }
  initHistoryNavigation();
  renderApp();
}

async function loadData() {
  const sb = state.supabase;
  const userId = state.session.user.id;

  const [profileRes, vehiclesRes, permitsRes, settingsRes, documentsRes, booksRes,
         customRes, categoriesRes, comboVehiclesRes, comboRulesRes,
         ttpcpRes, contactsRes] = await Promise.all([
    sb.from("profiles").select("*").eq("id", userId).maybeSingle(),
    sb.from("vehicles").select("*").order("name"),
    sb.from("permits").select("*").order("expiry_date"),
    sb.from("notification_settings").select("*").eq("id", 1).maybeSingle(),
    sb.from("vehicle_documents").select("*").order("name"),
    sb.from("technical_books").select("*").order("title"),
    sb.from("portal_customization").select("*").eq("id", 1).maybeSingle(),
    sb.from("vehicle_categories").select("*").order("sort_order"),
    sb.from("combination_vehicles").select("*").order("sort_order"),
    sb.from("combination_rules").select("*"),
    sb.from("ttpcp_weights").select("*").order("sort_order"),
    sb.from("portal_contacts").select("*").order("sort_order"),
  ]);
  for (const res of [profileRes, vehiclesRes, permitsRes]) {
    if (res.error) throw res.error;
  }
  state.profile = profileRes.data;
  state.vehicles = vehiclesRes.data || [];
  state.permits = permitsRes.data || [];
  // Schede tecniche: finché la migrazione non è eseguita su Supabase la
  // tabella non esiste; il portale deve funzionare lo stesso e la sezione
  // nella scheda veicolo spiega che va attivata (niente blocco totale).
  if (documentsRes.error) {
    state.documents = [];
    state.documentsMissing = isDocumentsTableMissing(documentsRes.error);
    state.documentsError = state.documentsMissing ? "" : friendlyError(documentsRes.error);
  } else {
    state.documents = documentsRes.data || [];
    state.documentsMissing = false;
    state.documentsError = "";
  }
  // Libro tecnico: stessa regola, tabella assente non blocca il portale.
  if (booksRes.error) {
    state.books = [];
    state.booksMissing = isBooksTableMissing(booksRes.error);
    state.booksError = state.booksMissing ? "" : friendlyError(booksRes.error);
  } else {
    state.books = booksRes.data || [];
    state.booksMissing = false;
    state.booksError = "";
  }
  // Personalizzazione (menu, categorie, combinazioni): tabella assente
  // = valori incorporati, portale funzionante, avviso in Impostazioni.
  const customErr = [customRes, categoriesRes, comboVehiclesRes, comboRulesRes].find(r=>r.error);
  if (customErr) {
    state.categories = []; state.menuConfig = null;
    state.comboVehicles = []; state.comboRules = [];
    state.customizeMissing = isCustomizeTableMissing(customErr.error);
    state.customizeError = state.customizeMissing ? "" : friendlyError(customErr.error);
  } else {
    state.customizeMissing = false; state.customizeError = "";
    state.menuConfig = customRes.data ? customRes.data.menu_config : null;
    state.categories = categoriesRes.data || [];
    state.comboVehicles = comboVehiclesRes.data || [];
    state.comboRules = comboRulesRes.data || [];
  }
  // Pesi TTPCP e Numeri: tabella assente = valori VismarAPP incorporati.
  const refErr = [ttpcpRes, contactsRes].find(r=>r.error);
  if (refErr) {
    state.ttpcpWeights = []; state.contacts = [];
    state.referenceMissing = isReferenceTableMissing(refErr.error);
    state.referenceError = state.referenceMissing ? "" : friendlyError(refErr.error);
  } else {
    state.referenceMissing = false; state.referenceError = "";
    state.ttpcpWeights = ttpcpRes.data || [];
    state.contacts = contactsRes.data || [];
  }
  // Le impostazioni servono a tutti per la soglia arancione; se la lettura
  // non è consentita si usano i valori di default senza bloccare il portale.
  if (!settingsRes.error && settingsRes.data) {
    state.settings = { ...state.settings, ...settingsRes.data };
  }

  if (isAdmin()) {
    const profilesRes = await sb.from("profiles").select("*").order("full_name");
    state.profiles = profilesRes.error ? [] : (profilesRes.data || []);
  } else {
    state.profiles = [];
  }
}

async function refresh() {
  await loadData();
  renderApp();
}

/* --------------------- File: URL firmate e upload --------------------- */

// URL firmata per mostrare la foto veicolo, con cache in memoria
// (validità 1 ora, rinnovata prima della scadenza). I file permesso
// invece si aprono con URL fresca da 60 secondi (vedi openPermitFile).
async function signedPhotoUrl(path) {
  if (!path) return null;
  const cached = signedUrlCache.get(path);
  if (cached && cached.expiresAt > Date.now() + 60000) return cached.url;
  const { data, error } = await state.supabase.storage
    .from(STORAGE_BUCKET).createSignedUrl(path, 3600);
  if (error || !data) return null;
  signedUrlCache.set(path, { url: data.signedUrl, expiresAt: Date.now() + 3600 * 1000 });
  return data.signedUrl;
}

// Dopo ogni rendering: carica le foto veicolo negli elementi predisposti.
function hydratePhotos(root = document) {
  root.querySelectorAll("[data-photo-path]").forEach(async (el) => {
    const path = el.getAttribute("data-photo-path");
    const url = await signedPhotoUrl(path);
    if (!url || !el.isConnected) return;
    const img = document.createElement("img");
    img.src = url;
    img.alt = el.getAttribute("data-photo-alt") || "";
    img.loading = "lazy";
    el.replaceChildren(img);
  });
}

function sanitizeFileName(name) {
  const clean = String(name || "file")
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9._-]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return clean || "file";
}

function fileExtension(name, fallback = "jpg") {
  const match = /\.([a-zA-Z0-9]{2,5})$/.exec(String(name || ""));
  return match ? match[1].toLowerCase() : fallback;
}

async function uploadToBucket(path, file) {
  const { error } = await state.supabase.storage
    .from(STORAGE_BUCKET)
    .upload(path, file, { contentType: file.type || undefined, upsert: false });
  if (error) throw error;
  return path;
}

async function removeFromBucket(path) {
  if (!path) return;
  signedUrlCache.delete(path);
  const { error } = await state.supabase.storage.from(STORAGE_BUCKET).remove([path]);
  if (error) throw error;
}

/* ------------------------- Schermate speciali ------------------------- */

function renderLoading() {
  $app.innerHTML = `<div class="boot"><div class="boot-card">
    <div class="spinner" aria-hidden="true"></div><p>Caricamento…</p></div></div>`;
}

function renderFatal(message) {
  $app.innerHTML = `<div class="auth-wrap"><div class="auth-card">
    <div class="logo-badge" aria-hidden="true">⚠️</div>
    <h1>Qualcosa non va</h1>
    <p class="subtitle">${esc(message)}</p>
    <button class="btn btn-primary btn-block" data-action="reload">Ricarica la pagina</button>
    ${copyrightFooter()}
  </div></div>`;
}

// Portale non ancora collegato a Supabase (config.js con placeholder).
function renderSetup() {
  $app.innerHTML = `<div class="auth-wrap"><div class="auth-card wide">
    <div class="company-logo-wrap"><img class="company-logo company-logo-sm" src="${LOGO_DATA_URI}" alt="Logo ${COMPANY_NAME}" /></div>
    <h1 style="text-align:center">Portale da collegare</h1>
    <p class="subtitle" style="text-align:center">
      Il <strong>${APP_NAME}</strong> (${APP_SUBTITLE}) è pronto, ma mancano i dati
      di collegamento a Supabase (login e database condiviso).
    </p>
    <ol class="setup-steps">
      <li>Crea il progetto Supabase dedicato a questo portale (separato da quello ferie).</li>
      <li>In <strong>SQL Editor</strong> esegui lo schema del progetto e crea il bucket privato
          <code>permit-files</code> in Storage.</li>
      <li>Crea il tuo utente amministratore in <strong>Authentication → Users</strong>.</li>
      <li>Apri <code>config.js</code> e inserisci <strong>Project URL</strong> e chiave
          <strong>publishable</strong> (Supabase → Project Settings → API).</li>
      <li>Pubblica su GitHub Pages e invita i colleghi dalle Impostazioni del portale.</li>
    </ol>
    <p class="small muted">Non inserire mai la chiave <code>secret</code> / <code>service_role</code>
    nel frontend: quella deve restare segreta, solo lato server.</p>
    <button class="btn btn-primary btn-block" data-action="reload">Ho configurato, ricarica</button>
    ${copyrightFooter()}
  </div></div>`;
}

function authHeaderHTML() {
  return `<div class="company-logo-wrap"><img class="company-logo" src="${LOGO_DATA_URI}" alt="Logo ${COMPANY_NAME}" /></div>
    <h1>${APP_NAME}</h1>
    <p class="brand-subtitle">${COMPANY_NAME} · ${APP_SUBTITLE}</p>`;
}

function renderLogin(errorMsg = "", okMsg = "") {
  if (state.authMode === "forgot") { renderForgotPassword(errorMsg, okMsg); return; }
  $app.innerHTML = `<div class="auth-wrap"><div class="auth-card">
    ${authHeaderHTML()}
    <p class="subtitle">Accedi al portale aziendale: scadenze, veicoli, combinazioni e libro tecnico.</p>
    ${errorMsg ? `<div class="form-error" role="alert">${esc(errorMsg)}</div>` : ""}
    ${okMsg ? `<div class="form-ok">${esc(okMsg)}</div>` : ""}
    <form id="login-form">
      <div class="field">
        <label for="login-email">Email</label>
        <input class="input" id="login-email" type="email" autocomplete="email" required placeholder="nome@azienda.it" />
      </div>
      <div class="field">
        <label for="login-password">Password</label>
        <input class="input" id="login-password" type="password" autocomplete="current-password" required placeholder="La tua password" />
      </div>
      <button class="btn btn-primary btn-block" type="submit">Accedi</button>
    </form>
    <div class="mt">
      <button class="link-btn" data-action="forgot-password">Password dimenticata?</button>
    </div>
    <p class="small muted mt">Accesso solo su invito: se non hai un account,
    chiedi all'amministratore di invitarti via email.</p>
    ${copyrightFooter()}
  </div></div>`;
}

function renderForgotPassword(errorMsg = "", okMsg = "") {
  $app.innerHTML = `<div class="auth-wrap"><div class="auth-card">
    ${authHeaderHTML()}
    <p class="subtitle">Scrivi la tua email: ti mandiamo un link per scegliere una nuova password.</p>
    ${errorMsg ? `<div class="form-error" role="alert">${esc(errorMsg)}</div>` : ""}
    ${okMsg ? `<div class="form-ok">${esc(okMsg)}</div>` : ""}
    <form id="forgot-form">
      <div class="field">
        <label for="forgot-email">Email</label>
        <input class="input" id="forgot-email" type="email" autocomplete="email" required placeholder="nome@azienda.it" />
      </div>
      <button class="btn btn-primary btn-block" type="submit">Mandami il link</button>
    </form>
    <div class="mt">
      <button class="link-btn" data-action="back-to-login">Torna all'accesso</button>
    </div>
    ${copyrightFooter()}
  </div></div>`;
}

function renderSetPassword(errorMsg = "") {
  $app.innerHTML = `<div class="auth-wrap"><div class="auth-card">
    <div class="logo-badge" aria-hidden="true">🔐</div>
    <h1>Imposta la tua password</h1>
    <p class="subtitle">Scegli la password con cui accederai al portale
    ${APP_NAME} di ${COMPANY_NAME}.</p>
    ${errorMsg ? `<div class="form-error" role="alert">${esc(errorMsg)}</div>` : ""}
    <form id="set-password-form">
      <div class="field">
        <label for="new-password">Nuova password</label>
        <input class="input" id="new-password" type="password" autocomplete="new-password" required minlength="8" placeholder="Almeno 8 caratteri" />
      </div>
      <div class="field">
        <label for="new-password-2">Ripeti password</label>
        <input class="input" id="new-password-2" type="password" autocomplete="new-password" required minlength="8" />
      </div>
      <button class="btn btn-primary btn-block" type="submit">Salva password ed entra</button>
    </form>
    ${copyrightFooter()}
  </div></div>`;
}

function renderNoProfile() {
  $app.innerHTML = `<div class="auth-wrap"><div class="auth-card">
    <div class="logo-badge" aria-hidden="true">👤</div>
    <h1>Profilo non ancora attivo</h1>
    <p class="subtitle">Il tuo account esiste ma il profilo non risulta collegato.
    Contatta l'amministratore e riprova tra qualche minuto.</p>
    <button class="btn btn-ghost btn-block" data-action="logout">Esci</button>
    ${copyrightFooter()}
  </div></div>`;
}

function renderInactive() {
  $app.innerHTML = `<div class="auth-wrap"><div class="auth-card">
    <div class="logo-badge" aria-hidden="true">⛔</div>
    <h1>Accesso disattivato</h1>
    <p class="subtitle">Il tuo profilo è stato disattivato dall'amministratore.
    Se pensi sia un errore, contattalo direttamente.</p>
    <button class="btn btn-ghost btn-block" data-action="logout">Esci</button>
    ${copyrightFooter()}
  </div></div>`;
}

/* ------------------------------ Layout app ------------------------------ */

function expiredCount() {
  return activePermits().filter((p) => statusOfPermit(p) === "scaduto").length;
}

function navItemHTML(section, activeTab, cls) {
  const active = activeTab === section.view;
  const badge = section.view === "panoramica" && expiredCount()
    ? `<span class="count">${expiredCount()}</span>` : "";
  return `<button type="button" class="${cls} ${active ? "active" : ""}"
            data-action="goto" data-view="${section.view}"
            ${active ? 'aria-current="page"' : ""}>
            <span class="nav-icon" aria-hidden="true">${sectionIconHTML(section)}</span>
            <span class="nav-label">${esc(cls === "bottom-nav-item" ? (section.shortLabel || section.label) : section.label)}</span>${badge}
          </button>`;
}

/* Intestazione dentro una sezione: niente menu completo in alto
   (la navigazione resta barra laterale su tablet/computer e barra
   in basso sul telefono). Solo Home, logo piccolo, titolo sezione,
   vista semplice e avatar per il Profilo. */
function currentSectionTitle() {
  if (state.view === "veicolo") {
    const vehicle = vehicleById(state.selectedVehicleId);
    return vehicle ? (vehicle.name || vehicleTypeLabel(vehicle.type)) : "Veicolo";
  }
  const all = [HOME_SECTION, ...MENU_SECTIONS, SETTINGS_SECTION, PROFILE_SECTION];
  const section = all.find((m) => m.view === state.view);
  return section ? section.label : APP_NAME;
}

function sectionHeaderHTML(me) {
  return `
    <header class="topbar section-topbar">
      <div class="topbar-inner section-topbar-inner">
        <button type="button" class="section-home-btn" data-action="goto" data-view="home"
                aria-label="Torna alla Home del Portale Vismara">
          <span aria-hidden="true">←</span><span class="section-home-label">Home</span>
        </button>
        <span class="brand-logo-wrap section-logo-wrap" aria-hidden="true">
          <img class="brand-logo section-logo" src="${LOGO_SYMBOL_DATA_URI}" alt="" />
        </span>
        <span class="section-heading">
          <span class="section-heading-title">${esc(currentSectionTitle())}</span>
          <span class="section-heading-sub">${APP_NAME}</span>
        </span>
        <div class="spacer"></div>
        ${simpleViewToggleHTML()}
        <button type="button" class="avatar avatar-btn" data-action="goto" data-view="profilo"
                aria-label="Apri il tuo Profilo" title="Profilo">${esc(initials(me.full_name, me.email))}</button>
      </div>
    </header>`;
}

function renderApp() {
  const preserved = {};
  if (pageFormDirty && typeof document !== "undefined") {
    document.querySelectorAll(
      "#notification-settings-form input, #notification-settings-form textarea, " +
      "#notification-settings-form select, #invite-form input, #invite-form select")
      .forEach((el) => {
        if (el.id && el.type !== "password") {
          preserved[el.id] = el.type === "checkbox" ? el.checked : el.value;
        }
      });
  }
  const me = state.profile;
  const simple = isSimpleView();
  const sections = portalSections();
  const activeTab = state.view === "veicolo" ? "veicoli" : state.view;
  const bottom = bottomNavSections();
  const moreActive = !bottom.some((m) => m.view === activeTab);

  const homeHeader = `
    <header class="topbar">
      <div class="topbar-inner">
        <button type="button" class="brand brand-home" data-action="goto" data-view="home"
                aria-label="Vai alla Home del Portale Vismara">
          <span class="brand-logo-wrap"><img class="brand-logo" src="${LOGO_SYMBOL_DATA_URI}" alt="" aria-hidden="true" /></span>
          <span class="brand-text">
            <span class="brand-name">${APP_NAME}</span>
            <span class="brand-sub">${COMPANY_NAME} · ${APP_SUBTITLE}</span>
          </span>
        </button>
        <div class="spacer"></div>
        ${simpleViewToggleHTML()}
        <div class="user-chip">
          <span class="avatar" aria-hidden="true">${esc(initials(me.full_name, me.email))}</span>
          <span class="user-name"><strong>${esc(me.full_name || me.email)}</strong></span>
          <span class="role-badge ${roleBadgeClass(me.role)}">${esc(roleLabel(me.role))}</span>
          <button class="btn btn-ghost btn-sm" data-action="logout">Esci</button>
        </div>
      </div>
    </header>`;
  $app.innerHTML = `
    ${state.view === "home" ? homeHeader : sectionHeaderHTML(me)}
    <div class="app-shell">
      <nav class="side-nav" aria-label="Sezioni del Portale Vismara">
        <p class="side-nav-title">Menu</p>
        ${sections.map((m) => navItemHTML(m, activeTab, "side-nav-item")).join("")}
      </nav>
      <main class="page ${simple ? "simple-page" : ""}">${renderView()}</main>
    </div>
    <nav class="bottom-nav" aria-label="Menu principale">
      ${bottom.map((m) => navItemHTML(m, activeTab, "bottom-nav-item")).join("")}
      <button type="button" class="bottom-nav-item ${moreActive ? "active" : ""}"
              data-action="more-menu" aria-haspopup="dialog">
        <span class="nav-icon" aria-hidden="true">☰</span>
        <span class="nav-label">Altro</span>
      </button>
    </nav>
    ${copyrightFooter()}`;
  hydratePhotos($app);
  for (const [id, value] of Object.entries(preserved)) {
    const el = document.getElementById(id);
    if (!el) continue;
    if (el.type === "checkbox") el.checked = Boolean(value);
    else el.value = value;
  }
}

/* Menu «Altro» del telefono: elenco completo delle sezioni visibili
   a questo utente (ruolo + Personalizza), grandi e toccabili. */
function openMoreMenu() {
  const activeTab = state.view === "veicolo" ? "veicoli" : state.view;
  openModal(`
    <h3>☰ Tutte le sezioni</h3>
    <p class="modal-sub">${APP_NAME} · ${COMPANY_NAME}</p>
    <div class="more-menu-list">
      ${portalSections().map((m) => `
        <button type="button" class="more-menu-item ${activeTab === m.view ? "active" : ""}"
                data-action="more-goto" data-view="${m.view}">
          <span class="more-menu-icon" aria-hidden="true">${sectionIconHTML(m)}</span>
          <span class="more-menu-text"><strong>${esc(m.label)}</strong>
          <span>${esc(m.description || "")}</span></span>
          <span class="more-menu-arrow" aria-hidden="true">›</span>
        </button>`).join("")}
    </div>
    <div class="btn-row">
      <button class="btn btn-ghost" type="button" data-action="close-modal">Chiudi</button>
    </div>`);
}

/* ------------------------- Home Portale Vismara ------------------------- */

function permitCounts() {
  const counts = { scaduto: 0, "in-scadenza": 0, valido: 0 };
  for (const permit of activePermits()) counts[statusOfPermit(permit)] += 1;
  return counts;
}

function homeCardExtraHTML(view) {
  if (view === "panoramica") {
    const c = permitCounts();
    return `<span class="home-card-counters">
      <span class="home-counter red"><strong>${c.scaduto}</strong> ${c.scaduto === 1 ? "scaduto" : "scaduti"}</span>
      <span class="home-counter orange"><strong>${c["in-scadenza"]}</strong> in scadenza</span>
      <span class="home-counter green"><strong>${c.valido}</strong> ${c.valido === 1 ? "valido" : "validi"}</span>
    </span>`;
  }
  if (view === "veicoli") {
    const n = state.vehicles.filter((v) => !v.is_archived).length;
    return `<span class="home-card-meta">${n} ${n === 1 ? "veicolo registrato" : "veicoli registrati"}</span>`;
  }
  if (view === "ttpcp") {
    const n = ttpcpRows().length;
    return `<span class="home-card-meta">${n} veicoli con peso TTPCP</span>`;
  }
  if (view === "numeri") {
    return `<span class="home-card-meta">Picchetto, soccorso ed emergenze</span>`;
  }
  if (view === "libro-tecnico" && state.books.length) {
    return `<span class="home-card-meta">${state.books.length} ${state.books.length === 1 ? "documento caricato" : "documenti caricati"}</span>`;
  }
  return "";
}

function viewHome() {
  const me = state.profile;
  const firstName = String(me.full_name || me.email || "").trim().split(/\s+/)[0];
  const today = new Intl.DateTimeFormat("it-CH", {
    timeZone: "Europe/Zurich", weekday: "long", day: "numeric",
    month: "long", year: "numeric",
  }).format(new Date());
  const cards = portalSections().filter((m) => m.view !== "home");
  return `
    <section class="home-hero">
      <p class="home-hello">Ciao ${esc(firstName)} 👋</p>
      <h2>${APP_NAME}</h2>
      <p class="home-date">${esc(today.charAt(0).toUpperCase() + today.slice(1))}</p>
      <p class="home-hero-sub">Scegli cosa vuoi aprire.
        <span class="role-badge ${roleBadgeClass(me.role)}">${esc(roleLabel(me.role))}</span></p>
    </section>
    <div class="home-grid" role="navigation" aria-label="Sezioni del Portale Vismara">
      ${cards.map((m) => `
        <button type="button" class="home-card" data-action="goto" data-view="${m.view}">
          <span class="home-card-icon" aria-hidden="true">${sectionIconHTML(m)}</span>
          <span class="home-card-title">${esc(m.label)}</span>
          <span class="home-card-desc">${esc(m.description || "")}</span>
          ${homeCardExtraHTML(m.view)}
        </button>`).join("")}
    </div>`;
}

function renderView() {
  switch (state.view) {
    case "home": return viewHome();
    case "panoramica": return isSimpleView() ? viewSimpleHome() : viewPanoramica();
    case "veicoli": return isSimpleView() ? viewSimpleVehicles() : viewVehicles();
    case "veicolo": return viewVehicleDetail();
    case "combinazioni": return viewCombinations();
    case "libro-tecnico": return viewTechnicalBooks();
    case "ttpcp": return viewTtpсp();
    case "numeri": return viewContacts();
    case "cronologia": return canViewHistory() ? viewActivityLog() : viewHome();
    case "impostazioni": return isAdmin() ? viewSettings() : viewHome();
    case "profilo": return viewProfile();
    default: return viewHome();
  }
}

// Miniatura veicolo: foto propria se presente, altrimenti icona SVG.
function vehicleThumbHTML(vehicle, large = false) {
  const cls = `vehicle-thumb${large ? " large" : ""}`;
  if (vehicle.photo_path) {
    return `<span class="${cls}" data-photo-path="${esc(vehicle.photo_path)}"
      data-photo-alt="Foto di ${esc(vehicle.name || "veicolo")}">
      ${vehicleIconSVG(vehicle.icon, vehicleTypeLabel(vehicle.type))}</span>`;
  }
  return `<span class="${cls}">${vehicleIconSVG(vehicle.icon, vehicleTypeLabel(vehicle.type))}</span>`;
}

function vehicleMetaLine(vehicle) {
  const bits = [];
  if (vehicle.brand || vehicle.model) bits.push([vehicle.brand, vehicle.model].filter(Boolean).join(" "));
  return bits.join(" · ");
}

function vehicleChipsHTML(vehicle) {
  const chips = [`<span class="type-chip">${esc(vehicleTypeLabel(vehicle.type))}</span>`];
  if (vehicle.plate) chips.push(`<span class="plate-chip">${esc(vehicle.plate)}</span>`);
  if (vehicle.fleet_number) chips.push(`<span class="fleet-chip">N. ${esc(vehicle.fleet_number)}</span>`);
  if (vehicle.is_archived) chips.push(`<span class="status-pill status-archiviato">Archiviato</span>`);
  return chips.join(" ");
}


/* ------------------------- Vista semplice ------------------------- */

function simpleQuickActionsHTML() {
  /* Solo azioni operative: le sezioni si raggiungono dal menu
     (barra laterale / barra in basso / Altro), niente secondo menu. */
  if (!canEdit()) return "";
  return `<div class="simple-actions">
      <button class="btn btn-green simple-action" data-action="scan-permit">📄 Carica permesso e leggi dati</button>
      <button class="btn btn-green simple-action" data-action="scan-bulk">📚 Carica tanti permessi insieme</button>
      <button class="btn btn-primary simple-action" data-action="new-vehicle">➕ Nuovo veicolo</button>
  </div>`;
}

function simplePermitMatches(permit, query) {
  if (!query) return true;
  const vehicle = vehicleById(permit.vehicle_id) || {};
  const haystack = normalizeText([
    vehicle.name, vehicle.brand, vehicle.model, vehicle.plate,
    vehicle.fleet_number, vehicle.type, vehicleTypeLabel(vehicle.type),
    permit.name, permit.issuer, permit.permit_number,
  ].filter(Boolean).join(" "));
  return query.split(/\s+/).every((word) => haystack.includes(word));
}

function simplePermitCardHTML(permit) {
  const vehicle = vehicleById(permit.vehicle_id);
  const status = statusOfPermit(permit);
  const days = daysUntil(permit.expiry_date);
  const vehicleName = vehicle ? (vehicle.name || vehicleTypeLabel(vehicle.type)) : "Veicolo";
  const metaBits = [];
  if (vehicle) {
    metaBits.push(vehicleTypeLabel(vehicle.type));
    if (vehicle.plate) metaBits.push(`Targa ${vehicle.plate}`);
    if (vehicle.fleet_number) metaBits.push(`Flotta n. ${vehicle.fleet_number}`);
  }
  return `
    <button type="button" class="simple-permit-card st-${status}"
            data-action="open-vehicle" data-id="${esc(permit.vehicle_id)}">
      <span class="simple-permit-top">
        ${vehicle ? vehicleThumbHTML(vehicle) : ""}
        <span class="simple-permit-main">
          <span class="simple-vehicle-name">${esc(vehicleName)}</span>
          <span class="simple-permit-meta">${esc(metaBits.join(" · "))}</span>
          <span class="simple-permit-name">${esc(permit.name || "Permesso")}</span>
        </span>
        ${statusPill(status)}
      </span>
      <span class="simple-expiry st-${status}">
        <span>Scadenza <strong>${fmtDate(permit.expiry_date)}</strong></span>
        <strong>${esc(statusLabel(status))} · ${esc(daysLabel(days))}</strong>
      </span>
    </button>`;
}

function simpleResultsHTML() {
  const query = normalizeText(state.simpleSearch).trim();
  const permits = activePermits().filter((permit) =>
    (state.simpleFilter === "tutti" || statusOfPermit(permit) === state.simpleFilter)
    && simplePermitMatches(permit, query));
  if (!permits.length) {
    return emptyHTML(activePermits().length
      ? "Nessun permesso trovato. Prova a cambiare ricerca o filtro."
      : "Non ci sono ancora permessi attivi.");
  }
  return `<div class="simple-permit-list">${permits.map(simplePermitCardHTML).join("")}</div>`;
}

function refreshSimpleResults() {
  const box = document.getElementById("simple-results");
  if (!box) return;
  box.innerHTML = simpleResultsHTML();
  hydratePhotos(box);
}

function viewSimpleHome() {
  const me = state.profile;
  const firstName = String(me.full_name || me.email || "").trim().split(/\s+/)[0];
  const permits = activePermits();
  const counts = { scaduto: 0, "in-scadenza": 0, valido: 0 };
  for (const permit of permits) counts[statusOfPermit(permit)] += 1;
  const counter = (key, cls, label) => `
    <button type="button" class="simple-counter ${cls} ${state.simpleFilter === key ? "selected" : ""}"
            data-action="simple-filter" data-filter="${key}"
            aria-pressed="${state.simpleFilter === key}">
      <span class="simple-counter-value">${counts[key]}</span>
      <span class="simple-counter-label">${label}</span>
    </button>`;
  return `
    <section class="simple-hero">
      <p class="simple-hello">Ciao ${esc(firstName)} 👋</p>
      <h2>Scadenze permessi</h2>
      <p><span class="role-badge ${roleBadgeClass(me.role)}">${esc(roleLabel(me.role))}</span></p>
      <p class="simple-hero-sub">Tocca un contatore per filtrare, tocca un permesso per aprire la scheda del veicolo e i suoi file.</p>
    </section>

    <div class="simple-counters">
      ${counter("scaduto", "red", "🔴 Scaduti")}
      ${counter("in-scadenza", "orange", "🟠 In scadenza")}
      ${counter("valido", "green", "🟢 Validi")}
    </div>
    ${state.simpleFilter !== "tutti" ? `
      <button type="button" class="btn btn-ghost simple-clear-filter" data-action="simple-filter" data-filter="tutti">
        Mostra tutti i permessi
      </button>` : ""}

    <div class="field simple-search-field">
      <label for="simple-search">🔎 Cerca veicolo, targa, flotta o permesso</label>
      <input class="input simple-search" id="simple-search" type="search" autocomplete="off"
             placeholder="Es. autogru, TI 123456, flotta 12…"
             value="${esc(state.simpleSearch)}" />
    </div>

    ${simpleQuickActionsHTML()}

    <h3 class="simple-list-title">${state.simpleFilter === "tutti"
      ? "Tutti i permessi, dal più urgente"
      : `Permessi: ${statusLabel(state.simpleFilter).toLowerCase()}`}</h3>
    <div id="simple-results">${simpleResultsHTML()}</div>`;
}

function viewSimpleVehicles() {
  const query = normalizeText(state.simpleSearch).trim();
  const vehicles = state.vehicles.filter((vehicle) => {
    if (vehicle.is_archived) return false;
    if (!query) return true;
    const permitText = permitsOfVehicle(vehicle.id)
      .map((permit) => [permit.name, permit.issuer, permit.permit_number].filter(Boolean).join(" "))
      .join(" ");
    const haystack = normalizeText([
      vehicle.name, vehicle.brand, vehicle.model, vehicle.plate,
      vehicle.fleet_number, vehicle.type, vehicleTypeLabel(vehicle.type), permitText,
    ].filter(Boolean).join(" "));
    return query.split(/\s+/).every((word) => haystack.includes(word));
  });
  return `
    <section class="simple-hero compact">
      <h2>🚛 Veicoli</h2>
      <p class="simple-hero-sub">Tocca un veicolo per vedere permessi, scadenze e file.</p>
    </section>
    <div class="field simple-search-field">
      <label for="simple-vehicle-search">🔎 Cerca veicolo, targa o flotta</label>
      <input class="input simple-search" id="simple-vehicle-search" type="search" autocomplete="off"
             placeholder="Es. autogru, TI 123456, flotta 12…"
             value="${esc(state.simpleSearch)}" />
    </div>
    ${simpleQuickActionsHTML()}
    ${vehicles.length
      ? `<div class="vehicle-grid simple-vehicle-grid">${vehicles.map(vehicleCardHTML).join("")}</div>`
      : `<div class="card">${emptyHTML(state.vehicles.length
          ? "Nessun veicolo trovato con questa ricerca."
          : "Non ci sono ancora veicoli registrati.")}</div>`}`;
}

/* ------------------------------ Panoramica ------------------------------ */

function viewPanoramica() {
  const permits = activePermits();
  const threshold = orangeThreshold();
  const counts = { scaduto: 0, "in-scadenza": 0, valido: 0 };
  for (const p of permits) counts[statusOfPermit(p)] += 1;

  const filter = state.panoramicaFilter;
  const shown = filter === "tutti" ? permits : permits.filter((p) => statusOfPermit(p) === filter);

  const statCard = (key, cls, value, label) => `
    <button type="button" class="stat ${cls} ${filter === key ? "selected" : ""}"
            data-action="panoramica-filter" data-filter="${key}"
            aria-pressed="${filter === key}">
      <div class="value">${value}</div>
      <div class="label">${label}</div>
    </button>`;

  return `
    <div class="page-head">
      <div>
        <h2>Panoramica scadenze</h2>
        <p class="lead">Permessi attivi ordinati per scadenza.
        Arancione = scade entro ${threshold} giorni.</p>
      </div>
      ${canEdit() ? `<span class="head-actions">
        <button class="btn btn-green" data-action="scan-permit">📄 Carica permesso e leggi dati</button>
        <button class="btn btn-green" data-action="scan-bulk">📚 Carica tanti permessi insieme</button>
        <button class="btn btn-primary" data-action="new-vehicle">➕ Nuovo veicolo</button>
      </span>` : ""}
    </div>

    <div class="stats">
      ${statCard("scaduto", "red", counts.scaduto, "🔴 Scaduti")}
      ${statCard("in-scadenza", "orange", counts["in-scadenza"], `🟠 In scadenza (≤ ${threshold} gg)`)}
      ${statCard("valido", "green", counts.valido, "🟢 Validi")}
      ${statCard("tutti", "", permits.length, "Permessi attivi totali")}
    </div>

    <div class="card">
      <h3>${filter === "tutti" ? "Tutti i permessi attivi" : `Permessi: ${statusLabel(filter).toLowerCase()}`}</h3>
      <p class="card-sub">Tocca una riga per aprire la scheda del veicolo.</p>
      ${shown.length ? `<div class="permit-list">${shown.map(permitRowHTML).join("")}</div>`
        : emptyHTML(permits.length
            ? "Nessun permesso in questa categoria. 🎉"
            : "Non ci sono ancora permessi. " + (canEdit()
                ? "Aggiungi il primo veicolo con il pulsante qui sopra."
                : "Verranno inseriti presto."))}
    </div>`;
}

function permitRowHTML(permit) {
  const vehicle = vehicleById(permit.vehicle_id);
  const status = statusOfPermit(permit);
  const days = daysUntil(permit.expiry_date);
  const vehicleName = vehicle ? (vehicle.name || vehicleTypeLabel(vehicle.type)) : "Veicolo";
  const metaBits = [];
  if (vehicle) {
    metaBits.push(vehicleTypeLabel(vehicle.type));
    if (vehicle.plate) metaBits.push(`Targa ${vehicle.plate}`);
    if (vehicle.fleet_number) metaBits.push(`Flotta n. ${vehicle.fleet_number}`);
  }
  if (permit.issuer) metaBits.push(permit.issuer);
  if (permit.permit_number) metaBits.push(`N. ${permit.permit_number}`);
  return `
    <button type="button" class="permit-row st-${status}"
            data-action="open-vehicle" data-id="${esc(permit.vehicle_id)}">
      <span class="permit-row-main">
        <span class="permit-row-title">${esc(permit.name || "Permesso")} — ${esc(vehicleName)}</span><br>
        <span class="permit-row-meta">${esc(metaBits.join(" · "))}</span>
      </span>
      <span class="permit-row-expiry">
        <span class="date">${fmtDate(permit.expiry_date)}</span><br>
        <span class="days ${days < 0 ? "overdue" : days <= orangeThreshold() ? "soon" : ""}">${esc(daysLabel(days))}</span>
      </span>
      ${statusPill(status)}
    </button>`;
}

function emptyHTML(message) {
  return `<div class="empty"><div class="big" aria-hidden="true">🗂️</div><p>${esc(message)}</p></div>`;
}

/* ------------------------------ Veicoli ------------------------------ */

function viewVehicles() {
  const typesPresent = [...new Set(state.vehicles.map((v) => v.type).filter(Boolean))];
  const typeOptions = ["tutti", ...typesPresent]
    .map((t) => `<option value="${esc(t)}" ${state.vehicleTypeFilter === t ? "selected" : ""}>
      ${t === "tutti" ? "Tutti i tipi" : esc(vehicleTypeLabel(t))}</option>`).join("");
  const statusOptions = [
    ["tutti", "Tutte le scadenze"],
    ["scaduto", "🔴 Con permessi scaduti"],
    ["in-scadenza", "🟠 In scadenza"],
    ["valido", "🟢 Validi"],
    ["nessuno", "Senza permessi attivi"],
  ].map(([value, label]) => `<option value="${value}" ${state.vehicleStatusFilter === value ? "selected" : ""}>${label}</option>`).join("");

  return `
    <div class="page-head">
      <div>
        <h2>Veicoli</h2>
        <p class="lead">Cerca per nome, marca, modello, targa, numero di flotta o permesso.</p>
      </div>
      ${canEdit() ? `<span class="head-actions">
        <button class="btn btn-green" data-action="scan-permit">📄 Carica permesso e leggi dati</button>
        <button class="btn btn-green" data-action="scan-bulk">📚 Carica tanti permessi insieme</button>
        <button class="btn btn-primary" data-action="new-vehicle">➕ Nuovo veicolo</button>
      </span>` : ""}
    </div>

    <div class="toolbar" role="search">
      <div class="field search-field">
        <label for="vehicle-search">Cerca</label>
        <input class="input" id="vehicle-search" type="search" autocomplete="off"
               placeholder="Es. autogru, TI 123456, flotta 12…"
               value="${esc(state.vehicleSearch)}" />
      </div>
      <div class="field filter-field">
        <label for="vehicle-type-filter">Tipo veicolo</label>
        <select class="input" id="vehicle-type-filter">${typeOptions}</select>
      </div>
      <div class="field filter-field">
        <label for="vehicle-status-filter">Stato scadenza</label>
        <select class="input" id="vehicle-status-filter">${statusOptions}</select>
      </div>
      <label class="checkline" for="show-archived">
        <input type="checkbox" id="show-archived" ${state.showArchivedVehicles ? "checked" : ""} />
        Mostra archiviati
      </label>
    </div>

    <div id="vehicle-results">${vehicleResultsHTML()}</div>`;
}

function filteredVehicles() {
  const query = normalizeText(state.vehicleSearch).trim();
  return state.vehicles.filter((vehicle) => {
    if (vehicle.is_archived && !state.showArchivedVehicles) return false;
    if (state.vehicleTypeFilter !== "tutti" && vehicle.type !== state.vehicleTypeFilter) return false;
    if (state.vehicleStatusFilter !== "tutti" && vehicleStatus(vehicle) !== state.vehicleStatusFilter) return false;
    if (!query) return true;
    const permitText = permitsOfVehicle(vehicle.id)
      .map((p) => [p.name, p.issuer, p.permit_number].filter(Boolean).join(" "))
      .join(" ");
    const haystack = normalizeText([
      vehicle.name, vehicle.brand, vehicle.model, vehicle.plate,
      vehicle.fleet_number, vehicle.type, vehicleTypeLabel(vehicle.type),
      vehicle.notes, permitText,
    ].filter(Boolean).join(" "));
    return query.split(/\s+/).every((word) => haystack.includes(word));
  });
}

function vehicleResultsHTML() {
  const list = filteredVehicles();
  if (!list.length) {
    return `<div class="card">${emptyHTML(state.vehicles.length
      ? "Nessun veicolo trovato con questa ricerca o questi filtri."
      : "Non ci sono ancora veicoli registrati." + (canEdit() ? " Aggiungi il primo con «Nuovo veicolo»." : ""))}</div>`;
  }
  return `<div class="vehicle-grid">${list.map(vehicleCardHTML).join("")}</div>`;
}

function vehicleCardHTML(vehicle) {
  const urgent = urgentPermitOf(vehicle.id);
  const status = urgent ? statusOfPermit(urgent) : "nessuno";
  const days = urgent ? daysUntil(urgent.expiry_date) : null;
  return `
    <button type="button" class="vehicle-card ${vehicle.is_archived ? "archived" : ""}"
            data-action="open-vehicle" data-id="${esc(vehicle.id)}">
      <span class="vehicle-card-top">
        ${vehicleThumbHTML(vehicle)}
        <span>
          <span class="vehicle-card-name">${esc(vehicle.name || vehicleTypeLabel(vehicle.type))}</span><br>
          ${vehicleMetaLine(vehicle) ? `<span class="vehicle-card-meta">${esc(vehicleMetaLine(vehicle))}</span><br>` : ""}
          ${vehicleChipsHTML(vehicle)}
        </span>
      </span>
      <span class="vehicle-card-urgent">
        ${urgent
          ? `<span><strong>${esc(urgent.name || "Permesso")}</strong><br>
             <span class="muted">Scade il ${fmtDate(urgent.expiry_date)} · ${esc(daysLabel(days))}</span></span>
             ${statusPill(status)}`
          : `<span class="muted">Nessun permesso attivo</span>${statusPill("nessuno")}`}
      </span>
    </button>`;
}

// Aggiorna solo i risultati (la ricerca non perde il focus).
function refreshVehicleResults() {
  const box = document.getElementById("vehicle-results");
  if (!box) return;
  box.innerHTML = vehicleResultsHTML();
  hydratePhotos(box);
}

/* --------------------------- Scheda veicolo --------------------------- */

function viewVehicleDetail() {
  const vehicle = vehicleById(state.selectedVehicleId);
  if (!vehicle) {
    return `<div class="card">${emptyHTML("Veicolo non trovato.")}
      <div style="text-align:center"><button class="btn btn-primary" data-action="goto" data-view="veicoli">Torna ai veicoli</button></div></div>`;
  }
  const active = permitsOfVehicle(vehicle.id, "active");
  const archived = permitsOfVehicle(vehicle.id, "archived")
    .sort((a, b) => String(b.expiry_date).localeCompare(String(a.expiry_date)));
  const admin = canEdit(); // admin o gestore

  return `
    <button class="link-btn" data-action="goto" data-view="veicoli">← Tutti i veicoli</button>
    <div class="card mt">
      <div class="vehicle-head">
        ${vehicleThumbHTML(vehicle, true)}
        <div class="vehicle-head-main">
          <h2>${esc(vehicle.name || vehicleTypeLabel(vehicle.type))}</h2>
          <div>${vehicleChipsHTML(vehicle)}</div>
          <dl class="detail-grid">
            <dt>Tipo</dt><dd>${esc(vehicleTypeLabel(vehicle.type))}</dd>
            ${vehicle.brand ? `<dt>Marca</dt><dd>${esc(vehicle.brand)}</dd>` : ""}
            ${vehicle.model ? `<dt>Modello</dt><dd>${esc(vehicle.model)}</dd>` : ""}
            ${vehicle.plate ? `<dt>Targa</dt><dd>${esc(vehicle.plate)}</dd>` : ""}
            ${vehicle.fleet_number ? `<dt>Numero flotta</dt><dd>${esc(vehicle.fleet_number)}</dd>` : ""}
            ${vehicle.notes ? `<dt>Note</dt><dd>${esc(vehicle.notes)}</dd>` : ""}
          </dl>
          ${admin ? `<div class="vehicle-head-actions">
            <button class="btn btn-primary" data-action="new-permit" data-id="${esc(vehicle.id)}">➕ Aggiungi permesso</button>
            <button class="btn btn-green" data-action="scan-permit" data-id="${esc(vehicle.id)}">📄 Carica permesso e leggi dati</button>
            <button class="btn btn-ghost" data-action="edit-vehicle" data-id="${esc(vehicle.id)}">✏️ Modifica veicolo</button>
            ${vehicle.is_archived
              ? `<button class="btn btn-green" data-action="restore-vehicle" data-id="${esc(vehicle.id)}">↩️ Ripristina veicolo</button>`
              : `<button class="btn btn-ghost" data-action="archive-vehicle" data-id="${esc(vehicle.id)}">🗄️ Archivia veicolo</button>`}
          </div>` : ""}
        </div>
      </div>
    </div>

    <div class="card">
      <h3>Permessi attivi (${active.length})</h3>
      <p class="card-sub">Ordinati per scadenza, dal più urgente.</p>
      ${active.length ? active.map((p) => permitCardHTML(p, false)).join("")
        : emptyHTML("Nessun permesso attivo per questo veicolo." + (admin ? " Aggiungine uno con «Aggiungi permesso»." : ""))}
    </div>

    ${vehicleDocumentsHTML(vehicle)}

    ${archived.length ? `<div class="card">
      <h3>Storico permessi archiviati (${archived.length})</h3>
      <p class="card-sub">Permessi precedenti, sostituiti dai rinnovi. Restano consultabili.</p>
      ${archived.map((p) => permitCardHTML(p, true)).join("")}
    </div>` : ""}`;
}

function derogationsHTML(permit) {
  const items = [];
  const add = (label, value, unit) => {
    if (value !== null && value !== undefined && value !== "") {
      items.push(`<span class="derogation"><span class="der-label">${label}</span> <strong>${esc(fmtNum(value))} ${unit}</strong></span>`);
    }
  };
  add("Lunghezza", permit.length_m, "m");
  add("Larghezza", permit.width_m, "m");
  add("Altezza", permit.height_m, "m");
  add("Peso totale", permit.weight_t, "t");
  add("Carico assi", permit.axle_load_t, "t");
  if (permit.other_derogations) {
    items.push(`<span class="derogation"><span class="der-label">Altre deroghe</span> <strong>${esc(permit.other_derogations)}</strong></span>`);
  }
  return items.length ? `<div class="derogations">${items.join("")}</div>` : "";
}

function permitCardHTML(permit, isArchived) {
  const status = isArchived ? "archiviato" : statusOfPermit(permit);
  const days = daysUntil(permit.expiry_date);
  const admin = canEdit(); // admin o gestore
  const metaBits = [];
  if (permit.issuer) metaBits.push(`Ente: ${permit.issuer}`);
  if (permit.permit_number) metaBits.push(`N. ${permit.permit_number}`);
  if (permit.issue_date) metaBits.push(`Rilasciato il ${fmtDate(permit.issue_date)}`);
  if (isArchived && permit.archived_at) metaBits.push(`Archiviato il ${fmtDate(String(permit.archived_at).slice(0, 10))}`);

  return `
    <article class="permit-card st-${status}">
      <div class="permit-card-head">
        <div>
          <div class="permit-card-title">${esc(permit.name || "Permesso")}</div>
          <div class="permit-card-meta">${esc(metaBits.join(" · "))}</div>
          <div class="mt">
            <strong>Scadenza: ${fmtDate(permit.expiry_date)}</strong>
            ${isArchived ? "" : `<span class="muted">(${esc(daysLabel(days))})</span>`}
          </div>
        </div>
        ${statusPill(status)}
      </div>
      ${derogationsHTML(permit)}
      ${permit.notes ? `<p class="small muted mt">${esc(permit.notes)}</p>` : ""}
      <div class="permit-card-actions">
        ${permit.file_path
          ? `<button class="btn btn-ghost btn-sm" data-action="open-permit-file" data-id="${esc(permit.id)}">
               📄 Apri file${permit.file_name ? ` (${esc(permit.file_name)})` : ""}</button>`
          : `<span class="small muted">Nessun file allegato</span>`}
        ${admin && !isArchived ? `
          <button class="btn btn-green btn-sm" data-action="renew-permit" data-id="${esc(permit.id)}">🔁 Rinnova</button>
          <button class="btn btn-ghost btn-sm" data-action="edit-permit" data-id="${esc(permit.id)}">✏️ Modifica</button>
          <button class="btn btn-ghost btn-sm" data-action="delete-permit" data-id="${esc(permit.id)}">🗑️ Elimina</button>` : ""}
        ${admin && isArchived ? `
          <button class="btn btn-ghost btn-sm" data-action="delete-permit" data-id="${esc(permit.id)}">🗑️ Elimina dallo storico</button>` : ""}
      </div>
    </article>`;
}

/* --------------------- Schede tecniche veicolo ------------------------
   Documenti del mezzo (schede tecniche, libretti, disegni...): più PDF
   per veicolo, SENZA scadenza: non compaiono nella panoramica scadenze
   e non generano notifiche email. Tabella vehicle_documents
   (supabase/migrazione-schede-tecniche.sql), file nel bucket privato
   permit-files sotto vehicles/<id>/documents/. Admin e gestore
   caricano/rinominano/eliminano; solo visualizzazione apre i file. */

function vehicleDocumentsHTML(vehicle) {
  const admin = canEdit(); // admin o gestore
  if (state.documentsMissing) {
    return `<div class="card">
      <h3>📐 Schede tecniche</h3>
      <p class="card-sub">La sezione è pronta nel portale, ma va accesa una volta
      sola su Supabase con un passaggio SQL (migrazione-schede-tecniche.sql).
      Finché non è attiva, il resto del portale funziona normalmente.</p>
    </div>`;
  }
  if (state.documentsError) {
    return `<div class="card">
      <h3>📐 Schede tecniche</h3>
      ${emptyHTML(`Non riesco a leggere le schede tecniche: ${state.documentsError}`)}
    </div>`;
  }
  const docs = documentsOfVehicle(vehicle.id);
  return `<div class="card">
    <div class="documents-head">
      <div>
        <h3>📐 Schede tecniche (${docs.length})</h3>
        <p class="card-sub">Documenti del mezzo senza scadenza: non entrano nella panoramica e non mandano email.</p>
      </div>
      ${admin ? `<button class="btn btn-primary" data-action="add-documents" data-id="${esc(vehicle.id)}">➕ Aggiungi schede tecniche</button>` : ""}
    </div>
    ${docs.length ? docs.map(documentCardHTML).join("")
      : emptyHTML("Nessuna scheda tecnica per questo veicolo." + (admin ? " Aggiungine con «Aggiungi schede tecniche»: puoi selezionare più PDF insieme." : ""))}
  </div>`;
}

function documentCardHTML(doc) {
  const admin = canEdit(); // admin o gestore
  const metaBits = [];
  if (doc.file_name && doc.file_name !== doc.name) metaBits.push(doc.file_name);
  if (doc.file_size) metaBits.push(fmtFileSize(doc.file_size));
  if (doc.created_at) metaBits.push(`Caricata il ${fmtDate(String(doc.created_at).slice(0, 10))}`);
  return `
    <article class="document-card">
      <div class="document-card-main">
        <div class="document-card-title">📄 ${esc(doc.name || doc.file_name || "Documento")}</div>
        ${metaBits.length ? `<div class="document-card-meta">${esc(metaBits.join(" · "))}</div>` : ""}
      </div>
      <div class="document-card-actions">
        <button class="btn btn-ghost btn-sm" data-action="open-document-file" data-id="${esc(doc.id)}">📄 Apri file</button>
        ${admin ? `
          <button class="btn btn-ghost btn-sm" data-action="rename-document" data-id="${esc(doc.id)}">✏️ Rinomina</button>
          <button class="btn btn-ghost btn-sm" data-action="delete-document" data-id="${esc(doc.id)}">🗑️ Elimina</button>` : ""}
      </div>
    </article>`;
}

/* ------------------------- Cronologia eventi ---------------------------
   La pagina legge public.activity_log, scritta dai trigger lato database
   (supabase/migrazione-cronologia.sql). La vede l'amministratore sempre,
   gestore e visualizzatore solo con il flag can_view_history acceso
   dall'admin (supabase/migrazione-cronologia-flag.sql); la RLS applica
   la stessa regola nel database. Finché le migrazioni non sono state
   eseguite su Supabase, la pagina lo dice chiaramente senza rompere il
   resto del portale. */

const ACTIVITY_PAGE_SIZE = 100;

const ACTIVITY_FIELD_LABELS = {
  type: "Tipo", name: "Nome", brand: "Marca", model: "Modello",
  plate: "Targa", fleet_number: "Numero flotta", notes: "Note",
  icon: "Icona", is_archived: "Archiviato", photo_changed: "Foto veicolo",
  vehicle_id: "Veicolo", issuer: "Ente / cantone",
  permit_number: "Numero permesso", issue_date: "Data di rilascio",
  expiry_date: "Scadenza", length_m: "Lunghezza (m)", width_m: "Larghezza (m)",
  height_m: "Altezza (m)", weight_t: "Peso (t)", axle_load_t: "Carico asse (t)",
  other_derogations: "Altre deroghe", file_name: "Nome file", file_size: "Dimensione file",
  file_changed: "File allegato", status: "Stato",
  email: "Email", full_name: "Nome e cognome", role: "Ruolo",
  is_active: "Accesso attivo", can_view_history: "Vede la Cronologia",
  enabled: "Notifiche attive", warning_days: "Preavvisi (giorni)",
  recipients: "Email destinatari", orange_threshold_days: "Soglia arancione (giorni)",
  expired_reminders_enabled: "Promemoria scaduti",
  title: "Titolo", page_count: "Pagine", has_text: "Testo ricercabile",
};

function activityEntityLabel(entity) {
  return {
    vehicle: "Veicolo",
    permit: "Permesso",
    vehicle_document: "Scheda tecnica",
    technical_book: "Libro tecnico",
    customization: "Personalizza",
    profile: "Profilo",
    notification_settings: "Impostazioni",
  }[entity] || entity || "";
}

// Verbo + icona in italiano semplice, con i casi speciali
// (archiviazione/rinnovo, ripristino, disattivazione accesso...).
function activityVerb(entry) {
  const changed = (entry && entry.details && entry.details.changed) || {};
  if (entry.action === "insert") return { icon: "➕", label: "ha creato", cls: "create" };
  if (entry.action === "delete") return { icon: "🗑️", label: "ha eliminato", cls: "delete" };
  if (changed.status && changed.status.new === "archived") {
    return { icon: "📦", label: "ha archiviato (rinnovo o archiviazione)", cls: "archive" };
  }
  if (changed.status && changed.status.new === "active") {
    return { icon: "♻️", label: "ha riattivato", cls: "restore" };
  }
  if (changed.is_archived && changed.is_archived.new === true) {
    return { icon: "📦", label: "ha archiviato", cls: "archive" };
  }
  if (changed.is_archived && changed.is_archived.new === false) {
    return { icon: "♻️", label: "ha ripristinato", cls: "restore" };
  }
  if (changed.is_active && changed.is_active.new === false) {
    return { icon: "🚫", label: "ha disattivato l'accesso di", cls: "delete" };
  }
  if (changed.is_active && changed.is_active.new === true) {
    return { icon: "✅", label: "ha riattivato l'accesso di", cls: "restore" };
  }
  if (changed.role) return { icon: "🔑", label: "ha cambiato il ruolo di", cls: "update" };
  if (changed.can_view_history) {
    return changed.can_view_history.new === true
      ? { icon: "🕘", label: "ha dato accesso alla Cronologia a", cls: "update" }
      : { icon: "🕘", label: "ha tolto l'accesso alla Cronologia a", cls: "update" };
  }
  return { icon: "✏️", label: "ha modificato", cls: "update" };
}

function activityActorLabel(entry) {
  if (!entry || entry.actor_role === "system" || !entry.actor_id) return "Sistema";
  return entry.actor_name || entry.actor_email || "Utente";
}

function activityActorRoleLabel(entry) {
  if (!entry || entry.actor_role === "system" || !entry.actor_id) return "automatico";
  return roleLabel(entry.actor_role);
}

// Data e ora di Zurigo, es. "18 dic 2026, 07:05".
function formatActivityDateTime(iso) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  try {
    return new Intl.DateTimeFormat("it-CH", {
      timeZone: "Europe/Zurich",
      day: "numeric", month: "short", year: "numeric",
      hour: "2-digit", minute: "2-digit", hour12: false,
    }).format(date);
  } catch (e) {
    return date.toLocaleString("it-CH");
  }
}

function formatActivityValue(field, value) {
  if (value === null || value === undefined || value === "") return "—";
  if (typeof value === "boolean") return value ? "sì" : "no";
  if (Array.isArray(value)) return value.length ? value.join(", ") : "—";
  if (field === "role") return roleLabel(value);
  if (field === "status") return value === "archived" ? "Archiviato" : "Attivo";
  if (field === "type") return vehicleTypeLabel(value);
  if ((field === "issue_date" || field === "expiry_date") && /^\d{4}-\d{2}-\d{2}/.test(String(value))) {
    return fmtDate(String(value).slice(0, 10));
  }
  if (field === "file_size") return fmtFileSize(value) || String(value);
  if (["length_m", "width_m", "height_m", "weight_t", "axle_load_t"].includes(field)) {
    return fmtNum(value);
  }
  return String(value);
}

// Righe di dettaglio essenziali: per le modifiche "Campo: vecchio → nuovo",
// per creazioni/eliminazioni i valori principali.
function activityDetailLines(entry) {
  const details = (entry && entry.details) || {};
  const lines = [];
  const changed = details.changed || {};
  const changedFields = Object.keys(changed);
  if (entry.action === "update" && changedFields.length) {
    for (const field of changedFields) {
      const label = ACTIVITY_FIELD_LABELS[field] || field;
      lines.push(`${label}: ${formatActivityValue(field, changed[field].old)} → ${formatActivityValue(field, changed[field].new)}`);
    }
    return lines;
  }
  const source = entry.action === "delete" ? (details.old || {}) : (details.new || {});
  for (const field of Object.keys(source)) {
    const value = source[field];
    if (value === null || value === undefined || value === "") continue;
    if (field === "vehicle_id") continue; // il veicolo è già nel riassunto
    lines.push(`${ACTIVITY_FIELD_LABELS[field] || field}: ${formatActivityValue(field, value)}`);
  }
  return lines;
}

// Filtro client (ricerca libera + tipo evento + sezione), usato anche
// come rete di sicurezza sui risultati già caricati.
function activityMatches(entry, search, actionFilter, entityFilter) {
  if (actionFilter && actionFilter !== "tutti" && entry.action !== actionFilter) return false;
  if (entityFilter && entityFilter !== "tutti" && entry.entity !== entityFilter) return false;
  const query = normalizeText(search).trim();
  if (!query) return true;
  const haystack = normalizeText([
    entry.summary, entry.actor_name, entry.actor_email,
    activityEntityLabel(entry.entity), activityVerb(entry).label,
    activityDetailLines(entry).join(" "),
  ].filter(Boolean).join(" "));
  return query.split(/\s+/).every((word) => haystack.includes(word));
}

function activityEntryHTML(entry) {
  const verb = activityVerb(entry);
  const actor = activityActorLabel(entry);
  const lines = activityDetailLines(entry);
  return `
    <article class="activity-entry act-${verb.cls}">
      <span class="activity-icon" aria-hidden="true">${verb.icon}</span>
      <div class="activity-main">
        <p class="activity-summary">
          <strong>${esc(actor)}</strong> ${esc(verb.label)} —
          ${esc(entry.summary || activityEntityLabel(entry.entity))}
        </p>
        <p class="activity-meta">
          ${esc(formatActivityDateTime(entry.created_at))} ·
          ${esc(activityEntityLabel(entry.entity))} ·
          ${esc(actor)} (${esc(activityActorRoleLabel(entry))}${entry.actor_email && entry.actor_role !== "system" ? `, ${esc(entry.actor_email)}` : ""})
        </p>
        ${lines.length ? `<ul class="activity-details">
          ${lines.map((line) => `<li>${esc(line)}</li>`).join("")}
        </ul>` : ""}
      </div>
    </article>`;
}

function activityResultsHTML() {
  const act = state.activity;
  if (act.missing) {
    return `<div class="card activity-missing">
      <h3>🕘 Cronologia da attivare</h3>
      <p class="card-sub">La cronologia è pronta nel portale, ma va accesa una volta
      sola su Supabase con un passaggio SQL (migrazione-cronologia.sql).
      Finché non è attiva, il resto del portale funziona normalmente e gli
      eventi non vengono ancora registrati.</p>
    </div>`;
  }
  if (act.error) {
    return `<div class="card">${emptyHTML(`Non riesco a leggere la cronologia: ${act.error}`)}</div>`;
  }
  if (act.loading && !act.items.length) {
    return `<div class="card">${emptyHTML("Carico la cronologia…")}</div>`;
  }
  const shown = act.items.filter((entry) =>
    activityMatches(entry, act.search, act.actionFilter, act.entityFilter));
  if (!shown.length) {
    return `<div class="card">${emptyHTML(act.items.length || act.loaded
      ? "Nessun evento trovato con questi filtri."
      : "Ancora nessun evento registrato. Le prossime creazioni, modifiche ed eliminazioni compariranno qui.")}</div>`;
  }
  return `
    <div class="activity-timeline">${shown.map(activityEntryHTML).join("")}</div>
    <div class="btn-row activity-more-row">
      ${act.hasMore ? `<button class="btn btn-ghost" data-action="activity-more"
          ${act.loading ? "disabled" : ""}>${act.loading ? "Carico…" : "Carica altri eventi"}</button>` : ""}
      <span class="hint">${shown.length} eventi mostrati${act.hasMore ? " (ce ne sono altri più vecchi)" : ""}</span>
    </div>`;
}

function refreshActivityResults() {
  const box = document.getElementById("activity-results");
  if (box) box.innerHTML = activityResultsHTML();
}

function isActivityTableMissing(error) {
  const text = `${error && error.code ? error.code : ""} ${error && error.message ? error.message : ""}`;
  return /42P01|PGRST205|activity_log.*(does not exist|not.*schema cache)|relation .* does not exist/i.test(text);
}

// Carica la cronologia (100 alla volta, dal più recente). I filtri di
// tipo/sezione e la ricerca vanno anche al database, così "Carica altri"
// continua nella stessa selezione.
async function loadActivityLog(reset = true) {
  if (!canViewHistory() || !state.supabase) return;
  const act = state.activity;
  if (act.loading) return;
  act.loading = true;
  if (reset) { act.items = []; act.hasMore = false; }
  refreshActivityResults();
  try {
    const offset = reset ? 0 : act.items.length;
    let query = state.supabase.from("activity_log")
      .select("*")
      .order("created_at", { ascending: false })
      .range(offset, offset + ACTIVITY_PAGE_SIZE - 1);
    if (act.actionFilter !== "tutti") query = query.eq("action", act.actionFilter);
    if (act.entityFilter !== "tutti") query = query.eq("entity", act.entityFilter);
    const search = act.search.trim().replace(/[%_,()]/g, " ").trim();
    if (search) {
      query = query.or(
        `summary.ilike.%${search}%,actor_name.ilike.%${search}%,actor_email.ilike.%${search}%`);
    }
    const { data, error } = await query;
    if (error) throw error;
    act.missing = false;
    act.error = "";
    act.loaded = true;
    const rows = data || [];
    act.items = reset ? rows : act.items.concat(rows);
    act.hasMore = rows.length === ACTIVITY_PAGE_SIZE;
  } catch (error) {
    if (isActivityTableMissing(error)) {
      act.missing = true;
      act.error = "";
      act.loaded = true;
      act.items = [];
      act.hasMore = false;
    } else {
      act.error = friendlyError(error);
    }
  } finally {
    act.loading = false;
    if (state.view === "cronologia") refreshActivityResults();
  }
}

function viewActivityLog() {
  const act = state.activity;
  const actionOptions = [
    ["tutti", "Tutti gli eventi"],
    ["insert", "➕ Creazioni"],
    ["update", "✏️ Modifiche"],
    ["delete", "🗑️ Eliminazioni"],
  ].map(([value, label]) => `<option value="${value}" ${act.actionFilter === value ? "selected" : ""}>${label}</option>`).join("");
  const entityOptions = [
    ["tutti", "Tutte le sezioni"],
    ["vehicle", "🚛 Veicoli"],
    ["permit", "📄 Permessi"],
    ["vehicle_document", "📐 Schede tecniche"],
    ["technical_book", "📖 Libro tecnico"],
    ["customization", "🎨 Personalizza"],
    ["profile", "👤 Profili"],
    ["notification_settings", "⚙️ Impostazioni"],
  ].map(([value, label]) => `<option value="${value}" ${act.entityFilter === value ? "selected" : ""}>${label}</option>`).join("");
  return `
    <div class="page-head">
      <div>
        <h2>🕘 Cronologia eventi</h2>
        <p class="lead">${isAdmin()
          ? "La vedi tu come amministratore e le persone a cui hai acceso «🕘 Vede la Cronologia» in Impostazioni."
          : "L'amministratore ti ha dato accesso a questa pagina."}
        Chi ha creato, modificato o eliminato veicoli, permessi, schede tecniche, libri tecnici, profili e impostazioni, dal più recente.</p>
      </div>
      <span class="head-actions">
        <button class="btn btn-ghost" data-action="activity-refresh">🔄 Aggiorna</button>
      </span>
    </div>

    <div class="card">
      <div class="toolbar">
        <div class="field search-field">
          <label for="activity-search">🔎 Cerca (persona, veicolo, targa, permesso…)</label>
          <input class="input" id="activity-search" type="search" autocomplete="off"
                 placeholder="Es. Mario, TI 123456, eliminato…"
                 value="${esc(act.search)}" />
        </div>
        <div class="field filter-field">
          <label for="activity-action-filter">Tipo evento</label>
          <select class="input" id="activity-action-filter">${actionOptions}</select>
        </div>
        <div class="field filter-field">
          <label for="activity-entity-filter">Sezione</label>
          <select class="input" id="activity-entity-filter">${entityOptions}</select>
        </div>
      </div>
      <div id="activity-results">${activityResultsHTML()}</div>
    </div>`;
}

/* ----------------------------- Impostazioni ----------------------------- */

/* ---------------- Combinazioni carichi utili ---------------- */
function comboOptionLabel(v){ return `${v.name} (${v.code}) - ${v.tare_kg}kg`; }
function viewCombinations(){
  const tractors=comboVehicles("tractor"), trailers=comboVehicles("trailer");
  if(!tractors.find(v=>v.id===state.comboTractorId)) state.comboTractorId=tractors[0]?.id||"";
  if(!trailers.find(v=>v.id===state.comboTrailerId)) state.comboTrailerId=trailers[0]?.id||"";
  const tractor=tractors.find(v=>v.id===state.comboTractorId);
  const trailer=trailers.find(v=>v.id===state.comboTrailerId);
  const res=comboResult(tractor,trailer,state.comboPermit44);
  const opts=(rows,sel)=>rows.map(v=>`<option value="${esc(v.id)}" ${v.id===sel?"selected":""}>${esc(comboOptionLabel(v))}</option>`).join("");
  let resultHTML="";
  if(res&&res.forbidden){
    resultHTML=`<div class="combo-forbidden" role="alert">⚠️ COMBINAZIONE VIETATA</div>`;
  }else if(res){
    resultHTML=`<div class="combo-result">
      <div class="combo-useful-label">CARICO UTILE MASSIMO</div>
      <div class="combo-useful">${res.useful.toLocaleString("it-CH")} kg</div>
      <div class="combo-tara">TARA TOTALE: ${res.tara.toLocaleString("it-CH")} kg</div>
      <div class="combo-limit">Calcolato su ${res.limitTons} ton</div>
    </div>`;
  }
  return `<h2><span class="section-title-icon" aria-hidden="true">${comboIconSVG()}</span> Combinazioni carichi utili</h2>
  <p class="lead">Scegli trattore e semirimorchio: il carico utile si calcola subito.</p>
  ${state.customizeMissing?`<div class="form-ok">Valori incorporati dalla tua VismarAPP. Per modificarli da Impostazioni → 🎨 Personalizza va eseguita una volta sola la migrazione su Supabase (migrazione-personalizza-combinazioni.sql).</div>`:""}
  <div class="card combo-card">
    <div class="form-grid">
      <div class="field"><label for="combo-tractor">TRATTORE A SELLA</label>
        <select class="input combo-select" id="combo-tractor">${opts(tractors,state.comboTractorId)}</select></div>
      <div class="field"><label for="combo-trailer">SEMIRIMORCHIO</label>
        <select class="input combo-select" id="combo-trailer">${opts(trailers,state.comboTrailerId)}</select></div>
    </div>
    ${res&&res.permit44Eligible?`<label class="combo-permit44">
      <input type="checkbox" id="combo-permit44" ${state.comboPermit44?"checked":""} />
      <span>PERMESSO 44 TON</span></label>`:""}
    ${resultHTML}
    <p class="small muted">Supporto ausiliario, non sostituisce la documentazione ufficiale.</p>
  </div>`;
}


/* ---------------- Pesi TTPCP ---------------- */
function referenceNoticeHTML(){
  if(state.referenceMissing) return `<div class="form-ok">Valori incorporati dalla tua VismarAPP. Per modificarli da Impostazioni → 🎨 Personalizza va eseguita una volta sola la migrazione su Supabase (migrazione-ttpcp-numeri.sql).</div>`;
  if(state.referenceError) return `<div class="form-error" role="alert">${esc(state.referenceError)}</div>`;
  return "";
}
function ttpcpResultsHTML(){
  const rows=ttpcpFilter(ttpcpRows(), state.ttpcpSearch);
  if(!rows.length) return emptyHTML("Nessun veicolo trovato. Prova con il numero o il nome, es. 113 o Rigaudo.");
  return `<div class="ttpcp-list" role="table" aria-label="Pesi totali TTPCP">
    <div class="ttpcp-row ttpcp-head" role="row"><span>N°</span><span>Veicolo</span><span>Peso</span></div>
    ${rows.map(r=>`<div class="ttpcp-row" role="row">
      <span class="ttpcp-num">${esc(r.fleet_number)}</span>
      <span class="ttpcp-name">${esc(r.vehicle_name)}</span>
      <span class="ttpcp-weight">${esc(fmtTons(r.weight_tons))}</span>
    </div>`).join("")}
  </div>
  <p class="small muted">${rows.length} ${rows.length===1?"veicolo":"veicoli"}</p>`;
}
function viewTtpсp(){
  return `<h2>⚖️ Pesi TTPCP</h2>
  <p class="lead">Peso totale per veicolo. Cerca per numero o nome.</p>
  ${referenceNoticeHTML()}
  <div class="card">
    <div class="field search-field">
      <label for="ttpcp-search">🔎 Cerca numero o veicolo</label>
      <input class="input" id="ttpcp-search" type="search" autocomplete="off"
             placeholder="Es. 113, Rigaudo, Zorzi…" value="${esc(state.ttpcpSearch)}" />
    </div>
    <div id="ttpcp-results">${ttpcpResultsHTML()}</div>
    <p class="small muted">Supporto ausiliario, non sostituisce la documentazione ufficiale.</p>
  </div>`;
}
function refreshTtpсpResults(){
  const box=document.getElementById("ttpcp-results");
  if(box) box.innerHTML=ttpcpResultsHTML();
}

/* ---------------- Numeri e picchetto ---------------- */
function contactCardHTML(contact){
  const emergency=contact.group_key==="emergenza";
  return `<a class="contact-card ${emergency?"emergency":""}" href="${esc(contactTelHref(contact))}"
      aria-label="Chiama ${esc(contact.name)} ${esc(contact.phone)}">
    <span class="contact-main">
      <span class="contact-name">${emergency?"🚨 ":""}${esc(contact.name)}</span>
      ${contact.description?`<span class="contact-desc">${esc(contact.description)}</span>`:""}
      <span class="contact-phone">${esc(contact.phone)}</span>
    </span>
    <span class="contact-call" aria-hidden="true">📞<span>Chiama</span></span>
  </a>`;
}
function viewContacts(){
  const rows=contactRows();
  const officina=rows.filter(c=>c.group_key!=="emergenza");
  const emergenza=rows.filter(c=>c.group_key==="emergenza");
  return `<h2>📞 Numeri e picchetto</h2>
  <p class="lead">Tocca un numero per chiamare subito.</p>
  ${referenceNoticeHTML()}
  <h3 class="contact-group-title">Officina e soccorso</h3>
  <div class="contact-list">${officina.map(contactCardHTML).join("")}</div>
  <h3 class="contact-group-title">Emergenza</h3>
  <div class="contact-list">${emergenza.map(contactCardHTML).join("")}</div>`;
}

/* ---------------- Impostazioni a scomparsa (accordion) ----------------
   Ogni scheda delle Impostazioni è una voce con titolo e freccia:
   tocco sul titolo apre quella e chiude le altre. In alto un menu
   rapido per saltare direttamente alla sezione scelta. La sezione
   aperta resta ricordata su questo dispositivo, per utente.
   I corpi restano nel DOM anche da chiusi (nascosti): così un modulo
   compilato e non salvato non perde i valori cambiando sezione, e la
   protezione «modifiche non salvate» esistente resta attiva. */
const SETTINGS_SECTIONS = [
  ["notifiche", "🔔 Notifiche scadenze"],
  ["invita", "✉️ Invita una persona"],
  ["persone", "👥 Persone con accesso"],
  ["personalizza", "🎨 Personalizza"],
  ["categorie", "🚛 Categorie veicoli"],
  ["combinazioni", "Combinazioni — mezzi e regole"],
  ["ttpcp", "⚖️ Pesi TTPCP"],
  ["numeri", "📞 Numeri e picchetto"],
];
function settingsOpenStorageKey() {
  const me = state.profile || {};
  return `permessi-speciali:impostazioni-aperte:${me.id || me.email || "utente"}`;
}
function settingsOpenSection() {
  try {
    if (typeof localStorage !== "undefined") {
      const value = localStorage.getItem(settingsOpenStorageKey());
      if (value === "") return "";
      if (SETTINGS_SECTIONS.some(([id]) => id === value)) return value;
    }
  } catch (e) { /* localStorage non disponibile: si usa il default */ }
  return "notifiche";
}
function setSettingsOpenSection(id) {
  try {
    if (typeof localStorage !== "undefined") {
      localStorage.setItem(settingsOpenStorageKey(), id || "");
    }
  } catch (e) { /* la scelta vale comunque per questa sessione */ }
}
function settingsSectionHTML(id, title, bodyHTML) {
  const open = settingsOpenSection() === id;
  return `<section class="card settings-section ${open ? "open" : ""}" id="settings-section-${id}">
    <button type="button" class="settings-section-head" data-action="settings-toggle"
            data-id="${id}" aria-expanded="${open}" aria-controls="settings-body-${id}">
      <span class="settings-section-title">${title}</span>
      <span class="settings-section-arrow" aria-hidden="true">${open ? "▲" : "▼"}</span>
    </button>
    <div class="settings-section-body" id="settings-body-${id}" ${open ? "" : "hidden"}>${bodyHTML}</div>
  </section>`;
}
function settingsQuickMenuHTML() {
  const open = settingsOpenSection();
  return `<nav class="settings-quick" aria-label="Vai a una sezione delle impostazioni">
    ${SETTINGS_SECTIONS.map(([id, label]) => `
      <button type="button" class="settings-quick-btn ${open === id ? "active" : ""}"
              data-action="settings-open" data-id="${id}">${label}</button>`).join("")}
  </nav>`;
}
if (typeof module !== "undefined" && module.exports) {
  module.exports = { ...module.exports, SETTINGS_SECTIONS, settingsOpenSection,
    setSettingsOpenSection, settingsSectionHTML, settingsQuickMenuHTML };
}
function openSettingsSection(id, { toggle = false } = {}) {
  const current = settingsOpenSection();
  const next = toggle && current === id ? "" : id;
  setSettingsOpenSection(next);
  renderApp();
  const head = document.querySelector(
    `#settings-section-${next || id} .settings-section-head`);
  if (head) head.scrollIntoView({ block: "start", behavior: "smooth" });
}

/* ---------------- Personalizza (solo admin) ---------------- */
function personalizeNoticeHTML(){
  if(state.customizeMissing) return `<div class="form-error" role="alert">🎨 Personalizza va accesa una volta sola su Supabase: esegui <strong>migrazione-personalizza-combinazioni.sql</strong> in SQL Editor. Finché non la esegui, il portale usa i valori incorporati e qui non si può salvare.</div>`;
  if(state.customizeError) return `<div class="form-error" role="alert">${esc(state.customizeError)}</div>`;
  return "";
}
function viewPersonalizeCards(){
  const dis=state.customizeMissing?"disabled":"";
  const cfg=menuConfig();
  const menuRows=cfg.map((r,i)=>{
    const m=MENU_SECTIONS.find(x=>x.view===r.view);
    return `<div class="custom-row" draggable="${state.customizeMissing?"false":"true"}" data-menu-row="${r.view}">
      <span class="drag-handle" aria-hidden="true">⠿</span>
      <span class="custom-row-main"><strong><span class="custom-row-icon" aria-hidden="true">${sectionIconHTML(m)}</span> ${m.label}</strong></span>
      <button class="btn btn-ghost btn-sm" type="button" data-action="menu-move" data-view="${r.view}" data-dir="-1" ${dis} ${i===0?"disabled":""} aria-label="Sposta su ${m.label}">⬆️</button>
      <button class="btn btn-ghost btn-sm" type="button" data-action="menu-move" data-view="${r.view}" data-dir="1" ${dis} ${i===cfg.length-1?"disabled":""} aria-label="Sposta giù ${m.label}">⬇️</button>
      <label class="switch" title="Mostra nel menu"><input type="checkbox" data-menu-visible="${r.view}" ${r.visible?"checked":""} ${dis} aria-label="Mostra ${m.label} nel menu"/><span class="switch-track" aria-hidden="true"></span></label>
    </div>`;
  }).join("");
  const catRows=vehicleCategories().map(c=>{
    const used=state.vehicles.filter(v=>v.type===c.slug).length;
    return `<div class="custom-row"><span class="custom-row-main"><strong>${esc(c.label)}</strong>
      <span class="muted small">icona ${esc(c.icon)} · ${used} veicoli</span></span>
      <button class="btn btn-ghost btn-sm" type="button" data-action="edit-category" data-id="${esc(c.id)}" ${dis}>✏️ Modifica</button>
      <button class="btn btn-red btn-sm" type="button" data-action="delete-category" data-id="${esc(c.id)}" ${dis}>🗑️ Elimina</button></div>`;
  }).join("");
  const comboRows=(kind)=>comboVehicles(kind).map(v=>`<div class="custom-row">
    <span class="custom-row-main"><strong>${esc(comboOptionLabel(v))}</strong>
    ${kind==="trailer"&&v.permit44?'<span class="muted small">· può andare a 44 ton</span>':""}</span>
    ${kind==="trailer"?`<label class="switch" title="Può andare a 44 ton"><input type="checkbox" data-combo44="${esc(v.id)}" ${v.permit44?"checked":""} ${dis} aria-label="Può andare a 44 ton: ${esc(v.name)}"/><span class="switch-track" aria-hidden="true"></span></label><span class="muted small">44 ton</span>`:""}
    <button class="btn btn-ghost btn-sm" type="button" data-action="edit-combo-vehicle" data-id="${esc(v.id)}" ${dis}>✏️ Modifica</button>
    <button class="btn btn-red btn-sm" type="button" data-action="delete-combo-vehicle" data-id="${esc(v.id)}" ${dis}>🗑️ Elimina</button></div>`).join("");
  const tractors=comboVehicles("tractor"), trailers=comboVehicles("trailer");
  if(!tractors.find(v=>v.id===state.comboRuleTractorId)) state.comboRuleTractorId=tractors[0]?.id||"";
  const ruleRows=trailers.map(tr=>{
    const r=comboRule(state.comboRuleTractorId,tr.id);
    const val=r.status==="forbidden"?"forbidden":String(r.limit_tons);
    return `<div class="custom-row"><span class="custom-row-main"><strong>${esc(tr.name)} (${esc(tr.code)})</strong></span>
    <select class="input custom-rule-select" data-combo-rule="${esc(tr.id)}" ${dis} aria-label="Regola per ${esc(tr.name)}">
      <option value="40" ${val==="40"?"selected":""}>Valida · 40 ton</option>
      <option value="36" ${val==="36"?"selected":""}>Valida · 36 ton</option>
      <option value="forbidden" ${val==="forbidden"?"selected":""}>⚠️ Vietata</option>
    </select></div>`;
  }).join("");
  return settingsSectionHTML("personalizza", "🎨 Personalizza", `
    <p class="card-sub">Qui muovi tu le cose dove vuoi, senza toccare il codice. Le modifiche valgono per tutti gli utenti.</p>
    ${personalizeNoticeHTML()}
    <h4>Ordine e visibilità delle sezioni (menu e card della Home)</h4>
    <p class="card-sub">Trascina le righe oppure usa ⬆️ ⬇️. L'interruttore mostra/nasconde la sezione nel menu e nelle card della Home. Home, Impostazioni e Profilo restano sempre visibili, così non resti mai fuori.</p>
    ${menuRows}
  `) + settingsSectionHTML("categorie", "🚛 Categorie veicoli", `
    <p class="card-sub">Aggiungi, rinomina o elimina le categorie: si aggiornano in modulo veicolo, filtri e ricerca.</p>
    ${catRows}
    <div class="mt"><button class="btn btn-primary" type="button" data-action="add-category" ${dis}>➕ Aggiungi categoria</button></div>
  `) + settingsSectionHTML("combinazioni", `<span class="section-title-icon" aria-hidden="true">${comboIconSVG()}</span> Combinazioni carichi utili — mezzi e regole`, `
    <p class="card-sub">Trattori, semirimorchi, tare e regole di aggancio della sezione Combinazioni.</p>
    <h4>Trattori a sella</h4>${comboRows("tractor")}
    <div class="mt"><button class="btn btn-primary" type="button" data-action="add-combo-vehicle" data-kind="tractor" ${dis}>➕ Aggiungi trattore</button></div>
    <h4 class="mt">Semirimorchi</h4><p class="card-sub">L'interruttore «44 ton» sta sul semirimorchio: se è acceso, nelle combinazioni valide a 40 ton compare la spunta PERMESSO 44 TON.</p>${comboRows("trailer")}
    <div class="mt"><button class="btn btn-primary" type="button" data-action="add-combo-vehicle" data-kind="trailer" ${dis}>➕ Aggiungi semirimorchio</button></div>
    <h4 class="mt">Regole per trattore</h4>
    <div class="field"><label for="combo-rule-tractor">Trattore</label>
      <select class="input" id="combo-rule-tractor" ${dis}>${tractors.map(v=>`<option value="${esc(v.id)}" ${v.id===state.comboRuleTractorId?"selected":""}>${esc(comboOptionLabel(v))}</option>`).join("")}</select></div>
    ${ruleRows}
  `) + settingsSectionHTML("ttpcp", "⚖️ Pesi TTPCP", `
    <p class="card-sub">Peso totale TTPCP per veicolo: aggiungi, modifica o elimina le righe. Si vedono subito nella sezione Pesi TTPCP.</p>
    ${state.referenceMissing?`<div class="form-error" role="alert">Per salvare le modifiche va eseguita una volta sola la migrazione su Supabase (migrazione-ttpcp-numeri.sql). Finché non la esegui, valgono i valori incorporati dalla VismarAPP.</div>`:""}
    ${ttpcpRows().map(r=>`<div class="custom-row">
      <span class="custom-row-main"><strong>N° ${esc(r.fleet_number)} · ${esc(r.vehicle_name)}</strong>
      <span class="muted small">${esc(fmtTons(r.weight_tons))}</span></span>
      <button class="btn btn-ghost btn-sm" type="button" data-action="edit-ttpcp" data-id="${esc(r.id)}" ${state.referenceMissing?"disabled":""}>✏️ Modifica</button>
      <button class="btn btn-red btn-sm" type="button" data-action="delete-ttpcp" data-id="${esc(r.id)}" ${state.referenceMissing?"disabled":""}>🗑️ Elimina</button></div>`).join("")}
    <div class="mt"><button class="btn btn-primary" type="button" data-action="add-ttpcp" ${state.referenceMissing?"disabled":""}>➕ Aggiungi veicolo TTPCP</button></div>
  `) + settingsSectionHTML("numeri", "📞 Numeri e picchetto", `
    <p class="card-sub">Contatti con pulsante chiama diretto: aggiungi, modifica o elimina.</p>
    ${state.referenceMissing?`<div class="form-error" role="alert">Per salvare le modifiche va eseguita una volta sola la migrazione su Supabase (migrazione-ttpcp-numeri.sql). Finché non la esegui, valgono i numeri incorporati dalla VismarAPP.</div>`:""}
    ${contactRows().map(c=>`<div class="custom-row">
      <span class="custom-row-main"><strong>${c.group_key==="emergenza"?"🚨 ":""}${esc(c.name)}</strong>
      <span class="muted small">${esc(c.phone)}${c.description?" · "+esc(c.description):""}</span></span>
      <button class="btn btn-ghost btn-sm" type="button" data-action="edit-contact" data-id="${esc(c.id)}" ${state.referenceMissing?"disabled":""}>✏️ Modifica</button>
      <button class="btn btn-red btn-sm" type="button" data-action="delete-contact" data-id="${esc(c.id)}" ${state.referenceMissing?"disabled":""}>🗑️ Elimina</button></div>`).join("")}
    <div class="mt"><button class="btn btn-primary" type="button" data-action="add-contact" ${state.referenceMissing?"disabled":""}>➕ Aggiungi numero</button></div>
  `);
}

async function saveMenuConfig(cfg){
  const {error}=await state.supabase.from("portal_customization")
    .upsert({id:1,menu_config:normalizeMenuConfig(cfg)},{onConflict:"id"});
  if(error){ toast(friendlyError(error),"error"); await refresh(); return; }
  state.menuConfig=normalizeMenuConfig(cfg);
  toast("Menu aggiornato per tutti.","success"); renderApp();
}
async function moveMenuSection(view,dir){
  const cfg=menuConfig(); const i=cfg.findIndex(r=>r.view===view); const j=i+dir;
  if(i<0||j<0||j>=cfg.length) return;
  [cfg[i],cfg[j]]=[cfg[j],cfg[i]]; await saveMenuConfig(cfg);
}
function openCategoryForm(cat){
  const icons=Object.keys(VEHICLE_ICONS);
  openModal(`<h3>${cat?"✏️ Modifica categoria":"➕ Nuova categoria"}</h3>
  <form id="category-form"><input type="hidden" id="category-id" value="${esc(cat?.id||"")}"/>
    <div class="field"><label for="category-label">Nome categoria *</label>
    <input class="input" id="category-label" required value="${esc(cat?.label||"")}" placeholder="Es. Trattore a sella"/></div>
    <div class="field"><label for="category-icon">Icona</label>
    <select class="input" id="category-icon">${icons.map(k=>`<option value="${k}" ${cat&&cat.icon===k?"selected":""}>${k}</option>`).join("")}</select></div>
    <div class="btn-row"><button class="btn btn-ghost" type="button" data-action="close-modal">Annulla</button>
    <button class="btn btn-primary" type="submit">Salva categoria</button></div></form>`,false,{onlyIfDirty:true});
}
async function saveCategoryForm(){
  const id=document.getElementById("category-id").value;
  const label=document.getElementById("category-label").value.trim();
  const icon=document.getElementById("category-icon").value;
  if(!label) return;
  let error;
  if(id){ ({error}=await state.supabase.from("vehicle_categories").update({label,icon}).eq("id",id)); }
  else{
    let slug=normalizeText(label).replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"")||"categoria";
    if(categoryBySlug(slug)) slug=slug+"-"+Date.now().toString(36);
    ({error}=await state.supabase.from("vehicle_categories")
      .insert({slug,label,icon,sort_order:vehicleCategories().length}));
  }
  if(error){ toast(friendlyError(error),"error"); return; }
  closeModal(); toast("Categoria salvata.","success"); await refresh();
}
async function deleteCategory(id){
  const cat=vehicleCategories().find(c=>c.id===id); if(!cat) return;
  const used=state.vehicles.filter(v=>v.type===cat.slug);
  const others=vehicleCategories().filter(c=>c.id!==id);
  if(used.length&&!others.length){ toast("È l'unica categoria e ha veicoli: aggiungine un'altra prima.","error"); return; }
  openModal(`<h3>🗑️ Elimina categoria «${esc(cat.label)}»</h3>
  ${used.length?`<p class="modal-sub">${used.length} veicoli usano questa categoria. Scegli dove spostarli: nessun veicolo resta senza categoria.</p>
  <div class="field"><label for="category-reassign">Sposta i veicoli in</label>
  <select class="input" id="category-reassign">${others.map(c=>`<option value="${esc(c.slug)}">${esc(c.label)}</option>`).join("")}</select></div>`
  :`<p class="modal-sub">Nessun veicolo usa questa categoria.</p>`}
  <div class="btn-row"><button class="btn btn-ghost" type="button" data-action="close-modal">Annulla</button>
  <button class="btn btn-red" type="button" data-action="confirm-delete-category" data-id="${esc(id)}">Elimina categoria</button></div>`);
}
async function confirmDeleteCategory(id){
  const cat=vehicleCategories().find(c=>c.id===id); if(!cat) return;
  const sel=document.getElementById("category-reassign");
  if(sel){
    const {error}=await state.supabase.from("vehicles").update({type:sel.value}).eq("type",cat.slug);
    if(error){ toast(friendlyError(error),"error"); return; }
  }
  const {error}=await state.supabase.from("vehicle_categories").delete().eq("id",id);
  if(error){ toast(friendlyError(error),"error"); return; }
  closeModal(); toast("Categoria eliminata.","success"); await refresh();
}
function openComboVehicleForm(v,kind){
  const k=v?v.kind:kind;
  openModal(`<h3>${v?"✏️ Modifica":"➕ Aggiungi"} ${k==="tractor"?"trattore":"semirimorchio"}</h3>
  <form id="combo-vehicle-form"><input type="hidden" id="combo-vehicle-id" value="${esc(v?.id||"")}"/>
  <input type="hidden" id="combo-vehicle-kind" value="${k}"/>
    <div class="field"><label for="combo-vehicle-name">Nome *</label>
    <input class="input" id="combo-vehicle-name" required value="${esc(v?.name||"")}" placeholder="Es. Volvo FMX"/></div>
    <div class="form-grid">
      <div class="field"><label for="combo-vehicle-code">Codice / flotta *</label>
      <input class="input" id="combo-vehicle-code" required value="${esc(v?.code||"")}" placeholder="Es. 109"/></div>
      <div class="field"><label for="combo-vehicle-tare">Tara (kg) *</label>
      <input class="input" id="combo-vehicle-tare" type="number" min="0" step="1" required value="${esc(v?.tare_kg??"")}"/></div>
    </div>
    ${k==="trailer"?`<label class="combo-permit44"><input type="checkbox" id="combo-vehicle-44" ${v&&v.permit44?"checked":""}/><span>Può andare a 44 ton (PERMESSO 44 TON)</span></label>`:""}
    <div class="btn-row"><button class="btn btn-ghost" type="button" data-action="close-modal">Annulla</button>
    <button class="btn btn-primary" type="submit">Salva</button></div></form>`,false,{onlyIfDirty:true});
}
async function saveComboVehicleForm(){
  const id=document.getElementById("combo-vehicle-id").value;
  const kind=document.getElementById("combo-vehicle-kind").value;
  const row={kind,name:document.getElementById("combo-vehicle-name").value.trim(),
    code:document.getElementById("combo-vehicle-code").value.trim(),
    tare_kg:Number(document.getElementById("combo-vehicle-tare").value),
    permit44:kind==="trailer"&&Boolean(document.getElementById("combo-vehicle-44")?.checked)};
  if(!row.name||!row.code||!Number.isFinite(row.tare_kg)||row.tare_kg<0){ toast("Controlla nome, codice e tara.","error"); return; }
  let error, newId=id;
  if(id){ ({error}=await state.supabase.from("combination_vehicles").update(row).eq("id",id)); }
  else{
    row.sort_order=comboVehicles(kind).length;
    const res=await state.supabase.from("combination_vehicles").insert(row).select("id").single();
    error=res.error; newId=res.data?.id;
    if(!error&&newId){
      // Regole di partenza per il nuovo mezzo: valide 40t con tutti.
      const others=comboVehicles(kind==="tractor"?"trailer":"tractor");
      const rules=others.map(o=>kind==="tractor"
        ?{tractor_id:newId,trailer_id:o.id,status:"allowed",limit_tons:40}
        :{tractor_id:o.id,trailer_id:newId,status:"allowed",limit_tons:40});
      if(rules.length) ({error}=await state.supabase.from("combination_rules").insert(rules));
    }
  }
  if(error){ toast(friendlyError(error),"error"); return; }
  closeModal(); toast("Mezzo salvato.","success"); await refresh();
}
async function deleteComboVehicle(id){
  const v=[...comboVehicles("tractor"),...comboVehicles("trailer")].find(x=>x.id===id); if(!v) return;
  openModal(`<h3>🗑️ Elimina mezzo</h3><p class="modal-sub">Eliminare «${esc(comboOptionLabel(v))}» dalle combinazioni? Le sue regole vengono eliminate con lui.</p>
  <div class="btn-row"><button class="btn btn-ghost" type="button" data-action="close-modal">Annulla</button>
  <button class="btn btn-red" type="button" data-action="confirm-delete-combo-vehicle" data-id="${esc(id)}">Elimina</button></div>`);
}
async function confirmDeleteComboVehicle(id){
  const {error}=await state.supabase.from("combination_vehicles").delete().eq("id",id);
  if(error){ toast(friendlyError(error),"error"); return; }
  closeModal(); toast("Mezzo eliminato.","success"); await refresh();
}
async function saveComboTrailer44(id,checked,el){
  const {error}=await state.supabase.from("combination_vehicles")
    .update({permit44:checked}).eq("id",id).eq("kind","trailer");
  if(error){ toast(friendlyError(error),"error"); if(el) el.checked=!checked; return; }
  const v=state.comboVehicles.find(x=>x.id===id); if(v) v.permit44=checked;
  toast(checked?"Semirimorchio abilitato a 44 ton.":"Semirimorchio non più a 44 ton.","success");
  renderApp();
}
async function saveComboRule(trailerId,value){
  const row={tractor_id:state.comboRuleTractorId,trailer_id:trailerId,
    status:value==="forbidden"?"forbidden":"allowed",
    limit_tons:value==="36"?36:40};
  const {error}=await state.supabase.from("combination_rules")
    .upsert(row,{onConflict:"tractor_id,trailer_id"});
  if(error){ toast(friendlyError(error),"error"); await refresh(); return; }
  const i=state.comboRules.findIndex(r=>r.tractor_id===row.tractor_id&&r.trailer_id===row.trailer_id);
  if(i>=0) state.comboRules[i]={...state.comboRules[i],...row}; else state.comboRules.push(row);
  toast("Regola salvata.","success");
}

function openTtpсpForm(row){
  openModal(`<h3>${row?"✏️ Modifica":"➕ Aggiungi"} veicolo TTPCP</h3>
  <form id="ttpcp-form"><input type="hidden" id="ttpcp-id" value="${esc(row?.id||"")}"/>
    <div class="form-grid">
      <div class="field"><label for="ttpcp-number">N° veicolo *</label>
      <input class="input" id="ttpcp-number" required value="${esc(row?.fleet_number||"")}" placeholder="Es. 113"/></div>
      <div class="field"><label for="ttpcp-weight">Peso totale (t) *</label>
      <input class="input" id="ttpcp-weight" type="number" min="0" step="0.1" required value="${esc(row?.weight_tons??"")}" placeholder="Es. 37.5"/></div>
    </div>
    <div class="field"><label for="ttpcp-name">Veicolo *</label>
    <input class="input" id="ttpcp-name" required value="${esc(row?.vehicle_name||"")}" placeholder="Es. Rigaudo 3"/></div>
    <div class="btn-row"><button class="btn btn-ghost" type="button" data-action="close-modal">Annulla</button>
    <button class="btn btn-primary" type="submit">Salva</button></div></form>`,false,{onlyIfDirty:true});
}
async function saveTtpсpForm(){
  const id=document.getElementById("ttpcp-id").value;
  const row={fleet_number:document.getElementById("ttpcp-number").value.trim(),
    vehicle_name:document.getElementById("ttpcp-name").value.trim(),
    weight_tons:Number(document.getElementById("ttpcp-weight").value)};
  if(!row.fleet_number||!row.vehicle_name||!Number.isFinite(row.weight_tons)||row.weight_tons<=0){
    toast("Controlla numero, veicolo e peso.","error"); return; }
  let error;
  if(id){ ({error}=await state.supabase.from("ttpcp_weights").update(row).eq("id",id)); }
  else{ row.sort_order=ttpcpRows().length;
    ({error}=await state.supabase.from("ttpcp_weights").insert(row)); }
  if(error){ toast(friendlyError(error),"error"); return; }
  closeModal(); toast("Peso TTPCP salvato.","success"); await refresh();
}
async function deleteTtpсp(id){
  const r=ttpcpRows().find(x=>x.id===id); if(!r) return;
  openModal(`<h3>🗑️ Elimina riga TTPCP</h3><p class="modal-sub">Eliminare «N° ${esc(r.fleet_number)} · ${esc(r.vehicle_name)} · ${esc(fmtTons(r.weight_tons))}» dai pesi TTPCP?</p>
  <div class="btn-row"><button class="btn btn-ghost" type="button" data-action="close-modal">Annulla</button>
  <button class="btn btn-red" type="button" data-action="confirm-delete-ttpcp" data-id="${esc(id)}">Elimina</button></div>`);
}
async function confirmDeleteTtpсp(id){
  const {error}=await state.supabase.from("ttpcp_weights").delete().eq("id",id);
  if(error){ toast(friendlyError(error),"error"); return; }
  closeModal(); toast("Riga TTPCP eliminata.","success"); await refresh();
}
function openContactForm(contact){
  openModal(`<h3>${contact?"✏️ Modifica":"➕ Aggiungi"} numero</h3>
  <form id="contact-form"><input type="hidden" id="contact-id" value="${esc(contact?.id||"")}"/>
    <div class="field"><label for="contact-name">Nome *</label>
    <input class="input" id="contact-name" required value="${esc(contact?.name||"")}" placeholder="Es. Picchetto Officina"/></div>
    <div class="field"><label for="contact-description">Descrizione</label>
    <input class="input" id="contact-description" value="${esc(contact?.description||"")}" placeholder="Es. Assistenza tecnica 24/7"/></div>
    <div class="form-grid">
      <div class="field"><label for="contact-phone">Telefono *</label>
      <input class="input" id="contact-phone" type="tel" required value="${esc(contact?.phone||"")}" placeholder="Es. +41 79 528 03 41"/></div>
      <div class="field"><label for="contact-group">Gruppo</label>
      <select class="input" id="contact-group">
        <option value="officina" ${contact&&contact.group_key!=="emergenza"?"selected":""}>Officina e soccorso</option>
        <option value="emergenza" ${contact&&contact.group_key==="emergenza"?"selected":""}>Emergenza</option>
      </select></div>
    </div>
    <div class="btn-row"><button class="btn btn-ghost" type="button" data-action="close-modal">Annulla</button>
    <button class="btn btn-primary" type="submit">Salva</button></div></form>`,false,{onlyIfDirty:true});
}
async function saveContactForm(){
  const id=document.getElementById("contact-id").value;
  const row={name:document.getElementById("contact-name").value.trim(),
    description:document.getElementById("contact-description").value.trim(),
    phone:document.getElementById("contact-phone").value.trim(),
    group_key:document.getElementById("contact-group").value};
  if(!row.name||!row.phone){ toast("Controlla nome e telefono.","error"); return; }
  let error;
  if(id){ ({error}=await state.supabase.from("portal_contacts").update(row).eq("id",id)); }
  else{ row.sort_order=contactRows().length;
    ({error}=await state.supabase.from("portal_contacts").insert(row)); }
  if(error){ toast(friendlyError(error),"error"); return; }
  closeModal(); toast("Numero salvato.","success"); await refresh();
}
async function deleteContact(id){
  const c=contactRows().find(x=>x.id===id); if(!c) return;
  openModal(`<h3>🗑️ Elimina numero</h3><p class="modal-sub">Eliminare «${esc(c.name)} · ${esc(c.phone)}» dai numeri e picchetto?</p>
  <div class="btn-row"><button class="btn btn-ghost" type="button" data-action="close-modal">Annulla</button>
  <button class="btn btn-red" type="button" data-action="confirm-delete-contact" data-id="${esc(id)}">Elimina</button></div>`);
}
async function confirmDeleteContact(id){
  const {error}=await state.supabase.from("portal_contacts").delete().eq("id",id);
  if(error){ toast(friendlyError(error),"error"); return; }
  closeModal(); toast("Numero eliminato.","success"); await refresh();
}

function viewSettings() {
  const s = state.settings;
  const warningDays = Array.isArray(s.warning_days) ? s.warning_days.join(", ") : DEFAULT_WARNING_DAYS.join(", ");
  const recipients = Array.isArray(s.recipients) ? s.recipients.join("\n") : "";

  return `
    <h2>Impostazioni</h2>
    <p class="lead">Solo l'amministratore vede questa sezione. Tocca una voce per aprirla:
    si apre solo quella che scegli tu.</p>
    ${settingsQuickMenuHTML()}

    ${settingsSectionHTML("notifiche", "🔔 Notifiche scadenze via email", `
      <p class="card-sub">Email automatiche prima della scadenza dei permessi, più un promemoria
      ogni giorno per quelli già scaduti. La soglia arancione decide da quanti giorni prima un
      permesso è «in scadenza» nel portale.</p>
      <form id="notification-settings-form">
        <div class="switch-row">
          <span>
            <span class="switch-label">Notifiche attive</span><br>
            <span class="switch-hint">Se spente, non viene mandata nessuna email di avviso.</span>
          </span>
          <label class="switch">
            <input type="checkbox" id="notif-enabled" ${s.enabled ? "checked" : ""} aria-label="Notifiche attive" />
            <span class="switch-track" aria-hidden="true"></span>
          </label>
        </div>
        <div class="switch-row">
          <span>
            <span class="switch-label">⚠️ Promemoria giornaliero permessi scaduti</span><br>
            <span class="switch-hint">Ogni mattina un'unica email con tutti i permessi già scaduti,
            finché non li rinnovi o li archivi nel portale. Vale anche per un permesso caricato già scaduto.</span>
          </span>
          <label class="switch">
            <input type="checkbox" id="notif-expired-reminders" ${s.expired_reminders_enabled !== false ? "checked" : ""} aria-label="Promemoria giornaliero permessi scaduti" />
            <span class="switch-track" aria-hidden="true"></span>
          </label>
        </div>
        <div class="form-grid">
          <div class="field">
            <label for="notif-warning-days">Preavvisi (giorni prima della scadenza)</label>
            <input class="input" id="notif-warning-days" type="text" inputmode="numeric"
                   value="${esc(warningDays)}" placeholder="30, 14, 7, 3" />
            <div class="hint">Numeri separati da virgola. Esempio: 30, 14, 7, 3 = email 1 mese, 2 settimane, 1 settimana e 3 giorni prima.</div>
          </div>
          <div class="field">
            <label for="notif-orange-threshold">Soglia arancione (giorni)</label>
            <input class="input" id="notif-orange-threshold" type="number" min="0" max="365" step="1"
                   value="${esc(orangeThreshold())}" required />
            <div class="hint">Entro questi giorni dalla scadenza il permesso diventa arancione in panoramica.</div>
          </div>
        </div>
        <div class="field">
          <label for="notif-recipients">Email destinatari</label>
          <textarea class="input" id="notif-recipients" rows="3"
                    placeholder="nome@azienda.it&#10;altro@azienda.it">${esc(recipients)}</textarea>
          <div class="hint">Una email per riga (o separate da virgola). Puoi metterne più di una.</div>
        </div>
        <button class="btn btn-primary" type="submit">Salva impostazioni notifiche</button>
      </form>
      <div class="test-email-row">
        <button class="btn btn-ghost" type="button" data-action="send-test-email" id="test-email-btn">📧 Invia email di prova</button>
        <span class="hint">Manda subito un'email di prova agli indirizzi qui sopra (salvati), per verificare che le notifiche arrivano.</span>
      </div>
      <div id="test-email-result"></div>
    `)}

    ${settingsSectionHTML("invita", "✉️ Invita una persona", `
      <p class="card-sub">L'accesso è solo su invito. La persona riceve un'email e imposta la sua password.
      <strong>Amministratore</strong> = può modificare tutto, anche impostazioni e accessi.
      <strong>Gestore</strong> = carica e modifica veicoli, permessi e file, ma non vede le Impostazioni.
      <strong>Solo visualizzazione</strong> = vede veicoli e scadenze, non modifica niente.</p>
      <div id="invite-result"></div>
      <form id="invite-form" class="inline-form">
        <div class="field">
          <label for="invite-name">Nome e cognome</label>
          <input class="input" id="invite-name" type="text" required placeholder="Es. Mario Rossi" />
        </div>
        <div class="field">
          <label for="invite-email">Email</label>
          <input class="input" id="invite-email" type="email" required placeholder="nome@azienda.it" />
        </div>
        <div class="field narrow">
          <label for="invite-role">Ruolo</label>
          <select class="input" id="invite-role">
            <option value="viewer">Solo visualizzazione</option>
            <option value="manager">Gestore</option>
            <option value="admin">Amministratore</option>
          </select>
        </div>
        <button class="btn btn-primary" type="submit" id="invite-submit">Invia invito</button>
      </form>
    `)}

    ${settingsSectionHTML("persone", `👥 Persone con accesso (${state.profiles.length})`, `
      <p class="card-sub">Cambia ruolo, decidi chi vede la 🕘 Cronologia, disattiva un accesso oppure
      elimina definitivamente un account. Gli amministratori vedono la Cronologia sempre; per gestori e
      solo visualizzazione la accendi tu persona per persona (di partenza è spenta per tutti).
      Non puoi disattivare né eliminare te stesso.</p>
      <div id="profiles-result"></div>
      ${state.profiles.length ? `<div class="table-scroll"><table class="list">
        <thead><tr><th>Nome</th><th>Email</th><th>Ruolo</th><th>🕘 Vede la Cronologia</th><th>Stato</th><th>Azioni</th></tr></thead>
        <tbody>${state.profiles.map(profileRowHTML).join("")}</tbody>
      </table></div>` : emptyHTML("Nessun profilo trovato.")}
    `)}
    ${viewPersonalizeCards()}`;
}

function profileRowHTML(profile) {
  const isSelf = state.profile && profile.id === state.profile.id;
  return `
    <tr class="${profile.is_active ? "" : "row-inactive"}">
      <td><strong>${esc(profile.full_name || "—")}</strong>${isSelf ? ' <span class="muted small">(tu)</span>' : ""}</td>
      <td>${esc(profile.email || "—")}</td>
      <td>
        <select class="input" style="width:auto;padding:7px 10px" data-profile-role="${esc(profile.id)}"
                aria-label="Ruolo di ${esc(profile.full_name || profile.email || "profilo")}">
          <option value="viewer" ${profile.role === "viewer" ? "selected" : ""}>Solo visualizzazione</option>
          <option value="manager" ${profile.role === "manager" ? "selected" : ""}>Gestore</option>
          <option value="admin" ${profile.role === "admin" ? "selected" : ""}>Amministratore</option>
        </select>
      </td>
      <td>${profile.role === "admin"
        ? `<span class="history-flag-always" title="Gli amministratori vedono la Cronologia sempre">🕘 sempre</span>`
        : `<label class="switch history-flag-switch" title="Decidi se ${esc(profile.full_name || profile.email || "questa persona")} vede la Cronologia">
             <input type="checkbox" data-profile-history="${esc(profile.id)}"
                    ${profile.can_view_history === true ? "checked" : ""}
                    aria-label="Vede la Cronologia: ${esc(profile.full_name || profile.email || "profilo")}" />
             <span class="switch-track" aria-hidden="true"></span>
           </label>`}</td>
      <td>${profile.is_active
        ? `<span class="status-pill status-valido">Attivo</span>`
        : `<span class="status-pill status-archiviato">Disattivato</span>`}</td>
      <td>
        <div class="profile-actions">
          ${profile.is_active
            ? `<button class="btn btn-ghost btn-sm" data-action="deactivate-profile" data-id="${esc(profile.id)}"
                 ${isSelf ? 'disabled title="Non puoi disattivare te stesso"' : ""}>Disattiva</button>`
            : `<button class="btn btn-green btn-sm" data-action="activate-profile" data-id="${esc(profile.id)}">Riattiva</button>`}
          ${isSelf ? "" : `<button class="btn btn-red btn-sm" data-action="delete-profile" data-id="${esc(profile.id)}">🗑️ Elimina account</button>`}
        </div>
      </td>
    </tr>`;
}

/* ------------------------------- Profilo ------------------------------- */

function viewProfile() {
  const me = state.profile;
  return `
    <h2>Profilo</h2>
    <p class="lead">I tuoi dati di accesso al portale.</p>
    <div class="card">
      <dl class="detail-grid">
        <dt>Nome</dt><dd>${esc(me.full_name || "—")}</dd>
        <dt>Email</dt><dd>${esc(me.email || (state.session && state.session.user.email) || "—")}</dd>
        <dt>Ruolo</dt><dd>${esc(roleLabel(me.role))}${isAdmin()
          ? " — puoi modificare tutto: veicoli, permessi, impostazioni e accessi."
          : canEdit()
            ? " — puoi aggiungere e modificare veicoli, permessi e file. Impostazioni e accessi sono riservati all'amministratore."
            : " — puoi consultare veicoli e scadenze, senza modificare."}</dd>
      </dl>
    </div>
    <div class="card">
      <h3>📱 Visualizzazione</h3>
      <p class="card-sub">La vista semplice è ordinata e grande, pensata per il telefono.
      La scelta resta salvata su questo dispositivo.</p>
      ${simpleViewToggleHTML("in-profile")}
    </div>
    <div class="card">
      <h3>🔐 Cambia password</h3>
      <p class="card-sub">Almeno 8 caratteri. Non condividere mai la tua password con nessuno.</p>
      <form id="change-password-form">
        <div class="form-grid">
          <div class="field">
            <label for="change-password">Nuova password</label>
            <input class="input" id="change-password" type="password" autocomplete="new-password"
                   required minlength="8" placeholder="Almeno 8 caratteri" />
          </div>
          <div class="field">
            <label for="change-password-2">Ripeti password</label>
            <input class="input" id="change-password-2" type="password" autocomplete="new-password"
                   required minlength="8" />
          </div>
        </div>
        <button class="btn btn-primary" type="submit">Aggiorna password</button>
      </form>
    </div>
    <div class="card">
      <h3>Esci dal portale</h3>
      <p class="card-sub">Chiudi la sessione su questo dispositivo.</p>
      <button class="btn btn-ghost" data-action="logout">Esci</button>
    </div>`;
}

/* ------------------------------- Modali ------------------------------- */

// Protezione anti-perdita-lavoro: il click fuori dalla finestra NON
// chiude mai niente. Annulla/Esc con dati non salvati chiedono conferma
// esplicita (finestra sopra, senza distruggere il modulo sotto).
let modalGuard = null;   // { message, onDiscard } oppure { message, onlyIfDirty }
let modalDirty = false;
// Moduli in pagina (Impostazioni notifiche, Invita persona, Cambia
// password): se compilati e non salvati, cambiare sezione chiede conferma.
let pageFormDirty = "";
const PAGE_FORM_LABELS = {
  "notification-settings-form": "le impostazioni delle notifiche",
  "invite-form": "l'invito che stai compilando",
  "change-password-form": "il cambio password",
};
let confirmOverlayResolve = null;

function openModal(html, wide = false, guard = null) {
  const cls = wide === true ? "wide" : (typeof wide === "string" ? wide : "");
  modalGuard = guard;
  modalDirty = false;
  $modalRoot.innerHTML = `
    <div class="modal-backdrop" data-action="backdrop">
      <div class="modal ${cls}" role="dialog" aria-modal="true">${html}</div>
    </div>`;
  const first = $modalRoot.querySelector("input, select, textarea, button");
  if (first) first.focus();
}

// Mentre lettura/salvataggio sono in corso, la finestra non si chiude
// per sbaglio (la lettura multipla si annulla col suo pulsante).
let bulkBusy = false;
let scanBusy = false;
let documentsBusy = false;
let bookBusy = false;

function modalBusyMessage() {
  if (bulkBusy) return "Aspetta: lettura o salvataggio in corso. La finestra resta aperta; puoi annullare la lettura con il pulsante nella finestra.";
  if (scanBusy) return "Aspetta: lettura del permesso in corso. La finestra resta aperta finché non finisce.";
  if (documentsBusy) return "Aspetta: caricamento schede tecniche in corso. La finestra resta aperta finché non finisce.";
  if (bookBusy) return "Aspetta: caricamento e indicizzazione del libro tecnico in corso. Lascia la finestra visibile finché non finisce.";
  return "";
}

function modalGuardMessage() {
  if (!modalGuard) return "";
  if (modalGuard.onlyIfDirty && !modalDirty) return "";
  return typeof modalGuard.message === "function"
    ? modalGuard.message() : (modalGuard.message || "");
}

// Chiusura programmatica (dopo un salvataggio riuscito o una conferma):
// salta la guardia, ma non interrompe lettura/salvataggio in corso.
function closeModal() {
  const busy = modalBusyMessage();
  if (busy) { toast(busy, "error"); return; }
  destroyBookViewer();
  modalGuard = null;
  modalDirty = false;
  $modalRoot.innerHTML = "";
}

// Conferma sopra la finestra attuale: il modulo sotto resta intatto.
function askDiscardConfirm(message) {
  return new Promise((resolve) => {
    confirmOverlayResolve = resolve;
    const overlay = document.createElement("div");
    overlay.className = "modal-backdrop confirm-backdrop";
    overlay.id = "confirm-overlay";
    overlay.innerHTML = `
      <div class="modal" role="alertdialog" aria-modal="true">
        <h3>Chiudere senza salvare?</h3>
        <p class="modal-sub">${esc(message)}</p>
        <div class="btn-row">
          <button class="btn btn-primary" type="button" id="discard-stay">No, resta qui</button>
          <button class="btn btn-red" type="button" id="discard-close">Sì, chiudi senza salvare</button>
        </div>
      </div>`;
    document.body.appendChild(overlay);
    const done = (value) => {
      overlay.remove();
      confirmOverlayResolve = null;
      resolve(value);
    };
    overlay.querySelector("#discard-stay").addEventListener("click", () => done(false));
    overlay.querySelector("#discard-close").addEventListener("click", () => done(true));
    // Click fuori dalla conferma = resta qui, mai chiusura a sorpresa.
    overlay.addEventListener("click", (event) => {
      if (event.target === overlay) done(false);
    });
    overlay.querySelector("#discard-stay").focus();
  });
}

// Chiusura richiesta dall'utente (Annulla, Esc): con dati non salvati
// chiede prima conferma esplicita.
async function requestCloseModal() {
  if (confirmOverlayResolve) return;
  if (!$modalRoot.innerHTML) return;
  const busy = modalBusyMessage();
  if (busy) { toast(busy, "error"); return; }
  const message = modalGuardMessage();
  if (message) {
    const discard = await askDiscardConfirm(message);
    if (!discard) return;
    if (modalGuard && modalGuard.onDiscard) modalGuard.onDiscard();
  }
  closeModal();
}

// Conferma con pulsanti (niente confirm() del browser).
let confirmModalResolve = null;
function confirmModal({ title, message, confirmLabel = "Conferma", danger = false }) {
  return new Promise((resolve) => {
    confirmModalResolve = (value) => { confirmModalResolve = null; resolve(value); };
    openModal(`
      <h3>${esc(title)}</h3>
      <p class="modal-sub">${esc(message)}</p>
      <div class="btn-row">
        <button class="btn ${danger ? "btn-red" : "btn-primary"}" id="confirm-yes">${esc(confirmLabel)}</button>
        <button class="btn btn-ghost" id="confirm-no">Annulla</button>
      </div>`);
    document.getElementById("confirm-yes").addEventListener("click", () => { closeModal(); confirmModalResolve(true); });
    document.getElementById("confirm-no").addEventListener("click", () => { closeModal(); confirmModalResolve(false); });
  });
}

/* --------------------------- Form veicolo --------------------------- */

// vehicle = null per nuovo veicolo.
function openVehicleForm(vehicle = null) {
  const isEdit = Boolean(vehicle);
  const knownType = vehicle && categoryBySlug(vehicle.type) ? vehicle.type : null;
  const selectedType = vehicle ? (knownType || "altro") : "autogru";
  const customType = vehicle && !knownType ? vehicle.type : "";
  const selectedIcon = vehicle && VEHICLE_ICONS[vehicle.icon]
    ? vehicle.icon
    : defaultIconForType(selectedType === "altro" ? customType : selectedType);

  const typeOptions = [
    ...vehicleTypes().map((t) => `<option value="${t.value}" ${selectedType === t.value ? "selected" : ""}>${t.label}</option>`),
    `<option value="altro" ${selectedType === "altro" ? "selected" : ""}>Altro (scrivi tu)</option>`,
  ].join("");

  openModal(`
    <h3>${isEdit ? "Modifica veicolo" : "Nuovo veicolo"}</h3>
    <p class="modal-sub">Scegli l'icona che lo rappresenta, oppure carica una foto del mezzo.</p>
    <form id="vehicle-form" data-vehicle-id="${isEdit ? esc(vehicle.id) : ""}"
          data-icon="${esc(selectedIcon)}" data-icon-touched="${isEdit ? "1" : ""}"
          data-remove-photo="">
      <div class="form-grid">
        <div class="field">
          <label for="vehicle-type">Tipo veicolo *</label>
          <select class="input" id="vehicle-type" required>${typeOptions}</select>
        </div>
        <div class="field" id="vehicle-custom-type-wrap" ${selectedType === "altro" ? "" : "hidden"}>
          <label for="vehicle-custom-type">Tipo personalizzato *</label>
          <input class="input" id="vehicle-custom-type" type="text" value="${esc(customType || "")}"
                 placeholder="Es. piattaforma aerea" />
        </div>
        <div class="field">
          <label for="vehicle-name">Nome *</label>
          <input class="input" id="vehicle-name" type="text" required
                 value="${esc(vehicle?.name || "")}" placeholder="Es. Autogru Liebherr 100 t" />
        </div>
        <div class="field">
          <label for="vehicle-brand">Marca</label>
          <input class="input" id="vehicle-brand" type="text" value="${esc(vehicle?.brand || "")}" placeholder="Es. Liebherr" />
        </div>
        <div class="field">
          <label for="vehicle-model">Modello</label>
          <input class="input" id="vehicle-model" type="text" value="${esc(vehicle?.model || "")}" placeholder="Es. LTM 1100" />
        </div>
        <div class="field">
          <label for="vehicle-plate">Targa</label>
          <input class="input" id="vehicle-plate" type="text" value="${esc(vehicle?.plate || "")}" placeholder="Es. TI 123456" />
        </div>
        <div class="field">
          <label for="vehicle-fleet">Numero di flotta</label>
          <input class="input" id="vehicle-fleet" type="text" value="${esc(vehicle?.fleet_number || "")}" placeholder="Es. 12" />
        </div>
      </div>

      <fieldset class="field">
        <legend>Icona del veicolo</legend>
        <div class="icon-picker" id="icon-picker" role="radiogroup" aria-label="Icona del veicolo">
          ${ICON_OPTIONS.map((opt) => `
            <button type="button" class="icon-option ${opt.value === selectedIcon ? "selected" : ""}"
                    data-action="pick-icon" data-icon="${opt.value}" role="radio"
                    aria-checked="${opt.value === selectedIcon}" aria-label="Icona ${opt.label}">
              <span class="icon-art">${vehicleIconSVG(opt.value, opt.label)}</span>
              <span class="icon-name">${opt.label}</span>
            </button>`).join("")}
        </div>
        <div class="hint">L'icona segue il tipo veicolo, ma puoi cambiarla come vuoi.</div>
      </fieldset>

      <div class="field">
        <label for="vehicle-photo">Foto del veicolo (facoltativa, sostituisce l'icona)</label>
        <input class="input" id="vehicle-photo" type="file" accept="image/*" />
        <div class="hint">Foto JPG/PNG, massimo 10 MB. Se carichi una foto, nel portale si vede la foto invece dell'icona.</div>
        <div id="vehicle-photo-preview">
          ${vehicle?.photo_path ? `<div class="photo-preview" data-photo-path="${esc(vehicle.photo_path)}"
              data-photo-alt="Foto attuale del veicolo">${vehicleIconSVG(vehicle.icon, "Foto attuale")}</div>
            <button type="button" class="link-btn" data-action="remove-vehicle-photo">Rimuovi foto e usa l'icona</button>` : ""}
        </div>
      </div>

      <div class="field">
        <label for="vehicle-notes">Note</label>
        <textarea class="input" id="vehicle-notes" placeholder="Note libere sul mezzo…">${esc(vehicle?.notes || "")}</textarea>
      </div>

      <div class="btn-row">
        <button class="btn btn-primary" type="submit" id="vehicle-submit">${isEdit ? "Salva modifiche" : "Aggiungi veicolo"}</button>
        <button class="btn btn-ghost" type="button" data-action="close-modal">Annulla</button>
      </div>
    </form>`, true, { onlyIfDirty: true, message: "Hai modificato i dati del veicolo e non li hai salvati: chiudendo andranno persi." });
  hydratePhotos($modalRoot);
}

function selectIconInForm(icon) {
  const form = document.getElementById("vehicle-form");
  if (!form) return;
  form.dataset.icon = icon;
  form.querySelectorAll(".icon-option").forEach((btn) => {
    const selected = btn.dataset.icon === icon;
    btn.classList.toggle("selected", selected);
    btn.setAttribute("aria-checked", String(selected));
  });
}

async function saveVehicleForm(form) {
  const sb = state.supabase;
  const vehicleId = form.dataset.vehicleId || null;
  const typeSelect = document.getElementById("vehicle-type").value;
  const customType = document.getElementById("vehicle-custom-type").value.trim();
  const type = typeSelect === "altro" ? customType : typeSelect;
  if (!type) { toast("Scrivi il tipo di veicolo personalizzato.", "error"); return; }
  const name = document.getElementById("vehicle-name").value.trim();
  if (!name) { toast("Dai un nome al veicolo.", "error"); return; }

  const photoFile = document.getElementById("vehicle-photo").files[0] || null;
  if (photoFile) {
    if (!photoFile.type.startsWith("image/")) { toast("La foto deve essere un'immagine (JPG/PNG).", "error"); return; }
    if (photoFile.size > 10 * 1024 * 1024) { toast("Foto troppo grande: massimo 10 MB.", "error"); return; }
  }

  const payload = {
    type,
    name,
    brand: document.getElementById("vehicle-brand").value.trim() || null,
    model: document.getElementById("vehicle-model").value.trim() || null,
    plate: document.getElementById("vehicle-plate").value.trim() || null,
    fleet_number: document.getElementById("vehicle-fleet").value.trim() || null,
    notes: document.getElementById("vehicle-notes").value.trim() || null,
    icon: form.dataset.icon || defaultIconForType(type),
  };

  const submitBtn = document.getElementById("vehicle-submit");
  submitBtn.disabled = true;
  submitBtn.textContent = "Salvataggio…";
  try {
    let saved;
    if (vehicleId) {
      const { data, error } = await sb.from("vehicles").update(payload).eq("id", vehicleId).select().single();
      if (error) throw error;
      saved = data;
    } else {
      const { data, error } = await sb.from("vehicles")
        .insert({ ...payload, created_by: state.profile.id }).select().single();
      if (error) throw error;
      saved = data;
    }

    // Foto: upload dopo aver ottenuto l'id, poi collegamento al veicolo.
    if (photoFile) {
      const path = `vehicles/${saved.id}/photo-${Date.now()}.${fileExtension(photoFile.name)}`;
      await uploadToBucket(path, photoFile);
      const oldPath = saved.photo_path;
      const { error } = await sb.from("vehicles").update({ photo_path: path }).eq("id", saved.id);
      if (error) {
        await removeFromBucket(path).catch(() => {});
        throw error;
      }
      if (oldPath && oldPath !== path) await removeFromBucket(oldPath).catch(() => {});
    } else if (form.dataset.removePhoto === "1" && saved.photo_path) {
      const oldPath = saved.photo_path;
      const { error } = await sb.from("vehicles").update({ photo_path: null }).eq("id", saved.id);
      if (error) throw error;
      await removeFromBucket(oldPath).catch(() => {});
    }

    closeModal();
    toast(vehicleId ? "Veicolo aggiornato." : "Veicolo aggiunto.", "success");
    if (!vehicleId) navigateTo("veicolo", saved.id, { render: false, trustVehicle: true });
    await refresh();
  } catch (error) {
    toast(friendlyError(error), "error");
    submitBtn.disabled = false;
    submitBtn.textContent = vehicleId ? "Salva modifiche" : "Aggiungi veicolo";
  }
}

/* --------------------------- Form permesso --------------------------- */

// mode: "new" | "edit" | "renew". Per "renew" il form è precompilato dal
// permesso precedente: al salvataggio nasce un nuovo permesso attivo e
// il precedente viene archiviato nello storico.
function openPermitForm(vehicleId, permit = null, mode = "new") {
  const vehicle = vehicleById(vehicleId);
  const isRenew = mode === "renew";
  const isEdit = mode === "edit";
  const src = permit || {};
  const today = todayZurichISO();
  const numVal = (v) => (v === null || v === undefined ? "" : fmtNum(v));

  const titles = {
    new: "Nuovo permesso",
    edit: "Modifica permesso",
    renew: "Rinnova permesso",
  };
  const subs = {
    new: `Permesso speciale eccezionale per ${vehicle ? (vehicle.name || vehicleTypeLabel(vehicle.type)) : "questo veicolo"}.`,
    edit: "Correggi i dati del permesso.",
    renew: "Controlla i dati, inserisci la nuova scadenza (e il nuovo file se ce l'hai): " +
           "il permesso precedente finisce nello storico archiviato.",
  };

  openModal(`
    <h3>${titles[mode]}</h3>
    <p class="modal-sub">${esc(subs[mode])}</p>
    <form id="permit-form" data-mode="${mode}" data-vehicle-id="${esc(vehicleId)}"
          data-permit-id="${permit ? esc(permit.id) : ""}">
      <div class="form-grid">
        <div class="field">
          <label for="permit-name">Nome / tipo permesso *</label>
          <input class="input" id="permit-name" type="text" required
                 value="${esc(src.name || "")}" placeholder="Es. Permesso eccezionale cantonale" />
        </div>
        <div class="field">
          <label for="permit-issuer">Ente / cantone</label>
          <input class="input" id="permit-issuer" type="text"
                 value="${esc(src.issuer || "")}" placeholder="Es. Cantone Ticino" />
        </div>
        <div class="field">
          <label for="permit-number">Numero permesso</label>
          <input class="input" id="permit-number" type="text" value="${esc(src.permit_number || "")}" />
        </div>
        <div class="field">
          <label for="permit-issue">Data rilascio</label>
          <input class="input" id="permit-issue" type="date"
                 value="${esc(isRenew ? today : (src.issue_date || ""))}" />
        </div>
        <div class="field">
          <label for="permit-expiry">Data scadenza *</label>
          <input class="input" id="permit-expiry" type="date" required
                 value="${esc(isRenew ? "" : (src.expiry_date || ""))}" />
          ${isRenew && src.expiry_date ? `<div class="hint">Scadenza precedente: ${fmtDate(src.expiry_date)}</div>` : ""}
        </div>
      </div>

      <fieldset class="field">
        <legend>Deroghe autorizzate (lascia vuoto se non si applica)</legend>
        <div class="form-grid-3 keep-3">
          <div class="field">
            <label for="permit-length">Lunghezza (m)</label>
            <input class="input" id="permit-length" type="text" inputmode="decimal"
                   value="${esc(numVal(src.length_m))}" placeholder="Es. 25,5" />
          </div>
          <div class="field">
            <label for="permit-width">Larghezza (m)</label>
            <input class="input" id="permit-width" type="text" inputmode="decimal"
                   value="${esc(numVal(src.width_m))}" placeholder="Es. 3,0" />
          </div>
          <div class="field">
            <label for="permit-height">Altezza (m)</label>
            <input class="input" id="permit-height" type="text" inputmode="decimal"
                   value="${esc(numVal(src.height_m))}" placeholder="Es. 4,2" />
          </div>
        </div>
        <div class="form-grid">
          <div class="field">
            <label for="permit-weight">Peso totale (t)</label>
            <input class="input" id="permit-weight" type="text" inputmode="decimal"
                   value="${esc(numVal(src.weight_t))}" placeholder="Es. 60" />
          </div>
          <div class="field">
            <label for="permit-axle">Carico assi (t)</label>
            <input class="input" id="permit-axle" type="text" inputmode="decimal"
                   value="${esc(numVal(src.axle_load_t))}" placeholder="Es. 12" />
          </div>
        </div>
        <div class="field">
          <label for="permit-other">Altre deroghe</label>
          <input class="input" id="permit-other" type="text"
                 value="${esc(src.other_derogations || "")}"
                 placeholder="Es. transito notturno, scorta obbligatoria…" />
        </div>
      </fieldset>

      <div class="field">
        <label for="permit-file">File del permesso (PDF o foto)</label>
        <input class="input" id="permit-file" type="file" accept=".pdf,image/*" />
        <div class="hint">${isEdit && src.file_path
          ? `File attuale: ${esc(src.file_name || "allegato")}. Caricane uno nuovo solo per sostituirlo.`
          : isRenew
            ? "Carica il file del nuovo permesso (facoltativo). Il file precedente resta nello storico."
            : "Facoltativo, massimo 20 MB. Il file resta privato: si apre solo da questo portale."}</div>
      </div>

      <div class="field">
        <label for="permit-notes">Note</label>
        <textarea class="input" id="permit-notes" placeholder="Note libere…">${esc(src.notes || "")}</textarea>
      </div>

      <div class="btn-row">
        <button class="btn btn-primary" type="submit" id="permit-submit">
          ${isRenew ? "Conferma rinnovo" : isEdit ? "Salva modifiche" : "Aggiungi permesso"}
        </button>
        <button class="btn btn-ghost" type="button" data-action="close-modal">Annulla</button>
      </div>
    </form>`, true, { onlyIfDirty: true, message: "Hai modificato i dati del permesso e non li hai salvati: chiudendo andranno persi." });
}

// Legge un campo numerico con virgola decimale: "" -> null, errore -> NaN.
function readNumberField(id) {
  const raw = document.getElementById(id).value.trim().replace(/\s/g, "").replace(",", ".");
  if (!raw) return null;
  const n = Number(raw);
  return Number.isFinite(n) && n >= 0 ? n : NaN;
}

async function savePermitForm(form) {
  const sb = state.supabase;
  const mode = form.dataset.mode;
  const vehicleId = form.dataset.vehicleId;
  const permitId = form.dataset.permitId || null;

  const name = document.getElementById("permit-name").value.trim();
  const expiry = document.getElementById("permit-expiry").value;
  const issue = document.getElementById("permit-issue").value || null;
  if (!name) { toast("Dai un nome al permesso.", "error"); return; }
  if (!parseCivilDate(expiry)) { toast("Inserisci la data di scadenza del permesso.", "error"); return; }
  if (issue && issue > expiry) { toast("La data di rilascio è dopo la scadenza: controlla le date.", "error"); return; }

  const numbers = {
    length_m: readNumberField("permit-length"),
    width_m: readNumberField("permit-width"),
    height_m: readNumberField("permit-height"),
    weight_t: readNumberField("permit-weight"),
    axle_load_t: readNumberField("permit-axle"),
  };
  if (Object.values(numbers).some((n) => Number.isNaN(n))) {
    toast("Controlla le deroghe numeriche: usa numeri come 25,5 (virgola per i decimali).", "error");
    return;
  }

  const file = document.getElementById("permit-file").files[0] || null;
  if (file) {
    const isPdf = file.type === "application/pdf" || /\.pdf$/i.test(file.name);
    if (!isPdf && !file.type.startsWith("image/")) {
      toast("Il file del permesso deve essere un PDF o una foto.", "error"); return;
    }
    if (file.size > 20 * 1024 * 1024) { toast("File troppo grande: massimo 20 MB.", "error"); return; }
  }

  const payload = {
    vehicle_id: vehicleId,
    name,
    issuer: document.getElementById("permit-issuer").value.trim() || null,
    permit_number: document.getElementById("permit-number").value.trim() || null,
    issue_date: issue,
    expiry_date: expiry,
    ...numbers,
    other_derogations: document.getElementById("permit-other").value.trim() || null,
    notes: document.getElementById("permit-notes").value.trim() || null,
  };

  const submitBtn = document.getElementById("permit-submit");
  const originalLabel = submitBtn.textContent;
  submitBtn.disabled = true;
  submitBtn.textContent = "Salvataggio…";

  let uploadedPath = null;
  try {
    if (file) {
      uploadedPath = `vehicles/${vehicleId}/permits/${Date.now()}-${sanitizeFileName(file.name)}`;
      await uploadToBucket(uploadedPath, file);
      payload.file_path = uploadedPath;
      payload.file_name = file.name;
    }

    if (mode === "edit") {
      const previous = state.permits.find((p) => p.id === permitId);
      const { error } = await sb.from("permits").update(payload).eq("id", permitId);
      if (error) throw error;
      if (uploadedPath && previous?.file_path && previous.file_path !== uploadedPath) {
        await removeFromBucket(previous.file_path).catch(() => {});
      }
      toast("Permesso aggiornato.", "success");
    } else {
      // Nuovo permesso (anche rinnovo): prima si crea il nuovo attivo,
      // poi — solo nel rinnovo — si archivia il precedente.
      const { error } = await sb.from("permits")
        .insert({ ...payload, status: "active", created_by: state.profile.id });
      if (error) throw error;
      if (mode === "renew" && permitId) {
        const { error: archiveError } = await sb.from("permits")
          .update({ status: "archived", archived_at: new Date().toISOString() })
          .eq("id", permitId);
        if (archiveError) {
          toast("Nuovo permesso creato, ma non sono riuscito ad archiviare il precedente: " +
                friendlyError(archiveError), "error");
        } else {
          toast("Permesso rinnovato: il precedente è nello storico.", "success");
        }
      } else {
        toast("Permesso aggiunto.", "success");
      }
    }
    closeModal();
    await refresh();
  } catch (error) {
    if (uploadedPath) await removeFromBucket(uploadedPath).catch(() => {});
    toast(friendlyError(error), "error");
    submitBtn.disabled = false;
    submitBtn.textContent = originalLabel;
  }
}


/* ---------------- Lettura automatica permesso (OCR gratis) ----------------
   Librerie gratuite caricate solo quando servono (lazy):
   - pdf.js: estrae il testo dai PDF con testo, renderizza le scansioni
   - Tesseract.js: OCR italiano/tedesco/francese nel browser
   Il documento non lascia mai il dispositivo: viene salvato solo
   nell'archivio privato del portale quando l'admin conferma. */

const OCR_PDFJS_URL = "https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.min.js";
const OCR_PDFJS_WORKER = "https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js";
const OCR_TESSERACT_URL = "https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js";

const ocrScriptCache = {};
function loadScriptOnce(url) {
  if (!ocrScriptCache[url]) {
    ocrScriptCache[url] = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = url;
      script.onload = () => resolve();
      script.onerror = () => {
        delete ocrScriptCache[url];
        reject(new Error("Non riesco a scaricare lo strumento di lettura (controlla la connessione)."));
      };
      document.head.appendChild(script);
    });
  }
  return ocrScriptCache[url];
}

// OCR di un canvas/immagine con progresso 0..1.
async function ocrImage(source, onProgress) {
  await loadScriptOnce(OCR_TESSERACT_URL);
  const worker = await window.Tesseract.createWorker(["ita", "deu", "fra"], 1, {
    logger: (m) => {
      if (m.status === "recognizing text" && onProgress) onProgress(m.progress || 0);
    },
  });
  try {
    const { data } = await worker.recognize(source);
    return data.text || "";
  } finally {
    await worker.terminate().catch(() => {});
  }
}

// Legge il testo da PDF (testo o scansione) o foto. onProgress(frazione, messaggio)
async function readPermitFileText(file, onProgress) {
  const isPdf = file.type === "application/pdf" || /\.pdf$/i.test(file.name);
  if (!isPdf) {
    onProgress(0.05, "Leggo la foto… (la prima volta scarica lo strumento, ci vuole un po')");
    const bitmap = await createImageBitmap(file).catch(() => null);
    let source = file;
    if (bitmap) {
      const scale = Math.min(1, 2400 / Math.max(bitmap.width, bitmap.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(bitmap.width * scale);
      canvas.height = Math.round(bitmap.height * scale);
      canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      source = canvas;
    }
    return ocrImage(source, (p) => onProgress(0.1 + p * 0.85, "Leggo il testo della foto…"));
  }

  onProgress(0.05, "Apro il PDF…");
  await loadScriptOnce(OCR_PDFJS_URL);
  const pdfjs = window.pdfjsLib;
  pdfjs.GlobalWorkerOptions.workerSrc = OCR_PDFJS_WORKER;
  const buffer = await file.arrayBuffer();
  const pdf = await pdfjs.getDocument({ data: buffer }).promise;
  const pageCount = Math.min(pdf.numPages, 3);

  // 1) PDF con testo vero: estrazione immediata, niente OCR.
  let text = "";
  for (let i = 1; i <= pageCount; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    let lastY = null;
    for (const item of content.items) {
      const y = item.transform ? Math.round(item.transform[5]) : null;
      if (lastY !== null && y !== null && Math.abs(y - lastY) > 2) text += "\n";
      text += item.str + " ";
      lastY = y;
    }
    text += "\n";
    onProgress(0.05 + (i / pageCount) * 0.2, `Leggo il testo del PDF (pagina ${i} di ${pageCount})…`);
  }
  if (text.replace(/\s/g, "").length > 200) return text;

  // 2) Scansione senza testo: renderizza e fai OCR pagina per pagina.
  let ocrText = "";
  for (let i = 1; i <= pageCount; i++) {
    const page = await pdf.getPage(i);
    const viewport = page.getViewport({ scale: 2.2 });
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(viewport.width);
    canvas.height = Math.round(viewport.height);
    await page.render({ canvasContext: canvas.getContext("2d"), viewport }).promise;
    const base = 0.25 + ((i - 1) / pageCount) * 0.7;
    const pageText = await ocrImage(canvas, (p) =>
      onProgress(base + (p * 0.7) / pageCount,
        `È una scansione: leggo la pagina ${i} di ${pageCount}… (può volerci un minuto)`));
    ocrText += pageText + "\n";
    // I dati stanno quasi sempre in pagina 1: se li abbiamo, basta così.
    const probe = parsePermitText(ocrText);
    if (probe.fields.expiryDate && probe.fields.plate) break;
  }
  return ocrText;
}

// Stato temporaneo della scansione in corso (file + risultato parser).
let pendingScan = null;

function openScanForm(presetVehicleId = null) {
  pendingScan = { file: null, presetVehicleId };
  openModal(`
    <h3>📄 Carica permesso e leggi dati</h3>
    <p class="modal-sub">Carica il PDF o la foto del permesso: il portale legge i dati
      <strong>gratis, sul tuo dispositivo</strong> (nessun servizio esterno) e compila il modulo.
      Poi controlli tu e salvi: niente viene salvato senza la tua conferma.</p>
    <div class="field">
      <label for="scan-file">File del permesso (PDF o foto, massimo 20 MB)</label>
      <input class="input" id="scan-file" type="file" accept=".pdf,image/*" />
      <div class="hint">Consiglio: scansione dritta e leggibile. La prima lettura scarica lo
        strumento gratuito e può richiedere un minuto; le successive sono più veloci.</div>
    </div>
    <div id="scan-progress" hidden>
      <div class="ocr-progress-track"><div class="ocr-progress-bar" id="scan-progress-bar"></div></div>
      <p class="hint" id="scan-progress-label">Lettura in corso…</p>
    </div>
    <div id="scan-error"></div>
    <div class="btn-row">
      <button class="btn btn-ghost" type="button" data-action="close-modal">Annulla</button>
    </div>`, true);
}

async function handleScanFile(file) {
  if (!file) return;
  if (file.size > 20 * 1024 * 1024) {
    toast("File troppo grande: massimo 20 MB.", "error");
    return;
  }
  const isPdf = file.type === "application/pdf" || /\.pdf$/i.test(file.name);
  if (!isPdf && !file.type.startsWith("image/")) {
    toast("Il file deve essere un PDF o una foto.", "error");
    return;
  }
  scanBusy = true;
  const progressWrap = document.getElementById("scan-progress");
  const bar = document.getElementById("scan-progress-bar");
  const label = document.getElementById("scan-progress-label");
  const errorBox = document.getElementById("scan-error");
  if (progressWrap) progressWrap.hidden = false;
  if (errorBox) errorBox.innerHTML = "";
  const onProgress = (fraction, message) => {
    if (bar) bar.style.width = `${Math.round(Math.min(1, Math.max(0, fraction)) * 100)}%`;
    if (label && message) label.textContent = message;
  };
  try {
    const text = await readPermitFileText(file, onProgress);
    scanBusy = false;
    const result = parsePermitText(text);
    pendingScan = { ...pendingScan, file, result };
    openScanConfirmForm();
  } catch (error) {
    scanBusy = false;
    // Lettura fallita: si prosegue a mano, con il file già allegato.
    pendingScan = { ...pendingScan, file, result: parsePermitText("") };
    if (errorBox) {
      errorBox.innerHTML = `<div class="form-warn">Non sono riuscito a leggere il documento
        (${esc(friendlyError(error))}). Nessun problema: compila i campi a mano,
        il file resta allegato.</div>
        <div class="btn-row"><button class="btn btn-primary" type="button"
          data-action="scan-manual">Continua a mano</button></div>`;
    }
    if (progressWrap) progressWrap.hidden = true;
  }
}

function normalizePlate(plate) {
  return String(plate || "").toUpperCase().replace(/^CH\s*/, "").replace(/[\s-]/g, "");
}

function scanFieldFound(result, label) {
  return result.found.includes(label)
    ? ` <span class="ocr-found-badge">✓ letto</span>` : "";
}

// Modulo di conferma: veicolo (esistente o nuovo) + permesso precompilato.
function openScanConfirmForm() {
  const { file, result, presetVehicleId } = pendingScan;
  const f = result.fields;
  const matched = f.plate
    ? state.vehicles.find((v) => !v.is_archived && normalizePlate(v.plate) === normalizePlate(f.plate))
    : null;
  const preset = presetVehicleId ? vehicleById(presetVehicleId) : null;
  const chosenVehicle = preset || matched;
  const numVal = (v) => (v === null || v === undefined ? "" : fmtNum(v));
  const typeOptions = [
    ...vehicleTypes().map((t) => `<option value="${t.value}" ${f.vehicleType === t.value ? "selected" : ""}>${t.label}</option>`),
    `<option value="altro">Altro (scrivi tu)</option>`,
  ].join("");
  const existingOptions = state.vehicles
    .filter((v) => !v.is_archived)
    .map((v) => `<option value="${esc(v.id)}" ${chosenVehicle && chosenVehicle.id === v.id ? "selected" : ""}>
      ${esc(v.name || vehicleTypeLabel(v.type))}${v.plate ? ` — ${esc(v.plate)}` : ""}</option>`)
    .join("");

  openModal(`
    <h3>Controlla i dati letti</h3>
    <p class="modal-sub">File: <strong>${esc(file.name)}</strong> ·
      ${result.found.length
        ? `Ho trovato: ${esc(result.found.join(", "))}.`
        : "Non ho trovato dati sicuri: compila a mano."}
      <strong>Controlla soprattutto la scadenza</strong> prima di salvare.</p>
    ${matched && !preset ? `<div class="form-ok">🚛 La targa <strong>${esc(f.plate)}</strong>
      corrisponde al veicolo già registrato <strong>${esc(matched.name || "")}</strong>:
      il permesso verrà agganciato a quello (puoi cambiarlo qui sotto).</div>` : ""}
    <form id="scan-confirm-form">
      <fieldset class="field">
        <legend>Veicolo</legend>
        <div class="field">
          <label for="scan-vehicle-choice">Aggancia a</label>
          <select class="input" id="scan-vehicle-choice">
            <option value="new" ${chosenVehicle ? "" : "selected"}>➕ Nuovo veicolo (dati qui sotto)</option>
            ${existingOptions}
          </select>
        </div>
        <div id="scan-new-vehicle" ${chosenVehicle ? "hidden" : ""}>
          <div class="form-grid">
            <div class="field">
              <label for="scan-vehicle-type">Tipo veicolo *${scanFieldFound(result, "Tipo veicolo")}</label>
              <select class="input" id="scan-vehicle-type">${typeOptions}</select>
            </div>
            <div class="field">
              <label for="scan-vehicle-name">Nome *</label>
              <input class="input" id="scan-vehicle-name" type="text"
                     value="${esc(f.vehicleName || "")}" placeholder="Es. Semirimorchio Rigaudo" />
            </div>
            <div class="field">
              <label for="scan-vehicle-brand">Marca${scanFieldFound(result, "Marca")}</label>
              <input class="input" id="scan-vehicle-brand" type="text" value="${esc(f.brand || "")}" />
            </div>
            <div class="field">
              <label for="scan-vehicle-model">Modello${scanFieldFound(result, "Modello")}</label>
              <input class="input" id="scan-vehicle-model" type="text" value="${esc(f.model || "")}" />
            </div>
            <div class="field">
              <label for="scan-vehicle-plate">Targa${scanFieldFound(result, "Targa")}</label>
              <input class="input" id="scan-vehicle-plate" type="text" value="${esc(f.plate || "")}" placeholder="Es. TI 123456" />
            </div>
            <div class="field">
              <label for="scan-vehicle-fleet">Numero di flotta</label>
              <input class="input" id="scan-vehicle-fleet" type="text" placeholder="Es. 12" />
            </div>
          </div>
        </div>
      </fieldset>

      <fieldset class="field">
        <legend>Permesso</legend>
        <div class="form-grid">
          <div class="field">
            <label for="scan-permit-name">Nome / tipo permesso *${scanFieldFound(result, "Nome permesso")}</label>
            <input class="input" id="scan-permit-name" type="text" required
                   value="${esc(f.permitName || "Permesso speciale")}" />
          </div>
          <div class="field">
            <label for="scan-permit-issuer">Ente / cantone${scanFieldFound(result, "Ente")}</label>
            <input class="input" id="scan-permit-issuer" type="text" value="${esc(f.issuer || "")}" />
          </div>
          <div class="field">
            <label for="scan-permit-number">Numero permesso${scanFieldFound(result, "Numero permesso")}</label>
            <input class="input" id="scan-permit-number" type="text" value="${esc(f.permitNumber || "")}" />
          </div>
          <div class="field">
            <label for="scan-permit-issue">Data rilascio${scanFieldFound(result, "Data rilascio")}</label>
            <input class="input" id="scan-permit-issue" type="date" value="${esc(f.issueDate || "")}" />
          </div>
          <div class="field">
            <label for="scan-permit-expiry">Data scadenza *${scanFieldFound(result, "Scadenza")}</label>
            <input class="input ocr-expiry" id="scan-permit-expiry" type="date" required
                   value="${esc(f.expiryDate || "")}" />
            <div class="hint">⚠️ Verificala sul documento: è la data che fa partire gli avvisi.</div>
          </div>
        </div>
        <div class="form-grid-3 keep-3">
          <div class="field">
            <label for="scan-permit-length">Lunghezza (m)${scanFieldFound(result, "Lunghezza")}</label>
            <input class="input" id="scan-permit-length" type="text" inputmode="decimal" value="${esc(numVal(f.length_m))}" />
          </div>
          <div class="field">
            <label for="scan-permit-width">Larghezza (m)${scanFieldFound(result, "Larghezza")}</label>
            <input class="input" id="scan-permit-width" type="text" inputmode="decimal" value="${esc(numVal(f.width_m))}" />
          </div>
          <div class="field">
            <label for="scan-permit-height">Altezza (m)${scanFieldFound(result, "Altezza")}</label>
            <input class="input" id="scan-permit-height" type="text" inputmode="decimal" value="${esc(numVal(f.height_m))}" />
          </div>
        </div>
        <div class="form-grid">
          <div class="field">
            <label for="scan-permit-weight">Peso totale (t)${scanFieldFound(result, "Peso")}</label>
            <input class="input" id="scan-permit-weight" type="text" inputmode="decimal" value="${esc(numVal(f.weight_t))}" />
          </div>
          <div class="field">
            <label for="scan-permit-axle">Carico assi (t)${scanFieldFound(result, "Carico asse")}</label>
            <input class="input" id="scan-permit-axle" type="text" inputmode="decimal" value="${esc(numVal(f.axle_load_t))}" />
          </div>
        </div>
        <div class="field">
          <label for="scan-permit-other">Altre deroghe${scanFieldFound(result, "Altre deroghe")}</label>
          <input class="input" id="scan-permit-other" type="text" value="${esc(f.otherDerogations || "")}" />
        </div>
      </fieldset>

      <details class="ocr-raw">
        <summary>Testo letto dal documento (per controllo)</summary>
        <pre>${esc(result.text.slice(0, 6000) || "(nessun testo letto)")}</pre>
      </details>

      <label class="checkline" for="scan-confirm-expiry">
        <input type="checkbox" id="scan-confirm-expiry" />
        Ho controllato la data di scadenza sul documento
      </label>

      <div class="btn-row">
        <button class="btn btn-primary" type="submit" id="scan-submit">Salva veicolo e permesso</button>
        <button class="btn btn-ghost" type="button" data-action="close-modal">Annulla</button>
      </div>
    </form>`, true, { message: "I dati letti dal permesso non sono ancora salvati: chiudendo andranno persi e dovrai ricaricare il file.", onDiscard: () => { pendingScan = null; } });
}

async function saveScanConfirmForm() {
  const sb = state.supabase;
  const { file } = pendingScan || {};
  if (!file) { toast("File non trovato: ricarica il permesso.", "error"); return; }
  if (!document.getElementById("scan-confirm-expiry").checked) {
    toast("Spunta «Ho controllato la data di scadenza» prima di salvare.", "error");
    return;
  }
  const expiry = document.getElementById("scan-permit-expiry").value;
  const issue = document.getElementById("scan-permit-issue").value || null;
  const name = document.getElementById("scan-permit-name").value.trim();
  if (!name) { toast("Dai un nome al permesso.", "error"); return; }
  if (!parseCivilDate(expiry)) { toast("Inserisci la data di scadenza del permesso.", "error"); return; }
  if (issue && issue > expiry) { toast("La data di rilascio è dopo la scadenza: controlla le date.", "error"); return; }
  const numbers = {
    length_m: readNumberField("scan-permit-length"),
    width_m: readNumberField("scan-permit-width"),
    height_m: readNumberField("scan-permit-height"),
    weight_t: readNumberField("scan-permit-weight"),
    axle_load_t: readNumberField("scan-permit-axle"),
  };
  if (Object.values(numbers).some((n) => Number.isNaN(n))) {
    toast("Controlla le deroghe numeriche: usa numeri come 25,5 (virgola per i decimali).", "error");
    return;
  }

  const choice = document.getElementById("scan-vehicle-choice").value;
  const submitBtn = document.getElementById("scan-submit");
  submitBtn.disabled = true;
  submitBtn.textContent = "Salvataggio…";
  let uploadedPath = null;
  let createdVehicleId = null;
  try {
    let vehicleId = choice !== "new" ? choice : null;
    if (!vehicleId) {
      const type = document.getElementById("scan-vehicle-type").value;
      const vehicleName = document.getElementById("scan-vehicle-name").value.trim();
      if (!vehicleName) { toast("Dai un nome al veicolo.", "error"); submitBtn.disabled = false; submitBtn.textContent = "Salva veicolo e permesso"; return; }
      const { data, error } = await sb.from("vehicles").insert({
        type: type === "altro" ? "altro" : type,
        name: vehicleName,
        brand: document.getElementById("scan-vehicle-brand").value.trim() || null,
        model: document.getElementById("scan-vehicle-model").value.trim() || null,
        plate: document.getElementById("scan-vehicle-plate").value.trim() || null,
        fleet_number: document.getElementById("scan-vehicle-fleet").value.trim() || null,
        icon: defaultIconForType(type),
        created_by: state.profile.id,
      }).select().single();
      if (error) throw error;
      vehicleId = data.id;
      createdVehicleId = data.id;
    }

    uploadedPath = `vehicles/${vehicleId}/permits/${Date.now()}-${sanitizeFileName(file.name)}`;
    await uploadToBucket(uploadedPath, file);
    const { error } = await sb.from("permits").insert({
      vehicle_id: vehicleId,
      name,
      issuer: document.getElementById("scan-permit-issuer").value.trim() || null,
      permit_number: document.getElementById("scan-permit-number").value.trim() || null,
      issue_date: issue,
      expiry_date: expiry,
      ...numbers,
      other_derogations: document.getElementById("scan-permit-other").value.trim() || null,
      file_path: uploadedPath,
      file_name: file.name,
      status: "active",
      created_by: state.profile.id,
    });
    if (error) throw error;

    pendingScan = null;
    closeModal();
    toast(createdVehicleId ? "Veicolo e permesso salvati." : "Permesso salvato sul veicolo.", "success");
    navigateTo("veicolo", vehicleId, { render: false, trustVehicle: true });
    await refresh();
  } catch (error) {
    if (uploadedPath) await removeFromBucket(uploadedPath).catch(() => {});
    toast(friendlyError(error) + (createdVehicleId
      ? " Il veicolo è stato creato: aggiungi il permesso dalla sua scheda." : ""), "error");
    submitBtn.disabled = false;
    submitBtn.textContent = "Salva veicolo e permesso";
  }
}


/* ---------------- Caricamento multiplo permessi (20-30 file) ----------------
   Stessa lettura gratuita del singolo permesso, in sequenza: seleziona
   tanti PDF/foto, il portale li legge uno a uno, mostra un elenco di
   controllo (targa e scadenza correggibili, righe escludibili, doppioni
   segnalati) e salva solo dopo la conferma dell'utente. */

let bulkState = null; // { rows, classifications, cancelRequested, saving, truncated, cancelled }

function bulkDraftKey() {
  const id = state.profile && state.profile.id ? state.profile.id : "utente";
  return `permessi-bulk-draft-${id}`;
}
function saveBulkDraft() {
  try {
    const draft = bulkState ? serializeBulkDraft(bulkState.rows) : null;
    if (draft) localStorage.setItem(bulkDraftKey(), JSON.stringify(draft));
    else localStorage.removeItem(bulkDraftKey());
  } catch { /* bozza non salvabile: il controllo in finestra resta protetto */ }
}
function loadBulkDraft() {
  try {
    const raw = localStorage.getItem(bulkDraftKey());
    if (!raw) return null;
    const draft = JSON.parse(raw);
    const rows = deserializeBulkDraft(draft);
    return rows ? { rows, savedAt: draft.savedAt } : null;
  } catch { return null; }
}
function clearBulkDraft() {
  try { localStorage.removeItem(bulkDraftKey()); } catch { /* niente */ }
}

function openBulkForm() {
  bulkState = null;
  const draft = loadBulkDraft();
  const draftWhen = draft && draft.savedAt
    ? new Date(draft.savedAt).toLocaleString("it-CH", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })
    : "";
  openModal(`
    ${draft ? `<div class="form-warn">📝 <strong>Bozza ritrovata:</strong> ${draft.rows.length}
      permessi già letti${draftWhen ? ` (${esc(draftWhen)})` : ""} e non ancora salvati.
      Puoi riprendere il controllo da dove eri: dovrai solo riselezionare i file originali
      per riagganciarli (i dati letti ci sono già).
      <div class="btn-row">
        <button class="btn btn-primary" type="button" data-action="bulk-resume-draft">Riprendi il controllo (${draft.rows.length})</button>
        <button class="btn btn-ghost" type="button" data-action="bulk-discard-draft">Elimina la bozza</button>
      </div></div>` : ""}
    <h3>📚 Carica tanti permessi insieme</h3>
    <p class="modal-sub">Seleziona <strong>tutti i file in una volta</strong> (PDF o foto,
      massimo <strong>${BULK_MAX_FILES} file</strong>, 20 MB l'uno): il portale li legge uno a uno,
      <strong>gratis sul tuo dispositivo</strong>, poi ti mostra un elenco da controllare.
      Vengono creati i veicoli nuovi e agganciati quelli con targa già registrata.
      <strong>Niente viene salvato senza la tua conferma.</strong></p>
    <div class="bulk-dropzone" id="bulk-dropzone" tabindex="0" role="button"
         aria-label="Scegli i file dei permessi">
      <div class="bulk-dropzone-icon" aria-hidden="true">📚</div>
      <div><strong>Trascina qui i file</strong> oppure</div>
      <button class="btn btn-green" type="button" data-action="bulk-pick">Scegli i file…</button>
      <div class="hint">Nella finestra di scelta puoi selezionarne tanti insieme
        (tieni premuto Ctrl, o Shift per un intervallo).</div>
    </div>
    <input id="bulk-files" type="file" accept=".pdf,image/*" multiple hidden />
    <div class="form-warn">⏱️ Tempi di lettura: i PDF con testo si leggono in pochi secondi;
      le scansioni/foto possono richiedere circa mezzo minuto l'una (la prima anche di più,
      perché scarica lo strumento gratuito). Con 30 scansioni lascia la finestra aperta
      e fai altro: puoi annullare quando vuoi e tenere quelli già letti.</div>
    <div class="btn-row">
      <button class="btn btn-ghost" type="button" data-action="close-modal">Annulla</button>
    </div>`, true);

  const zone = document.getElementById("bulk-dropzone");
  const input = document.getElementById("bulk-files");
  if (!zone || !input) return;
  zone.addEventListener("click", (event) => {
    if (!event.target.closest("[data-action='bulk-pick']")) input.click();
  });
  zone.addEventListener("keydown", (event) => {
    if (event.key === "Enter" || event.key === " ") { event.preventDefault(); input.click(); }
  });
  ["dragenter", "dragover"].forEach((name) => zone.addEventListener(name, (event) => {
    event.preventDefault();
    zone.classList.add("dragging");
  }));
  ["dragleave", "drop"].forEach((name) => zone.addEventListener(name, (event) => {
    event.preventDefault();
    zone.classList.remove("dragging");
  }));
  zone.addEventListener("drop", (event) => {
    if (canEdit() && event.dataTransfer) handleBulkFiles(event.dataTransfer.files);
  });
}

async function handleBulkFiles(fileList) {
  const all = Array.from(fileList || []);
  if (!all.length) return;
  const truncated = all.length > BULK_MAX_FILES;
  const files = all.slice(0, BULK_MAX_FILES);
  if (truncated) {
    toast(`Hai selezionato ${all.length} file: ne leggo i primi ${BULK_MAX_FILES}. Gli altri li carichi in un secondo giro.`, "error");
  }
  bulkState = { rows: [], classifications: [], cancelRequested: false,
                saving: false, truncated, cancelled: false };
  bulkBusy = true;

  const renderReading = (current, fraction, message) => {
    const overall = Math.round(((current - 1 + Math.min(1, Math.max(0, fraction))) / files.length) * 100);
    const bar = document.getElementById("bulk-progress-bar");
    const label = document.getElementById("bulk-progress-label");
    const sub = document.getElementById("bulk-progress-sub");
    if (bar) bar.style.width = `${overall}%`;
    if (label) label.textContent = `Lettura ${current} di ${files.length}: ${files[current - 1].name}`;
    if (sub && message) sub.textContent = message;
  };

  openModal(`
    <h3>📚 Lettura dei permessi…</h3>
    <p class="modal-sub">Li leggo uno a uno sul tuo dispositivo. Se un file non si legge,
      vado avanti con gli altri: lo correggi dopo nell'elenco di controllo.</p>
    <div class="ocr-progress-track"><div class="ocr-progress-bar" id="bulk-progress-bar"></div></div>
    <p class="bulk-progress-label" id="bulk-progress-label">Preparazione…</p>
    <p class="hint" id="bulk-progress-sub"></p>
    <div class="btn-row">
      <button class="btn btn-ghost" type="button" data-action="bulk-cancel-read" id="bulk-cancel-btn">
        Annulla lettura (tieni quelli già letti)</button>
    </div>`, true);

  for (let i = 0; i < files.length; i++) {
    if (bulkState.cancelRequested) { bulkState.cancelled = true; break; }
    const file = files[i];
    renderReading(i + 1, 0, "");
    const row = {
      file, fileName: file.name, fields: parsePermitText("").fields, found: [],
      readError: "", fileError: "", included: true,
      saved: false, saveError: "", savedVehicleId: null, savedPermitId: null,
      createdVehicle: false, attachKind: "", uploadedPath: null,
    };
    const isPdf = file.type === "application/pdf" || /\.pdf$/i.test(file.name);
    if (file.size > 20 * 1024 * 1024) {
      row.fileError = "File troppo grande (massimo 20 MB): non può essere salvato";
    } else if (!isPdf && !file.type.startsWith("image/")) {
      row.fileError = "Tipo di file non accettato (serve PDF o foto): non può essere salvato";
    } else {
      try {
        const text = await readPermitFileText(file,
          (fraction, message) => renderReading(i + 1, fraction, message));
        const result = parsePermitText(text);
        row.fields = result.fields;
        row.found = result.found;
      } catch (error) {
        row.readError = friendlyError(error);
      }
    }
    if (!row.fields.vehicleName) row.fields.vehicleName = bulkRowVehicleName(row);
    bulkState.rows.push(row);
    saveBulkDraft();
    renderReading(i + 1, 1, "");
  }

  bulkBusy = false;
  if (!bulkState.rows.length) {
    toast("Lettura annullata: nessun file letto.", "error");
    openBulkForm();
    return;
  }
  // Pre-selezione: incluse solo le righe valide (niente doppioni/errori).
  bulkState.classifications = classifyBulkRows(
    bulkState.rows, state.vehicles, state.permits);
  bulkState.rows.forEach((row, i) => {
    row.included = bulkState.classifications[i].valid;
  });
  openBulkReview();
}

function bulkDerogationsSummary(f) {
  const bits = [];
  const add = (label, value, unit) => {
    if (value !== null && value !== undefined && value !== "") {
      bits.push(`${label} ${fmtNum(value)} ${unit}`);
    }
  };
  add("Lunghezza", f.length_m, "m");
  add("Larghezza", f.width_m, "m");
  add("Altezza", f.height_m, "m");
  add("Peso", f.weight_t, "t");
  add("Carico assi", f.axle_load_t, "t");
  if (f.otherDerogations) bits.push(f.otherDerogations);
  return bits.join(" · ");
}

function bulkRowHTML(row, index, classification) {
  const f = row.fields;
  const typeOptions = [
    `<option value="" ${!f.vehicleType ? "selected" : ""}>Tipo non letto</option>`,
    ...vehicleTypes().map((t) =>
      `<option value="${t.value}" ${f.vehicleType === t.value ? "selected" : ""}>${t.label}</option>`),
    `<option value="altro" ${f.vehicleType === "altro" ? "selected" : ""}>Altro</option>`,
  ].join("");
  const metaBits = [];
  if (f.issuer) metaBits.push(`Ente: ${f.issuer}`);
  if (f.issueDate) metaBits.push(`Rilasciato il ${fmtDate(f.issueDate)}`);
  const derogations = bulkDerogationsSummary(f);
  if (derogations) metaBits.push(`Deroghe: ${derogations}`);
  if (row.found && row.found.length) metaBits.push(`Letto: ${row.found.join(", ")}`);
  const disabled = row.saved ? "disabled" : "";

  return `
    <article class="bulk-row code-${esc(classification.code)} ${row.saved ? "is-saved" : ""}" id="bulk-row-${index}">
      <div class="bulk-row-head">
        <label class="checkline bulk-include">
          <input type="checkbox" data-bulk-include="${index}"
                 ${row.included ? "checked" : ""} ${disabled} />
          <span class="bulk-file-name" title="${esc(row.fileName)}">${esc(row.fileName)}</span>
        </label>
        <span class="bulk-status" id="bulk-status-${index}">${esc(classification.label)}</span>
      </div>
      <div class="bulk-fields">
        <div class="field">
          <label for="bulk-name-${index}">Nome veicolo</label>
          <input class="input" id="bulk-name-${index}" type="text" ${disabled}
                 data-bulk-field="vehicleName" data-bulk-index="${index}"
                 value="${esc(f.vehicleName || "")}" />
        </div>
        <div class="field">
          <label for="bulk-plate-${index}">Targa</label>
          <input class="input" id="bulk-plate-${index}" type="text" ${disabled}
                 data-bulk-field="plate" data-bulk-index="${index}"
                 value="${esc(f.plate || "")}" placeholder="Es. TI 123456" />
        </div>
        <div class="field">
          <label for="bulk-type-${index}">Tipo</label>
          <select class="input" id="bulk-type-${index}" ${disabled}
                  data-bulk-field="vehicleType" data-bulk-index="${index}">${typeOptions}</select>
        </div>
        <div class="field">
          <label for="bulk-expiry-${index}">Scadenza *</label>
          <input class="input ocr-expiry" id="bulk-expiry-${index}" type="date" ${disabled}
                 data-bulk-field="expiryDate" data-bulk-index="${index}"
                 value="${esc(f.expiryDate || "")}" />
        </div>
        <div class="field">
          <label for="bulk-number-${index}">N. permesso</label>
          <input class="input" id="bulk-number-${index}" type="text" ${disabled}
                 data-bulk-field="permitNumber" data-bulk-index="${index}"
                 value="${esc(f.permitNumber || "")}" />
        </div>
      </div>
      ${metaBits.length ? `<p class="bulk-meta">${esc(metaBits.join(" · "))}</p>` : ""}
      ${row.fileMissing && !row.saved ? `<div class="field">
        <label for="bulk-reattach-${index}">📎 Riseleziona il file originale «${esc(row.fileName)}»</label>
        <input class="input" id="bulk-reattach-${index}" type="file" accept=".pdf,image/*"
               data-bulk-reattach="${index}" />
      </div>` : ""}
      <div class="bulk-reasons" id="bulk-reasons-${index}"></div>
      <div class="bulk-outcome" id="bulk-outcome-${index}"></div>
    </article>`;
}

function openBulkReview() {
  if (!bulkState || !bulkState.rows.length) { openBulkForm(); return; }
  bulkState.classifications = classifyBulkRows(
    bulkState.rows, state.vehicles, state.permits);
  const rowsHTML = bulkState.rows
    .map((row, i) => bulkRowHTML(row, i, bulkState.classifications[i])).join("");

  openModal(`
    <h3>📚 Controlla i permessi letti (${bulkState.rows.length})</h3>
    <p class="modal-sub">Una scheda per file. <strong>Correggi targa e scadenza</strong> dove serve,
      togli la spunta alle righe da saltare. Le righe con ⚠️ non vengono salvate finché
      non le correggi o le escludi. Stessa targa su più file = un solo veicolo con più permessi.</p>
    ${bulkState.truncated ? `<div class="form-warn">Hai selezionato più di ${BULK_MAX_FILES} file:
      qui ci sono i primi ${BULK_MAX_FILES}. Gli altri li carichi in un secondo giro.</div>` : ""}
    ${bulkState.cancelled ? `<div class="form-warn">Lettura annullata: qui ci sono solo i file già letti.</div>` : ""}
    ${bulkState.rows.some((r) => r.fileMissing && !r.saved) ? `<div class="form-warn">
      📎 <strong>File da riagganciare:</strong> i dati letti sono stati recuperati dalla bozza,
      ma i file originali vanno riselezionati per poter salvare. Selezionali tutti insieme:
      li riaggancio da solo per nome.
      <div class="btn-row">
        <button class="btn btn-primary" type="button" data-action="bulk-reattach-pick">Riseleziona i file originali…</button>
      </div>
      <input id="bulk-reattach-files" type="file" accept=".pdf,image/*" multiple hidden />
    </div>` : ""}
    <div class="bulk-summary" id="bulk-summary"></div>
    <div class="bulk-list">${rowsHTML}</div>
    <div id="bulk-save-progress" hidden>
      <div class="ocr-progress-track"><div class="ocr-progress-bar" id="bulk-save-bar"></div></div>
      <p class="hint" id="bulk-save-label"></p>
    </div>
    <label class="checkline" for="bulk-confirm">
      <input type="checkbox" id="bulk-confirm" />
      Ho controllato le scadenze nell'elenco qui sopra
    </label>
    <div class="btn-row">
      <button class="btn btn-primary" type="button" data-action="bulk-save" id="bulk-save-btn" disabled>
        Crea veicoli/permessi</button>
      <button class="btn btn-ghost" type="button" data-action="close-modal">Annulla tutto</button>
    </div>`, "xwide", {
    message: () => {
      const pending = bulkState ? bulkState.rows.filter((r) => !r.saved).length : 0;
      return pending
        ? `Chiudere senza salvare? I ${pending} permessi letti e non salvati andranno persi (anche la bozza).`
        : "";
    },
    onDiscard: () => { bulkState = null; clearBulkDraft(); },
  });
  refreshBulkMeta();
}

// Aggiorna stati, motivi, riepilogo e pulsante finale senza ridisegnare
// gli input (così non perdi il punto in cui stai scrivendo).
function refreshBulkMeta() {
  if (!bulkState) return;
  saveBulkDraft();
  bulkState.classifications = classifyBulkRows(
    bulkState.rows, state.vehicles, state.permits);
  const summary = bulkSummary(bulkState.rows, bulkState.classifications);

  bulkState.rows.forEach((row, i) => {
    const c = bulkState.classifications[i];
    const article = document.getElementById(`bulk-row-${i}`);
    const status = document.getElementById(`bulk-status-${i}`);
    const reasons = document.getElementById(`bulk-reasons-${i}`);
    const outcome = document.getElementById(`bulk-outcome-${i}`);
    if (article) article.className =
      `bulk-row code-${c.code}${row.saved ? " is-saved" : ""}${row.included ? "" : " is-excluded"}`;
    if (status) status.textContent = row.saved ? "✅ Salvato" : c.label;
    if (reasons) {
      reasons.innerHTML = !row.saved && c.reasons.length
        ? c.reasons.map((r) => `<div>• ${esc(r)}</div>`).join("") : "";
    }
    if (outcome) {
      outcome.innerHTML = row.saved
        ? `<div class="form-ok">${row.attachKind === "existing"
            ? "✅ Permesso agganciato al veicolo già registrato."
            : row.attachKind === "group"
              ? "✅ Permesso aggiunto al veicolo creato in questo caricamento."
              : "✅ Veicolo e permesso creati."}</div>`
        : row.saveError
          ? `<div class="form-error">❌ Non salvato: ${esc(row.saveError)}</div>` : "";
    }
  });

  const summaryBox = document.getElementById("bulk-summary");
  if (summaryBox) {
    const bits = [
      `<strong>${summary.includedValid}</strong> permessi da creare`,
      `<strong>${summary.newVehicles}</strong> veicoli nuovi`,
      `<strong>${summary.attached}</strong> agganciati a veicoli esistenti`,
    ];
    if (summary.duplicates) bits.push(`⚠️ ${summary.duplicates} possibili doppioni`);
    if (summary.invalid) bits.push(`⚠️ ${summary.invalid} da correggere`);
    if (summary.excluded) bits.push(`${summary.excluded} esclusi`);
    if (summary.saved) bits.push(`✅ ${summary.saved} già salvati`);
    summaryBox.innerHTML = bits.join(" · ");
  }

  const confirm = document.getElementById("bulk-confirm");
  const saveBtn = document.getElementById("bulk-save-btn");
  if (saveBtn) {
    saveBtn.disabled = bulkState.saving || !summary.includedValid
      || !(confirm && confirm.checked);
    saveBtn.textContent = summary.includedValid
      ? `Crea ${summary.includedValid} permessi (${summary.newVehicles} veicoli nuovi)`
      : "Niente da creare";
  }
}

async function saveBulkRows(alreadyConfirmed = false) {
  if (!bulkState || bulkState.saving) return;
  const confirm = document.getElementById("bulk-confirm");
  if (!alreadyConfirmed && !(confirm && confirm.checked)) {
    toast("Spunta «Ho controllato le scadenze» prima di salvare.", "error");
    return;
  }
  bulkState.classifications = classifyBulkRows(
    bulkState.rows, state.vehicles, state.permits);
  const targets = bulkState.rows
    .map((row, i) => ({ row, i, c: bulkState.classifications[i] }))
    .filter(({ row, c }) => row.included && c.valid && !row.saved);
  if (!targets.length) { toast("Nessuna riga valida da salvare.", "error"); return; }

  const sb = state.supabase;
  bulkState.saving = true;
  bulkBusy = true;
  const progressWrap = document.getElementById("bulk-save-progress");
  const progressBar = document.getElementById("bulk-save-bar");
  const progressLabel = document.getElementById("bulk-save-label");
  if (progressWrap) progressWrap.hidden = false;
  document.querySelectorAll(".bulk-row input, .bulk-row select, #bulk-confirm, #bulk-save-btn")
    .forEach((el) => { el.disabled = true; });

  // Targa -> veicolo: esistenti + quelli creati in questo giro, così la
  // stessa targa su più file crea un solo veicolo con più permessi.
  const preExistingIds = new Set(state.vehicles.map((v) => v.id));
  const vehicleByPlate = new Map();
  for (const v of state.vehicles) {
    if (!v.is_archived && bulkPlateKey(v.plate)) vehicleByPlate.set(bulkPlateKey(v.plate), v.id);
  }
  for (const row of bulkState.rows) {
    if (row.savedVehicleId && bulkPlateKey(row.fields.plate)) {
      vehicleByPlate.set(bulkPlateKey(row.fields.plate), row.savedVehicleId);
    }
  }

  let done = 0;
  for (const { row, i } of targets) {
    const f = row.fields;
    const outcome = document.getElementById(`bulk-outcome-${i}`);
    if (outcome) outcome.innerHTML = `<div class="hint">Salvataggio in corso…</div>`;
    if (progressBar) progressBar.style.width = `${Math.round((done / targets.length) * 100)}%`;
    if (progressLabel) {
      progressLabel.textContent = `Salvataggio ${done + 1} di ${targets.length}: ${row.fileName}`;
    }
    try {
      let vehicleId = row.savedVehicleId;
      if (!vehicleId) {
        const plateKey = bulkPlateKey(f.plate);
        if (plateKey && vehicleByPlate.has(plateKey)) {
          vehicleId = vehicleByPlate.get(plateKey);
          row.attachKind = preExistingIds.has(vehicleId) ? "existing" : "group";
        } else {
          const type = f.vehicleType || "altro";
          const { data, error } = await sb.from("vehicles").insert({
            type,
            name: bulkRowVehicleName(row),
            brand: f.brand || null,
            model: f.model || null,
            plate: (f.plate || "").trim() || null,
            icon: defaultIconForType(type),
            created_by: state.profile.id,
          }).select().single();
          if (error) throw error;
          vehicleId = data.id;
          row.createdVehicle = true;
          row.attachKind = "new";
          state.vehicles.push(data);
          if (plateKey) vehicleByPlate.set(plateKey, vehicleId);
        }
        row.savedVehicleId = vehicleId;
      }
      if (!row.uploadedPath) {
        const path = `vehicles/${vehicleId}/permits/${Date.now()}-${i}-${sanitizeFileName(row.fileName)}`;
        await uploadToBucket(path, row.file);
        row.uploadedPath = path;
      }
      const { data: permit, error: permitError } = await sb.from("permits").insert({
        vehicle_id: vehicleId,
        name: f.permitName || "Permesso speciale",
        issuer: f.issuer || null,
        permit_number: (f.permitNumber || "").trim() || null,
        issue_date: f.issueDate || null,
        expiry_date: f.expiryDate,
        length_m: f.length_m, width_m: f.width_m, height_m: f.height_m,
        weight_t: f.weight_t, axle_load_t: f.axle_load_t,
        other_derogations: f.otherDerogations || null,
        file_path: row.uploadedPath,
        file_name: row.fileName,
        status: "active",
        created_by: state.profile.id,
      }).select().single();
      if (permitError) throw permitError;
      row.saved = true;
      row.savedPermitId = permit.id;
      row.saveError = "";
      if (!state.permits.some((p) => p.id === permit.id)) state.permits.push(permit);
    } catch (error) {
      // Una riga fallita non blocca le altre; al riprova si riusano
      // veicolo/file già creati, senza duplicare quelli riusciti.
      row.saveError = friendlyError(error)
        + (row.createdVehicle && !row.saved
          ? " (Il veicolo è stato creato: riprovando, il permesso si aggancia a quello.)" : "");
    }
    done += 1;
    if (progressBar) progressBar.style.width = `${Math.round((done / targets.length) * 100)}%`;
  }

  bulkState.saving = false;
  bulkBusy = false;
  saveBulkDraft();
  try { await loadData(); renderApp(); } catch { /* riepilogo comunque */ }
  openBulkSummary();
}

function openBulkSummary() {
  if (!bulkState) return;
  const rows = bulkState.rows;
  const saved = rows.filter((r) => r.saved);
  const errors = rows.filter((r) => !r.saved && r.saveError);
  const skipped = rows.filter((r) => !r.saved && !r.saveError);
  const newVehicles = new Set(
    saved.filter((r) => r.createdVehicle).map((r) => r.savedVehicleId)).size;
  const attached = saved.filter((r) => r.attachKind === "existing").length;
  const grouped = saved.filter((r) => r.attachKind === "group").length;

  const line = (row) => {
    const f = row.fields;
    const what = [bulkRowVehicleName(row), f.plate, f.expiryDate ? `scade ${fmtDate(f.expiryDate)}` : ""]
      .filter(Boolean).join(" · ");
    if (row.saved) return `✅ ${esc(row.fileName)} — ${esc(what)}`;
    if (row.saveError) return `❌ ${esc(row.fileName)} — ${esc(row.saveError)}`;
    return `⏭️ ${esc(row.fileName)} — saltato (escluso o da correggere)`;
  };

  openModal(`
    <h3>📚 Caricamento completato</h3>
    <div class="bulk-summary">
      <strong>${saved.length}</strong> permessi salvati ·
      <strong>${newVehicles}</strong> veicoli nuovi creati ·
      <strong>${attached}</strong> agganciati a veicoli già registrati${grouped
        ? ` · <strong>${grouped}</strong> aggiunti a veicoli creati in questo giro` : ""} ·
      <strong>${skipped.length}</strong> saltati ·
      <strong>${errors.length}</strong> errori
    </div>
    <div class="bulk-result-list">
      ${rows.map((row) => `<div class="bulk-result-line">${line(row)}</div>`).join("")}
    </div>
    <div class="btn-row">
      ${errors.length ? `<button class="btn btn-primary" type="button" data-action="bulk-retry">
        Riprova le righe con errore (${errors.length})</button>
      <button class="btn btn-ghost" type="button" data-action="bulk-review">Torna al controllo</button>` : ""}
      <button class="btn ${errors.length ? "btn-ghost" : "btn-primary"}" type="button"
              data-action="bulk-close-summary">Chiudi e vai ai veicoli</button>
    </div>`, "xwide", {
    message: () => (bulkState && bulkState.rows.some((r) => !r.saved && r.saveError)
      ? "Ci sono permessi non salvati per errore: chiudendo non potrai più riprovare da qui (la bozza con i dati letti resta sul dispositivo e la ritrovi riaprendo «Carica tanti permessi insieme»)."
      : ""),
  });
}


/* ------------------------------ Azioni ------------------------------ */

// Apre il file del permesso con URL firmata valida 60 secondi.
// La finestra si apre subito (click utente) per non essere bloccata
// dal browser, poi viene indirizzata all'URL firmata.
async function openPermitFile(permitId) {
  const permit = state.permits.find((p) => p.id === permitId);
  if (!permit || !permit.file_path) { toast("Nessun file allegato a questo permesso.", "error"); return; }
  const win = window.open("", "_blank");
  if (win) win.opener = null;
  const { data, error } = await state.supabase.storage
    .from(STORAGE_BUCKET).createSignedUrl(permit.file_path, 60);
  if (error || !data) {
    if (win) win.close();
    toast("Non riesco ad aprire il file: " + friendlyError(error), "error");
    return;
  }
  if (win) win.location.href = data.signedUrl;
  else window.location.href = data.signedUrl;
}

async function deletePermit(permitId) {
  const permit = state.permits.find((p) => p.id === permitId);
  if (!permit) return;
  const ok = await confirmModal({
    title: "Eliminare il permesso?",
    message: `«${permit.name || "Permesso"}» (scadenza ${fmtDate(permit.expiry_date)}) verrà eliminato ` +
             `definitivamente${permit.file_path ? ", insieme al suo file" : ""}. ` +
             `Se è stato rinnovato, meglio tenerlo nello storico archiviato.`,
    confirmLabel: "Elimina definitivamente",
    danger: true,
  });
  if (!ok) return;
  try {
    const { error } = await state.supabase.from("permits").delete().eq("id", permitId);
    if (error) throw error;
    if (permit.file_path) {
      await removeFromBucket(permit.file_path).catch(() => {
        toast("Permesso eliminato, ma il file non è stato rimosso dall'archivio.", "error");
      });
    }
    toast("Permesso eliminato.", "success");
    await refresh();
  } catch (error) {
    toast(friendlyError(error), "error");
  }
}


/* ------------------- Schede tecniche: azioni ------------------- */

let docUpload = null; // { vehicleId, rows: [{file, name, done, error}] }

function openDocumentsForm(vehicleId) {
  const vehicle = vehicleById(vehicleId);
  if (!vehicle) return;
  if (state.documentsMissing) {
    toast("Sezione da attivare su Supabase (migrazione-schede-tecniche.sql).", "error");
    return;
  }
  docUpload = { vehicleId, rows: [] };
  openModal(`
    <h3>📐 Aggiungi schede tecniche</h3>
    <p class="modal-sub">Veicolo: <strong>${esc(vehicle.name || vehicleTypeLabel(vehicle.type))}</strong>.
      Seleziona uno o più PDF insieme (anche foto JPG/PNG), massimo 20 MB l'uno.
      Puoi correggere il nome di ogni documento prima di caricarlo.
      Le schede tecniche non hanno scadenza e non mandano email.</p>
    <form id="documents-form">
      <div class="field">
        <label for="documents-files">File da caricare</label>
        <input class="input" id="documents-files" type="file" multiple
               accept="application/pdf,image/jpeg,image/png,image/webp,image/heic,image/heif" />
      </div>
      <div id="documents-list"></div>
      <div id="documents-error"></div>
      <div class="btn-row">
        <button class="btn btn-primary" type="submit" id="documents-submit">Carica schede tecniche</button>
        <button class="btn btn-ghost" type="button" data-action="close-modal">Annulla</button>
      </div>
    </form>`, true, {
    onlyIfDirty: true,
    message: "Hai selezionato delle schede tecniche non ancora caricate: chiudendo andranno perse.",
    onDiscard: () => { docUpload = null; },
  });
  renderDocUploadList();
}

function renderDocUploadList() {
  const box = document.getElementById("documents-list");
  if (!box || !docUpload) return;
  if (!docUpload.rows.length) {
    box.innerHTML = `<p class="hint">Nessun file selezionato: usa il pulsante qui sopra e scegli anche 5-6 PDF in una volta.</p>`;
    return;
  }
  box.innerHTML = docUpload.rows.map((row, i) => `
    <div class="doc-upload-row ${row.done ? "done" : ""} ${row.error ? "error" : ""}">
      <div class="field">
        <label for="doc-name-${i}">Nome documento ${i + 1}</label>
        <input class="input" id="doc-name-${i}" type="text" data-doc-name="${i}"
               value="${esc(row.name)}" ${row.done ? "disabled" : ""} />
        <div class="hint">${esc(row.file.name)} · ${esc(fmtFileSize(row.file.size))}
          ${row.done ? " · ✅ caricata" : ""}${row.error ? ` · ⚠️ ${esc(row.error)}` : ""}</div>
      </div>
      ${row.done ? "" : `<button class="btn btn-ghost btn-sm" type="button"
        data-action="doc-remove-row" data-index="${i}">Togli</button>`}
    </div>`).join("");
}

function handleDocumentsFiles(fileList) {
  if (!docUpload) return;
  const files = Array.from(fileList || []);
  if (!files.length) return;
  const MAX_AT_ONCE = 20;
  const accepted = files.slice(0, MAX_AT_ONCE);
  if (files.length > MAX_AT_ONCE) {
    toast(`Hai selezionato ${files.length} file: ne carico ${MAX_AT_ONCE} per volta, gli altri in un secondo giro.`, "error");
  }
  for (const file of accepted) {
    docUpload.rows.push({
      file,
      name: file.name.replace(/\.[a-zA-Z0-9]{2,5}$/, "").trim() || file.name,
      done: false,
      error: "",
    });
  }
  modalDirty = true;
  renderDocUploadList();
}

function isAllowedDocumentFile(file) {
  if (/^(application\/pdf|image\/(jpeg|png|webp|heic|heif))$/i.test(file.type || "")) return true;
  return /\.(pdf|jpe?g|png|webp|heic|heif)$/i.test(file.name || "");
}

async function saveDocumentsForm() {
  if (!docUpload || documentsBusy) return;
  const pending = docUpload.rows.filter((r) => !r.done);
  if (!pending.length) {
    toast("Seleziona prima almeno un file.", "error");
    return;
  }
  const errorBox = document.getElementById("documents-error");
  if (errorBox) errorBox.innerHTML = "";
  const submit = document.getElementById("documents-submit");
  documentsBusy = true;
  if (submit) { submit.disabled = true; submit.textContent = "Carico…"; }
  let okCount = 0;
  try {
    for (const row of pending) {
      row.error = "";
      if (!isAllowedDocumentFile(row.file)) {
        row.error = "Tipo di file non accettato: usa PDF o una foto (JPG/PNG).";
        continue;
      }
      if (row.file.size > 20 * 1024 * 1024) {
        row.error = "File troppo grande: massimo 20 MB.";
        continue;
      }
      const name = (row.name || "").trim() || row.file.name;
      const path = `vehicles/${docUpload.vehicleId}/documents/${Date.now()}-${Math.random().toString(36).slice(2, 8)}-${sanitizeFileName(row.file.name)}`;
      try {
        await uploadToBucket(path, row.file);
        const { error } = await state.supabase.from("vehicle_documents").insert({
          vehicle_id: docUpload.vehicleId,
          name,
          file_path: path,
          file_name: row.file.name,
          file_size: row.file.size,
          mime_type: row.file.type || null,
        });
        if (error) throw error;
        row.done = true;
        okCount += 1;
      } catch (error) {
        await removeFromBucket(path).catch(() => {});
        row.error = isDocumentsTableMissing(error)
          ? "Sezione non ancora attivata su Supabase (migrazione-schede-tecniche.sql)."
          : friendlyError(error);
      }
      renderDocUploadList();
    }
  } finally {
    documentsBusy = false;
    if (submit) { submit.disabled = false; submit.textContent = "Carica schede tecniche"; }
  }
  const failed = docUpload.rows.filter((r) => !r.done);
  if (!failed.length) {
    docUpload = null;
    closeModal();
    toast(okCount === 1 ? "Scheda tecnica caricata." : `${okCount} schede tecniche caricate.`, "success");
    await refresh();
    return;
  }
  if (errorBox) {
    errorBox.innerHTML = `<div class="form-error" role="alert">
      ${okCount ? `${okCount} caricate. ` : ""}${failed.length} non caricate: controlla gli avvisi qui sopra e riprova, oppure togli quei file.</div>`;
  }
  if (okCount) { try { await refresh(); } catch { /* elenco aggiornato al prossimo giro */ } }
}

// Apre la scheda tecnica con URL firmata valida 60 secondi, come i permessi.
async function openDocumentFile(documentId) {
  const doc = state.documents.find((d) => d.id === documentId);
  if (!doc || !doc.file_path) { toast("Nessun file allegato a questa scheda tecnica.", "error"); return; }
  const win = window.open("", "_blank");
  if (win) win.opener = null;
  const { data, error } = await state.supabase.storage
    .from(STORAGE_BUCKET).createSignedUrl(doc.file_path, 60);
  if (error || !data) {
    if (win) win.close();
    toast("Non riesco ad aprire il file: " + friendlyError(error), "error");
    return;
  }
  if (win) win.location.href = data.signedUrl;
  else window.location.href = data.signedUrl;
}

function openRenameDocument(documentId) {
  const doc = state.documents.find((d) => d.id === documentId);
  if (!doc) return;
  openModal(`
    <h3>✏️ Rinomina scheda tecnica</h3>
    <p class="modal-sub">File: ${esc(doc.file_name || "")}</p>
    <form id="rename-document-form" data-document-id="${esc(doc.id)}">
      <div class="field">
        <label for="rename-document-name">Nome documento *</label>
        <input class="input" id="rename-document-name" type="text" required
               value="${esc(doc.name || "")}" />
      </div>
      <div class="btn-row">
        <button class="btn btn-primary" type="submit">Salva nome</button>
        <button class="btn btn-ghost" type="button" data-action="close-modal">Annulla</button>
      </div>
    </form>`, false, {
    onlyIfDirty: true,
    message: "Hai modificato il nome e non hai salvato: chiudendo la modifica andrà persa.",
  });
}

async function saveRenameDocument(form) {
  const documentId = form.dataset.documentId;
  const name = document.getElementById("rename-document-name").value.trim();
  if (!name) { toast("Scrivi un nome per il documento.", "error"); return; }
  try {
    const { error } = await state.supabase.from("vehicle_documents")
      .update({ name }).eq("id", documentId);
    if (error) throw error;
    closeModal();
    toast("Nome aggiornato.", "success");
    await refresh();
  } catch (error) {
    toast(friendlyError(error), "error");
  }
}

async function deleteDocument(documentId) {
  const doc = state.documents.find((d) => d.id === documentId);
  if (!doc) return;
  const ok = await confirmModal({
    title: "Eliminare la scheda tecnica?",
    message: `«${doc.name || doc.file_name || "Documento"}» verrà eliminata definitivamente, insieme al suo file.`,
    confirmLabel: "Elimina definitivamente",
    danger: true,
  });
  if (!ok) return;
  try {
    const { error } = await state.supabase.from("vehicle_documents").delete().eq("id", documentId);
    if (error) throw error;
    if (doc.file_path) {
      await removeFromBucket(doc.file_path).catch(() => {
        toast("Scheda tecnica eliminata, ma il file non è stato rimosso dall'archivio.", "error");
      });
    }
    toast("Scheda tecnica eliminata.", "success");
    await refresh();
  } catch (error) {
    toast(friendlyError(error), "error");
  }
}

/* ------------------- Libro tecnico: azioni ------------------- */

let bookUpload = null; // { file, extracted: {pages, pageCount, hasText} | null, confirmedNoText }

function openBookForm() {
  if (state.booksMissing) {
    toast("Sezione da attivare su Supabase (migrazione-libro-tecnico.sql).", "error");
    return;
  }
  bookUpload = { file: null, extracted: null, confirmedNoText: false };
  openModal(`
    <h3>📖 Carica libro tecnico</h3>
    <p class="modal-sub">Seleziona il PDF tecnico (massimo <strong>50 MB</strong>).
      Il portale lo legge pagina per pagina <strong>sul tuo dispositivo</strong> e crea
      l'indice per cercare le parole chiave. Se il PDF è più grande di 50 MB va prima
      compresso: il piano gratuito non accetta file più grandi.
      <strong>Lascia la finestra visibile</strong> durante caricamento e indicizzazione:
      per un libro grande può volerci qualche minuto.</p>
    <form id="book-form">
      <div class="field">
        <label for="book-file">File PDF del libro tecnico</label>
        <input class="input" id="book-file" type="file" accept="application/pdf,.pdf" />
        <div class="hint" id="book-file-hint">Nessun file selezionato.</div>
      </div>
      <div class="field">
        <label for="book-title">Titolo *</label>
        <input class="input" id="book-title" type="text" required
               placeholder="Es. Manuale officina autogru Liebherr" />
      </div>
      <div id="book-progress" hidden>
        <div class="ocr-progress-track"><div class="ocr-progress-bar" id="book-progress-bar"></div></div>
        <p class="hint" id="book-progress-label">Preparazione…</p>
      </div>
      <div id="book-error"></div>
      <div class="btn-row">
        <button class="btn btn-primary" type="submit" id="book-submit">Carica e indicizza</button>
        <button class="btn btn-ghost" type="button" data-action="close-modal">Annulla</button>
      </div>
    </form>`, true, {
    onlyIfDirty: true,
    message: "Hai selezionato un libro tecnico non ancora caricato: chiudendo andrà perso.",
    onDiscard: () => { bookUpload = null; },
  });
}

function handleBookFile(file) {
  if (!bookUpload) return;
  const hint = document.getElementById("book-file-hint");
  const errorBox = document.getElementById("book-error");
  if (errorBox) errorBox.innerHTML = "";
  bookUpload.file = null;
  bookUpload.extracted = null;
  bookUpload.confirmedNoText = false;
  if (!file) { if (hint) hint.textContent = "Nessun file selezionato."; return; }
  const isPdf = file.type === "application/pdf" || /\.pdf$/i.test(file.name);
  if (!isPdf) {
    if (errorBox) errorBox.innerHTML = `<div class="form-error" role="alert">Il libro tecnico deve essere un file PDF.</div>`;
    return;
  }
  if (bookFileTooBig(file.size)) {
    if (errorBox) errorBox.innerHTML = `<div class="form-error" role="alert">
      Questo PDF pesa <strong>${esc(fmtFileSize(file.size))}</strong>: il limite gratuito è
      <strong>50 MB</strong> per file, quindi così com'è non entra. Va prima compresso
      (oppure diviso in due parti) e poi ricaricato qui. Il resto del portale non è toccato.</div>`;
    if (hint) hint.textContent = `${file.name} · ${fmtFileSize(file.size)} — troppo grande (max 50 MB).`;
    return;
  }
  bookUpload.file = file;
  modalDirty = true;
  if (hint) hint.textContent = `${file.name} · ${fmtFileSize(file.size)} — pronto da caricare.`;
  const title = document.getElementById("book-title");
  if (title && !title.value.trim()) {
    title.value = file.name.replace(/\.pdf$/i, "").replace(/[_-]+/g, " ").trim();
  }
}

// Estrae il testo pagina per pagina con pdf.js (già usato per i permessi).
async function extractBookPages(file, onProgress) {
  await loadScriptOnce(OCR_PDFJS_URL);
  const pdfjs = window.pdfjsLib;
  pdfjs.GlobalWorkerOptions.workerSrc = OCR_PDFJS_WORKER;
  const buffer = await file.arrayBuffer();
  const pdf = await pdfjs.getDocument({ data: buffer }).promise;
  const pageCount = pdf.numPages;
  const pages = [];
  let totalChars = 0;
  for (let i = 1; i <= pageCount; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    let text = "";
    let lastY = null;
    for (const item of content.items) {
      const y = item.transform ? Math.round(item.transform[5]) : null;
      if (lastY !== null && y !== null && Math.abs(y - lastY) > 2) text += "\n";
      text += item.str + " ";
      lastY = y;
    }
    text = text.replace(/[ \t]+/g, " ").trim();
    totalChars += text.replace(/\s/g, "").length;
    pages.push({ page_number: i, page_text: text, page_text_norm: normalizeBookText(text) });
    if (onProgress && (i % 5 === 0 || i === pageCount)) {
      onProgress(i / pageCount, `Leggo le pagine per l'indice: ${i} di ${pageCount}… lascia la finestra visibile.`);
    }
    // Respiro al browser ogni tanto, così la finestra non si blocca.
    if (i % 25 === 0) await new Promise((r) => setTimeout(r, 0));
  }
  return { pages, pageCount, hasText: totalChars > 200 };
}

async function saveBookForm() {
  if (!bookUpload || bookBusy) return;
  const errorBox = document.getElementById("book-error");
  const title = (document.getElementById("book-title")?.value || "").trim();
  if (!bookUpload.file) {
    if (errorBox) errorBox.innerHTML = `<div class="form-error" role="alert">Seleziona prima il file PDF (massimo 50 MB).</div>`;
    return;
  }
  if (!title) { toast("Scrivi un titolo per il libro tecnico.", "error"); return; }
  const file = bookUpload.file;
  const progressWrap = document.getElementById("book-progress");
  const bar = document.getElementById("book-progress-bar");
  const label = document.getElementById("book-progress-label");
  const submit = document.getElementById("book-submit");
  const setProgress = (fraction, message) => {
    if (progressWrap) progressWrap.hidden = false;
    if (bar) bar.style.width = `${Math.round(Math.min(1, Math.max(0, fraction)) * 100)}%`;
    if (label && message) label.textContent = message;
  };
  if (errorBox) errorBox.innerHTML = "";
  bookBusy = true;
  if (submit) { submit.disabled = true; submit.textContent = "Carico e indicizzo…"; }
  let uploadedPath = null;
  let bookId = null;
  try {
    if (!bookUpload.extracted) {
      setProgress(0.02, "Apro il PDF… lascia la finestra visibile.");
      bookUpload.extracted = await extractBookPages(file,
        (f, m) => setProgress(0.02 + f * 0.55, m));
    }
    const { pages, pageCount, hasText } = bookUpload.extracted;
    if (!hasText && !bookUpload.confirmedNoText) {
      bookUpload.confirmedNoText = true;
      bookBusy = false;
      if (submit) { submit.disabled = false; submit.textContent = "Carica comunque senza ricerca"; }
      setProgress(0.6, `Lette ${pageCount} pagine: quasi nessun testo.`);
      if (errorBox) errorBox.innerHTML = `<div class="form-warn" role="alert">
        ⚠️ Questo PDF sembra una <strong>scansione senza testo</strong> (${pageCount} pagine):
        il libro si carica e si apre normalmente, ma la <strong>ricerca parole chiave non
        funzionerà</strong> finché il PDF non contiene testo vero. Se vuoi caricarlo lo stesso,
        premi «Carica comunque senza ricerca».</div>`;
      return;
    }
    setProgress(0.62, `Carico il PDF (${fmtFileSize(file.size)}) nell'archivio privato…`);
    uploadedPath = `technical-books/${Date.now()}-${Math.random().toString(36).slice(2, 8)}-${sanitizeFileName(file.name)}`;
    await uploadToBucket(uploadedPath, file);
    const { data: book, error: bookError } = await state.supabase
      .from("technical_books")
      .insert({
        title,
        file_path: uploadedPath,
        file_name: file.name,
        file_size: file.size,
        page_count: pageCount,
        has_text: hasText,
      })
      .select("*").single();
    if (bookError) throw bookError;
    bookId = book.id;
    // Indice pagine a blocchi: solo pagine con testo.
    const indexed = pages.filter((p) => p.page_text);
    const BATCH = 50;
    for (let i = 0; i < indexed.length; i += BATCH) {
      const chunk = indexed.slice(i, i + BATCH)
        .map((p) => ({ book_id: bookId, ...p }));
      const { error } = await state.supabase.from("technical_book_pages").insert(chunk);
      if (error) throw error;
      setProgress(0.75 + 0.25 * Math.min(1, (i + BATCH) / Math.max(1, indexed.length)),
        `Salvo l'indice di ricerca: ${Math.min(indexed.length, i + BATCH)} di ${indexed.length} pagine con testo…`);
    }
    bookBusy = false;
    bookUpload = null;
    closeModal();
    toast(hasText
      ? `Libro tecnico caricato: ${pageCount} pagine, ricerca parole attiva.`
      : "Libro tecnico caricato (senza testo: ricerca parole non disponibile).", "success");
    state.bookSearchBookId = bookId;
    await refresh();
  } catch (error) {
    bookBusy = false;
    if (submit) { submit.disabled = false; submit.textContent = "Carica e indicizza"; }
    // Pulizia: niente libro a metà (riga senza indice o file orfano).
    if (bookId) {
      await state.supabase.from("technical_books").delete().eq("id", bookId).catch(() => {});
    }
    if (uploadedPath) await removeFromBucket(uploadedPath).catch(() => {});
    const message = isBooksTableMissing(error)
      ? "Sezione non ancora attivata su Supabase (migrazione-libro-tecnico.sql)."
      : /payload too large|entity too large|file size|exceeded.*size/i.test(error.message || "")
        ? "File rifiutato perché troppo grande: il limite gratuito è 50 MB per file. Comprimi il PDF e riprova."
        : friendlyError(error);
    if (errorBox) errorBox.innerHTML = `<div class="form-error" role="alert">${esc(message)}</div>`;
    else toast(message, "error");
  }
}

// Visualizzatore PDF integrato del libro tecnico: il #page=N sul link
// firmato viene ignorato da molti telefoni, quindi la pagina esatta la
// renderizza pdf.js dentro il portale. Il file resta nel bucket privato:
// si scarica con URL firmata breve e non viene esposto altrove.
let bookViewer = null; // { book, pdf, task, page, pageCount, zoom, query, renderSeq, signedUrl }

function destroyBookViewer() {
  if (!bookViewer) return;
  const viewer = bookViewer;
  bookViewer = null;
  viewer.renderSeq += 1;
  if (viewer.renderTask) viewer.renderTask.cancel();
  if (viewer.task) viewer.task.destroy().catch(() => {});
  else if (viewer.pdf) viewer.pdf.destroy().catch(() => {});
}

function clampBookPage(page, pageCount) {
  const n = Math.round(Number(page));
  if (!Number.isFinite(n)) return 1;
  return Math.min(Math.max(1, n), Math.max(1, pageCount || 1));
}

async function openBookViewer(bookId, page = 1, query = "", objectRange = null) {
  const book = bookById(bookId);
  if (!book || !book.file_path) { toast("Nessun file allegato a questo libro tecnico.", "error"); return; }
  destroyBookViewer();
  const startPage = clampBookPage(page, book.page_count || 1);
  bookViewer = {
    book, pdf: null, task: null, renderTask: null,
    page: startPage, pageCount: book.page_count || 0,
    zoom: 1, query: String(query || ""), renderSeq: 0, signedUrl: "",
    objectRange: objectRange && objectRange.end >= objectRange.start ? objectRange : null,
  };
  openModal(`
    <div class="pdf-viewer">
      <div class="pdf-viewer-head">
        <div class="pdf-viewer-title">📖 ${esc(bookViewer.objectRange ? bookViewer.objectRange.title : (book.title || book.file_name || "Libro tecnico"))}${bookViewer.objectRange ? ` <span class="pdf-viewer-range">pagine ${bookViewer.objectRange.start}–${bookViewer.objectRange.end}</span>` : ""}</div>
        <button class="btn btn-ghost btn-sm" type="button" data-action="close-modal">✕ Chiudi</button>
      </div>
      <div class="pdf-viewer-bar">
        <button class="btn btn-ghost btn-sm" type="button" data-action="book-viewer-prev" aria-label="Pagina precedente">⬅️ Prec.</button>
        <span class="pdf-viewer-pagebox">
          <label for="pdf-viewer-page">Pagina</label>
          <input class="input" id="pdf-viewer-page" type="number" inputmode="numeric" min="1"
                 value="${startPage}" />
          <span id="pdf-viewer-of">di ${book.page_count || "…"}</span>
        </span>
        <button class="btn btn-ghost btn-sm" type="button" data-action="book-viewer-next" aria-label="Pagina successiva">Succ. ➡️</button>
        <span class="pdf-viewer-zoom">
          <button class="btn btn-ghost btn-sm" type="button" data-action="book-viewer-zoom-out" aria-label="Riduci">➖</button>
          <button class="btn btn-ghost btn-sm" type="button" data-action="book-viewer-zoom-fit">Adatta</button>
          <button class="btn btn-ghost btn-sm" type="button" data-action="book-viewer-zoom-in" aria-label="Ingrandisci">➕</button>
        </span>
        <button class="btn btn-ghost btn-sm" type="button" data-action="book-viewer-newtab">Apri in una nuova scheda</button>
      </div>
      <div id="pdf-viewer-status">
        <div class="ocr-progress-track"><div class="ocr-progress-bar" id="pdf-viewer-progress"></div></div>
        <p class="hint" id="pdf-viewer-label">Apro il libro tecnico alla pagina ${startPage}…</p>
      </div>
      <div class="pdf-viewer-scroll" id="pdf-viewer-scroll">
        <div class="pdf-viewer-pagewrap" id="pdf-viewer-pagewrap" hidden>
          <canvas id="pdf-viewer-canvas"></canvas>
          <div class="pdf-viewer-highlights" id="pdf-viewer-highlights"></div>
        </div>
      </div>
    </div>`, "pdf-viewer-modal");
  const pageInput = document.getElementById("pdf-viewer-page");
  if (pageInput) {
    pageInput.addEventListener("change", () => goToBookPage(pageInput.value));
    pageInput.addEventListener("keydown", (event) => {
      if (event.key === "Enter") { event.preventDefault(); goToBookPage(pageInput.value); }
    });
  }
  try {
    await loadScriptOnce(OCR_PDFJS_URL);
    if (!bookViewer || bookViewer.book.id !== book.id) return;
    const pdfjs = window.pdfjsLib;
    pdfjs.GlobalWorkerOptions.workerSrc = OCR_PDFJS_WORKER;
    const { data, error } = await state.supabase.storage
      .from(STORAGE_BUCKET).createSignedUrl(book.file_path, 600);
    if (error || !data) throw error || new Error("URL firmata non disponibile");
    if (!bookViewer || bookViewer.book.id !== book.id) return;
    bookViewer.signedUrl = data.signedUrl;
    // Caricamento a pezzi (range) se il server lo permette: per un libro
    // da ~46 MB si scarica solo quanto serve per la pagina richiesta.
    // Se il range non è supportato, pdf.js scarica in streaming e la
    // barra mostra comunque l'avanzamento.
    const task = pdfjs.getDocument({
      url: data.signedUrl,
      rangeChunkSize: 262144,
      disableAutoFetch: true,
      disableStream: false,
    });
    bookViewer.task = task;
    task.onProgress = ({ loaded, total }) => {
      if (!bookViewer || bookViewer.task !== task) return;
      const bar = document.getElementById("pdf-viewer-progress");
      const label = document.getElementById("pdf-viewer-label");
      const denom = total || book.file_size || 0;
      if (bar && denom) bar.style.width = `${Math.min(100, Math.round(loaded / denom * 100))}%`;
      if (label) label.textContent = denom
        ? `Scarico il libro tecnico: ${fmtFileSize(loaded)} di ${fmtFileSize(denom)}…`
        : `Scarico il libro tecnico: ${fmtFileSize(loaded)}…`;
    };
    bookViewer.pdf = await task.promise;
    if (!bookViewer || bookViewer.task !== task) return;
    bookViewer.pageCount = bookViewer.pdf.numPages;
    bookViewer.page = clampBookPage(bookViewer.page, bookViewer.pageCount);
    await renderBookPage();
  } catch (error) {
    if (!bookViewer || bookViewer.book.id !== book.id) return;
    const status = document.getElementById("pdf-viewer-status");
    if (status) status.innerHTML = `<div class="form-error" role="alert">
      Non riesco ad aprire il libro qui dentro: ${esc(friendlyError(error))}
      Prova con «Apri in una nuova scheda» qui sopra.</div>`;
  }
}

async function renderBookPage() {
  const viewer = bookViewer;
  if (!viewer || !viewer.pdf) return;
  const seq = ++viewer.renderSeq;
  if (viewer.renderTask) viewer.renderTask.cancel();
  const wrap = document.getElementById("pdf-viewer-pagewrap");
  const canvas = document.getElementById("pdf-viewer-canvas");
  const highlights = document.getElementById("pdf-viewer-highlights");
  const scroll = document.getElementById("pdf-viewer-scroll");
  const status = document.getElementById("pdf-viewer-status");
  if (!wrap || !canvas || !scroll) return;
  const page = await viewer.pdf.getPage(viewer.page);
  if (!bookViewer || bookViewer !== viewer || seq !== viewer.renderSeq) return;
  const baseViewport = page.getViewport({ scale: 1 });
  const available = Math.max(280, scroll.clientWidth - 16);
  const fitScale = available / baseViewport.width;
  const scale = fitScale * viewer.zoom;
  const viewport = page.getViewport({ scale });
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.floor(viewport.width * dpr);
  canvas.height = Math.floor(viewport.height * dpr);
  canvas.style.width = `${Math.floor(viewport.width)}px`;
  canvas.style.height = `${Math.floor(viewport.height)}px`;
  wrap.style.width = `${Math.floor(viewport.width)}px`;
  wrap.style.height = `${Math.floor(viewport.height)}px`;
  wrap.hidden = false;
  if (status) status.innerHTML = "";
  const ctx = canvas.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  viewer.renderTask = page.render({ canvasContext: ctx, viewport });
  try {
    await viewer.renderTask.promise;
  } catch (error) {
    if (error && error.name === "RenderingCancelledException") return;
    throw error;
  }
  if (!bookViewer || bookViewer !== viewer || seq !== viewer.renderSeq) return;
  const input = document.getElementById("pdf-viewer-page");
  if (input) input.value = viewer.page;
  const of = document.getElementById("pdf-viewer-of");
  if (of) of.textContent = `di ${viewer.pageCount}`;
  scroll.scrollTo({ top: 0, left: 0 });
  // Evidenzia la parola cercata sulla pagina (se c'è testo vero).
  if (highlights) {
    highlights.innerHTML = "";
    const terms = bookSearchTerms(viewer.query);
    if (terms.length) {
      try {
        const content = await page.getTextContent();
        if (!bookViewer || bookViewer !== viewer || seq !== viewer.renderSeq) return;
        const pdfjs = window.pdfjsLib;
        for (const item of content.items) {
          if (!item.str || !item.transform) continue;
          const norm = normalizeBookText(item.str);
          if (!terms.some((t) => norm.includes(t))) continue;
          const transform = pdfjs.Util.transform(viewport.transform, item.transform);
          const fontHeight = Math.hypot(transform[2], transform[3]) || 12;
          const rect = document.createElement("div");
          rect.className = "pdf-viewer-highlight";
          rect.style.left = `${transform[4]}px`;
          rect.style.top = `${transform[5] - fontHeight}px`;
          rect.style.width = `${Math.max(8, (item.width || 0) * scale)}px`;
          rect.style.height = `${fontHeight * 1.15}px`;
          highlights.appendChild(rect);
        }
      } catch (e) { /* evidenziazione facoltativa: la pagina è quella giusta */ }
    }
  }
}

function goToBookPage(page) {
  if (!bookViewer || !bookViewer.pdf) return;
  bookViewer.page = clampBookPage(page, bookViewer.pageCount);
  if (bookViewer.objectRange) {
    bookViewer.page = Math.min(Math.max(bookViewer.page, bookViewer.objectRange.start),
                               bookViewer.objectRange.end);
  }
  renderBookPage().catch((error) => toast(friendlyError(error), "error"));
}

// Fallback: vecchio metodo, PDF in una nuova scheda del browser.
async function openBookFileNewTab(bookId, page = null) {
  const book = bookById(bookId);
  if (!book || !book.file_path) { toast("Nessun file allegato a questo libro tecnico.", "error"); return; }
  const win = window.open("", "_blank");
  if (win) win.opener = null;
  const { data, error } = await state.supabase.storage
    .from(STORAGE_BUCKET).createSignedUrl(book.file_path, 60);
  if (error || !data) {
    if (win) win.close();
    toast("Non riesco ad aprire il file: " + friendlyError(error), "error");
    return;
  }
  const url = page ? `${data.signedUrl}#page=${encodeURIComponent(page)}` : data.signedUrl;
  if (win) win.location.href = url;
  else window.location.href = url;
}

function openRenameBook(bookId) {
  const book = bookById(bookId);
  if (!book) return;
  openModal(`
    <h3>✏️ Rinomina libro tecnico</h3>
    <p class="modal-sub">File: ${esc(book.file_name || "")}</p>
    <form id="rename-book-form" data-book-id="${esc(book.id)}">
      <div class="field">
        <label for="rename-book-title">Titolo *</label>
        <input class="input" id="rename-book-title" type="text" required
               value="${esc(book.title || "")}" />
      </div>
      <div class="btn-row">
        <button class="btn btn-primary" type="submit">Salva titolo</button>
        <button class="btn btn-ghost" type="button" data-action="close-modal">Annulla</button>
      </div>
    </form>`, false, {
    onlyIfDirty: true,
    message: "Hai modificato il titolo e non hai salvato: chiudendo la modifica andrà persa.",
  });
}

async function saveRenameBook(form) {
  const bookId = form.dataset.bookId;
  const title = document.getElementById("rename-book-title").value.trim();
  if (!title) { toast("Scrivi un titolo per il libro tecnico.", "error"); return; }
  try {
    const { error } = await state.supabase.from("technical_books")
      .update({ title }).eq("id", bookId);
    if (error) throw error;
    closeModal();
    toast("Titolo aggiornato.", "success");
    await refresh();
  } catch (error) {
    toast(friendlyError(error), "error");
  }
}

async function deleteBook(bookId) {
  const book = bookById(bookId);
  if (!book) return;
  const ok = await confirmModal({
    title: "Eliminare il libro tecnico?",
    message: `«${book.title || book.file_name || "Libro tecnico"}» verrà eliminato definitivamente, insieme al suo file e all'indice di ricerca.`,
    confirmLabel: "Elimina definitivamente",
    danger: true,
  });
  if (!ok) return;
  try {
    const { error } = await state.supabase.from("technical_books").delete().eq("id", bookId);
    if (error) throw error;
    if (book.file_path) {
      await removeFromBucket(book.file_path).catch(() => {
        toast("Libro tecnico eliminato, ma il file non è stato rimosso dall'archivio.", "error");
      });
    }
    if (state.bookSearchBookId === bookId) state.bookSearchBookId = "tutti";
    state.bookResults = state.bookResults.filter((r) => r.book_id !== bookId);
    toast("Libro tecnico eliminato.", "success");
    await refresh();
  } catch (error) {
    toast(friendlyError(error), "error");
  }
}

// Ricerca parole chiave nell'indice pagine: tutte le parole devono
// comparire nella pagina; maiuscole e accenti non contano.
async function runBookSearch() {
  const query = state.bookSearch.trim();
  const terms = bookSearchTerms(query);
  if (!terms.length) {
    state.bookResults = [];
    state.bookSearched = false;
    refreshBookResults();
    return;
  }
  state.bookSearchBusy = true;
  refreshBookResults();
  try {
    let q = state.supabase.from("technical_book_pages")
      .select("book_id, page_number, page_text")
      .order("page_number")
      .limit(100);
    if (state.bookSearchBookId && state.bookSearchBookId !== "tutti") {
      q = q.eq("book_id", state.bookSearchBookId);
    }
    for (const term of terms) {
      const safe = term.replace(/[%_\\]/g, "\\$&");
      q = q.ilike("page_text_norm", `%${safe}%`);
    }
    const { data, error } = await q;
    if (error) throw error;
    // Ordina per libro (titolo) e pagina, anche cercando su tutti.
    state.bookResults = (data || []).sort((a, b) => {
      const ba = bookById(a.book_id), bb = bookById(b.book_id);
      const byTitle = String(ba?.title || "").localeCompare(String(bb?.title || ""), "it");
      return byTitle || a.page_number - b.page_number;
    });
    state.bookSearched = true;
  } catch (error) {
    state.bookResults = [];
    state.bookSearched = true;
    toast(isBooksTableMissing(error)
      ? "Sezione da attivare su Supabase (migrazione-libro-tecnico.sql)."
      : "Ricerca non riuscita: " + friendlyError(error), "error");
  } finally {
    state.bookSearchBusy = false;
    refreshBookResults();
  }
}

async function setVehicleArchived(vehicleId, archived) {
  const vehicle = vehicleById(vehicleId);
  if (!vehicle) return;
  if (archived) {
    const ok = await confirmModal({
      title: "Archiviare il veicolo?",
      message: `«${vehicle.name || vehicleTypeLabel(vehicle.type)}» sparisce dall'elenco e dalla panoramica ` +
               `(i suoi permessi non contano più nelle scadenze). Puoi ripristinarlo in qualsiasi momento.`,
      confirmLabel: "Archivia veicolo",
    });
    if (!ok) return;
  }
  try {
    const { error } = await state.supabase.from("vehicles")
      .update({ is_archived: archived }).eq("id", vehicleId);
    if (error) throw error;
    toast(archived ? "Veicolo archiviato." : "Veicolo ripristinato.", "success");
    await refresh();
  } catch (error) {
    toast(friendlyError(error), "error");
  }
}

async function saveNotificationSettings(form) {
  const enabled = document.getElementById("notif-enabled").checked;
  const expiredRemindersEl = document.getElementById("notif-expired-reminders");
  const expiredReminders = expiredRemindersEl ? expiredRemindersEl.checked : true;
  const warningRaw = document.getElementById("notif-warning-days").value.trim();
  const thresholdRaw = document.getElementById("notif-orange-threshold").value.trim();
  const recipientsRaw = document.getElementById("notif-recipients").value;

  const warningDays = [...new Set(
    warningRaw.split(/[,\s;]+/).filter(Boolean).map((v) => Number(v))
  )].sort((a, b) => b - a);
  if (!warningDays.length || warningDays.some((n) => !Number.isInteger(n) || n < 0 || n > 365)) {
    toast("Preavvisi non validi: scrivi giorni interi separati da virgola, es. 30, 14, 7, 3.", "error");
    return;
  }
  const threshold = Number(thresholdRaw);
  if (!Number.isInteger(threshold) || threshold < 0 || threshold > 365) {
    toast("La soglia arancione deve essere un numero di giorni tra 0 e 365.", "error");
    return;
  }
  const recipients = [...new Set(
    recipientsRaw.split(/[\n,;]+/).map((v) => v.trim().toLowerCase()).filter(Boolean)
  )];
  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const invalid = recipients.filter((r) => !emailOk.test(r));
  if (invalid.length) {
    toast(`Email non valida: ${invalid[0]}`, "error");
    return;
  }
  if (enabled && !recipients.length) {
    toast("Con le notifiche attive serve almeno un'email destinataria.", "error");
    return;
  }

  const submitBtn = form.querySelector('[type="submit"]');
  submitBtn.disabled = true;
  try {
    const payload = {
      enabled,
      warning_days: warningDays,
      recipients,
      orange_threshold_days: threshold,
      expired_reminders_enabled: expiredReminders,
    };
    let { data, error } = await state.supabase.from("notification_settings")
      .update(payload)
      .eq("id", 1)
      .select().single();
    if (error && /expired_reminders_enabled/.test(error.message || "")) {
      // Colonna non ancora creata (migrazione-promemoria-scaduti.sql
      // non eseguita): salva il resto, il promemoria resta attivo.
      delete payload.expired_reminders_enabled;
      ({ data, error } = await state.supabase.from("notification_settings")
        .update(payload)
        .eq("id", 1)
        .select().single());
      if (!error) {
        toast("Impostazioni salvate. Per spegnere il promemoria scaduti serve prima la migrazione su Supabase.", "error");
      }
    }
    if (error) throw error;
    state.settings = { ...state.settings, ...data };
    pageFormDirty = "";
    toast("Impostazioni notifiche salvate.", "success");
    renderApp();
  } catch (error) {
    toast(friendlyError(error), "error");
    submitBtn.disabled = false;
  }
}

async function inviteUser(form) {
  const fullName = document.getElementById("invite-name").value.trim();
  const email = document.getElementById("invite-email").value.trim().toLowerCase();
  const role = document.getElementById("invite-role").value;
  const resultBox = document.getElementById("invite-result");
  const submitBtn = document.getElementById("invite-submit");
  if (!fullName || !email) { toast("Scrivi nome ed email della persona da invitare.", "error"); return; }

  submitBtn.disabled = true;
  submitBtn.textContent = "Invio invito…";
  resultBox.innerHTML = "";
  try {
    const { data, error } = await state.supabase.functions.invoke("invite-user", {
      body: { email, full_name: fullName, role },
    });
    if (error) throw new Error(await inviteErrorMessage(error));
    if (data && data.error) throw new Error(data.error);
    resultBox.innerHTML = `<div class="form-ok">Invito inviato a ${esc(email)} (${esc(roleLabel(role))}).
      La persona riceve un'email e imposta la sua password dal link.</div>`;
    toast(`Invito inviato a ${email}.`, "success");
    pageFormDirty = "";
    form.reset();
    await loadData();
    renderApp();
    // Ripristina il messaggio di conferma dopo il re-render.
    const box = document.getElementById("invite-result");
    if (box) box.innerHTML = resultBox.innerHTML;
  } catch (error) {
    resultBox.innerHTML = `<div class="form-error" role="alert">${esc(friendlyError(error))}</div>`;
  } finally {
    const btn = document.getElementById("invite-submit");
    if (btn) { btn.disabled = false; btn.textContent = "Invia invito"; }
  }
}

// Messaggio chiaro se la Edge Function invite-user non è ancora deployata.
async function inviteErrorMessage(error) {
  let detail = "";
  try {
    if (error.context && typeof error.context.json === "function") {
      const body = await error.context.clone().json();
      detail = body.error || body.message || "";
    }
  } catch { /* corpo non JSON: si usa il messaggio generico */ }
  const msg = detail || error.message || "";
  if (/not found|404|function.*not/i.test(msg)) {
    return "La funzione di invito (Edge Function «invite-user») non è ancora attiva su Supabase: " +
           "va deployata prima di poter invitare persone dal portale.";
  }
  return msg || "Invito non riuscito.";
}

async function sendTestEmail() {
  if (!isAdmin()) return;
  const resultBox = document.getElementById("test-email-result");
  const btn = document.getElementById("test-email-btn");
  if (pageFormDirty === "notification-settings-form") {
    toast("Hai modifiche alle notifiche non salvate: prima clicca «Salva impostazioni notifiche», poi manda la prova.", "error");
    return;
  }
  const recipients = Array.isArray(state.settings.recipients)
    ? state.settings.recipients : [];
  if (!recipients.length) {
    toast("Prima aggiungi almeno un'email destinataria e salva le impostazioni.", "error");
    return;
  }
  const ok = await confirmModal({
    title: "Inviare l'email di prova?",
    message: `Partirà subito un'email di prova a: ${recipients.join(", ")}. ` +
      "Serve solo a verificare che le notifiche arrivano; non cambia niente nel portale.",
    confirmLabel: "📧 Invia prova",
  });
  if (!ok) return;
  if (btn) { btn.disabled = true; btn.textContent = "Invio prova…"; }
  if (resultBox) resultBox.innerHTML = "";
  try {
    const { data, error } = await state.supabase.functions.invoke("notify-expiries", {
      body: { test: true },
    });
    if (error) throw new Error(await testEmailErrorMessage(error));
    if (data && data.error) throw new Error(data.error);
    const sentTo = (data && Array.isArray(data.recipients) && data.recipients.length)
      ? data.recipients : recipients;
    if (resultBox) {
      resultBox.innerHTML = `<div class="form-ok">✅ Email di prova inviata a ${esc(sentTo.join(", "))}. ` +
        `Controlla la casella (anche spam/promozioni): se arriva, le notifiche funzionano.</div>`;
    }
    toast("Email di prova inviata.", "success");
  } catch (error) {
    if (resultBox) {
      resultBox.innerHTML = `<div class="form-error" role="alert">❌ Prova non riuscita: ${esc(friendlyError(error))}</div>`;
    }
  } finally {
    const b = document.getElementById("test-email-btn");
    if (b) { b.disabled = false; b.textContent = "📧 Invia email di prova"; }
  }
}

async function testEmailErrorMessage(error) {
  let detail = "";
  try {
    if (error.context && typeof error.context.json === "function") {
      const body = await error.context.clone().json();
      detail = body.error || body.message || "";
    }
  } catch { /* corpo non JSON */ }
  const msg = detail || error.message || "";
  if (/not found|404|function.*not/i.test(msg)) {
    return "La funzione notify-expiries aggiornata non è ancora attiva su Supabase: va rideployata prima di poter mandare la prova dal portale.";
  }
  return msg || "Invio della prova non riuscito.";
}

function activeAdminCount() {
  return state.profiles.filter((p) => p.role === "admin" && p.is_active).length;
}

async function changeProfileRole(profileId, newRole, selectEl) {
  const profile = state.profiles.find((p) => p.id === profileId);
  if (!profile || profile.role === newRole) return;
  const isSelf = state.profile && profile.id === state.profile.id;
  // Protezione: l'ultimo amministratore attivo non può declassarsi,
  // altrimenti nessuno potrebbe più gestire il portale.
  if (isSelf && newRole !== "admin" && activeAdminCount() <= 1) {
    toast("Sei l'unico amministratore: non puoi toglierti il ruolo, altrimenti nessuno gestisce più il portale.", "error");
    if (selectEl) selectEl.value = profile.role;
    return;
  }
  const ok = await confirmModal({
    title: "Cambiare ruolo?",
    message: `${profile.full_name || profile.email} diventerà «${roleLabel(newRole)}».` +
             (isSelf && newRole !== "admin" ? " Attenzione: stai declassando te stesso." : ""),
    confirmLabel: "Cambia ruolo",
  });
  if (!ok) { if (selectEl) selectEl.value = profile.role; return; }
  try {
    const { error } = await state.supabase.from("profiles")
      .update({ role: newRole }).eq("id", profileId);
    if (error) throw error;
    toast("Ruolo aggiornato.", "success");
    await refresh();
  } catch (error) {
    toast(friendlyError(error), "error");
    if (selectEl) selectEl.value = profile.role;
  }
}

// Flag «🕘 Vede la Cronologia»: lo decide solo l'amministratore, salva
// subito. Se la colonna non esiste ancora (migrazione non eseguita),
// messaggio chiaro invece dell'errore tecnico.
async function setProfileHistory(profileId, enabled, checkboxEl) {
  const profile = state.profiles.find((p) => p.id === profileId);
  if (!profile) return;
  const name = profile.full_name || profile.email || "Questa persona";
  try {
    const { error } = await state.supabase.from("profiles")
      .update({ can_view_history: Boolean(enabled) }).eq("id", profileId);
    if (error) throw error;
    profile.can_view_history = Boolean(enabled);
    toast(enabled
      ? `${name} ora vede la 🕘 Cronologia.`
      : `${name} non vede più la 🕘 Cronologia.`, "success");
  } catch (error) {
    if (checkboxEl) checkboxEl.checked = profile.can_view_history === true;
    const text = `${error && error.code ? error.code : ""} ${error && error.message ? error.message : ""}`;
    if (/can_view_history|PGRST204|42703|schema cache/i.test(text)) {
      toast("Prima va eseguita la migrazione su Supabase (migrazione-cronologia-flag.sql): poi l'interruttore funzionerà.", "error");
    } else {
      toast(friendlyError(error), "error");
    }
  }
}

async function setProfileActive(profileId, isActive) {
  const profile = state.profiles.find((p) => p.id === profileId);
  if (!profile) return;
  const isSelf = state.profile && profile.id === state.profile.id;
  if (!isActive && isSelf) {
    toast("Non puoi disattivare il tuo stesso account.", "error");
    return;
  }
  if (!isActive && profile.role === "admin" && activeAdminCount() <= 1) {
    toast("È l'unico amministratore attivo: non può essere disattivato.", "error");
    return;
  }
  if (!isActive) {
    const ok = await confirmModal({
      title: "Disattivare l'accesso?",
      message: `${profile.full_name || profile.email} non potrà più entrare nel portale. ` +
               `Puoi riattivarlo in qualsiasi momento.`,
      confirmLabel: "Disattiva accesso",
      danger: true,
    });
    if (!ok) return;
  }
  try {
    const { error } = await state.supabase.from("profiles")
      .update({ is_active: isActive }).eq("id", profileId);
    if (error) throw error;
    toast(isActive ? "Accesso riattivato." : "Accesso disattivato.", "success");
    await refresh();
  } catch (error) {
    toast(friendlyError(error), "error");
  }
}


// Eliminazione definitiva account: doppia sicurezza. La finestra mostra
// chi si sta eliminando e per confermare va digitata la sua email;
// Annulla/Esc con email scritta chiedono «Chiudere senza salvare?».
function openDeleteAccount(profileId) {
  if (!isAdmin()) return;
  const profile = state.profiles.find((p) => p.id === profileId);
  if (!profile) { toast("Account non trovato: ricarica la pagina.", "error"); return; }
  if (state.profile && profile.id === state.profile.id) {
    toast("Non puoi eliminare il tuo stesso account.", "error");
    return;
  }
  if (profile.role === "admin" && profile.is_active && activeAdminCount() <= 1) {
    toast("È l'unico amministratore attivo: non può essere eliminato.", "error");
    return;
  }
  const email = String(profile.email || "").trim();
  openModal(`
    <h3>🗑️ Eliminare questo account?</h3>
    <p class="modal-sub">Controlla bene chi stai eliminando:</p>
    <dl class="detail-grid">
      <dt>Nome</dt><dd><strong>${esc(profile.full_name || "—")}</strong></dd>
      <dt>Email</dt><dd>${esc(email || "—")}</dd>
      <dt>Ruolo</dt><dd>${esc(roleLabel(profile.role))}</dd>
      <dt>Stato</dt><dd>${profile.is_active ? "Attivo" : "Disattivato"}</dd>
    </dl>
    <div class="form-error" role="alert">⚠️ L'accesso di questa persona viene tolto
      <strong>subito</strong> e l'eliminazione <strong>non si può annullare</strong>.
      Veicoli e permessi restano nel portale. Se vuoi solo bloccare l'accesso
      per un po', usa invece «Disattiva».</div>
    <form id="delete-account-form" data-profile-id="${esc(profile.id)}">
      <div class="field">
        <label for="delete-account-email">Per confermare, scrivi l'email della persona</label>
        <input class="input" id="delete-account-email" type="email" autocomplete="off"
               placeholder="${esc(email)}" />
        <div class="hint">Deve essere esattamente: ${esc(email)}</div>
      </div>
      <div id="delete-account-error"></div>
      <div class="btn-row">
        <button class="btn btn-red" type="submit" id="delete-account-submit" disabled>🗑️ Elimina definitivamente</button>
        <button class="btn btn-ghost" type="button" data-action="close-modal">Annulla</button>
      </div>
    </form>`, false, {
    onlyIfDirty: true,
    message: "Hai scritto l'email per confermare l'eliminazione dell'account: " +
      "chiudendo ora l'account NON viene eliminato.",
  });
  const input = document.getElementById("delete-account-email");
  const submit = document.getElementById("delete-account-submit");
  if (input && submit) {
    input.addEventListener("input", () => {
      submit.disabled = input.value.trim().toLowerCase() !== email.toLowerCase();
    });
    input.focus();
  }
}

async function deleteAccount(form) {
  if (!isAdmin()) return;
  const profileId = form.dataset.profileId;
  const profile = state.profiles.find((p) => p.id === profileId);
  const input = document.getElementById("delete-account-email");
  const submit = document.getElementById("delete-account-submit");
  const errorBox = document.getElementById("delete-account-error");
  if (!profile || !input) return;
  if (input.value.trim().toLowerCase() !== String(profile.email || "").trim().toLowerCase()) {
    if (errorBox) {
      errorBox.innerHTML = `<div class="form-error" role="alert">L'email scritta non corrisponde: ` +
        `per eliminare l'account scrivi esattamente ${esc(profile.email || "")}.</div>`;
    }
    return;
  }
  if (submit) { submit.disabled = true; submit.textContent = "Eliminazione in corso…"; }
  if (errorBox) errorBox.innerHTML = "";
  try {
    const { data, error } = await state.supabase.functions.invoke("invite-user", {
      body: { action: "delete_user", user_id: profile.id },
    });
    if (error) throw new Error(await inviteErrorMessage(error));
    if (data && data.error) throw new Error(data.error);
    const label = profile.full_name
      ? `${profile.full_name} (${profile.email})` : profile.email;
    closeModal();
    toast(`Account eliminato: ${label}.`, "success");
    await loadData();
    renderApp();
    const box = document.getElementById("profiles-result");
    if (box) {
      box.innerHTML = `<div class="form-ok">🗑️ Account eliminato definitivamente: ` +
        `${esc(label)}. Questa persona non può più entrare nel portale.</div>`;
    }
  } catch (error) {
    const message = friendlyError(error);
    if (errorBox) {
      errorBox.innerHTML = `<div class="form-error" role="alert">${esc(message)}</div>`;
    } else {
      toast(message, "error");
    }
    if (submit) { submit.disabled = false; submit.textContent = "🗑️ Elimina definitivamente"; }
  }
}

/* --------------------------- Eventi globali --------------------------- */

if (typeof document !== "undefined") {
  document.addEventListener("pointerdown", () => armHistoryGuardOnGesture(), true);
  document.addEventListener("click", async (event) => {
    const el = event.target.closest("[data-action]");
    if (!el) return;
    const action = el.dataset.action;

    // Cambiare sezione/uscire con un modulo in pagina compilato e non
    // salvato (impostazioni, invito, password): prima conferma.
    if (pageFormDirty && ["goto", "more-goto", "open-vehicle", "logout", "reload", "toggle-simple"].includes(action)) {
      const sameView = (action === "goto" || action === "more-goto") && el.dataset.view === state.view;
      if (!sameView) {
        const discard = await askDiscardConfirm(
          `Hai modificato ${pageFormDirty} e non hai salvato: cambiando sezione le modifiche andranno perse.`);
        if (!discard) return;
        pageFormDirty = "";
      }
    }

    switch (action) {
      case "reload":
        window.location.reload();
        break;
      case "goto":
        navigateTo(el.dataset.view);
        break;
      case "more-menu":
        openMoreMenu();
        break;
      case "more-goto":
        closeModal();
        navigateTo(el.dataset.view);
        break;
      case "settings-toggle":
        if (isAdmin()) openSettingsSection(el.dataset.id, { toggle: true });
        break;
      case "settings-open":
        if (isAdmin()) openSettingsSection(el.dataset.id);
        break;
      case "activity-refresh":
        if (canViewHistory()) loadActivityLog(true);
        break;
      case "activity-more":
        if (canViewHistory()) loadActivityLog(false);
        break;
      case "open-vehicle":
        navigateTo("veicolo", el.dataset.id);
        break;
      case "panoramica-filter":
        state.panoramicaFilter = el.dataset.filter;
        renderApp();
        break;
      case "toggle-simple":
        navigateTo(state.view, state.selectedVehicleId,
          { simple: !isSimpleView(), force: true });
        break;
      case "simple-filter":
        state.simpleFilter = state.simpleFilter === el.dataset.filter ? "tutti" : el.dataset.filter;
        renderApp();
        break;
      case "logout":
        await state.supabase.auth.signOut();
        resetHistoryForLogout();
        state.profile = null;
        state.session = null;
        state.authMode = "login";
        renderLogin("", "Sei uscito dal portale. A presto!");
        break;
      case "forgot-password":
        state.authMode = "forgot";
        renderLogin();
        break;
      case "back-to-login":
        state.authMode = "login";
        renderLogin();
        break;
      case "close-modal":
        await requestCloseModal();
        break;
      case "backdrop":
        // Click fuori dalla finestra: NON chiude mai niente, così un
        // tocco sbagliato non fa perdere il lavoro in corso.
        if (event.target === el) {
          toast(modalBusyMessage()
            || "La finestra resta aperta: per chiuderla usa il pulsante Annulla.", "error");
        }
        break;
      case "new-vehicle":
        if (canEdit()) openVehicleForm(null);
        break;
      case "edit-vehicle": {
        const vehicle = vehicleById(el.dataset.id);
        if (canEdit() && vehicle) openVehicleForm(vehicle);
        break;
      }
      case "archive-vehicle":
        if (canEdit()) await setVehicleArchived(el.dataset.id, true);
        break;
      case "restore-vehicle":
        if (canEdit()) await setVehicleArchived(el.dataset.id, false);
        break;
      case "pick-icon": {
        modalDirty = true;
        selectIconInForm(el.dataset.icon);
        const form = document.getElementById("vehicle-form");
        if (form) form.dataset.iconTouched = "1";
        break;
      }
      case "remove-vehicle-photo": {
        const form = document.getElementById("vehicle-form");
        modalDirty = true;
        if (form) form.dataset.removePhoto = "1";
        const preview = document.getElementById("vehicle-photo-preview");
        if (preview) preview.innerHTML = `<div class="hint">La foto verrà rimossa al salvataggio: si vedrà l'icona scelta.</div>`;
        break;
      }
      case "new-permit":
        if (canEdit()) openPermitForm(el.dataset.id, null, "new");
        break;
      case "scan-permit":
        if (canEdit()) openScanForm(el.dataset.id || null);
        break;
      case "scan-manual":
        if (canEdit() && pendingScan) openScanConfirmForm();
        break;
      case "scan-bulk":
        if (canEdit()) openBulkForm();
        break;
      case "bulk-pick": {
        const input = document.getElementById("bulk-files");
        if (input) input.click();
        break;
      }
      case "bulk-resume-draft": {
        const draft = loadBulkDraft();
        if (!draft) { toast("Bozza non trovata.", "error"); openBulkForm(); break; }
        bulkState = { rows: draft.rows, classifications: [], cancelRequested: false,
                      saving: false, truncated: false, cancelled: false };
        openBulkReview();
        break;
      }
      case "bulk-discard-draft": {
        const ok = await askDiscardConfirm(
          "Eliminare la bozza con i permessi già letti? I dati letti andranno persi.");
        if (ok) { clearBulkDraft(); openBulkForm(); }
        break;
      }
      case "bulk-reattach-pick": {
        const input = document.getElementById("bulk-reattach-files");
        if (input) input.click();
        break;
      }
      case "bulk-cancel-read":
        if (bulkState) {
          bulkState.cancelRequested = true;
          el.disabled = true;
          el.textContent = "Annullo dopo questo file…";
        }
        break;
      case "bulk-save":
        if (canEdit()) await saveBulkRows();
        break;
      case "bulk-retry":
        if (canEdit()) { openBulkReview(); await saveBulkRows(true); }
        break;
      case "bulk-review":
        if (canEdit()) openBulkReview();
        break;
      case "bulk-close-summary": {
        const guardMsg = modalGuardMessage();
        if (guardMsg && !(await askDiscardConfirm(guardMsg))) break;
        if (!bulkState || !bulkState.rows.some((r) => !r.saved)) clearBulkDraft();
        bulkState = null;
        closeModal();
        navigateTo("veicoli");
        break;
      }
      case "edit-permit": {
        const permit = state.permits.find((p) => p.id === el.dataset.id);
        if (canEdit() && permit) openPermitForm(permit.vehicle_id, permit, "edit");
        break;
      }
      case "renew-permit": {
        const permit = state.permits.find((p) => p.id === el.dataset.id);
        if (canEdit() && permit) openPermitForm(permit.vehicle_id, permit, "renew");
        break;
      }
      case "delete-permit":
        if (canEdit()) await deletePermit(el.dataset.id);
        break;
      case "open-permit-file":
        await openPermitFile(el.dataset.id);
        break;
      case "add-documents":
        if (canEdit()) openDocumentsForm(el.dataset.id);
        break;
      case "doc-remove-row":
        if (docUpload && !documentsBusy) {
          docUpload.rows.splice(Number(el.dataset.index), 1);
          renderDocUploadList();
        }
        break;
      case "open-document-file":
        await openDocumentFile(el.dataset.id);
        break;
      case "rename-document":
        if (canEdit()) openRenameDocument(el.dataset.id);
        break;
      case "delete-document":
        if (canEdit()) await deleteDocument(el.dataset.id);
        break;
      case "menu-move":
        if (isAdmin()) await moveMenuSection(el.dataset.view, Number(el.dataset.dir));
        break;
      case "add-category":
        if (isAdmin()) openCategoryForm(null);
        break;
      case "edit-category": {
        const cat = vehicleCategories().find(c=>c.id===el.dataset.id);
        if (isAdmin() && cat) openCategoryForm(cat);
        break;
      }
      case "delete-category":
        if (isAdmin()) await deleteCategory(el.dataset.id);
        break;
      case "confirm-delete-category":
        if (isAdmin()) await confirmDeleteCategory(el.dataset.id);
        break;
      case "add-combo-vehicle":
        if (isAdmin()) openComboVehicleForm(null, el.dataset.kind);
        break;
      case "edit-combo-vehicle": {
        const v=[...comboVehicles("tractor"),...comboVehicles("trailer")].find(x=>x.id===el.dataset.id);
        if (isAdmin() && v) openComboVehicleForm(v);
        break;
      }
      case "delete-combo-vehicle":
        if (isAdmin()) await deleteComboVehicle(el.dataset.id);
        break;
      case "confirm-delete-combo-vehicle":
        if (isAdmin()) await confirmDeleteComboVehicle(el.dataset.id);
        break;
      case "add-ttpcp":
        if (isAdmin()) openTtpсpForm(null);
        break;
      case "edit-ttpcp": {
        const r=ttpcpRows().find(x=>x.id===el.dataset.id);
        if (isAdmin() && r) openTtpсpForm(r);
        break;
      }
      case "delete-ttpcp":
        if (isAdmin()) await deleteTtpсp(el.dataset.id);
        break;
      case "confirm-delete-ttpcp":
        if (isAdmin()) await confirmDeleteTtpсp(el.dataset.id);
        break;
      case "add-contact":
        if (isAdmin()) openContactForm(null);
        break;
      case "edit-contact": {
        const c=contactRows().find(x=>x.id===el.dataset.id);
        if (isAdmin() && c) openContactForm(c);
        break;
      }
      case "delete-contact":
        if (isAdmin()) await deleteContact(el.dataset.id);
        break;
      case "confirm-delete-contact":
        if (isAdmin()) await confirmDeleteContact(el.dataset.id);
        break;
      case "add-book":
        if (canEdit()) openBookForm();
        break;
      case "open-book-file":
        await openBookViewer(el.dataset.id, 1, "");
        break;
      case "open-book-page":
        await openBookViewer(el.dataset.id, el.dataset.page, state.bookSearch);
        break;
      case "book-viewer-prev":
        if (bookViewer) goToBookPage(bookViewer.page - 1);
        break;
      case "book-viewer-next":
        if (bookViewer) goToBookPage(bookViewer.page + 1);
        break;
      case "book-viewer-zoom-in":
        if (bookViewer) { bookViewer.zoom = Math.min(3, bookViewer.zoom * 1.25); goToBookPage(bookViewer.page); }
        break;
      case "book-viewer-zoom-out":
        if (bookViewer) { bookViewer.zoom = Math.max(0.5, bookViewer.zoom / 1.25); goToBookPage(bookViewer.page); }
        break;
      case "book-viewer-zoom-fit":
        if (bookViewer) { bookViewer.zoom = 1; goToBookPage(bookViewer.page); }
        break;
      case "book-viewer-newtab":
        if (bookViewer) await openBookFileNewTab(bookViewer.book.id, bookViewer.page);
        break;
      case "rename-book":
        if (canEdit()) openRenameBook(el.dataset.id);
        break;
      case "delete-book":
        if (canEdit()) await deleteBook(el.dataset.id);
        break;
      case "book-tab":
        state.bookTab = el.dataset.tab === "libro" ? "libro" : "oggetti";
        renderApp();
        break;
      case "open-book-object": {
        const obj = bookObjects()[Number(el.dataset.index)];
        const mainBook = mainTechnicalBook();
        if (!obj) break;
        if (!mainBook) {
          toast("Il libro tecnico non è ancora caricato nel portale: caricalo nella scheda «Libro e ricerca».", "error");
          break;
        }
        await openBookViewer(mainBook.id, obj.start, "", obj);
        break;
      }
      case "book-search-run":
        await runBookSearch();
        break;
      case "send-test-email":
        sendTestEmail();
        break;
      case "deactivate-profile":
        if (isAdmin()) await setProfileActive(el.dataset.id, false);
        break;
      case "activate-profile":
        if (isAdmin()) await setProfileActive(el.dataset.id, true);
        break;
      case "delete-profile":
        if (isAdmin()) openDeleteAccount(el.dataset.id);
        break;
    }
  });

  window.addEventListener("popstate", (event) => {
    handlePopState(event).catch(() => { /* navigazione già coerente */ });
  });

  document.addEventListener("keydown", async (event) => {
    if (bookViewer && (event.key === "ArrowRight" || event.key === "ArrowLeft")
        && !(event.target && /INPUT|TEXTAREA|SELECT/.test(event.target.tagName || ""))) {
      goToBookPage(bookViewer.page + (event.key === "ArrowRight" ? 1 : -1));
      return;
    }
    if (event.key !== "Escape") return;
    if (exitConfirmOpen) {
      const stay = document.getElementById("exit-stay");
      if (stay) stay.click();
      return;
    }
    if (confirmOverlayResolve) {
      const overlay = document.getElementById("confirm-overlay");
      if (overlay) overlay.click(); // click fuori dalla conferma = resta
      return;
    }
    if (confirmModalResolve) { closeModal(); confirmModalResolve(false); return; }
    if ($modalRoot.innerHTML) await requestCloseModal();
  });

  // Chiusura/ricarica pagina con lavoro non salvato: avviso del browser.
  window.addEventListener("beforeunload", (event) => {
    if (modalBusyMessage() || modalGuardMessage() || pageFormDirty) {
      event.preventDefault();
      event.returnValue = "";
    }
  });

  // Ricerca/filtri veicoli e anteprima foto: aggiornamenti senza re-render
  // completo, così la ricerca non perde il focus mentre si scrive.
  document.addEventListener("input", (event) => {
    if (event.target.closest && event.target.closest("#modal-root")) modalDirty = true;
    const pageForm = event.target.closest && event.target.closest("form");
    if (pageForm && PAGE_FORM_LABELS[pageForm.id]) pageFormDirty = PAGE_FORM_LABELS[pageForm.id];
    if (event.target.id === "vehicle-search") {
      state.vehicleSearch = event.target.value;
      refreshVehicleResults();
    } else if (event.target.id === "activity-search") {
      state.activity.search = event.target.value;
      refreshActivityResults();
      clearTimeout(state.activity._searchTimer);
      state.activity._searchTimer = setTimeout(() => loadActivityLog(true), 350);
    } else if (event.target.id === "ttpcp-search") {
      state.ttpcpSearch = event.target.value;
      refreshTtpсpResults();
    } else if (event.target.id === "book-object-search") {
      state.bookObjectSearch = event.target.value;
      refreshBookObjects();
    } else if (event.target.id === "book-search") {
      state.bookSearch = event.target.value;
      clearTimeout(state._bookSearchTimer);
      state._bookSearchTimer = setTimeout(() => runBookSearch(), 450);
    } else if (event.target.id === "simple-search") {
      state.simpleSearch = event.target.value;
      refreshSimpleResults();
    } else if (event.target.id === "simple-vehicle-search") {
      state.simpleSearch = event.target.value;
      const cursor = event.target.selectionStart;
      renderApp();
      const input = document.getElementById("simple-vehicle-search");
      if (input) {
        input.focus();
        try { input.setSelectionRange(cursor, cursor); } catch (e) { /* ricerca già aggiornata */ }
      }
    } else if (event.target.dataset && event.target.dataset.docName !== undefined && docUpload) {
      const row = docUpload.rows[Number(event.target.dataset.docName)];
      if (row && !row.done) row.name = event.target.value;
    } else if (event.target.dataset && event.target.dataset.bulkField && bulkState) {
      const row = bulkState.rows[Number(event.target.dataset.bulkIndex)];
      if (row && !row.saved) {
        row.fields[event.target.dataset.bulkField] = event.target.value;
        refreshBulkMeta();
      }
    }
  });

  document.addEventListener("change", async (event) => {
    const el = event.target;
    if (el.closest && el.closest("#modal-root")) modalDirty = true;
    const changedForm = el.closest && el.closest("form");
    if (changedForm && PAGE_FORM_LABELS[changedForm.id]) pageFormDirty = PAGE_FORM_LABELS[changedForm.id];
    if (el.id === "activity-action-filter") {
      state.activity.actionFilter = el.value;
      loadActivityLog(true);
    } else if (el.id === "activity-entity-filter") {
      state.activity.entityFilter = el.value;
      loadActivityLog(true);
    } else if (el.id === "vehicle-type-filter") {
      state.vehicleTypeFilter = el.value;
      refreshVehicleResults();
    } else if (el.id === "vehicle-status-filter") {
      state.vehicleStatusFilter = el.value;
      refreshVehicleResults();
    } else if (el.id === "show-archived") {
      state.showArchivedVehicles = el.checked;
      refreshVehicleResults();
    } else if (el.id === "vehicle-type") {
      const wrap = document.getElementById("vehicle-custom-type-wrap");
      if (wrap) wrap.hidden = el.value !== "altro";
      const form = document.getElementById("vehicle-form");
      // L'icona segue il tipo, finché l'admin non la sceglie a mano.
      if (form && form.dataset.iconTouched !== "1") {
        selectIconInForm(defaultIconForType(el.value));
      }
      if (el.value === "altro") {
        const custom = document.getElementById("vehicle-custom-type");
        if (custom) custom.focus();
      }
    } else if (el.id === "vehicle-photo") {
      const file = el.files[0];
      const preview = document.getElementById("vehicle-photo-preview");
      const form = document.getElementById("vehicle-form");
      if (file && preview) {
        if (form) form.dataset.removePhoto = "";
        preview.innerHTML = `<div class="photo-preview"><img alt="Anteprima foto veicolo" src="${URL.createObjectURL(file)}" /></div>
          <div class="hint">Anteprima: la foto sostituirà l'icona dopo il salvataggio.</div>`;
      }
    } else if (el.id === "bulk-reattach-files" && bulkState) {
      const matched = matchBulkFiles(bulkState.rows, el.files);
      const missing = bulkState.rows.filter((r) => r.fileMissing && !r.saved).length;
      toast(matched
        ? `File riagganciati: ${matched}.${missing ? ` Ne mancano ancora ${missing}.` : " Tutti riagganciati!"}`
        : "Nessun file corrisponde per nome: riselezionali uno a uno nelle schede qui sotto.",
        matched && !missing ? "success" : "error");
      openBulkReview();
    } else if (el.dataset && el.dataset.bulkReattach !== undefined && bulkState) {
      const row = bulkState.rows[Number(el.dataset.bulkReattach)];
      const file = el.files && el.files[0];
      if (row && file) {
        row.file = file;
        row.fileName = file.name;
        row.fileSize = file.size;
        row.fileMissing = false;
        if (/riselezionare/i.test(row.fileError || "")) row.fileError = "";
        toast("File riagganciato.", "success");
        openBulkReview();
      }
    } else if (el.id === "bulk-files") {
      if (canEdit()) await handleBulkFiles(el.files);
    } else if (el.dataset && el.dataset.bulkInclude !== undefined && bulkState) {
      const row = bulkState.rows[Number(el.dataset.bulkInclude)];
      if (row && !row.saved) { row.included = el.checked; refreshBulkMeta(); }
    } else if (el.id === "bulk-confirm") {
      refreshBulkMeta();
    } else if (el.dataset && el.dataset.bulkField && bulkState) {
      const row = bulkState.rows[Number(el.dataset.bulkIndex)];
      if (row && !row.saved) {
        row.fields[el.dataset.bulkField] = el.value;
        refreshBulkMeta();
      }
    } else if (el.id === "documents-files") {
      if (canEdit()) handleDocumentsFiles(el.files);
      el.value = "";
    } else if (el.id === "book-file") {
      if (canEdit()) handleBookFile(el.files[0]);
    } else if (el.id === "book-object-category") {
      state.bookObjectCategory = el.value;
      state.bookObjectChapter = "tutti";
      renderApp();
    } else if (el.id === "book-object-chapter") {
      state.bookObjectChapter = el.value;
      refreshBookObjects();
    } else if (el.id === "book-search-book") {
      state.bookSearchBookId = el.value;
      if (state.bookSearch.trim()) await runBookSearch();
    } else if (el.id === "scan-file") {
      if (canEdit()) await handleScanFile(el.files[0]);
    } else if (el.id === "scan-vehicle-choice") {
      const wrap = document.getElementById("scan-new-vehicle");
      if (wrap) wrap.hidden = el.value !== "new";
    } else if (el.id === "combo-tractor") {
      state.comboTractorId = el.value; renderApp();
    } else if (el.id === "combo-trailer") {
      state.comboTrailerId = el.value; renderApp();
    } else if (el.id === "combo-permit44") {
      state.comboPermit44 = el.checked; renderApp();
    } else if (el.id === "combo-rule-tractor") {
      state.comboRuleTractorId = el.value; renderApp();
    } else if (el.dataset && el.dataset.menuVisible) {
      if (isAdmin()) {
        const cfg = menuConfig().map(r=>r.view===el.dataset.menuVisible?{...r,visible:el.checked}:r);
        await saveMenuConfig(cfg);
      }
    } else if (el.dataset && el.dataset.combo44) {
      if (isAdmin()) await saveComboTrailer44(el.dataset.combo44, el.checked, el);
    } else if (el.dataset && el.dataset.comboRule) {
      if (isAdmin()) await saveComboRule(el.dataset.comboRule, el.value);
    } else if (el.dataset && el.dataset.profileRole) {
      if (isAdmin()) await changeProfileRole(el.dataset.profileRole, el.value, el);
    } else if (el.dataset && el.dataset.profileHistory) {
      if (isAdmin()) await setProfileHistory(el.dataset.profileHistory, el.checked, el);
    }
  });

  document.addEventListener("submit", async (event) => {
    event.preventDefault();
    const form = event.target;
    const sb = state.supabase;

    if (form.id === "login-form") {
      const email = document.getElementById("login-email").value.trim().toLowerCase();
      const password = document.getElementById("login-password").value;
      const { error } = await sb.auth.signInWithPassword({ email, password });
      if (error) renderLogin(friendlyError(error));
      // In caso di successo interviene onAuthStateChange -> loadAndRender.
    } else if (form.id === "forgot-form") {
      const email = document.getElementById("forgot-email").value.trim().toLowerCase();
      const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: siteUrl() });
      if (error) renderForgotPassword(friendlyError(error));
      else {
        state.authMode = "login";
        renderLogin("", `Se l'email ${email} ha un account, riceverai un link per scegliere una nuova password. Controlla anche lo spam.`);
      }
    } else if (form.id === "set-password-form") {
      const p1 = document.getElementById("new-password").value;
      const p2 = document.getElementById("new-password-2").value;
      if (p1 !== p2) { renderSetPassword("Le due password non coincidono: riprova."); return; }
      const { error } = await sb.auth.updateUser({ password: p1 });
      if (error) { renderSetPassword(friendlyError(error)); return; }
      state.needsPasswordSetup = false;
      window.history.replaceState(null, "", window.location.pathname + window.location.search);
      toast("Password impostata. Benvenuto!", "success");
      await loadAndRender();
    } else if (form.id === "change-password-form") {
      const p1 = document.getElementById("change-password").value;
      const p2 = document.getElementById("change-password-2").value;
      if (p1 !== p2) { toast("Le due password non coincidono: riprova.", "error"); return; }
      const { error } = await sb.auth.updateUser({ password: p1 });
      if (error) toast(friendlyError(error), "error");
      else { toast("Password aggiornata.", "success"); pageFormDirty = ""; form.reset(); }
    } else if (form.id === "vehicle-form") {
      if (canEdit()) await saveVehicleForm(form);
    } else if (form.id === "documents-form") {
      if (canEdit()) await saveDocumentsForm();
    } else if (form.id === "book-form") {
      if (canEdit()) await saveBookForm();
    } else if (form.id === "rename-book-form") {
      if (canEdit()) await saveRenameBook(form);
    } else if (form.id === "rename-document-form") {
      if (canEdit()) await saveRenameDocument(form);
    } else if (form.id === "permit-form") {
      if (canEdit()) await savePermitForm(form);
    } else if (form.id === "scan-confirm-form") {
      if (canEdit()) await saveScanConfirmForm();
    } else if (form.id === "notification-settings-form") {
      if (isAdmin()) await saveNotificationSettings(form);
    } else if (form.id === "invite-form") {
      if (isAdmin()) await inviteUser(form);
    } else if (form.id === "category-form") {
      if (isAdmin()) await saveCategoryForm();
    } else if (form.id === "combo-vehicle-form") {
      if (isAdmin()) await saveComboVehicleForm();
    } else if (form.id === "ttpcp-form") {
      if (isAdmin()) await saveTtpсpForm();
    } else if (form.id === "contact-form") {
      if (isAdmin()) await saveContactForm();
    } else if (form.id === "delete-account-form") {
      if (isAdmin()) await deleteAccount(form);
    }
  });

  let dragMenuView = null;
  document.addEventListener("dragstart", (event) => {
    const row = event.target.closest && event.target.closest("[data-menu-row]");
    dragMenuView = row ? row.dataset.menuRow : null;
  });
  document.addEventListener("dragover", (event) => {
    if (dragMenuView && event.target.closest && event.target.closest("[data-menu-row]")) event.preventDefault();
  });
  document.addEventListener("drop", async (event) => {
    const row = event.target.closest && event.target.closest("[data-menu-row]");
    if (!dragMenuView || !row || !isAdmin()) return;
    event.preventDefault();
    const cfg = menuConfig();
    const from = cfg.findIndex(r=>r.view===dragMenuView);
    const to = cfg.findIndex(r=>r.view===row.dataset.menuRow);
    dragMenuView = null;
    if (from<0||to<0||from===to) return;
    const [moved] = cfg.splice(from,1); cfg.splice(to,0,moved);
    await saveMenuConfig(cfg);
  });

  init().catch((error) => renderFatal(friendlyError(error)));
}
