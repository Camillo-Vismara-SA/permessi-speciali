-- ============================================================================
-- Migrazione: promemoria giornaliero per i permessi GIÀ SCADUTI.
-- Da eseguire UNA volta in Supabase -> SQL Editor -> New query -> Run
-- (progetto permessi-speciali). Idempotente: rieseguirla non fa danni
-- e non cancella niente.
--
-- Aggiunge l'interruttore "Promemoria giornaliero permessi scaduti"
-- alle impostazioni notifiche (attivo di partenza). La Edge Function
-- notify-expiries aggiornata manda ogni mattina un'unica email con
-- tutti i permessi scaduti finché non vengono rinnovati/archiviati.
-- ============================================================================

alter table public.notification_settings
  add column if not exists expired_reminders_enabled boolean not null default true;

-- Controllo finale: deve uscire una riga con expired_reminders_enabled = true
-- (a meno che tu non l'abbia già spento dal portale).
select id, enabled, warning_days, recipients, expired_reminders_enabled
from public.notification_settings
where id = 1;
