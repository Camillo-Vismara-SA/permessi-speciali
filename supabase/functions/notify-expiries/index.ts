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
//     (data Europe/Zurich) alla scadenza. I permessi già scaduti
//     (days_until < 0) NON vengono notificati: nel portale sono rossi,
//     un'email "in scadenza" dopo la scadenza sarebbe solo rumore.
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
//   * Nessun segreto in questo file: CRON_SECRET, RESEND_API_KEY e gli
//     altri valori stanno nei Secrets delle Edge Functions su Supabase.
//   * I dati si leggono dal database con la service role: del body
//     della richiesta ci si fida solo per l'eventuale { test: true }.
//
// Invio email tramite Resend (https://resend.com):
//   * RESEND_API_KEY    (obbligatoria) chiave API di Resend.
//   * NOTIFY_FROM_EMAIL (opzionale) mittente, es.
//     "Permessi Speciali <permessi@tua-azienda.ch>". Default:
//     "Permessi Speciali <onboarding@resend.dev>" (funziona solo verso
//     l'email con cui è registrato l'account Resend, finché il dominio
//     aziendale non è verificato su Resend).
//   * NOTIFY_REPLY_TO   (opzionale) indirizzo per le risposte.
//
// Email di prova: POST con header x-cron-secret e body { "test": true }
// manda un'email di prova ai destinatari impostati (anche se le
// notifiche sono disattivate) senza scrivere nulla nel log.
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
}

/** Un permesso dovuto, con la soglia da notificare e i giorni rimanenti. */
interface DuePermit {
  permit: PermitRow;
  warningDays: number;
  daysUntil: number;
}

function jsonResponse(body: Record<string, unknown>, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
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
  if (daysUntil === 0) return "scade OGGI";
  if (daysUntil === 1) return "scade domani (1 giorno)";
  return `scade tra ${daysUntil} giorni`;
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

/** Invia una email con Resend. Ritorna un errore leggibile o null se ok. */
async function sendEmail(message: EmailMessage): Promise<string | null> {
  const apiKey = Deno.env.get("RESEND_API_KEY");
  if (!apiKey) {
    return "RESEND_API_KEY non configurata nei Secrets delle Edge Functions.";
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
    const detail = await response.text().catch(() => "");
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

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") {
    return jsonResponse({ ok: false, error: "Metodo non consentito." }, 405);
  }

  // 1) Autenticazione del cron: secret obbligatorio (fail closed).
  const cronSecret = Deno.env.get("CRON_SECRET");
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
  const providedSecret = req.headers.get("x-cron-secret") || "";
  if (!secretMatches(providedSecret, cronSecret)) {
    return jsonResponse({ ok: false, error: "Chiamata non autorizzata." }, 401);
  }

  // Body facoltativo: {} per il cron, { test: true } per la prova.
  let isTest = false;
  try {
    const payload = await req.json();
    isTest = payload?.test === true;
  } catch {
    // Body vuoto o non JSON: trattato come chiamata cron normale.
  }

  // 2) Client service role (solo lato server).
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

  // 3) Impostazioni: interruttore, preavvisi, destinatari.
  const { data: settings, error: settingsError } = await admin
    .from("notification_settings")
    .select("id, enabled, warning_days, recipients, orange_threshold_days")
    .eq("id", 1)
    .maybeSingle<SettingsRow>();
  if (settingsError) {
    console.error("Lettura impostazioni fallita", settingsError);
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
  if (!warningDays.length) {
    return jsonResponse({ ok: true, skipped: "nessun preavviso impostato" });
  }

  const today = todayInZurich();
  const maxWarning = Math.max(...warningDays);
  const horizon = addDays(today, maxWarning);

  // 6) Permessi attivi, non ancora scaduti, entro l'orizzonte massimo,
  // di veicoli non archiviati.
  const { data: permits, error: permitsError } = await admin
    .from("permits")
    .select(
      "id, vehicle_id, name, issuer, permit_number, expiry_date, " +
        "length_m, width_m, height_m, weight_t, axle_load_t, " +
        "other_derogations, status, " +
        "vehicles!inner(id, type, name, brand, model, plate, " +
        "fleet_number, is_archived)",
    )
    .eq("status", "active")
    .eq("vehicles.is_archived", false)
    .gte("expiry_date", today)
    .lte("expiry_date", horizon)
    .order("expiry_date", { ascending: true })
    .returns<PermitRow[]>();
  if (permitsError) {
    console.error("Lettura permessi fallita", permitsError);
    return jsonResponse(
      { ok: false, error: "Impossibile leggere i permessi in scadenza." },
      500,
    );
  }

  const checked = permits?.length || 0;
  if (!checked) {
    return jsonResponse({
      ok: true,
      date: today,
      checked: 0,
      due: 0,
      emails_sent: 0,
      permits_notified: 0,
      skipped_already_notified: 0,
    });
  }

  // 7) Log esistente per questi permessi (cosa è già stato notificato).
  const permitIds = (permits || []).map((p) => p.id);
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
  const alreadyLogged = new Set(
    (logRows || []).map(
      (r) => `${r.permit_id}|${r.warning_days}|${r.expiry_date}`,
    ),
  );

  // 8) Per ogni permesso: soglia matura più piccola (più urgente).
  // Se quella è già nel log, il permesso si salta del tutto.
  const dueByThreshold = new Map<number, DuePermit[]>();
  let skippedAlreadyNotified = 0;

  for (const permit of permits || []) {
    const daysUntil = daysBetween(today, permit.expiry_date);
    if (daysUntil < 0) continue; // già scaduto: niente email
    const mature = warningDays.filter((w) => daysUntil <= w);
    if (!mature.length) continue;
    const threshold = Math.min(...mature);
    const key = `${permit.id}|${threshold}|${permit.expiry_date}`;
    if (alreadyLogged.has(key)) {
      skippedAlreadyNotified++;
      continue;
    }
    const group = dueByThreshold.get(threshold) || [];
    group.push({ permit, warningDays: threshold, daysUntil });
    dueByThreshold.set(threshold, group);
  }

  const dueCount = [...dueByThreshold.values()]
    .reduce((sum, group) => sum + group.length, 0);

  // 9) Per ogni soglia: prenota il log (anti-doppioni), poi spedisci
  // UNA email di riepilogo. Se la spedizione fallisce, cancella la
  // prenotazione così domani si riprova.
  let emailsSent = 0;
  let permitsNotified = 0;
  const groupsReport: Record<string, unknown>[] = [];
  const errors: string[] = [];

  // Soglie più urgenti per prime.
  const thresholds = [...dueByThreshold.keys()].sort((a, b) => a - b);
  for (const threshold of thresholds) {
    const group = dueByThreshold.get(threshold) || [];

    const claimRows = group.map((due) => ({
      permit_id: due.permit.id,
      warning_days: threshold,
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
        `Soglia ${threshold} giorni: impossibile registrare la ` +
          "notifica, email non inviata (si riprova domani).",
      );
      groupsReport.push({
        warning_days: threshold,
        permits: group.length,
        email_sent: false,
      });
      continue;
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
        warning_days: threshold,
        permits: 0,
        email_sent: false,
        note: "già notificati da un'altra esecuzione",
      });
      continue;
    }

    const emailError = await sendEmail(
      buildGroupEmail(toNotify, threshold, recipients),
    );

    if (emailError) {
      // Spedizione fallita: libera la prenotazione per riprovare domani.
      const claimedIds = (claimed || []).map((r) => r.id);
      const { error: rollbackError } = await admin
        .from("notification_log")
        .delete()
        .in("id", claimedIds);
      if (rollbackError) {
        console.error(
          "Rollback notification_log fallito: la soglia " +
            `${threshold} non verrà reinviata automaticamente.`,
          rollbackError,
        );
      }
      errors.push(`Soglia ${threshold} giorni: ${emailError}`);
      groupsReport.push({
        warning_days: threshold,
        permits: toNotify.length,
        email_sent: false,
      });
      continue;
    }

    emailsSent++;
    permitsNotified += toNotify.length;
    groupsReport.push({
      warning_days: threshold,
      permits: toNotify.length,
      email_sent: true,
    });
  }

  const report = {
    ok: errors.length === 0,
    date: today,
    checked,
    due: dueCount,
    emails_sent: emailsSent,
    permits_notified: permitsNotified,
    skipped_already_notified: skippedAlreadyNotified,
    recipients,
    groups: groupsReport,
    ...(errors.length ? { errors } : {}),
  };
  return jsonResponse(report, errors.length ? 502 : 200);
});
