// ============================================================================
// Edge Function "notify-expiries" — email di preavviso sulle scadenze dei
// permessi speciali eccezionali.
//
// Viene chiamata UNA volta al giorno dal cron (pg_cron + pg_net su
// Supabase, oppure uno scheduler esterno — vedi README, passo 8).
// Legge le impostazioni dalla tabella notification_settings (preavvisi
// in giorni, es. 30/14/7/3, e indirizzi destinatari) e avvisa per i
// permessi attivi di veicoli non archiviati che stanno per scadere.
//
// LOGICA ANTI-DOPPIONI (il punto delicato, ragionato così):
//   * Per ogni permesso si calcola days_until = giorni da oggi
//     (data Europe/Zurich) alla scadenza.
//   * PERMESSI GIÀ SCADUTI (days_until < 0, attivi, veicolo non
//     archiviato): promemoria OGNI GIORNO finché restano scaduti nel
//     portale (rinnovo o archiviazione lo fermano), se l'interruttore
//     "Promemoria giornaliero permessi scaduti" è attivo (default sì).
//     Una sola email di riepilogo al giorno con tutti gli scaduti,
//     dal più vecchio, separata dalle email di preavviso: l'oggetto
//     "SCADUTO" si distingue a colpo d'occhio. Nel log il promemoria
//     di un giorno è registrato con warning_days = days_until (numero
//     negativo, es. -3 = scaduto da 3 giorni): la chiave unica
//     (permit_id, warning_days, expiry_date) blocca i doppioni nello
//     stesso giorno, ma il giorno dopo days_until cambia (-4) e il
//     promemoria riparte. Se il cron salta un giorno, il giorno dopo
//     parte comunque un solo promemoria aggiornato.
//   * Una soglia W è "matura" quando days_until <= W. Normalmente le
//     soglie maturano una alla volta (30, poi 14, poi 7, poi 3) e
//     parte un'email per soglia, come desiderato.
//   * Se il cron salta un giorno, o la funzione viene attivata quando
//     un permesso è già sotto più soglie (es. mancano 5 giorni e non
//     è mai partita nessuna email: soglie mature 30/14/7), NON parte
//     una raffica di email: si invia solo la soglia matura PIÙ PICCOLA
//     (la più urgente, nell'esempio 7). Le soglie più grandi e ormai
//     superate vengono saltate per sempre; quelle future (3) partiranno
//     regolarmente. L'email dice comunque i giorni reali rimanenti.
//   * Ogni invio viene "prenotato" PRIMA di spedire, inserendo una
//     riga in notification_log con chiave unica
//     (permit_id, warning_days, expiry_date) e ignorando i conflitti:
//     se due esecuzioni girano insieme, solo quella che inserisce il
//     log spedisce l'email, l'altra salta il permesso. Se poi la
//     spedizione fallisce, le righe di log prenotate vengono cancellate
//     così il giorno dopo si riprova (recupero automatico).
//   * Se la soglia più urgente risulta già nel log, il permesso viene
//     saltato del tutto: non si mandano mai soglie "vecchie" dopo una
//     più urgente già notificata.
//   * Al rinnovo il nuovo permesso ha una nuova expiry_date (e di
//     solito è una nuova riga): le soglie ripartono da zero.
//   * Permessi dovuti con la stessa soglia nello stesso giorno vengono
//     raggruppati in UNA email di riepilogo; se è uno solo, l'email è
//     singola e dettagliata. Al massimo una email per soglia al giorno.
//
// Sicurezza:
//   * "Verify JWT" va DISATTIVATO per questa funzione (il cron non ha
//     un utente loggato): la protezione è l'header x-cron-secret, che
//     deve essere uguale al secret CRON_SECRET impostato su Supabase.
//     Se CRON_SECRET manca, la funzione rifiuta tutto (fail closed).
//   * Nessun segreto in questo file: CRON_SECRET, BREVO_API_KEY, RESEND_API_KEY e gli
//     altri valori stanno nei Secrets delle Edge Functions su Supabase.
//   * I dati si leggono dal database con la service role: del body
//     della richiesta ci si fida solo per l'eventuale { test: true }.
//
// Invio email: Brevo se è impostato il secret BREVO_API_KEY
//   (mittente verificato sacha@vismara.ch, consegna anche ai
//   colleghi), altrimenti fallback Resend con RESEND_API_KEY.
//   * NOTIFY_FROM_EMAIL (opzionale) mittente "Nome <email>";
//     default Brevo: "Camillo Vismara SA <sacha@vismara.ch>".
//   * NOTIFY_REPLY_TO   (opzionale) indirizzo per le risposte.
//
// Email di prova: POST con body { "test": true } e header
// x-cron-secret, oppure dal portale con il JWT di un amministratore
// attivo (pulsante «📧 Invia email di prova» in Impostazioni):
// manda un'email di prova ai destinatari impostati (anche se le
// notifiche sono disattivate) senza scrivere nulla nel log. La
// chiamata normale del cron resta protetta solo da x-cron-secret.
//
// Deploy una tantum dalla dashboard Supabase (vedi README, passo 7):
//   Edge Functions -> Deploy a new function -> nome: notify-expiries
//   -> incolla tutto questo file -> Deploy, con "Verify JWT" SPENTO.
// ============================================================================

import { createClient } from "jsr:@supabase/supabase-js@2";

const SITE_URL =
  "https://camillo-vismara-sa.github.io/permessi-speciali/";
const DEFAULT_FROM = "Permessi Speciali <onboarding@resend.dev>";

interface VehicleRow {
  id: string;
  type: string | null;
  name: string | null;
  brand: string | null;
  model: string | null;
  plate: string | null;
  fleet_number: string | null;
  is_archived: boolean;
}

interface PermitRow {
  id: string;
  vehicle_id: string;
  name: string | null;
  issuer: string | null;
  permit_number: string | null;
  expiry_date: string;
  length_m: number | string | null;
  width_m: number | string | null;
  height_m: number | string | null;
  weight_t: number | string | null;
  axle_load_t: number | string | null;
  other_derogations: string | null;
  status: string;
  vehicles: VehicleRow | null;
}

interface SettingsRow {
  id: number;
  enabled: boolean;
  warning_days: number[] | null;
  recipients: string[] | null;
  orange_threshold_days: number;
  // Può mancare finché non è eseguita la migrazione
  // migrazione-promemoria-scaduti.sql: in quel caso vale true.
  expired_reminders_enabled?: boolean | null;
}

/** Un permesso dovuto, con la soglia da notificare e i giorni rimanenti. */
interface DuePermit {
  permit: PermitRow;
  warningDays: number;
  daysUntil: number;
}

const corsHeaders = {
  "Access-Control-Allow-Origin": "https://camillo-vismara-sa.github.io",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-cron-secret",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function jsonResponse(body: Record<string, unknown>, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

// Log server senza segreti: solo codice/messaggio dell'errore Supabase.
function logServerError(label: string, err: unknown): void {
  const e = (err || {}) as Record<string, unknown>;
  console.error(label, JSON.stringify({
    code: e.code ?? null,
    message: e.message ?? String(err),
    details: e.details ?? null,
    hint: e.hint ?? null,
    status: e.status ?? null,
    name: e.name ?? null,
  }));
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

/** "2026-12-24" -> "24/12/2026" (senza passare da Date, niente fusi orari). */
function formatDate(isoDate: string): string {
  const [year, month, day] = String(isoDate || "").slice(0, 10).split("-");
  if (!year || !month || !day) return String(isoDate || "");
  return `${day}/${month}/${year}`;
}

/** Data di oggi a Zurigo come "YYYY-MM-DD" (il cron gira in UTC). */
function todayInZurich(): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Zurich",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const get = (type: string) =>
    parts.find((p) => p.type === type)?.value || "";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

/** Giorni interi da fromIso a toIso (date "YYYY-MM-DD", calcolo in UTC). */
function daysBetween(fromIso: string, toIso: string): number {
  const toUtc = (iso: string) => {
    const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
    return Date.UTC(y, m - 1, d);
  };
  return Math.round((toUtc(toIso) - toUtc(fromIso)) / 86_400_000);
}

/** "YYYY-MM-DD" + n giorni -> "YYYY-MM-DD". */
function addDays(iso: string, days: number): string {
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d + days));
  return date.toISOString().slice(0, 10);
}

/** Confronto a tempo (quasi) costante per il secret del cron. */
function secretMatches(provided: string, expected: string): boolean {
  if (!provided || provided.length !== expected.length) return false;
  let diff = 0;
  for (let i = 0; i < provided.length; i++) {
    diff |= provided.charCodeAt(i) ^ expected.charCodeAt(i);
  }
  return diff === 0;
}

/** Numero con virgola decimale italiana, senza zeri inutili. */
function formatNumber(value: number | string | null): string | null {
  if (value === null || value === undefined || value === "") return null;
  const num = Number(value);
  if (!Number.isFinite(num)) return null;
  return String(num).replace(".", ",");
}

function vehicleLabel(vehicle: VehicleRow | null): string {
  if (!vehicle) return "Veicolo";
  const parts = [vehicle.name, vehicle.brand, vehicle.model]
    .map((p) => (p || "").trim())
    .filter(Boolean);
  // Evita doppioni se name contiene già marca/modello in modo identico.
  const unique = [...new Set(parts)];
  return unique.join(" ") || (vehicle.type || "").trim() || "Veicolo";
}

function daysLabel(daysUntil: number): string {
  if (daysUntil < 0) {
    const overdue = Math.abs(daysUntil);
    return `⚠️ SCADUTO da ${overdue} ${overdue === 1 ? "giorno" : "giorni"}`;
  }
  if (daysUntil === 0) return "scade OGGI";
  if (daysUntil === 1) return "scade domani (1 giorno)";
  return `scade tra ${daysUntil} giorni`;
}

/**
 * Permessi dovuti per i PREAVVISI: per ognuno la soglia matura più
 * piccola (più urgente); se già nel log, si salta del tutto.
 * Funzione pura, testabile con date finte.
 */
function selectDuePermits(
  permits: PermitRow[],
  today: string,
  warningDays: number[],
  alreadyLogged: Set<string>,
): { dueByThreshold: Map<number, DuePermit[]>; skipped: number } {
  const dueByThreshold = new Map<number, DuePermit[]>();
  let skipped = 0;
  for (const permit of permits) {
    const daysUntil = daysBetween(today, permit.expiry_date);
    if (daysUntil < 0) continue; // scaduto: lo gestisce il promemoria
    const mature = warningDays.filter((w) => daysUntil <= w);
    if (!mature.length) continue;
    const threshold = Math.min(...mature);
    const key = `${permit.id}|${threshold}|${permit.expiry_date}`;
    if (alreadyLogged.has(key)) {
      skipped++;
      continue;
    }
    const group = dueByThreshold.get(threshold) || [];
    group.push({ permit, warningDays: threshold, daysUntil });
    dueByThreshold.set(threshold, group);
  }
  return { dueByThreshold, skipped };
}

/**
 * Permessi SCADUTI dovuti per il promemoria giornaliero: scadenza
 * prima di oggi, ordinati dal più vecchio. warningDays nel log =
 * daysUntil (negativo): stesso giorno = stessa chiave = niente
 * doppioni; giorno dopo = chiave nuova = promemoria nuovo.
 * Funzione pura, testabile con date finte.
 */
function selectExpiredPermits(
  permits: PermitRow[],
  today: string,
  alreadyLogged: Set<string>,
): { due: DuePermit[]; skipped: number } {
  const due: DuePermit[] = [];
  let skipped = 0;
  const sorted = [...permits].sort((a, b) =>
    a.expiry_date < b.expiry_date ? -1 : a.expiry_date > b.expiry_date ? 1 : 0
  );
  for (const permit of sorted) {
    const daysUntil = daysBetween(today, permit.expiry_date);
    if (daysUntil >= 0) continue; // non ancora scaduto (oggi incluso)
    const key = `${permit.id}|${daysUntil}|${permit.expiry_date}`;
    if (alreadyLogged.has(key)) {
      skipped++; // promemoria di oggi già partito
      continue;
    }
    due.push({ permit, warningDays: daysUntil, daysUntil });
  }
  return { due, skipped };
}

/** Righe di dettaglio di un permesso, per corpo testo ed HTML. */
function permitLines(due: DuePermit): string[] {
  const { permit, daysUntil } = due;
  const vehicle = permit.vehicles;
  const lines: string[] = [];

  lines.push(`Veicolo: ${vehicleLabel(vehicle)}`);
  const plate = (vehicle?.plate || "").trim();
  const fleet = (vehicle?.fleet_number || "").trim();
  if (plate || fleet) {
    const bits: string[] = [];
    if (plate) bits.push(`targa ${plate}`);
    if (fleet) bits.push(`n. flotta ${fleet}`);
    lines.push(`Targa / flotta: ${bits.join(" · ")}`);
  }

  const permitName = (permit.name || "").trim() || "Permesso speciale";
  const permitNumber = (permit.permit_number || "").trim();
  lines.push(
    `Permesso: ${permitName}` +
      (permitNumber ? ` (n. ${permitNumber})` : ""),
  );
  const issuer = (permit.issuer || "").trim();
  if (issuer) lines.push(`Ente: ${issuer}`);

  lines.push(
    `Scadenza: ${formatDate(permit.expiry_date)} — ${daysLabel(daysUntil)}`,
  );

  const derogations: string[] = [];
  const length = formatNumber(permit.length_m);
  const width = formatNumber(permit.width_m);
  const height = formatNumber(permit.height_m);
  const weight = formatNumber(permit.weight_t);
  const axle = formatNumber(permit.axle_load_t);
  if (length) derogations.push(`lunghezza ${length} m`);
  if (width) derogations.push(`larghezza ${width} m`);
  if (height) derogations.push(`altezza ${height} m`);
  if (weight) derogations.push(`peso ${weight} t`);
  if (axle) derogations.push(`carico per asse ${axle} t`);
  const other = (permit.other_derogations || "").trim();
  if (other) derogations.push(other);
  if (derogations.length) {
    lines.push(`Deroghe: ${derogations.join("; ")}`);
  }

  return lines;
}

interface EmailMessage {
  to: string[];
  subject: string;
  text: string;
  html: string;
}

/** Estrae nome/email da "Nome <email>" o da una email semplice. */
function parseSender(
  value: string | undefined,
  defaultName: string,
  defaultEmail: string,
): { name: string; email: string } {
  const raw = (value || "").trim();
  const match = raw.match(/^(.*?)\s*<([^<>\s]+@[^<>\s]+)>$/);
  if (match) return { name: match[1].trim() || defaultName, email: match[2].trim() };
  if (/^[^\s@]+@[^\s@]+$/.test(raw)) return { name: defaultName, email: raw };
  return { name: defaultName, email: defaultEmail };
}

/**
 * Invia una email: Brevo se BREVO_API_KEY è configurata (mittente
 * verificato, consegna anche ai colleghi), altrimenti fallback Resend.
 * Ritorna un errore leggibile o null se ok. Nessun segreto nei log.
 */
async function sendEmail(message: EmailMessage): Promise<string | null> {
  const brevoKey = Deno.env.get("BREVO_API_KEY")?.trim();
  if (brevoKey) return sendEmailBrevo(message, brevoKey);
  return sendEmailResend(message);
}

async function sendEmailBrevo(
  message: EmailMessage,
  apiKey: string,
): Promise<string | null> {
  const sender = parseSender(
    Deno.env.get("NOTIFY_FROM_EMAIL"),
    "Camillo Vismara SA",
    "sacha@vismara.ch",
  );
  const replyTo = Deno.env.get("NOTIFY_REPLY_TO")?.trim();
  const body: Record<string, unknown> = {
    sender,
    to: message.to.map((email) => ({ email })),
    subject: message.subject,
    htmlContent: message.html,
  };
  if (message.text) body.textContent = message.text;
  if (replyTo) body.replyTo = { email: replyTo };

  let response: Response;
  try {
    response = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: {
        "api-key": apiKey,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(body),
    });
  } catch (err) {
    console.error("Brevo: errore di rete", err);
    return "Impossibile contattare il servizio email (Brevo).";
  }
  if (!response.ok) {
    const detail = (await response.text().catch(() => "")).slice(0, 500);
    console.error(`Brevo: HTTP ${response.status}`, detail);
    return `Invio email non riuscito (Brevo HTTP ${response.status}). ` +
      "Controlla BREVO_API_KEY e che il mittente sia verificato su Brevo.";
  }
  return null;
}

/** Fallback storico Resend, usato solo senza BREVO_API_KEY. */
async function sendEmailResend(message: EmailMessage): Promise<string | null> {
  const apiKey = Deno.env.get("RESEND_API_KEY");
  if (!apiKey) {
    return "Nessun servizio email configurato: imposta BREVO_API_KEY " +
      "(consigliato) oppure RESEND_API_KEY nei Secrets delle Edge Functions.";
  }
  const from = Deno.env.get("NOTIFY_FROM_EMAIL")?.trim() || DEFAULT_FROM;
  const replyTo = Deno.env.get("NOTIFY_REPLY_TO")?.trim();
  const body: Record<string, unknown> = {
    from,
    to: message.to,
    subject: message.subject,
    text: message.text,
    html: message.html,
  };
  if (replyTo) body.reply_to = replyTo;
  let response: Response;
  try {
    response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });
  } catch (err) {
    console.error("Resend: errore di rete", err);
    return "Impossibile contattare il servizio email (Resend).";
  }
  if (!response.ok) {
    const detail = (await response.text().catch(() => "")).slice(0, 500);
    console.error(`Resend: HTTP ${response.status}`, detail);
    return `Invio email non riuscito (Resend HTTP ${response.status}). ` +
      "Controlla API key e mittente/dominio verificato su Resend.";
  }
  return null;
}

/** Compone oggetto e corpo (testo + HTML) per un gruppo stessa soglia. */
function buildGroupEmail(
  group: DuePermit[],
  warningDays: number,
  recipients: string[],
): EmailMessage {
  const single = group.length === 1;
  const first = group[0];

  let subject: string;
  if (single) {
    const vehicle = vehicleLabel(first.permit.vehicles);
    const permitName = (first.permit.name || "").trim() ||
      "Permesso speciale";
    subject = first.daysUntil === 0
      ? `Permesso in scadenza OGGI: ${vehicle} – ${permitName} ` +
        `(${formatDate(first.permit.expiry_date)})`
      : `Permesso in scadenza tra ${first.daysUntil} ` +
        `${first.daysUntil === 1 ? "giorno" : "giorni"}: ${vehicle} – ` +
        `${permitName} (${formatDate(first.permit.expiry_date)})`;
  } else {
    subject = `Avviso scadenze: ${group.length} permessi in scadenza ` +
      `entro ${warningDays} giorni`;
  }

  const intro = single
    ? "Un permesso speciale eccezionale sta per scadere:"
    : `${group.length} permessi speciali eccezionali stanno per ` +
      `scadere (preavviso ${warningDays} giorni):`;
  const closing =
    "Apri il portale per i dettagli e per registrare il rinnovo " +
    "appena il nuovo permesso è disponibile.";

  const blocksText = group
    .map((due) => permitLines(due).join("\n"))
    .join("\n\n----------------------------------------\n\n");
  const text = `${intro}\n\n${blocksText}\n\n${closing}\n\n` +
    `Portale: ${SITE_URL}`;

  const blocksHtml = group
    .map((due) => {
      const lines = permitLines(due)
        .map(
          (line) =>
            `<p style="margin:0 0 6px">${escapeHtml(line)}</p>`,
        )
        .join("");
      return `<div style="border:1px solid #e5e7eb;border-radius:8px;` +
        `padding:14px 16px;margin:0 0 14px">${lines}</div>`;
    })
    .join("");

  const html = `<!doctype html>
<html lang="it"><body style="font-family:Arial,Helvetica,sans-serif;color:#1f2937;line-height:1.5">
<h2 style="margin:0 0 16px">${escapeHtml(subject)}</h2>
<p style="margin:0 0 16px">${escapeHtml(intro)}</p>
${blocksHtml}
<p style="margin:0 0 16px">${escapeHtml(closing)}</p>
<p style="margin:20px 0 0"><a href="${SITE_URL}" style="background:#b45309;color:#ffffff;padding:10px 18px;border-radius:8px;text-decoration:none">Apri il portale permessi</a></p>
<p style="margin:16px 0 0;color:#6b7280;font-size:13px">${SITE_URL}</p>
</body></html>`;

  return { to: recipients, subject, text, html };
}


/** Compone l'email di promemoria per i permessi SCADUTI (una al giorno). */
function buildExpiredEmail(
  group: DuePermit[],
  recipients: string[],
): EmailMessage {
  const single = group.length === 1;
  const first = group[0];
  const overdueLabel = (daysUntil: number) => {
    const overdue = Math.abs(daysUntil);
    return `${overdue} ${overdue === 1 ? "giorno" : "giorni"}`;
  };

  let subject: string;
  if (single) {
    const vehicle = vehicleLabel(first.permit.vehicles);
    const permitName = (first.permit.name || "").trim() ||
      "Permesso speciale";
    subject = `⚠️ Permesso SCADUTO da ${overdueLabel(first.daysUntil)}: ` +
      `${vehicle} – ${permitName} ` +
      `(scaduto il ${formatDate(first.permit.expiry_date)})`;
  } else {
    subject = `⚠️ ${group.length} permessi SCADUTI da rinnovare ` +
      `(il più vecchio da ${overdueLabel(first.daysUntil)})`;
  }

  const intro = single
    ? "Questo permesso speciale eccezionale è scaduto e risulta " +
      "ancora da rinnovare nel portale:"
    : `Questi ${group.length} permessi speciali eccezionali sono ` +
      "scaduti e risultano ancora da rinnovare nel portale " +
      "(dal più vecchio):";
  const closing =
    "Questo promemoria si ripete ogni giorno finché non registri " +
    "il rinnovo nel portale (o archivi il permesso). Apri il " +
    "portale per i dettagli.";

  const blocksText = group
    .map((due) => permitLines(due).join("\n"))
    .join("\n\n----------------------------------------\n\n");
  const text = `${intro}\n\n${blocksText}\n\n${closing}\n\n` +
    `Portale: ${SITE_URL}`;

  const blocksHtml = group
    .map((due) => {
      const lines = permitLines(due)
        .map(
          (line) =>
            `<p style="margin:0 0 6px">${escapeHtml(line)}</p>`,
        )
        .join("");
      return `<div style="border:2px solid #dc2626;border-radius:8px;` +
        `padding:14px 16px;margin:0 0 14px;background:#fef2f2">${lines}</div>`;
    })
    .join("");

  const html = `<!doctype html>
<html lang="it"><body style="font-family:Arial,Helvetica,sans-serif;color:#1f2937;line-height:1.5">
<h2 style="margin:0 0 16px;color:#b91c1c">${escapeHtml(subject)}</h2>
<p style="margin:0 0 16px">${escapeHtml(intro)}</p>
${blocksHtml}
<p style="margin:0 0 16px">${escapeHtml(closing)}</p>
<p style="margin:20px 0 0"><a href="${SITE_URL}" style="background:#b45309;color:#ffffff;padding:10px 18px;border-radius:8px;text-decoration:none">Apri il portale permessi</a></p>
<p style="margin:16px 0 0;color:#6b7280;font-size:13px">${SITE_URL}</p>
</body></html>`;

  return { to: recipients, subject, text, html };
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }
  if (req.method !== "POST") {
    return jsonResponse({ ok: false, error: "Metodo non consentito." }, 405);
  }

  // Body facoltativo: {} per il cron, { test: true } per la prova.
  let isTest = false;
  try {
    const payload = await req.json();
    isTest = payload?.test === true;
  } catch {
    // Body vuoto o non JSON: trattato come chiamata cron normale.
  }

  // 1) Client service role (solo lato server).
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !serviceRoleKey) {
    return jsonResponse(
      { ok: false, error: "Configurazione del server incompleta." },
      500,
    );
  }
  const admin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  // 2) Autenticazione. Chiamata normale (cron): solo x-cron-secret
  // uguale a CRON_SECRET (fail closed se manca). Email di prova:
  // x-cron-secret OPPURE JWT di un amministratore attivo dal portale.
  const cronSecret = Deno.env.get("CRON_SECRET");
  const providedSecret = req.headers.get("x-cron-secret") || "";
  const cronAuthorized = !!cronSecret &&
    secretMatches(providedSecret, cronSecret);
  let callerClient: ReturnType<typeof createClient> | null = null;

  if (!cronAuthorized) {
    if (!isTest) {
      if (!cronSecret) {
        console.error("CRON_SECRET non configurata: notifiche disattivate.");
        return jsonResponse(
          {
            ok: false,
            error:
              "CRON_SECRET non configurata nei Secrets delle Edge " +
              "Functions: notifiche di scadenza disattivate finché non " +
              "viene impostata.",
          },
          500,
        );
      }
      return jsonResponse(
        { ok: false, error: "Chiamata non autorizzata." },
        401,
      );
    }
    // Prova dal portale: serve un amministratore attivo loggato.
    const authHeader = req.headers.get("Authorization") || "";
    const token = authHeader.replace(/^Bearer\s+/i, "").trim();
    if (!token) {
      return jsonResponse(
        {
          ok: false,
          error: "Devi accedere al portale come amministratore " +
            "per inviare l'email di prova.",
        },
        401,
      );
    }
    const { data: userData, error: userError } =
      await admin.auth.getUser(token);
    if (userError || !userData?.user) {
      if (userError) logServerError("Verifica sessione fallita", userError);
      return jsonResponse(
        {
          ok: false,
          error: "Sessione non valida o scaduta: esci e accedi di nuovo.",
        },
        401,
      );
    }
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY") ||
      Deno.env.get("SUPABASE_PUBLISHABLE_KEY");
    callerClient = anonKey
      ? createClient(supabaseUrl, anonKey, {
        auth: { autoRefreshToken: false, persistSession: false },
        global: { headers: { Authorization: `Bearer ${token}` } },
      })
      : null;
    let { data: callerProfile, error: callerError } = await admin
      .from("profiles")
      .select("id, role, is_active")
      .eq("id", userData.user.id)
      .maybeSingle();
    if (callerError || !callerProfile) {
      if (callerError) {
        logServerError(
          "Lettura profilo chiamante (service role) fallita",
          callerError,
        );
      }
      if (callerClient) {
        const fallback = await callerClient
          .from("profiles")
          .select("id, role, is_active")
          .eq("id", userData.user.id)
          .maybeSingle();
        if (fallback.error) {
          logServerError(
            "Lettura profilo chiamante (JWT/RLS) fallita",
            fallback.error,
          );
        } else if (fallback.data && fallback.data.id === userData.user.id) {
          callerProfile = fallback.data;
          callerError = null;
        }
      }
    }
    if (callerError) {
      return jsonResponse(
        {
          ok: false,
          error: "Impossibile verificare il tuo profilo. Riprova tra poco.",
        },
        500,
      );
    }
    if (
      !callerProfile || callerProfile.role !== "admin" ||
      !callerProfile.is_active
    ) {
      return jsonResponse(
        {
          ok: false,
          error: "Solo l'amministratore può inviare l'email di prova.",
        },
        403,
      );
    }
  }

  // 3) Impostazioni: interruttore, preavvisi, destinatari.
  let { data: settings, error: settingsError } = await admin
    .from("notification_settings")
    .select("*")
    .eq("id", 1)
    .maybeSingle<SettingsRow>();
  if (settingsError && callerClient) {
    logServerError("Lettura impostazioni (service role) fallita", settingsError);
    const fallback = await callerClient
      .from("notification_settings")
      .select("*")
      .eq("id", 1)
      .maybeSingle<SettingsRow>();
    if (fallback.error) {
      logServerError("Lettura impostazioni (JWT/RLS) fallita", fallback.error);
    } else {
      settings = fallback.data;
      settingsError = null;
    }
  }
  if (settingsError) {
    logServerError("Lettura impostazioni fallita", settingsError);
    return jsonResponse(
      { ok: false, error: "Impossibile leggere le impostazioni di notifica." },
      500,
    );
  }
  if (!settings) {
    return jsonResponse(
      {
        ok: false,
        error:
          "Impostazioni di notifica mancanti: esegui di nuovo " +
          "supabase/schema.sql in SQL Editor.",
      },
      500,
    );
  }

  const recipients = [
    ...new Set(
      (settings.recipients || [])
        .map((r) => String(r || "").trim().toLowerCase())
        .filter((r) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(r)),
    ),
  ];

  // 4) Email di prova: va ai destinatari impostati, ignora
  // l'interruttore enabled e non scrive nulla nel log.
  if (isTest) {
    if (!recipients.length) {
      return jsonResponse(
        {
          ok: false,
          error:
            "Nessun destinatario impostato: aggiungi almeno un " +
            "indirizzo email nelle impostazioni di notifica del portale.",
        },
        400,
      );
    }
    const subject = "Email di prova — Permessi speciali eccezionali";
    const lines = [
      "Questa è un'email di prova del portale Permessi speciali " +
        "eccezionali di Camillo Vismara SA.",
      "Se la stai leggendo, l'invio delle notifiche di scadenza " +
        "funziona. Gli avvisi veri partiranno in automatico ai " +
        "preavvisi impostati nel portale.",
    ];
    const error = await sendEmail({
      to: recipients,
      subject,
      text: `${lines.join("\n\n")}\n\nPortale: ${SITE_URL}`,
      html: `<!doctype html>
<html lang="it"><body style="font-family:Arial,Helvetica,sans-serif;color:#1f2937;line-height:1.5">
<h2 style="margin:0 0 16px">${escapeHtml(subject)}</h2>
${lines.map((l) => `<p style="margin:0 0 12px">${escapeHtml(l)}</p>`).join("")}
<p style="margin:20px 0 0"><a href="${SITE_URL}" style="background:#b45309;color:#ffffff;padding:10px 18px;border-radius:8px;text-decoration:none">Apri il portale permessi</a></p>
<p style="margin:16px 0 0;color:#6b7280;font-size:13px">${SITE_URL}</p>
</body></html>`,
    });
    if (error) return jsonResponse({ ok: false, test: true, error }, 502);
    return jsonResponse({ ok: true, test: true, recipients });
  }

  // 5) Chiamata cron normale: rispetta interruttore e destinatari.
  if (!settings.enabled) {
    return jsonResponse({ ok: true, skipped: "notifiche disattivate" });
  }
  if (!recipients.length) {
    return jsonResponse({
      ok: true,
      skipped: "nessun destinatario impostato",
    });
  }

  const warningDays = [
    ...new Set(
      (settings.warning_days || [])
        .map((d) => Math.trunc(Number(d)))
        .filter((d) => Number.isFinite(d) && d >= 0 && d <= 365),
    ),
  ].sort((a, b) => b - a);
  // Promemoria scaduti: attivo di default, anche se la colonna non
  // esiste ancora nel database (migrazione non eseguita).
  const expiredReminders = settings.expired_reminders_enabled !== false;
  if (!warningDays.length && !expiredReminders) {
    return jsonResponse({
      ok: true,
      skipped: "nessun preavviso e promemoria scaduti spento",
    });
  }

  const today = todayInZurich();
  const permitSelect =
    "id, vehicle_id, name, issuer, permit_number, expiry_date, " +
    "length_m, width_m, height_m, weight_t, axle_load_t, " +
    "other_derogations, status, " +
    "vehicles!inner(id, type, name, brand, model, plate, " +
    "fleet_number, is_archived)";

  // 6a) Permessi in scadenza entro l'orizzonte massimo dei preavvisi.
  let upcomingPermits: PermitRow[] = [];
  if (warningDays.length) {
    const horizon = addDays(today, Math.max(...warningDays));
    const { data, error } = await admin
      .from("permits")
      .select(permitSelect)
      .eq("status", "active")
      .eq("vehicles.is_archived", false)
      .gte("expiry_date", today)
      .lte("expiry_date", horizon)
      .order("expiry_date", { ascending: true })
      .returns<PermitRow[]>();
    if (error) {
      console.error("Lettura permessi in scadenza fallita", error);
      return jsonResponse(
        { ok: false, error: "Impossibile leggere i permessi in scadenza." },
        500,
      );
    }
    upcomingPermits = data || [];
  }

  // 6b) Permessi già scaduti (attivi, veicolo non archiviato), dal
  // più vecchio: promemoria giornaliero finché restano così.
  let expiredPermits: PermitRow[] = [];
  if (expiredReminders) {
    const { data, error } = await admin
      .from("permits")
      .select(permitSelect)
      .eq("status", "active")
      .eq("vehicles.is_archived", false)
      .lt("expiry_date", today)
      .order("expiry_date", { ascending: true })
      .returns<PermitRow[]>();
    if (error) {
      console.error("Lettura permessi scaduti fallita", error);
      return jsonResponse(
        { ok: false, error: "Impossibile leggere i permessi scaduti." },
        500,
      );
    }
    expiredPermits = data || [];
  }

  const checked = upcomingPermits.length;
  const expiredChecked = expiredPermits.length;

  // 7) Log esistente per questi permessi (cosa è già stato notificato).
  const permitIds = [
    ...new Set(
      [...upcomingPermits, ...expiredPermits].map((p) => p.id),
    ),
  ];
  let alreadyLogged = new Set<string>();
  if (permitIds.length) {
    const { data: logRows, error: logError } = await admin
      .from("notification_log")
      .select("permit_id, warning_days, expiry_date")
      .in("permit_id", permitIds);
    if (logError) {
      console.error("Lettura notification_log fallita", logError);
      return jsonResponse(
        { ok: false, error: "Impossibile leggere il registro notifiche." },
        500,
      );
    }
    alreadyLogged = new Set(
      (logRows || []).map(
        (r) => `${r.permit_id}|${r.warning_days}|${r.expiry_date}`,
      ),
    );
  }

  // 8) Chi è dovuto oggi: preavvisi (soglia più urgente) e scaduti.
  const { dueByThreshold, skipped: skippedUpcoming } = selectDuePermits(
    upcomingPermits,
    today,
    warningDays,
    alreadyLogged,
  );
  const { due: expiredDue, skipped: skippedExpired } = expiredReminders
    ? selectExpiredPermits(expiredPermits, today, alreadyLogged)
    : { due: [] as DuePermit[], skipped: 0 };
  let skippedAlreadyNotified = skippedUpcoming + skippedExpired;

  const dueCount = [...dueByThreshold.values()]
    .reduce((sum, group) => sum + group.length, 0);

  // 9) Prenota il log (anti-doppioni) e spedisci UNA email per
  // gruppo. Se la spedizione fallisce, cancella la prenotazione
  // così domani si riprova.
  let emailsSent = 0;
  let permitsNotified = 0;
  let expiredEmailsSent = 0;
  let expiredNotified = 0;
  const groupsReport: Record<string, unknown>[] = [];
  const errors: string[] = [];

  async function claimAndSend(
    group: DuePermit[],
    buildEmail: (toNotify: DuePermit[]) => EmailMessage,
    label: string,
    reportExtra: Record<string, unknown>,
  ): Promise<{ sent: boolean; notified: number }> {
    const claimRows = group.map((due) => ({
      permit_id: due.permit.id,
      warning_days: due.warningDays,
      expiry_date: due.permit.expiry_date,
      recipients,
    }));
    const { data: claimed, error: claimError } = await admin
      .from("notification_log")
      .upsert(claimRows, {
        onConflict: "permit_id,warning_days,expiry_date",
        ignoreDuplicates: true,
      })
      .select("id, permit_id");

    if (claimError) {
      console.error("Prenotazione notification_log fallita", claimError);
      errors.push(
        `${label}: impossibile registrare la notifica, email non ` +
          "inviata (si riprova domani).",
      );
      groupsReport.push({ ...reportExtra, permits: group.length, email_sent: false });
      return { sent: false, notified: 0 };
    }

    // Solo i permessi la cui riga di log è stata inserita ORA vanno
    // nell'email: gli altri li ha già notificati un'altra esecuzione.
    const claimedPermitIds = new Set((claimed || []).map((r) => r.permit_id));
    const toNotify = group.filter((due) =>
      claimedPermitIds.has(due.permit.id)
    );
    skippedAlreadyNotified += group.length - toNotify.length;

    if (!toNotify.length) {
      groupsReport.push({
        ...reportExtra,
        permits: 0,
        email_sent: false,
        note: "già notificati da un'altra esecuzione",
      });
      return { sent: false, notified: 0 };
    }

    const emailError = await sendEmail(buildEmail(toNotify));

    if (emailError) {
      // Spedizione fallita: libera la prenotazione per riprovare domani.
      const claimedIds = (claimed || []).map((r) => r.id);
      const { error: rollbackError } = await admin
        .from("notification_log")
        .delete()
        .in("id", claimedIds);
      if (rollbackError) {
        console.error(
          `Rollback notification_log fallito (${label}): non verrà ` +
            "reinviata automaticamente.",
          rollbackError,
        );
      }
      errors.push(`${label}: ${emailError}`);
      groupsReport.push({
        ...reportExtra,
        permits: toNotify.length,
        email_sent: false,
      });
      return { sent: false, notified: 0 };
    }

    groupsReport.push({
      ...reportExtra,
      permits: toNotify.length,
      email_sent: true,
    });
    return { sent: true, notified: toNotify.length };
  }

  // Prima gli scaduti (più urgenti), poi i preavvisi per soglia.
  if (expiredDue.length) {
    const result = await claimAndSend(
      expiredDue,
      (toNotify) => buildExpiredEmail(toNotify, recipients),
      "Promemoria permessi scaduti",
      { type: "expired_reminder" },
    );
    if (result.sent) {
      expiredEmailsSent++;
      emailsSent++;
      expiredNotified += result.notified;
      permitsNotified += result.notified;
    }
  }

  const thresholds = [...dueByThreshold.keys()].sort((a, b) => a - b);
  for (const threshold of thresholds) {
    const group = dueByThreshold.get(threshold) || [];
    const result = await claimAndSend(
      group,
      (toNotify) => buildGroupEmail(toNotify, threshold, recipients),
      `Soglia ${threshold} giorni`,
      { type: "warning", warning_days: threshold },
    );
    if (result.sent) {
      emailsSent++;
      permitsNotified += result.notified;
    }
  }

  const report = {
    ok: errors.length === 0,
    date: today,
    checked,
    due: dueCount,
    expired_checked: expiredChecked,
    expired_due: expiredDue.length,
    expired_emails_sent: expiredEmailsSent,
    expired_notified: expiredNotified,
    emails_sent: emailsSent,
    permits_notified: permitsNotified,
    skipped_already_notified: skippedAlreadyNotified,
    recipients,
    groups: groupsReport,
    ...(errors.length ? { errors } : {}),
  };
  return jsonResponse(report, errors.length ? 502 : 200);
});
