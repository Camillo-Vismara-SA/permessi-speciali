-- ============================================================================
-- Migrazione: sezione «📖 Libro tecnico» con ricerca parole chiave
-- Portale permessi speciali eccezionali — Camillo Vismara SA
--
-- Cosa fa:
--   1. Crea public.technical_books: libri/documenti tecnici PDF grandi
--      (titolo, file, dimensione, pagine, has_text).
--   2. Crea public.technical_book_pages: indice di ricerca, una riga per
--      pagina con il testo estratto nel browser all'upload (testo
--      originale + testo normalizzato senza accenti per la ricerca).
--      Indice full-text italiano + indice trigrammi sul testo
--      normalizzato per ricerche parziali veloci.
--   3. Alza il limite del bucket privato permit-files da 20 MB a
--      50 MB (52428800 byte, massimo del piano gratuito Supabase):
--      serve per i libri tecnici. Permessi e schede tecniche restano
--      con limite 20 MB nell'interfaccia. Un PDF oltre 50 MB va prima
--      compresso: gratis non entra.
--   4. Sicurezza (RLS): lettura per gli utenti attivi (anche solo
--      visualizzazione: cerca e apre); caricamento, rinomina ed
--      eliminazione solo per amministratore e gestore attivi.
--      Nessun accesso anonimo. I file restano nel bucket privato
--      permit-files sotto technical-books/ e si aprono solo da
--      loggati con URL firmata a tempo.
--   5. La Cronologia registra aggiunta, rinomina ed eliminazione dei
--      libri tecnici (solo titolo/file/dimensione/pagine, niente
--      contenuti). L'indice pagine NON viene registrato.
--
-- Come si esegue (una volta sola): Supabase → SQL Editor → incolla
-- tutto questo file → Run. Esito atteso: «Success».
-- Idempotente: si può rieseguire senza danni.
-- Finché non viene eseguita, il portale funziona normalmente e la
-- sezione Libro tecnico dice che va attivata.
-- ============================================================================

-- 1) Tabelle libro tecnico ----------------------------------------------------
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

create index if not exists technical_books_title_idx
  on public.technical_books (title);

create table if not exists public.technical_book_pages (
  id             bigint generated always as identity primary key,
  book_id        uuid not null references public.technical_books (id) on delete cascade,
  page_number    integer not null,
  page_text      text not null default '',
  page_text_norm text not null default '',
  unique (book_id, page_number)
);

create index if not exists technical_book_pages_book_idx
  on public.technical_book_pages (book_id, page_number);

-- Indice full-text italiano sul testo delle pagine.
create index if not exists technical_book_pages_fts_idx
  on public.technical_book_pages
  using gin (to_tsvector('italian', page_text));

-- Indice trigrammi sul testo normalizzato: ricerche parziali e senza
-- accenti veloci anche su libri grandi. Se l'estensione non fosse
-- disponibile, la ricerca funziona comunque (solo più lenta).
do $$
begin
  create extension if not exists pg_trgm;
  create index if not exists technical_book_pages_norm_trgm_idx
    on public.technical_book_pages
    using gin (page_text_norm gin_trgm_ops);
exception when others then
  raise notice 'pg_trgm non disponibile: indice trigrammi saltato';
end $$;


-- 2) Helper ruoli (già presenti: ricreati identici per sicurezza) ------------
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

revoke all on function public.is_manager() from public, anon;
revoke all on function public.is_active_user() from public, anon;
grant execute on function public.is_manager() to authenticated;
grant execute on function public.is_active_user() to authenticated;

-- 3) Trigger updated_at e autore automatici ----------------------------------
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

drop trigger if exists trg_technical_books_updated_at on public.technical_books;
create trigger trg_technical_books_updated_at
  before update on public.technical_books
  for each row execute function public.set_updated_at();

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

drop trigger if exists trg_technical_books_created_by on public.technical_books;
create trigger trg_technical_books_created_by
  before insert on public.technical_books
  for each row execute function public.set_created_by();

-- 4) Sicurezza RLS -------------------------------------------------------------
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

-- 5) Bucket privato: limite file da 20 MB a 50 MB ------------------------------
-- Massimo del piano gratuito Supabase. Serve per i libri tecnici;
-- permessi e schede tecniche restano limitati a 20 MB nell'interfaccia.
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
on conflict (id) do update
  set file_size_limit = excluded.file_size_limit;

-- 6) Cronologia: registra anche i libri tecnici -------------------------------
-- Se la Cronologia non fosse installata, questa parte viene saltata e il
-- libro tecnico funziona comunque.
do $$
begin
  if to_regclass('public.activity_log') is not null then
    alter table public.activity_log drop constraint if exists activity_log_entity_check;
    alter table public.activity_log
      add constraint activity_log_entity_check
      check (entity in ('vehicle', 'permit', 'vehicle_document', 'technical_book', 'profile', 'notification_settings'));
  end if;
end $$;

-- Funzione di registrazione aggiornata (stessa di schema.sql, con il ramo
-- libro tecnico: nei dettagli solo titolo, nome file, dimensione, pagine).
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

do $$
begin
  if to_regclass('public.activity_log') is not null then
    drop trigger if exists trg_technical_books_activity_log on public.technical_books;
    create trigger trg_technical_books_activity_log
      after insert or update or delete on public.technical_books
      for each row execute function public.log_activity();
  end if;
end $$;

-- Controllo finale (deve uscire la riga con le tabelle create) ----------------
select 'technical_books pronta' as esito,
       (select count(*) from public.technical_books) as libri_tecnici_presenti,
       (select file_size_limit from storage.buckets where id = 'permit-files') as limite_bucket_byte;
