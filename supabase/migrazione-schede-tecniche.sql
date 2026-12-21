-- ============================================================================
-- Migrazione: sezione «📐 Schede tecniche» per veicolo
-- Portale permessi speciali eccezionali — Camillo Vismara SA
--
-- Cosa fa:
--   1. Crea la tabella public.vehicle_documents: più documenti per
--      veicolo (schede tecniche, libretti, disegni...), SENZA scadenza:
--      non compaiono nella panoramica scadenze e non generano email.
--   2. I file restano nel bucket privato esistente permit-files, sotto
--      vehicles/<vehicle_id>/documents/... (max 20 MB, PDF/immagini,
--      come i permessi). Nessun file è pubblico: si apre solo da
--      loggati con URL firmata a tempo.
--   3. Sicurezza (RLS): lettura per gli utenti attivi (anche solo
--      visualizzazione); caricamento, rinomina ed eliminazione solo
--      per amministratore e gestore attivi.
--   4. La Cronologia registra aggiunta, rinomina ed eliminazione delle
--      schede tecniche (solo nome/file/dimensione, niente contenuti).
--
-- Come si esegue (una volta sola): Supabase → SQL Editor → incolla
-- tutto questo file → Run. Esito atteso: «Success».
-- Idempotente: si può rieseguire senza danni.
-- Finché non viene eseguita, il portale funziona normalmente e la
-- sezione Schede tecniche dice che va attivata.
-- ============================================================================

-- 1) Tabella schede tecniche -------------------------------------------------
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

drop trigger if exists trg_vehicle_documents_updated_at on public.vehicle_documents;
create trigger trg_vehicle_documents_updated_at
  before update on public.vehicle_documents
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

drop trigger if exists trg_vehicle_documents_created_by on public.vehicle_documents;
create trigger trg_vehicle_documents_created_by
  before insert on public.vehicle_documents
  for each row execute function public.set_created_by();

-- 4) Sicurezza RLS -------------------------------------------------------------
alter table public.vehicle_documents enable row level security;

revoke all on public.vehicle_documents from anon, public;
grant select, insert, update, delete on public.vehicle_documents to authenticated;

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

-- 5) Cronologia: registra anche le schede tecniche ----------------------------
-- Se la Cronologia non fosse installata, questa parte viene saltata e le
-- schede tecniche funzionano comunque.
do $$
begin
  if to_regclass('public.activity_log') is not null then
    alter table public.activity_log drop constraint if exists activity_log_entity_check;
    alter table public.activity_log
      add constraint activity_log_entity_check
      check (entity in ('vehicle', 'permit', 'vehicle_document', 'profile', 'notification_settings'));
  end if;
end $$;

-- Funzione di registrazione aggiornata (stessa di schema.sql, con il ramo
-- schede tecniche: nei dettagli solo nome, nome file e dimensione).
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
  if tg_table_name in ('permits', 'vehicle_documents')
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
    drop trigger if exists trg_vehicle_documents_activity_log on public.vehicle_documents;
    create trigger trg_vehicle_documents_activity_log
      after insert or update or delete on public.vehicle_documents
      for each row execute function public.log_activity();
  end if;
end $$;

-- Controllo finale (deve uscire la riga con la tabella creata) ----------------
select 'vehicle_documents pronta' as esito,
       (select count(*) from public.vehicle_documents) as schede_tecniche_presenti;
