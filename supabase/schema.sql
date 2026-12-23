-- ============================================================================
-- Permessi speciali eccezionali — Camillo Vismara SA
-- Schema Supabase (Postgres + Auth + RLS + Storage).
--
-- Esegui questo file UNA volta in Supabase Dashboard > SQL Editor > Run.
-- È idempotente: rieseguirlo non cancella i dati e non deve dare errori
-- (tabelle "if not exists", colonne aggiunte "if not exists", policy e
-- trigger ricreati, seed con "on conflict do nothing").
--
-- ATTENZIONE: questo è un progetto Supabase SEPARATO dalla piattaforma
-- ferie (ruoli diversi: qui admin/manager/viewer, lì admin/dipendente; dati e
-- file separati). Non eseguire questo file nel progetto delle ferie.
--
-- Modello di sicurezza:
--   * Accesso solo su invito (registrazione libera chiusa da dashboard,
--     vedi README): ogni utente Auth ha un profilo con ruolo
--     'admin' (Amministratore: tutto), 'manager' (Gestore: veicoli,
--     permessi e file) o 'viewer' (sola visualizzazione).
--   * Gli utenti attivi vedono veicoli, permessi, impostazioni di
--     notifica e possono scaricare i file dei permessi.
--   * Admin e gestore attivi creano/modificano/eliminano veicoli e
--     permessi e caricano/sostituiscono/eliminano i file.
--   * Solo l'admin cambia le impostazioni (notifiche email) e gestisce
--     inviti, ruoli e profili: il gestore non vede le Impostazioni.
--   * Profili: l'admin vede tutti i profili (elenco in Impostazioni),
--     gestore e viewer vedono SOLO il proprio profilo (gli serve per
--     sapere nome/ruolo/stato; non vedono email e ruoli degli altri).
--   * Nessuno può declassarsi o disattivarsi da solo (trigger di
--     protezione): può farlo solo un altro admin, così non si resta
--     mai senza amministratore per un clic sbagliato.
--   * Le regole sono applicate da Row Level Security + trigger, non
--     solo dall'interfaccia.
--   * Cronologia eventi (activity_log): creazioni/modifiche/eliminazioni
--     di veicoli, permessi, profili e impostazioni registrate da trigger
--     lato database; la legge SOLO l'admin, nessuno la scrive dall'app.
--   * Lo storico dei permessi sono le righe con status='archived':
--     al rinnovo l'app crea un nuovo permesso attivo e archivia il
--     precedente (mai cancellarlo, così resta la storia).
-- ============================================================================

create extension if not exists pgcrypto;

-- ----------------------------------------------------------------------------
-- Tabelle
-- Nota sui "not null": è obbligatorio solo ciò che serve davvero
-- (scadenza del permesso, veicolo di appartenenza, stati e flag).
-- I campi descrittivi hanno default '' ma accettano anche null, così
-- l'interfaccia può inviare campi vuoti in entrambi i modi.
-- ----------------------------------------------------------------------------

create table if not exists public.profiles (
  id         uuid primary key references auth.users (id) on delete cascade,
  email      text default '',
  full_name  text default '',
  role       text not null default 'viewer' check (role in ('admin', 'manager', 'viewer')),
  is_active  boolean not null default true,
  -- Flag «Vede la Cronologia»: lo accende solo l'amministratore,
  -- persona per persona. Default spento (anche per i nuovi inviti).
  can_view_history boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.vehicles (
  id           uuid primary key default gen_random_uuid(),
  type         text default '',
  name         text default '',
  brand        text default '',
  model        text default '',
  plate        text default '',
  fleet_number text default '',
  notes        text default '',
  icon         text default '',
  photo_path   text,
  is_archived  boolean not null default false,
  created_by   uuid references public.profiles (id) on delete set null,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create table if not exists public.permits (
  id                uuid primary key default gen_random_uuid(),
  vehicle_id        uuid not null references public.vehicles (id) on delete cascade,
  name              text default '',
  issuer            text default '',
  permit_number     text default '',
  issue_date        date,
  expiry_date       date not null,
  length_m          numeric,
  width_m           numeric,
  height_m          numeric,
  weight_t          numeric,
  axle_load_t       numeric,
  other_derogations text default '',
  notes             text default '',
  file_path         text,
  file_name         text,
  status            text not null default 'active'
                    check (status in ('active', 'archived')),
  archived_at       timestamptz,
  created_by        uuid references public.profiles (id) on delete set null,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

-- Schede tecniche / documenti del veicolo: più file per mezzo, SENZA
-- scadenza (non entrano in panoramica né nelle notifiche email).
-- Il file sta nel bucket privato permit-files sotto
-- vehicles/<vehicle_id>/documents/...
create table if not exists public.vehicle_documents (
  id          uuid primary key default gen_random_uuid(),
  vehicle_id  uuid not null references public.vehicles (id) on delete cascade,
  name        text not null default '',
  file_path   text not null,
  file_name   text not null default '',
  file_size   bigint,
  mime_type   text,
  created_by  uuid references public.profiles (id) on delete set null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index if not exists vehicle_documents_vehicle_idx
  on public.vehicle_documents (vehicle_id, name);

-- Libro tecnico: PDF tecnici grandi (fino a 50 MB) con ricerca parole
-- chiave. File nel bucket privato permit-files sotto technical-books/;
-- indice di ricerca una riga per pagina (testo estratto nel browser).
-- Su database esistenti si attiva con
-- supabase/migrazione-libro-tecnico.sql (stesso contenuto).
create table if not exists public.technical_books (
  id          uuid primary key default gen_random_uuid(),
  title       text not null default '',
  file_path   text not null,
  file_name   text not null default '',
  file_size   bigint,
  page_count  integer,
  has_text    boolean not null default false,
  created_by  uuid references public.profiles (id) on delete set null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table if not exists public.technical_book_pages (
  id             bigint generated always as identity primary key,
  book_id        uuid not null references public.technical_books (id) on delete cascade,
  page_number    integer not null,
  page_text      text not null default '',
  page_text_norm text not null default '',
  unique (book_id, page_number)
);

create index if not exists technical_books_title_idx
  on public.technical_books (title);

create index if not exists technical_book_pages_book_idx
  on public.technical_book_pages (book_id, page_number);

create index if not exists technical_book_pages_fts_idx
  on public.technical_book_pages
  using gin (to_tsvector('italian', page_text));

do $$
begin
  create extension if not exists pg_trgm;
  create index if not exists technical_book_pages_norm_trgm_idx
    on public.technical_book_pages
    using gin (page_text_norm gin_trgm_ops);
exception when others then
  raise notice 'pg_trgm non disponibile: indice trigrammi saltato';
end $$;

-- Riga unica (id = 1) con le impostazioni delle notifiche di scadenza.
create table if not exists public.notification_settings (
  id                    integer primary key check (id = 1),
  enabled               boolean not null default true,
  warning_days          integer[] not null default '{30,14,7,3}',
  recipients            text[] not null default '{}',
  orange_threshold_days integer not null default 30
                        check (orange_threshold_days >= 0),
  expired_reminders_enabled boolean not null default true,
  updated_by            uuid references public.profiles (id) on delete set null,
  updated_at            timestamptz not null default now()
);

-- Registro delle notifiche già inviate: è la garanzia anti-doppioni.
-- La chiave unica (permit_id, warning_days, expiry_date) fa sì che per
-- lo stesso permesso, la stessa soglia e la stessa scadenza parta al
-- massimo UNA email, anche se il cron gira due volte o salta un giorno.
-- Se il permesso viene rinnovato (nuova expiry_date), le soglie
-- ripartono da zero per la nuova scadenza.
-- Promemoria giornaliero permessi SCADUTI: warning_days negativo
-- (es. -3 = scaduto da 3 giorni), così ogni giorno ha la sua chiave:
-- niente doppioni lo stesso giorno, promemoria nuovo il giorno dopo,
-- finché il permesso resta scaduto (rinnovo/archiviazione lo fermano).
-- L'interruttore è notification_settings.expired_reminders_enabled
-- (default attivo; su database esistenti vedi
-- supabase/migrazione-promemoria-scaduti.sql).
create table if not exists public.notification_log (
  id           uuid primary key default gen_random_uuid(),
  permit_id    uuid not null references public.permits (id) on delete cascade,
  warning_days integer not null,
  expiry_date  date not null,
  recipients   text[] not null default '{}',
  sent_at      timestamptz not null default now(),
  unique (permit_id, warning_days, expiry_date)
);

-- Colonne chiave aggiunte se mancano (per rieseguire lo script su un
-- database creato da una versione precedente/incompleta dello schema).
alter table public.profiles
  add column if not exists email text default '',
  add column if not exists full_name text default '',
  add column if not exists role text not null default 'viewer',
  add column if not exists is_active boolean not null default true,
  add column if not exists can_view_history boolean not null default false,
  add column if not exists created_at timestamptz not null default now(),
  add column if not exists updated_at timestamptz not null default now();

-- Vincolo ruoli (anche su database creati prima del ruolo Gestore).
alter table public.profiles
  drop constraint if exists profiles_role_check;
alter table public.profiles
  add constraint profiles_role_check
  check (role in ('admin', 'manager', 'viewer'));

alter table public.vehicles
  add column if not exists type text default '',
  add column if not exists name text default '',
  add column if not exists brand text default '',
  add column if not exists model text default '',
  add column if not exists plate text default '',
  add column if not exists fleet_number text default '',
  add column if not exists notes text default '',
  add column if not exists icon text default '',
  add column if not exists photo_path text,
  add column if not exists is_archived boolean not null default false,
  add column if not exists created_by uuid references public.profiles (id) on delete set null,
  add column if not exists created_at timestamptz not null default now(),
  add column if not exists updated_at timestamptz not null default now();

alter table public.permits
  add column if not exists vehicle_id uuid references public.vehicles (id) on delete cascade,
  add column if not exists name text default '',
  add column if not exists issuer text default '',
  add column if not exists permit_number text default '',
  add column if not exists issue_date date,
  add column if not exists expiry_date date,
  add column if not exists length_m numeric,
  add column if not exists width_m numeric,
  add column if not exists height_m numeric,
  add column if not exists weight_t numeric,
  add column if not exists axle_load_t numeric,
  add column if not exists other_derogations text default '',
  add column if not exists notes text default '',
  add column if not exists file_path text,
  add column if not exists file_name text,
  add column if not exists status text not null default 'active',
  add column if not exists archived_at timestamptz,
  add column if not exists created_by uuid references public.profiles (id) on delete set null,
  add column if not exists created_at timestamptz not null default now(),
  add column if not exists updated_at timestamptz not null default now();

alter table public.notification_settings
  add column if not exists enabled boolean not null default true,
  add column if not exists warning_days integer[] not null default '{30,14,7,3}',
  add column if not exists recipients text[] not null default '{}',
  add column if not exists orange_threshold_days integer not null default 30,
  add column if not exists expired_reminders_enabled boolean not null default true,
  add column if not exists updated_by uuid references public.profiles (id) on delete set null,
  add column if not exists updated_at timestamptz not null default now();

alter table public.notification_log
  add column if not exists permit_id uuid references public.permits (id) on delete cascade,
  add column if not exists warning_days integer,
  add column if not exists expiry_date date,
  add column if not exists recipients text[] not null default '{}',
  add column if not exists sent_at timestamptz not null default now();

-- Indici per le ricerche dell'interfaccia e della funzione di notifica.
create index if not exists permits_expiry_status_idx
  on public.permits (expiry_date, status);
create index if not exists permits_status_expiry_idx
  on public.permits (status, expiry_date);
create index if not exists permits_vehicle_idx
  on public.permits (vehicle_id, status);
create index if not exists vehicles_plate_idx
  on public.vehicles (plate);
create index if not exists vehicles_fleet_number_idx
  on public.vehicles (fleet_number);
create index if not exists vehicles_archived_idx
  on public.vehicles (is_archived);
create index if not exists notification_log_permit_idx
  on public.notification_log (permit_id);
-- Stessa chiave unica della tabella, come indice: garantisce la
-- protezione anti-doppioni anche se la tabella esisteva già senza
-- il vincolo unique (la Edge Function usa questa chiave per l'upsert).
create unique index if not exists notification_log_unique_idx
  on public.notification_log (permit_id, warning_days, expiry_date);

-- Impostazioni di notifica di partenza (preavvisi 30/14/7/3 giorni,
-- nessun destinatario finché l'admin non li inserisce nell'app).
insert into public.notification_settings (id) values (1)
on conflict (id) do update
  set file_size_limit = excluded.file_size_limit;

-- ----------------------------------------------------------------------------
-- Funzioni helper (security definer: leggono profiles senza ricorsione RLS)
-- ----------------------------------------------------------------------------

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin' and is_active
  );
$$;

-- Chi può modificare veicoli/permessi/file: amministratore o gestore attivo.
create or replace function public.is_manager()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role in ('admin', 'manager') and is_active
  );
$$;

create or replace function public.is_active_user()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and is_active
  );
$$;

-- Chi può leggere la Cronologia oltre all'admin: profilo attivo con il
-- flag can_view_history acceso dall'amministratore.
create or replace function public.can_view_history()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and is_active and can_view_history
  );
$$;

revoke all on function public.is_admin() from public, anon;
revoke all on function public.is_manager() from public, anon;
revoke all on function public.is_active_user() from public, anon;
revoke all on function public.can_view_history() from public, anon;
grant execute on function public.is_admin() to authenticated;
grant execute on function public.is_manager() to authenticated;
grant execute on function public.is_active_user() to authenticated;
grant execute on function public.can_view_history() to authenticated;

-- ----------------------------------------------------------------------------
-- Trigger: updated_at automatico
-- ----------------------------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

do $$
declare t text;
begin
  foreach t in array array['profiles','vehicles','permits','vehicle_documents','technical_books','notification_settings']
  loop
    execute format('drop trigger if exists trg_%s_updated_at on public.%I', t, t);
    execute format(
      'create trigger trg_%s_updated_at before update on public.%I
       for each row execute function public.set_updated_at()', t, t);
  end loop;
end $$;

-- ----------------------------------------------------------------------------
-- Trigger: crea automaticamente il profilo quando nasce un utente Auth
-- (invito dall'app o creazione manuale in Authentication > Users).
-- Il ruolo è SEMPRE 'viewer': se l'invito prevede 'admin', è la Edge
-- Function invite-user a impostarlo subito dopo con la service role.
-- Il primo admin si promuove a mano via SQL (vedi fondo file / README),
-- così nessuno può auto-promuoversi.
-- In caso di conflitto aggiorna SOLO l'email: ruolo, nome e stato
-- attivo già impostati non vengono mai sovrascritti dal trigger.
-- ----------------------------------------------------------------------------

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, role)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(
      nullif(new.raw_user_meta_data ->> 'full_name', ''),
      split_part(coalesce(new.email, 'Utente'), '@', 1)
    ),
    'viewer'
  )
  on conflict (id) do update set email = excluded.email;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Profili mancanti per utenti Auth già esistenti (es. creati prima di
-- questo SQL). Chi ha già un profilo non viene toccato.
insert into public.profiles (id, email, full_name, role)
select u.id,
       coalesce(u.email, ''),
       coalesce(nullif(u.raw_user_meta_data ->> 'full_name', ''),
                split_part(coalesce(u.email, 'Utente'), '@', 1)),
       'viewer'
from auth.users u
on conflict (id) do nothing;

-- ----------------------------------------------------------------------------
-- Trigger di protezione sui profili.
-- Un admin non può declassare o disattivare SE STESSO (deve farlo un
-- altro admin): evita di restare senza amministratore per errore.
-- auth.uid() è null quando si lavora da SQL Editor o con la service
-- role (Edge Functions): in quei casi la modifica è consentita, è così
-- che si promuove il primo admin.
-- ----------------------------------------------------------------------------

create or replace function public.guard_profile_self_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is not null and auth.uid() = old.id then
    if new.role is distinct from old.role then
      raise exception 'Non puoi cambiare il tuo stesso ruolo: chiedi a un altro amministratore.';
    end if;
    if new.is_active is distinct from old.is_active then
      raise exception 'Non puoi disattivare il tuo stesso profilo: chiedi a un altro amministratore.';
    end if;
    if new.can_view_history is distinct from old.can_view_history then
      raise exception 'Non puoi decidere da solo se vedi la Cronologia: lo decide un amministratore.';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_profiles_guard_self on public.profiles;
create trigger trg_profiles_guard_self
  before update on public.profiles
  for each row execute function public.guard_profile_self_change();

-- ----------------------------------------------------------------------------
-- Trigger: created_by automatico su veicoli e permessi.
-- Se la riga nasce da un utente loggato, l'autore è lui (qualunque
-- valore arrivi dal client viene ignorato). Con service role / SQL
-- Editor (auth.uid() null) resta il valore eventualmente fornito.
-- ----------------------------------------------------------------------------

create or replace function public.set_created_by()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is not null then
    new.created_by := auth.uid();
  end if;
  return new;
end;
$$;

drop trigger if exists trg_vehicles_created_by on public.vehicles;
create trigger trg_vehicles_created_by
  before insert on public.vehicles
  for each row execute function public.set_created_by();

drop trigger if exists trg_permits_created_by on public.permits;
create trigger trg_permits_created_by
  before insert on public.permits
  for each row execute function public.set_created_by();

drop trigger if exists trg_vehicle_documents_created_by on public.vehicle_documents;
create trigger trg_vehicle_documents_created_by
  before insert on public.vehicle_documents
  for each row execute function public.set_created_by();

drop trigger if exists trg_technical_books_created_by on public.technical_books;
create trigger trg_technical_books_created_by
  before insert on public.technical_books
  for each row execute function public.set_created_by();

-- ----------------------------------------------------------------------------
-- Trigger: coerenza archived_at sui permessi.
-- Archiviando senza data, la data di archiviazione è "adesso";
-- riattivando un permesso, la data di archiviazione viene azzerata.
-- ----------------------------------------------------------------------------

create or replace function public.guard_permit_archived_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if new.status = 'archived' and new.archived_at is null then
    new.archived_at := now();
  elsif new.status = 'active' then
    new.archived_at := null;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_permits_archived_at on public.permits;
create trigger trg_permits_archived_at
  before insert or update on public.permits
  for each row execute function public.guard_permit_archived_at();

-- ----------------------------------------------------------------------------
-- Row Level Security
-- ----------------------------------------------------------------------------

alter table public.profiles              enable row level security;
alter table public.vehicles              enable row level security;
alter table public.permits               enable row level security;
alter table public.vehicle_documents     enable row level security;
alter table public.notification_settings enable row level security;
alter table public.notification_log      enable row level security;

-- Privilegi di base: niente per anon/public. Ad authenticated solo le
-- operazioni previste dalle policy (la RLS decide poi riga per riga).
-- profiles: niente insert/delete da client (il profilo nasce dal
-- trigger su auth.users; per togliere l'accesso si disattiva il
-- profilo, is_active = false).
-- notification_settings: niente insert/delete (riga unica id=1).
-- notification_log: lo scrive la Edge Function con la service role;
-- l'admin può leggerlo (ed eventualmente registrarlo) dall'app.
revoke all on public.profiles, public.vehicles, public.permits,
              public.vehicle_documents,
              public.notification_settings, public.notification_log
  from anon, public;
grant select, update on public.profiles to authenticated;
grant select, insert, update, delete on public.vehicles to authenticated;
grant select, insert, update, delete on public.permits to authenticated;
grant select, insert, update, delete on public.vehicle_documents to authenticated;
grant select, update on public.notification_settings to authenticated;
grant select, insert on public.notification_log to authenticated;

-- profiles: l'admin vede tutti i profili; ogni utente vede il proprio
-- (anche se disattivato, così l'app può mostrargli "account disattivato").
-- Modifica solo admin (con il trigger anti auto-declassamento sopra).
drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles
  for select to authenticated
  using (id = auth.uid() or public.is_admin());

drop policy if exists profiles_update_admin on public.profiles;
create policy profiles_update_admin on public.profiles
  for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- notification_settings: niente insert/delete (riga unica id=1).
-- notification_log: lo scrive la Edge Function con la service role;
-- l'admin può leggerlo (ed eventualmente registrarlo) dall'app.
revoke all on public.profiles, public.vehicles, public.permits,
              public.vehicle_documents,
              public.notification_settings, public.notification_log
  from anon, public;
grant select, update on public.profiles to authenticated;
grant select, insert, update, delete on public.vehicles to authenticated;
grant select, insert, update, delete on public.permits to authenticated;
grant select, insert, update, delete on public.vehicle_documents to authenticated;
grant select, update on public.notification_settings to authenticated;
grant select, insert on public.notification_log to authenticated;

-- profiles: l'admin vede tutti i profili; ogni utente vede il proprio
-- (anche se disattivato, così l'app può mostrargli "account disattivato").
-- Modifica solo admin (con il trigger anti auto-declassamento sopra).
drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles
  for select to authenticated
  using (id = auth.uid() or public.is_admin());

drop policy if exists profiles_update_admin on public.profiles;
create policy profiles_update_admin on public.profiles
  for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- vehicles: lettura per gli utenti attivi, scrittura admin o gestore attivo.
drop policy if exists vehicles_select on public.vehicles;
create policy vehicles_select on public.vehicles
  for select to authenticated
  using (public.is_active_user());

drop policy if exists vehicles_insert_admin on public.vehicles;
drop policy if exists vehicles_insert_editor on public.vehicles;
create policy vehicles_insert_editor on public.vehicles
  for insert to authenticated
  with check (public.is_manager());

drop policy if exists vehicles_update_admin on public.vehicles;
drop policy if exists vehicles_update_editor on public.vehicles;
create policy vehicles_update_editor on public.vehicles
  for update to authenticated
  using (public.is_manager())
  with check (public.is_manager());

drop policy if exists vehicles_delete_admin on public.vehicles;
drop policy if exists vehicles_delete_editor on public.vehicles;
create policy vehicles_delete_editor on public.vehicles
  for delete to authenticated
  using (public.is_manager());

-- permits: lettura per gli utenti attivi (storico incluso),
-- scrittura admin o gestore attivo.
drop policy if exists permits_select on public.permits;
create policy permits_select on public.permits
  for select to authenticated
  using (public.is_active_user());

drop policy if exists permits_insert_admin on public.permits;
drop policy if exists permits_insert_editor on public.permits;
create policy permits_insert_editor on public.permits
  for insert to authenticated
  with check (public.is_manager());

drop policy if exists permits_update_admin on public.permits;
drop policy if exists permits_update_editor on public.permits;
create policy permits_update_editor on public.permits
  for update to authenticated
  using (public.is_manager())
  with check (public.is_manager());

drop policy if exists permits_delete_admin on public.permits;
drop policy if exists permits_delete_editor on public.permits;
create policy permits_delete_editor on public.permits
  for delete to authenticated
  using (public.is_manager());

-- vehicle_documents (schede tecniche): lettura per gli utenti attivi,
-- scrittura admin o gestore attivo. Il solo visualizzazione apre i file
-- ma non carica, rinomina né elimina.
drop policy if exists vehicle_documents_select on public.vehicle_documents;
create policy vehicle_documents_select on public.vehicle_documents
  for select to authenticated
  using (public.is_active_user());

drop policy if exists vehicle_documents_insert_editor on public.vehicle_documents;
create policy vehicle_documents_insert_editor on public.vehicle_documents
  for insert to authenticated
  with check (public.is_manager());

drop policy if exists vehicle_documents_update_editor on public.vehicle_documents;
create policy vehicle_documents_update_editor on public.vehicle_documents
  for update to authenticated
  using (public.is_manager())
  with check (public.is_manager());

drop policy if exists vehicle_documents_delete_editor on public.vehicle_documents;
create policy vehicle_documents_delete_editor on public.vehicle_documents
  for delete to authenticated
  using (public.is_manager());

-- technical_books / technical_book_pages (libro tecnico): lettura per
-- gli utenti attivi (cerca e apre anche il solo visualizzazione),
-- scrittura admin o gestore attivo.
alter table public.technical_books enable row level security;
alter table public.technical_book_pages enable row level security;

revoke all on public.technical_books from anon, public;
revoke all on public.technical_book_pages from anon, public;
grant select, insert, update, delete on public.technical_books to authenticated;
grant select, insert, update, delete on public.technical_book_pages to authenticated;
grant usage, select on sequence public.technical_book_pages_id_seq to authenticated;

drop policy if exists technical_books_select on public.technical_books;
create policy technical_books_select on public.technical_books
  for select to authenticated
  using (public.is_active_user());

drop policy if exists technical_books_insert_editor on public.technical_books;
create policy technical_books_insert_editor on public.technical_books
  for insert to authenticated
  with check (public.is_manager());

drop policy if exists technical_books_update_editor on public.technical_books;
create policy technical_books_update_editor on public.technical_books
  for update to authenticated
  using (public.is_manager())
  with check (public.is_manager());

drop policy if exists technical_books_delete_editor on public.technical_books;
create policy technical_books_delete_editor on public.technical_books
  for delete to authenticated
  using (public.is_manager());

drop policy if exists technical_book_pages_select on public.technical_book_pages;
create policy technical_book_pages_select on public.technical_book_pages
  for select to authenticated
  using (public.is_active_user());

drop policy if exists technical_book_pages_insert_editor on public.technical_book_pages;
create policy technical_book_pages_insert_editor on public.technical_book_pages
  for insert to authenticated
  with check (public.is_manager());

drop policy if exists technical_book_pages_update_editor on public.technical_book_pages;
create policy technical_book_pages_update_editor on public.technical_book_pages
  for update to authenticated
  using (public.is_manager())
  with check (public.is_manager());

drop policy if exists technical_book_pages_delete_editor on public.technical_book_pages;
create policy technical_book_pages_delete_editor on public.technical_book_pages
  for delete to authenticated
  using (public.is_manager());

-- notification_settings: lettura per gli utenti attivi (la soglia
-- "arancione" serve anche ai viewer per colorare le scadenze),
-- modifica solo admin.
drop policy if exists notification_settings_select on public.notification_settings;
create policy notification_settings_select on public.notification_settings
  for select to authenticated
  using (public.is_active_user());

drop policy if exists notification_settings_update_admin on public.notification_settings;
create policy notification_settings_update_admin on public.notification_settings
  for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- notification_log: solo admin (lettura e inserimento). La Edge
-- Function notify-expiries usa la service role e bypassa la RLS.
drop policy if exists notification_log_select_admin on public.notification_log;
create policy notification_log_select_admin on public.notification_log
  for select to authenticated
  using (public.is_admin());

drop policy if exists notification_log_insert_admin on public.notification_log;
create policy notification_log_insert_admin on public.notification_log
  for insert to authenticated
  with check (public.is_admin());

-- ----------------------------------------------------------------------------
-- Cronologia eventi (admin sempre + flag per profilo)
-- Tabella activity_log + trigger lato database su veicoli, permessi,
-- profili e impostazioni notifiche: ogni creazione/modifica/eliminazione
-- viene registrata con chi l'ha fatta. Lettura: admin attivo oppure
-- profilo attivo con can_view_history = true (flag deciso dall'admin);
-- nessuna scrittura da client (scrive solo il trigger security definer).
-- Su un database già esistente si attiva con
-- supabase/migrazione-cronologia.sql e il flag con
-- supabase/migrazione-cronologia-flag.sql (stesso contenuto).
-- ----------------------------------------------------------------------------

-- Helper amministratore (già presente: ricreato identico per sicurezza).
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin' and is_active
  );
$$;

revoke all on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

-- ----------------------------------------------------------------------------
-- Tabella cronologia eventi
-- ----------------------------------------------------------------------------

create table if not exists public.activity_log (
  id          uuid primary key default gen_random_uuid(),
  created_at  timestamptz not null default now(),
  actor_id    uuid,
  actor_email text default '',
  actor_name  text default '',
  actor_role  text default '',
  action      text not null check (action in ('insert', 'update', 'delete')),
  entity      text not null check (entity in ('vehicle', 'permit', 'vehicle_document', 'technical_book', 'profile', 'notification_settings')),
  entity_id   text default '',
  summary     text default '',
  details     jsonb not null default '{}'::jsonb
);

alter table public.activity_log
  add column if not exists created_at timestamptz not null default now(),
  add column if not exists actor_id uuid,
  add column if not exists actor_email text default '',
  add column if not exists actor_name text default '',
  add column if not exists actor_role text default '',
  add column if not exists action text,
  add column if not exists entity text,
  add column if not exists entity_id text default '',
  add column if not exists summary text default '',
  add column if not exists details jsonb not null default '{}'::jsonb;

-- Se activity_log esisteva già senza 'vehicle_document', aggiorna il vincolo.
alter table public.activity_log drop constraint if exists activity_log_entity_check;
alter table public.activity_log
  add constraint activity_log_entity_check
  check (entity in ('vehicle', 'permit', 'vehicle_document', 'technical_book', 'profile', 'notification_settings'));

create index if not exists activity_log_created_at_idx
  on public.activity_log (created_at desc);
create index if not exists activity_log_entity_idx
  on public.activity_log (entity, created_at desc);
create index if not exists activity_log_actor_idx
  on public.activity_log (actor_id, created_at desc);
create index if not exists activity_log_action_idx
  on public.activity_log (action, created_at desc);

-- ----------------------------------------------------------------------------
-- Funzione di registrazione (security definer: scrive nella cronologia
-- anche se chi opera non ha permessi sulla tabella; l'attore è ricavato
-- da auth.uid() + profilo, mai da valori inviati dal client).
-- Se non c'è un utente loggato (SQL Editor, Edge Function con service
-- role, cron) l'attore è «Sistema».
-- Nei dettagli finiscono solo i campi importanti (vecchio → nuovo):
-- niente file, niente contenuti binari, niente percorsi di storage.
-- ----------------------------------------------------------------------------

create or replace function public.log_activity()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_actor_id    uuid := auth.uid();
  v_actor_email text := '';
  v_actor_name  text := '';
  v_actor_role  text := '';
  v_old         jsonb;
  v_new         jsonb;
  v_row         jsonb;
  v_old_ess     jsonb := '{}'::jsonb;
  v_new_ess     jsonb := '{}'::jsonb;
  v_changed     jsonb := '{}'::jsonb;
  v_fields      text[];
  v_field       text;
  v_entity      text;
  v_entity_id   text := '';
  v_summary     text := '';
  v_label       text := '';
  v_extra       text := '';
  v_vehicle     record;
  v_vehicle_label text := '';
begin
  -- Chi ha fatto l'operazione.
  if v_actor_id is not null then
    select coalesce(email, ''), coalesce(full_name, ''), coalesce(role, '')
      into v_actor_email, v_actor_name, v_actor_role
      from public.profiles
     where id = v_actor_id;
    v_actor_name := coalesce(nullif(v_actor_name, ''), nullif(v_actor_email, ''), 'Utente');
  else
    v_actor_name := 'Sistema';
    v_actor_role := 'system';
  end if;

  if tg_op in ('UPDATE', 'DELETE') then v_old := to_jsonb(old); end if;
  if tg_op in ('INSERT', 'UPDATE') then v_new := to_jsonb(new); end if;
  v_row := coalesce(v_new, v_old);
  v_entity_id := coalesce(v_row ->> 'id', '');

  -- Campi importanti per ciascuna tabella.
  if tg_table_name = 'vehicles' then
    v_entity := 'vehicle';
    v_fields := array['type','name','brand','model','plate','fleet_number',
                      'notes','icon','is_archived'];
  elsif tg_table_name = 'permits' then
    v_entity := 'permit';
    v_fields := array['vehicle_id','name','issuer','permit_number','issue_date',
                      'expiry_date','length_m','width_m','height_m','weight_t',
                      'axle_load_t','other_derogations','notes','file_name','status'];
  elsif tg_table_name = 'vehicle_documents' then
    v_entity := 'vehicle_document';
    v_fields := array['vehicle_id','name','file_name','file_size','mime_type'];
  elsif tg_table_name = 'technical_books' then
    v_entity := 'technical_book';
    v_fields := array['title','file_name','file_size','page_count','has_text'];
  elsif tg_table_name = 'profiles' then
    v_entity := 'profile';
    v_fields := array['email','full_name','role','is_active','can_view_history'];
  else
    v_entity := 'notification_settings';
    v_fields := array['enabled','warning_days','recipients',
                      'orange_threshold_days','expired_reminders_enabled'];
  end if;

  -- Vecchio/nuovo essenziali + elenco dei campi cambiati.
  if v_old is not null then
    select coalesce(jsonb_object_agg(key, value), '{}'::jsonb)
      into v_old_ess
      from jsonb_each(v_old)
     where key = any (v_fields);
  end if;
  if v_new is not null then
    select coalesce(jsonb_object_agg(key, value), '{}'::jsonb)
      into v_new_ess
      from jsonb_each(v_new)
     where key = any (v_fields);
  end if;
  foreach v_field in array v_fields loop
    if (v_old -> v_field) is distinct from (v_new -> v_field) then
      v_changed := v_changed || jsonb_build_object(
        v_field, jsonb_build_object('old', v_old -> v_field, 'new', v_new -> v_field));
    end if;
  end loop;
  -- Cambio file/foto: si registra che è cambiato, senza il percorso.
  if tg_table_name in ('permits', 'vehicle_documents', 'technical_books')
     and (v_old ->> 'file_path') is distinct from (v_new ->> 'file_path') then
    v_changed := v_changed || jsonb_build_object('file_changed',
      jsonb_build_object('old', v_old ->> 'file_path' is not null,
                         'new', v_new ->> 'file_path' is not null));
  end if;
  if tg_table_name = 'vehicles'
     and (v_old ->> 'photo_path') is distinct from (v_new ->> 'photo_path') then
    v_changed := v_changed || jsonb_build_object('photo_changed',
      jsonb_build_object('old', v_old ->> 'photo_path' is not null,
                         'new', v_new ->> 'photo_path' is not null));
  end if;

  -- Modifica senza cambiamenti importanti (es. solo updated_at): niente riga.
  if tg_op = 'UPDATE' and v_changed = '{}'::jsonb then
    return new;
  end if;

  -- Riassunto leggibile in italiano.
  if v_entity = 'vehicle' then
    v_label := coalesce(
      nullif(v_row ->> 'name', ''),
      nullif(trim(coalesce(v_row ->> 'brand', '') || ' ' || coalesce(v_row ->> 'model', '')), ''),
      'Veicolo');
    v_extra := '';
    if coalesce(v_row ->> 'plate', '') <> '' then
      v_extra := v_extra || ', targa ' || (v_row ->> 'plate');
    end if;
    if coalesce(v_row ->> 'fleet_number', '') <> '' then
      v_extra := v_extra || ', flotta n. ' || (v_row ->> 'fleet_number');
    end if;
    v_summary := 'Veicolo «' || v_label || '»' || v_extra || ' ' ||
      case
        when tg_op = 'INSERT' then 'creato'
        when tg_op = 'DELETE' then 'eliminato'
        when (v_old ->> 'is_archived') = 'false' and (v_new ->> 'is_archived') = 'true'
          then 'archiviato'
        when (v_old ->> 'is_archived') = 'true' and (v_new ->> 'is_archived') = 'false'
          then 'ripristinato'
        else 'modificato'
      end;

  elsif v_entity = 'permit' then
    v_label := coalesce(nullif(v_row ->> 'name', ''), 'Permesso');
    v_extra := '';
    select name, brand, model, plate, fleet_number
      into v_vehicle
      from public.vehicles
     where id = (v_row ->> 'vehicle_id')::uuid;
    if found then
      v_vehicle_label := coalesce(
        nullif(v_vehicle.name, ''),
        nullif(trim(coalesce(v_vehicle.brand, '') || ' ' || coalesce(v_vehicle.model, '')), ''),
        'Veicolo')
        || case when coalesce(v_vehicle.plate, '') <> ''
             then ' (targa ' || v_vehicle.plate || ')' else '' end;
      v_extra := ' del veicolo «' || coalesce(
        nullif(v_vehicle.name, ''),
        nullif(trim(coalesce(v_vehicle.brand, '') || ' ' || coalesce(v_vehicle.model, '')), ''),
        'Veicolo') || '»';
      if coalesce(v_vehicle.plate, '') <> '' then
        v_extra := v_extra || ' (targa ' || v_vehicle.plate || ')';
      end if;
    end if;
    if coalesce(v_row ->> 'expiry_date', '') <> '' then
      v_extra := v_extra || ', scadenza ' ||
        to_char((v_row ->> 'expiry_date')::date, 'DD/MM/YYYY');
    end if;
    if coalesce(v_row ->> 'permit_number', '') <> '' then
      v_extra := v_extra || ', n. ' || (v_row ->> 'permit_number');
    end if;
    v_summary := 'Permesso «' || v_label || '»' || v_extra || ' ' ||
      case
        when tg_op = 'INSERT' then 'creato'
        when tg_op = 'DELETE' then 'eliminato'
        when (v_old ->> 'status') = 'active' and (v_new ->> 'status') = 'archived'
          then 'archiviato (rinnovo o archiviazione)'
        when (v_old ->> 'status') = 'archived' and (v_new ->> 'status') = 'active'
          then 'riattivato'
        else 'modificato'
      end;

  elsif v_entity = 'vehicle_document' then
    v_label := coalesce(nullif(v_row ->> 'name', ''),
                        nullif(v_row ->> 'file_name', ''), 'Documento');
    select name, brand, model, plate, fleet_number
      into v_vehicle
      from public.vehicles
     where id = (v_row ->> 'vehicle_id')::uuid;
    if found then
      v_vehicle_label := coalesce(
        nullif(v_vehicle.name, ''),
        nullif(trim(coalesce(v_vehicle.brand, '') || ' ' || coalesce(v_vehicle.model, '')), ''),
        'Veicolo')
        || case when coalesce(v_vehicle.plate, '') <> ''
             then ' (targa ' || v_vehicle.plate || ')' else '' end;
      v_extra := ' del veicolo «' || coalesce(
        nullif(v_vehicle.name, ''),
        nullif(trim(coalesce(v_vehicle.brand, '') || ' ' || coalesce(v_vehicle.model, '')), ''),
        'Veicolo') || '»';
      if coalesce(v_vehicle.plate, '') <> '' then
        v_extra := v_extra || ' (targa ' || v_vehicle.plate || ')';
      end if;
    end if;
    v_summary := 'Scheda tecnica «' || v_label || '»' || v_extra || ' ' ||
      case
        when tg_op = 'INSERT' then 'aggiunta'
        when tg_op = 'DELETE' then 'eliminata'
        else 'modificata'
      end;

  elsif v_entity = 'technical_book' then
    v_label := coalesce(nullif(v_row ->> 'title', ''),
                        nullif(v_row ->> 'file_name', ''), 'Libro tecnico');
    v_summary := 'Libro tecnico «' || v_label || '» ' ||
      case
        when tg_op = 'INSERT' then 'aggiunto'
        when tg_op = 'DELETE' then 'eliminato'
        else 'modificato'
      end;

  elsif v_entity = 'profile' then
    v_label := coalesce(nullif(v_row ->> 'full_name', ''),
                        nullif(v_row ->> 'email', ''), 'Utente');
    v_extra := '';
    if coalesce(v_row ->> 'email', '') <> '' then
      v_extra := v_extra || ' (' || (v_row ->> 'email') || ')';
    end if;
    v_summary :=
      case
        when tg_op = 'INSERT' then
          'Profilo di ' || v_label || v_extra || ' creato con ruolo ' ||
          case v_row ->> 'role'
            when 'admin' then 'Amministratore'
            when 'manager' then 'Gestore'
            else 'Solo visualizzazione'
          end
        when tg_op = 'DELETE' then
          'Profilo di ' || v_label || v_extra || ' eliminato'
        when (v_old ->> 'is_active') = 'true' and (v_new ->> 'is_active') = 'false' then
          'Accesso di ' || v_label || v_extra || ' disattivato'
        when (v_old ->> 'is_active') = 'false' and (v_new ->> 'is_active') = 'true' then
          'Accesso di ' || v_label || v_extra || ' riattivato'
        when (v_old ->> 'can_view_history') is distinct from (v_new ->> 'can_view_history') then
          case when (v_new ->> 'can_view_history') = 'true'
            then 'Accesso alla Cronologia dato a ' || v_label || v_extra
            else 'Accesso alla Cronologia tolto a ' || v_label || v_extra
          end
        when (v_old ->> 'role') is distinct from (v_new ->> 'role') then
          'Ruolo di ' || v_label || v_extra || ' cambiato: ' ||
          case v_old ->> 'role'
            when 'admin' then 'Amministratore'
            when 'manager' then 'Gestore'
            else 'Solo visualizzazione'
          end || ' → ' ||
          case v_new ->> 'role'
            when 'admin' then 'Amministratore'
            when 'manager' then 'Gestore'
            else 'Solo visualizzazione'
          end
        else 'Profilo di ' || v_label || v_extra || ' modificato'
      end;

  else
    v_summary := 'Impostazioni notifiche ' ||
      case tg_op
        when 'INSERT' then 'create'
        when 'DELETE' then 'eliminate'
        else 'modificate'
      end;
  end if;

  insert into public.activity_log
    (actor_id, actor_email, actor_name, actor_role, action, entity,
     entity_id, summary, details)
  values
    (v_actor_id, v_actor_email, v_actor_name, v_actor_role,
     lower(tg_op), v_entity, v_entity_id, v_summary,
     jsonb_build_object('old', v_old_ess, 'new', v_new_ess, 'changed', v_changed,
                        'vehicle', nullif(v_vehicle_label, '')));

  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;

revoke all on function public.log_activity() from public, anon, authenticated;

-- Trigger su veicoli, permessi, schede tecniche, libri tecnici, profili e impostazioni notifiche.
drop trigger if exists trg_vehicles_activity_log on public.vehicles;
create trigger trg_vehicles_activity_log
  after insert or update or delete on public.vehicles
  for each row execute function public.log_activity();

drop trigger if exists trg_permits_activity_log on public.permits;
create trigger trg_permits_activity_log
  after insert or update or delete on public.permits
  for each row execute function public.log_activity();

drop trigger if exists trg_vehicle_documents_activity_log on public.vehicle_documents;
create trigger trg_vehicle_documents_activity_log
  after insert or update or delete on public.vehicle_documents
  for each row execute function public.log_activity();

drop trigger if exists trg_technical_books_activity_log on public.technical_books;
create trigger trg_technical_books_activity_log
  after insert or update or delete on public.technical_books
  for each row execute function public.log_activity();

drop trigger if exists trg_profiles_activity_log on public.profiles;
create trigger trg_profiles_activity_log
  after insert or update or delete on public.profiles
  for each row execute function public.log_activity();

drop trigger if exists trg_notification_settings_activity_log on public.notification_settings;
create trigger trg_notification_settings_activity_log
  after insert or update or delete on public.notification_settings
  for each row execute function public.log_activity();

-- ----------------------------------------------------------------------------
-- Sicurezza: lettura amministratore attivo oppure profilo attivo con
-- flag can_view_history acceso dall'amministratore.
-- Nessun insert/update/delete da client: scrive solo il trigger
-- (security definer), così la cronologia non si può falsificare.
-- ----------------------------------------------------------------------------

alter table public.activity_log enable row level security;

revoke all on public.activity_log from anon, public, authenticated;
grant select on public.activity_log to authenticated;

drop policy if exists activity_log_select_admin on public.activity_log;
drop policy if exists activity_log_select on public.activity_log;
create policy activity_log_select on public.activity_log
  for select to authenticated
  using (public.is_admin() or public.can_view_history());

-- ----------------------------------------------------------------------------
-- Storage: bucket PRIVATO "permit-files" per i file dei permessi e le
-- foto dei veicoli. Path usati dall'interfaccia:
--   vehicles/<vehicle_id>/photo-...        (foto del veicolo)
--   vehicles/<vehicle_id>/permits/...      (file del permesso, PDF/foto)
--   vehicles/<vehicle_id>/documents/...    (schede tecniche, PDF/foto)
--   technical-books/...                    (libri tecnici, PDF)
-- Limiti: max 50 MB per file (massimo piano gratuito, serve per il
-- libro tecnico; permessi e schede tecniche restano max 20 MB
-- nell'interfaccia), solo PDF e immagini.
-- Il bucket non è pubblico: i file si leggono solo da loggati, tramite
-- download o URL firmati a tempo (signed URL) generati dall'app.
-- ----------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'permit-files',
  'permit-files',
  false,
  52428800, -- 50 MB
  array[
    'application/pdf',
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/heic',
    'image/heif'
  ]
)
on conflict (id) do nothing;

-- Lettura file: utenti attivi.
drop policy if exists permit_files_select on storage.objects;
create policy permit_files_select on storage.objects
  for select to authenticated
  using (bucket_id = 'permit-files' and public.is_active_user());

-- Caricamento file: admin o gestore attivo.
drop policy if exists permit_files_insert_admin on storage.objects;
drop policy if exists permit_files_insert_editor on storage.objects;
create policy permit_files_insert_editor on storage.objects
  for insert to authenticated
  with check (bucket_id = 'permit-files' and public.is_manager());

-- Sostituzione file (upsert): admin o gestore attivo.
drop policy if exists permit_files_update_admin on storage.objects;
drop policy if exists permit_files_update_editor on storage.objects;
create policy permit_files_update_editor on storage.objects
  for update to authenticated
  using (bucket_id = 'permit-files' and public.is_manager())
  with check (bucket_id = 'permit-files' and public.is_manager());

-- Eliminazione file: admin o gestore attivo.
drop policy if exists permit_files_delete_admin on storage.objects;
drop policy if exists permit_files_delete_editor on storage.objects;
create policy permit_files_delete_editor on storage.objects
  for delete to authenticated
  using (bucket_id = 'permit-files' and public.is_manager());

-- ============================================================================
-- Migrazione: 🎨 Personalizza + 🧮 Combinazioni carichi utili
-- Portale permessi speciali eccezionali — Camillo Vismara SA
-- 1) portal_customization: ordine/visibilità sezioni menu (JSON).
-- 2) vehicle_categories: categorie veicoli modificabili dall'admin.
-- 3) combination_vehicles + combination_rules: trattori, semirimorchi,
--    tare e regole (valida 36/40t, vietata), seed dalla VismarAPP.
-- RLS: lettura utenti attivi, scrittura solo amministratore attivo.
-- Cronologia registra le modifiche (entità customization).
-- Idempotente. Finché non eseguita: valori incorporati, niente salvataggi.
-- ============================================================================

create table if not exists public.portal_customization (
  id integer primary key check (id = 1),
  menu_config jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);
insert into public.portal_customization (id, menu_config) values (1,
  '[{"view":"panoramica","visible":true},{"view":"veicoli","visible":true},
    {"view":"combinazioni","visible":true},{"view":"libro-tecnico","visible":true},
    {"view":"cronologia","visible":true}]'::jsonb)
on conflict (id) do nothing;

create table if not exists public.vehicle_categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  label text not null,
  icon text not null default 'altro',
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
insert into public.vehicle_categories (slug,label,icon,sort_order) values
  ('autogru','Autogru','autogru',0),('gru-torre','Gru a torre','gru-torre',1),
  ('autocarro','Autocarro','autocarro',2),('semirimorchio','Semirimorchio','semirimorchio',3),
  ('rimorchio','Rimorchio','rimorchio',4),('sollevatore','Sollevatore','sollevatore',5),
  ('escavatore','Escavatore','escavatore',6),('furgone','Furgone','furgone',7)
on conflict (slug) do nothing;

create table if not exists public.combination_vehicles (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('tractor','trailer')),
  name text not null,
  code text not null,
  tare_kg integer not null check (tare_kg >= 0),
  permit44 boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (kind, code)
);
create table if not exists public.combination_rules (
  tractor_id uuid not null references public.combination_vehicles(id) on delete cascade,
  trailer_id uuid not null references public.combination_vehicles(id) on delete cascade,
  status text not null default 'allowed' check (status in ('allowed','forbidden')),
  limit_tons integer not null default 40 check (limit_tons in (36,40)),
  updated_at timestamptz not null default now(),
  primary key (tractor_id, trailer_id)
);

insert into public.combination_vehicles (kind,name,code,tare_kg,permit44,sort_order) values
  ('tractor','Volvo FMX','109',8540,false,0),('tractor','Volvo FMX','072',8560,false,1),
  ('tractor','Volvo FMX','217',8715,false,2),('tractor','Renault Linea','220',8000,false,3),
  ('tractor','Volvo FH500','027',10300,false,4),('tractor','Volvo FH650','289',10420,false,5),
  ('tractor','Mercedes SLT','273',14610,false,6),('tractor','Scania R500','121',15615,false,7),
  ('tractor','Volvo FH750 no gru','043',13480,false,8),('tractor','Volvo FH750 con gru','043.1',20140,false,9),
  -- permit44 sta sul semirimorchio: acceso tranne Biga (097/050) e Müller (067), a 36t
  ('trailer','Zorzi 12.5m','Tutti',6060,true,0),('trailer','Zorzi 13m','106',5850,true,1),
  ('trailer','Merker 13m','033',7120,true,2),('trailer','Biga corta','097',4900,false,3),
  ('trailer','Biga lunga','050',5600,false,4),('trailer','Sansavini corto','85',4820,true,5),
  ('trailer','Sansavini lungo','081',6020,true,6),('trailer','Carlux Telonato','049',7900,true,7),
  ('trailer','Müller','067',3100,false,8),('trailer','Bertoja 1','222',9600,true,9),
  ('trailer','Bertoja 2','232',9200,true,10),('trailer','Goldhofer 1','052',11920,true,11),
  ('trailer','Goldhofer 2','100',9900,true,12),('trailer','Rigaudo 1','040',14920,true,13),
  ('trailer','Rigaudo 2','131',9400,true,14),('trailer','Rigaudo 3','113',12660,true,15),
  ('trailer','Faymonville 1','073',14640,true,16),('trailer','Faymonville 2','283',17400,true,17),
  ('trailer','Nooteboom','277',29300,true,18)
on conflict (kind,code) do nothing;

-- Regole seed (matrice VismarAPP, 190 combinazioni).
insert into public.combination_rules (tractor_id,trailer_id,status,limit_tons)
select t.id, s.id,
  case
    when s.code='067' and t.code in ('109','220','027','289','273') then 'forbidden'
    when s.code in ('052','277') and t.code not in ('043','043.1') then 'forbidden'
    when s.code in ('106','033') and t.code in ('043','043.1') then 'forbidden'
    else 'allowed' end,
  case
    when s.code in ('097','050') then 36
    when s.code='073' and t.code in ('109','072','217','220') then 36
    when s.code='067' then 36
    else 40 end
from public.combination_vehicles t
cross join public.combination_vehicles s
where t.kind='tractor' and s.kind='trailer'
on conflict (tractor_id,trailer_id) do nothing;

-- Helper ruoli (ricreati identici per sicurezza)
create or replace function public.is_admin() returns boolean language sql stable
security definer set search_path=public as $$
  select exists(select 1 from public.profiles where id=auth.uid() and role='admin' and is_active); $$;
create or replace function public.is_active_user() returns boolean language sql stable
security definer set search_path=public as $$
  select exists(select 1 from public.profiles where id=auth.uid() and is_active); $$;
revoke all on function public.is_admin() from public, anon;
revoke all on function public.is_active_user() from public, anon;
grant execute on function public.is_admin() to authenticated;
grant execute on function public.is_active_user() to authenticated;

-- RLS
do $$
declare t text;
begin
  foreach t in array array['portal_customization','vehicle_categories','combination_vehicles','combination_rules'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, public', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('drop policy if exists %I on public.%I', t||'_select', t);
    execute format('create policy %I on public.%I for select to authenticated using (public.is_active_user())', t||'_select', t);
    execute format('drop policy if exists %I on public.%I', t||'_write_admin', t);
    execute format('create policy %I on public.%I for all to authenticated using (public.is_admin()) with check (public.is_admin())', t||'_write_admin', t);
  end loop;
end $$;

-- Cronologia (se activity_log esiste)
do $$
begin
  if to_regclass('public.activity_log') is not null then
    alter table public.activity_log drop constraint if exists activity_log_entity_check;
    alter table public.activity_log add constraint activity_log_entity_check
      check (entity in ('vehicle','permit','vehicle_document','technical_book','profile','notification_settings','customization'));
  end if;
end $$;

create or replace function public.log_customization() returns trigger
language plpgsql security definer set search_path=public as $$
declare v_name text := 'Sistema'; v_email text := ''; v_role text := 'system';
        v_label text; v_row jsonb := coalesce(to_jsonb(new), to_jsonb(old));
begin
  if to_regclass('public.activity_log') is null then
    if tg_op='DELETE' then return old; else return new; end if;
  end if;
  if auth.uid() is not null then
    select coalesce(nullif(full_name,''),email,'Utente'), coalesce(email,''), coalesce(role,'')
      into v_name, v_email, v_role from public.profiles where id=auth.uid();
  end if;
  v_label := case tg_table_name
    when 'portal_customization' then 'Menu del portale'
    when 'vehicle_categories' then 'Categoria «'||coalesce(v_row->>'label','')||'»'
    when 'combination_vehicles' then 'Mezzo combinazioni «'||coalesce(v_row->>'name','')||' ('||coalesce(v_row->>'code','')||')»'
    else 'Regola combinazione' end;
  insert into public.activity_log (actor_id,actor_email,actor_name,actor_role,action,entity,entity_id,summary,details)
  values (auth.uid(),v_email,v_name,v_role,lower(tg_op),'customization',
          coalesce(v_row->>'id',''),
          v_label||' '||case tg_op when 'INSERT' then 'aggiunto/a' when 'DELETE' then 'eliminato/a' else 'modificato/a' end,
          jsonb_build_object('table',tg_table_name));
  if tg_op='DELETE' then return old; else return new; end if;
end $$;

drop trigger if exists trg_log_portal_customization on public.portal_customization;
create trigger trg_log_portal_customization after insert or update or delete
  on public.portal_customization for each row execute function public.log_customization();
drop trigger if exists trg_log_vehicle_categories on public.vehicle_categories;
create trigger trg_log_vehicle_categories after insert or update or delete
  on public.vehicle_categories for each row execute function public.log_customization();
drop trigger if exists trg_log_combination_vehicles on public.combination_vehicles;
create trigger trg_log_combination_vehicles after insert or update or delete
  on public.combination_vehicles for each row execute function public.log_customization();
drop trigger if exists trg_log_combination_rules on public.combination_rules;
create trigger trg_log_combination_rules after insert or update or delete
  on public.combination_rules for each row execute function public.log_customization();

select 'personalizza-combinazioni pronta' as esito,
  (select count(*) from public.combination_vehicles) as mezzi,
  (select count(*) from public.combination_rules) as regole,
  (select count(*) from public.vehicle_categories) as categorie;

-- ============================================================================
-- PASSI MANUALI SUCCESSIVI (NON eseguire ora: sono commentati apposta)
-- ============================================================================
--
-- 1) PROMUOVI IL PRIMO ADMIN
--    Dopo aver creato il tuo utente in Authentication > Users > Add user
--    (vedi README, passo 6), esegui in SQL Editor questa riga con la
--    TUA email e il tuo nome (togli i due trattini iniziali):
--
-- update public.profiles
-- set role = 'admin', full_name = 'Sacha Vismara', is_active = true
-- where email = 'tua-email@esempio.it';
--
--    Controllo (deve uscire 1 riga con role = 'admin'):
--
-- select email, full_name, role, is_active from public.profiles;
--
-- ----------------------------------------------------------------------------
--
-- 2) CRON GIORNALIERO PER LE EMAIL DI SCADENZA (dopo aver pubblicato la
--    Edge Function notify-expiries e impostato il secret CRON_SECRET,
--    vedi README, passi 7-8).
--    Usa pg_cron + pg_net dentro Supabase: ogni mattina chiama la
--    funzione, che si autentica con l'header x-cron-secret (la chiave
--    service_role NON va messa qui).
--    Orario: '0 6 * * *' è in UTC = 07:00 in inverno e 08:00 in
--    estate a Zurigo (pg_cron non segue l'ora legale).
--    Sostituisci <PROJECT_REF> con il riferimento del progetto (la
--    parte prima di .supabase.co nel Project URL) e
--    <IL_TUO_CRON_SECRET> con la stessa frase segreta impostata nei
--    Secrets della Edge Function. Poi togli i trattini ed esegui UNA
--    volta in SQL Editor:
--
-- create extension if not exists pg_cron;
-- create extension if not exists pg_net;
--
-- select cron.schedule(
--   'notify-expiries-daily',
--   '0 6 * * *',
--   $$
--   select net.http_post(
--     url := 'https://<PROJECT_REF>.supabase.co/functions/v1/notify-expiries',
--     headers := jsonb_build_object(
--       'Content-Type', 'application/json',
--       'x-cron-secret', '<IL_TUO_CRON_SECRET>'
--     ),
--     body := '{}'::jsonb
--   );
--   $$
-- );
--
--    Controlli utili:
--      select jobid, jobname, schedule, active from cron.job;
--      select * from cron.job_run_details order by start_time desc limit 10;
--    Per rimuovere il cron:
--      select cron.unschedule('notify-expiries-daily');
--    Nota: rieseguire cron.schedule con lo stesso nome aggiorna il job
--    esistente (utile se cambi orario o secret).
-- ============================================================================

-- ============================================================================
-- Migrazione: flag «può andare a 44 ton» sui SEMIRIMORCHI (non sui trattori)
-- Portale permessi speciali eccezionali — Camillo Vismara SA
-- Correzione chiesta da Sacha il 2026-12-23: nella sezione Combinazioni
-- veicoli, il permesso 44 ton dipende dal semirimorchio.
-- - Azzera permit44 su tutti i trattori a sella.
-- - Accende permit44 sui semirimorchi seed validi a 40 ton (tutti tranne
--   Biga corta 097, Biga lunga 050 e Müller 067, che restano a 36 ton).
-- - Non tocca tare, nomi, regole di aggancio né mezzi aggiunti dall'admin
--   (codici diversi da quelli seed restano come sono).
-- Da eseguire una volta sola in SQL Editor: rieseguirla reimposta i flag
-- seed sopra, annullando eventuali correzioni fatte in Personalizza.
-- RLS invariata (lettura utenti attivi, scrittura solo amministratore).
-- ============================================================================

do $$
begin
  if to_regclass('public.combination_vehicles') is null then
    raise notice 'combination_vehicles assente: esegui prima migrazione-personalizza-combinazioni.sql';
    return;
  end if;

  -- Niente raffica di eventi in Cronologia per questo riallineamento.
  if exists (select 1 from pg_trigger
             where tgname = 'trg_log_combination_vehicles'
               and tgrelid = 'public.combination_vehicles'::regclass) then
    alter table public.combination_vehicles disable trigger trg_log_combination_vehicles;
  end if;

  update public.combination_vehicles
     set permit44 = false
   where kind = 'tractor' and permit44;

  update public.combination_vehicles
     set permit44 = true
   where kind = 'trailer'
     and code in ('Tutti','106','033','85','081','049','222','232','052',
                  '100','040','131','113','073','283','277')
     and not permit44;

  update public.combination_vehicles
     set permit44 = false
   where kind = 'trailer'
     and code in ('097','050','067')
     and permit44;

  if exists (select 1 from pg_trigger
             where tgname = 'trg_log_combination_vehicles'
               and tgrelid = 'public.combination_vehicles'::regclass) then
    alter table public.combination_vehicles enable trigger trg_log_combination_vehicles;
  end if;
end $$;

select '44ton-semirimorchi pronta' as esito,
  (select count(*) from public.combination_vehicles
    where kind = 'trailer' and permit44) as semirimorchi_44ton,
  (select count(*) from public.combination_vehicles
    where kind = 'tractor' and permit44) as trattori_44ton;

-- ============================================================================
-- Migrazione: ⚖️ Pesi TTPCP + 📞 Numeri e picchetto
-- Portale Vismara — Camillo Vismara SA
-- Dati esatti dalla VismarAPP di Sacha (40 pesi TTPCP, 6 contatti).
-- RLS: lettura utenti attivi, scrittura solo amministratore attivo.
-- Cronologia registra le modifiche (entita customization).
-- Idempotente. Finche non eseguita: valori incorporati, niente salvataggi.
-- ============================================================================

create table if not exists public.ttpcp_weights (
  id uuid primary key default gen_random_uuid(),
  fleet_number text not null unique,
  vehicle_name text not null,
  weight_tons numeric(6,2) not null check (weight_tons > 0),
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
insert into public.ttpcp_weights (fleet_number,vehicle_name,weight_tons,sort_order) values
  ('19','Volvo 4 assi',32,0),
  ('21','Renault Lander',18,1),
  ('27','Volvo FH12 500',26,2),
  ('33','Merker',36,3),
  ('40','Rigaudo 1',46,4),
  ('43','Volvo Fassi',26,5),
  ('49','Carlux telonato',36,6),
  ('50','Biga lunga',29,7),
  ('52','Goldhofer 1',47,8),
  ('67','Müller',18,9),
  ('72','Volvo FMX',18,10),
  ('73','Faymonville 1',43,11),
  ('80','Scania 4 assi',32,12),
  ('81','Sansavini 1',36,13),
  ('85','Sansavini 2',38,14),
  ('97','Biga corta',29,15),
  ('100','Goldhofer 2',40,16),
  ('106','Zorzi',37.5,17),
  ('109','Volvo FMX',18,18),
  ('113','Rigaudo 3',47,19),
  ('121','Scania Palfinger',26,20),
  ('123','Zorzi',37.5,21),
  ('124','Zorzi',37.5,22),
  ('129','Zorzi',37.5,23),
  ('131','Rigaudo 2',42,24),
  ('132','Iveco 5ton',5,25),
  ('133','Zorzi',37.5,26),
  ('134','Zorzi',37.5,27),
  ('161','Zorzi',37.5,28),
  ('162','Zorzi',37.5,29),
  ('163','Zorzi',37.5,30),
  ('216','Volvo FM 3 assi',26,31),
  ('217','Volvo FMX',18,32),
  ('220','Volvo linea',18,33),
  ('222','Bertoja 1',36,34),
  ('232','Bertoja 2',36,35),
  ('272','Man Palfinger',32,36),
  ('273','Mercedes 4 assi',32,37),
  ('277','Nooteboom 4+2',78,38),
  ('283','Faymonville 2',82,39)
on conflict (fleet_number) do nothing;

create table if not exists public.portal_contacts (
  id uuid primary key default gen_random_uuid(),
  group_key text not null default 'officina' check (group_key in ('officina','emergenza')),
  name text not null,
  description text not null default '',
  phone text not null,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (group_key, phone)
);
insert into public.portal_contacts (group_key,name,description,phone,sort_order) values
  ('officina','Picchetto Officina','Assistenza tecnica 24/7','+41 79 528 03 41',0),
  ('officina','Soccorso Stradale Agustoni','Recupero mezzi pesanti','+41 91 604 20 00',1),
  ('officina','Wolfi Soccorso Stradale','Officina mobile / Recupero','+41 91 880 55 55',2),
  ('emergenza','Polizia','','117',3),
  ('emergenza','Pompieri','','118',4),
  ('emergenza','Ambulanza','','144',5)
on conflict (group_key, phone) do nothing;

-- Helper ruoli (ricreati identici per sicurezza)
create or replace function public.is_admin() returns boolean language sql stable
security definer set search_path=public as $$
  select exists(select 1 from public.profiles where id=auth.uid() and role='admin' and is_active); $$;
create or replace function public.is_active_user() returns boolean language sql stable
security definer set search_path=public as $$
  select exists(select 1 from public.profiles where id=auth.uid() and is_active); $$;
revoke all on function public.is_admin() from public, anon;
revoke all on function public.is_active_user() from public, anon;
grant execute on function public.is_admin() to authenticated;
grant execute on function public.is_active_user() to authenticated;

-- RLS
do $$
declare t text;
begin
  foreach t in array array['ttpcp_weights','portal_contacts'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, public', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('drop policy if exists %I on public.%I', t||'_select', t);
    execute format('create policy %I on public.%I for select to authenticated using (public.is_active_user())', t||'_select', t);
    execute format('drop policy if exists %I on public.%I', t||'_write_admin', t);
    execute format('create policy %I on public.%I for all to authenticated using (public.is_admin()) with check (public.is_admin())', t||'_write_admin', t);
  end loop;
end $$;

-- Cronologia (se activity_log esiste): stessa funzione delle altre
-- personalizzazioni, con etichette per le nuove tabelle.
create or replace function public.log_customization() returns trigger
language plpgsql security definer set search_path=public as $$
declare v_name text := 'Sistema'; v_email text := ''; v_role text := 'system';
        v_label text; v_row jsonb := coalesce(to_jsonb(new), to_jsonb(old));
begin
  if to_regclass('public.activity_log') is null then
    if tg_op='DELETE' then return old; else return new; end if;
  end if;
  if auth.uid() is not null then
    select coalesce(nullif(full_name,''),email,'Utente'), coalesce(email,''), coalesce(role,'')
      into v_name, v_email, v_role from public.profiles where id=auth.uid();
  end if;
  v_label := case tg_table_name
    when 'portal_customization' then 'Menu del portale'
    when 'vehicle_categories' then 'Categoria «'||coalesce(v_row->>'label','')||'»'
    when 'combination_vehicles' then 'Mezzo combinazioni «'||coalesce(v_row->>'name','')||' ('||coalesce(v_row->>'code','')||')»'
    when 'ttpcp_weights' then 'Peso TTPCP «N° '||coalesce(v_row->>'fleet_number','')||' '||coalesce(v_row->>'vehicle_name','')||'»'
    when 'portal_contacts' then 'Numero «'||coalesce(v_row->>'name','')||'»'
    else 'Regola combinazione' end;
  insert into public.activity_log (actor_id,actor_email,actor_name,actor_role,action,entity,entity_id,summary,details)
  values (auth.uid(),v_email,v_name,v_role,lower(tg_op),'customization',
          coalesce(v_row->>'id',''),
          v_label||' '||case tg_op when 'INSERT' then 'aggiunto/a' when 'DELETE' then 'eliminato/a' else 'modificato/a' end,
          jsonb_build_object('table',tg_table_name));
  if tg_op='DELETE' then return old; else return new; end if;
end $$;

drop trigger if exists trg_log_ttpcp_weights on public.ttpcp_weights;
create trigger trg_log_ttpcp_weights after insert or update or delete
  on public.ttpcp_weights for each row execute function public.log_customization();
drop trigger if exists trg_log_portal_contacts on public.portal_contacts;
create trigger trg_log_portal_contacts after insert or update or delete
  on public.portal_contacts for each row execute function public.log_customization();

select 'ttpcp-numeri pronta' as esito,
  (select count(*) from public.ttpcp_weights) as pesi_ttpcp,
  (select count(*) from public.portal_contacts) as numeri;
