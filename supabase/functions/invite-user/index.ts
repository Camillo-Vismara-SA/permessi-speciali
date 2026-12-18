// ============================================================================
// Edge Function "invite-user" — invito utenti dall'interfaccia app.
//
// Perché serve: invitare un utente (auth.admin.inviteUserByEmail) richiede
// la chiave service_role, che NON deve mai stare nel frontend pubblicato
// su GitHub Pages. Questa funzione gira sui server Supabase, verifica che
// chi chiama sia un amministratore attivo e solo allora invia l'invito.
//
// Body atteso dal frontend:
//   Invito:    { email, full_name, role: 'admin' | 'manager' | 'viewer' }
//   Elimina:   { action: 'delete_user', user_id }  (solo amministratore;
//              mai sé stesso, mai l'ultimo amministratore attivo)
//   * 'admin'   = Amministratore: tutto, anche impostazioni e accessi.
//   * 'manager' = Gestore: veicoli, permessi e file; niente Impostazioni.
//   * 'viewer'  = Solo visualizzazione (e download dei file).
// L'invitato riceve un'email, clicca il link e sceglie la propria
// password: nessuno deve mai condividere la password dell'amministratore.
//
// Deploy una tantum dalla dashboard Supabase (vedi README, passo 7):
//   Edge Functions -> Deploy a new function -> nome: invite-user
//   -> incolla tutto questo file -> Deploy, con "Verify JWT" ATTIVO
//   (è l'impostazione predefinita: la funzione richiede un utente loggato).
// Le variabili SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY sono fornite
// automaticamente da Supabase alle Edge Functions: non vanno inserite a
// mano e la service_role non va mai copiata nel frontend o su GitHub.
// ============================================================================

import { createClient } from "jsr:@supabase/supabase-js@2";

const SITE_URL =
  "https://camillo-vismara-sa.github.io/permessi-speciali/";

const ROLES = ["admin", "manager", "viewer"];

const corsHeaders = {
  "Access-Control-Allow-Origin": "https://camillo-vismara-sa.github.io",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function jsonResponse(body: Record<string, unknown>, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function errorResponse(message: string, status: number): Response {
  return jsonResponse({ ok: false, error: message }, status);
}

// Log server dettagliato ma senza segreti: mai token, chiavi o password,
// solo codice/messaggio/dettagli dell'errore restituito da Supabase.
// Nei Logs della funzione si vede così il motivo vero di un 500.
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

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }
  if (req.method !== "POST") {
    return errorResponse("Metodo non consentito.", 405);
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !serviceRoleKey) {
    return errorResponse(
      "Configurazione del server incompleta. Contatta chi gestisce il portale.",
      500,
    );
  }

  // Client con service role: usato SOLO qui sul server, mai esposto al browser.
  const admin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  // 1) Verifica il JWT del chiamante.
  const authHeader = req.headers.get("Authorization") || "";
  const token = authHeader.replace(/^Bearer\s+/i, "").trim();
  if (!token) {
    return errorResponse(
      "Devi accedere al portale per invitare nuovi utenti.",
      401,
    );
  }
  const { data: userData, error: userError } = await admin.auth.getUser(token);
  if (userError || !userData?.user) {
    if (userError) logServerError("Verifica sessione fallita", userError);
    return errorResponse(
      "Sessione non valida o scaduta: esci e accedi di nuovo.",
      401,
    );
  }

  // Client con il JWT del chiamante: legge i dati come l'utente loggato,
  // quindi sotto RLS (policy profiles_select: id = auth.uid() o admin).
  // Serve come ripiego se la lettura con service role fallisce: la
  // sicurezza non cambia, perché il profilo letto è quello del token
  // già verificato qui sopra e il controllo admin resta identico.
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY") ||
    Deno.env.get("SUPABASE_PUBLISHABLE_KEY");
  const callerClient = anonKey
    ? createClient(supabaseUrl, anonKey, {
      auth: { autoRefreshToken: false, persistSession: false },
      global: { headers: { Authorization: `Bearer ${token}` } },
    })
    : null;

  // Dati ricevuti: letti subito solo per sapere l'azione richiesta;
  // nessuna operazione avviene prima della verifica amministratore.
  let payload: Record<string, unknown>;
  try {
    payload = await req.json();
  } catch {
    return errorResponse(
      "Dati non validi: ricarica la pagina e riprova.",
      400,
    );
  }
  const action = String(payload.action || "").trim().toLowerCase();

  // 2) Solo un amministratore attivo può invitare o eliminare account.
  let { data: callerProfile, error: callerError } = await admin
    .from("profiles")
    .select("id, role, is_active")
    .eq("id", userData.user.id)
    .maybeSingle();
  if (callerError || !callerProfile) {
    if (callerError) {
      logServerError("Lettura profilo chiamante (service role) fallita", callerError);
    }
    if (callerClient) {
      const fallback = await callerClient
        .from("profiles")
        .select("id, role, is_active")
        .eq("id", userData.user.id)
        .maybeSingle();
      if (fallback.error) {
        logServerError("Lettura profilo chiamante (JWT/RLS) fallita", fallback.error);
      } else if (fallback.data && fallback.data.id === userData.user.id) {
        callerProfile = fallback.data;
        callerError = null;
      }
    }
  }
  if (callerError) {
    return errorResponse(
      "Impossibile verificare il tuo profilo. Riprova tra poco.",
      500,
    );
  }
  if (
    !callerProfile || callerProfile.role !== "admin" ||
    !callerProfile.is_active
  ) {
    return errorResponse(
      action === "delete_user"
        ? "Solo l'amministratore può eliminare un account."
        : "Solo l'amministratore può invitare nuovi utenti.",
      403,
    );
  }

  // 2b) Eliminazione definitiva di un account (solo amministratore,
  // già verificato qui sopra). L'utente Auth viene cancellato con la
  // service role: il profilo sparisce a cascata (FK on delete cascade),
  // veicoli e permessi restano (created_by diventa null).
  if (action === "delete_user") {
    const userId = String(payload.user_id || "").trim();
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(userId)) {
      return errorResponse(
        "Account da eliminare non valido: ricarica la pagina e riprova.",
        400,
      );
    }
    if (userId === userData.user.id) {
      return errorResponse(
        "Non puoi eliminare il tuo stesso account.",
        403,
      );
    }

    // Profilo da eliminare: service role, con ripiego JWT/RLS (l'admin
    // verificato legge tutti i profili) come per la verifica chiamante.
    let { data: target, error: targetError } = await admin
      .from("profiles")
      .select("id, email, full_name, role, is_active")
      .eq("id", userId)
      .maybeSingle();
    if (targetError) {
      logServerError("Lettura profilo da eliminare (service role) fallita", targetError);
      if (callerClient) {
        const fallback = await callerClient
          .from("profiles")
          .select("id, email, full_name, role, is_active")
          .eq("id", userId)
          .maybeSingle();
        if (fallback.error) {
          logServerError("Lettura profilo da eliminare (JWT/RLS) fallita", fallback.error);
        } else {
          target = fallback.data;
          targetError = null;
        }
      }
    }
    if (targetError) {
      return errorResponse(
        "Impossibile controllare l'account da eliminare. Riprova tra poco.",
        500,
      );
    }
    if (!target) {
      return errorResponse(
        "Questo account non esiste più: ricarica la pagina per aggiornare l'elenco.",
        404,
      );
    }

    // Mai lasciare il portale senza amministratore attivo.
    if (target.role === "admin" && target.is_active) {
      let { data: admins, error: adminsError } = await admin
        .from("profiles")
        .select("id")
        .eq("role", "admin")
        .eq("is_active", true);
      if (adminsError) {
        logServerError("Conteggio amministratori (service role) fallito", adminsError);
        if (callerClient) {
          const fallback = await callerClient
            .from("profiles")
            .select("id")
            .eq("role", "admin")
            .eq("is_active", true);
          if (fallback.error) {
            logServerError("Conteggio amministratori (JWT/RLS) fallito", fallback.error);
          } else {
            admins = fallback.data;
            adminsError = null;
          }
        }
      }
      if (adminsError) {
        return errorResponse(
          "Impossibile controllare gli amministratori. Riprova tra poco.",
          500,
        );
      }
      if (!admins || admins.length <= 1) {
        return errorResponse(
          "È l'unico amministratore attivo: non può essere eliminato, " +
            "altrimenti nessuno gestisce più il portale.",
          403,
        );
      }
    }

    const { error: deleteError } = await admin.auth.admin.deleteUser(userId);
    if (deleteError) {
      logServerError("Eliminazione account fallita", deleteError);
      return errorResponse(
        "Eliminazione non riuscita. Riprova tra poco; se continua, " +
          "controlla i Logs della funzione invite-user su Supabase.",
        502,
      );
    }
    return jsonResponse({
      ok: true,
      deleted_user_id: target.id,
      email: target.email,
      full_name: target.full_name,
      role: target.role,
    });
  }

  // 3) Valida i dati ricevuti dal form di invito.

  const email = String(payload.email || "").trim().toLowerCase();
  const fullName = String(payload.full_name || "").trim();
  const role = String(payload.role || "").trim().toLowerCase();

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
    return errorResponse("Inserisci un indirizzo email valido.", 400);
  }
  if (!fullName) {
    return errorResponse("Inserisci nome e cognome della persona.", 400);
  }
  if (fullName.length > 120) {
    return errorResponse("Il nome è troppo lungo (massimo 120 caratteri).", 400);
  }
  if (!ROLES.includes(role)) {
    return errorResponse(
      "Ruolo non valido: scegli 'Amministratore', 'Gestore' oppure 'Solo visualizzazione'.",
      400,
    );
  }

  // 4) Se esiste già un profilo con questa email, non inviare un doppione.
  let { data: existing, error: existingError } = await admin
    .from("profiles")
    .select("id, email, role, is_active")
    .ilike("email", email)
    .maybeSingle();
  if (existingError) {
    logServerError("Controllo doppione profilo (service role) fallito", existingError);
    // Ripiego sotto RLS: l'admin verificato può leggere tutti i profili.
    if (callerClient) {
      const fallback = await callerClient
        .from("profiles")
        .select("id, email, role, is_active")
        .ilike("email", email)
        .maybeSingle();
      if (fallback.error) {
        logServerError("Controllo doppione profilo (JWT/RLS) fallito", fallback.error);
      } else {
        existing = fallback.data;
        existingError = null;
      }
    }
  }
  if (existingError) {
    return errorResponse(
      "Impossibile controllare l'elenco utenti. Riprova tra poco.",
      500,
    );
  }
  if (existing) {
    return errorResponse(
      `Esiste già un utente con l'email ${email}. ` +
        "Controlla l'elenco in Impostazioni → Persone con accesso: da lì puoi " +
        "cambiargli ruolo o riattivarlo.",
      409,
    );
  }

  // 5) Invia l'invito: la persona riceve un'email e sceglie la password.
  // Nei metadata mettiamo solo il nome: il ruolo NON passa dai metadata
  // (il trigger crea sempre un profilo 'viewer'), lo impostiamo noi qui
  // sotto con la service role, dopo aver verificato chi chiama.
  const { data: invited, error: inviteError } = await admin.auth.admin
    .inviteUserByEmail(email, {
      redirectTo: SITE_URL,
      data: { full_name: fullName },
    });

  if (inviteError || !invited?.user) {
    const msg = inviteError?.message || "";
    if (/already.*registered|already exists|duplicate/i.test(msg)) {
      return errorResponse(
        `Esiste già un utente con l'email ${email}. Se non lo vedi ` +
          "nell'elenco utenti, controlla in Supabase → Authentication → Users.",
        409,
      );
    }
    if (/rate limit|too many/i.test(msg)) {
      return errorResponse(
        "Troppi inviti in poco tempo: aspetta qualche minuto e riprova.",
        429,
      );
    }
    logServerError("Invito fallito", inviteError);
    return errorResponse(
      "Invito non riuscito. Controlla che l'email sia corretta e riprova tra poco.",
      502,
    );
  }

  // 6) Completa il profilo con nome, ruolo scelto e stato attivo.
  // Il trigger su auth.users crea già il profilo (ruolo 'viewer'): qui
  // impostiamo il ruolo deciso dall'amministratore. Upsert per coprire
  // l'eventuale race con il trigger.
  let { error: profileError } = await admin
    .from("profiles")
    .upsert(
      {
        id: invited.user.id,
        email,
        full_name: fullName,
        role,
        is_active: true,
      },
      { onConflict: "id" },
    );

  if (profileError) {
    logServerError("Completamento profilo invitato (service role) fallito", profileError);
    // Ripiego sotto RLS: il profilo base esiste già (trigger) e l'admin
    // verificato può aggiornarlo (policy profiles_update_admin).
    if (callerClient) {
      const fallback = await callerClient
        .from("profiles")
        .update({ email, full_name: fullName, role, is_active: true })
        .eq("id", invited.user.id)
        .select("id")
        .maybeSingle();
      if (fallback.error) {
        logServerError("Completamento profilo invitato (JWT/RLS) fallito", fallback.error);
      } else if (fallback.data) {
        profileError = null;
      }
    }
  }

  if (profileError) {
    // L'invito è partito e il profilo base esiste (trigger, ruolo
    // 'viewer'): segnaliamo che il ruolo va controllato a mano.
    return jsonResponse({
      ok: true,
      warning:
        "Invito inviato, ma il profilo non è stato completato " +
        "automaticamente: controlla nome e ruolo in " +
        "Impostazioni → Persone con accesso (per ora la persona è in sola " +
        "visualizzazione).",
      user_id: invited.user.id,
      email,
      full_name: fullName,
      role: "viewer",
    });
  }

  return jsonResponse({
    ok: true,
    user_id: invited.user.id,
    email,
    full_name: fullName,
    role,
  });
});
