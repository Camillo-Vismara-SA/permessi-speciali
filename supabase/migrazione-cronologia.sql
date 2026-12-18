-- ============================================================================
-- Migrazione: Cronologia eventi (solo amministratore)
-- Permessi speciali eccezionali — Camillo Vismara SA
--
-- Esegui questo file UNA volta in Supabase Dashboard > SQL Editor > Run,
-- nel progetto permessi-speciali. È idempotente: rieseguirlo non cancella
-- dati e non deve dare errori.
--
-- Cosa fa:
--   * crea la tabella public.activity_log;
--   * registra automaticamente (trigger lato database) creazioni,
--     modifiche ed eliminazioni di veicoli, permessi, profili e
--     impostazioni notifiche, con chi ha fatto l'operazione;
--   * la cronologia si legge SOLO da amministratore attivo: gestore e
--     visualizzatore non la vedono, e nessuno può scriverla o
--     modificarla dall'app (la scrivono solo i trigger).
-- ============================================================================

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
  entity      text not null check (entity in ('vehicle', 'permit', 'profile', 'notification_settings')),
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
  elsif tg_table_name = 'profiles' then
    v_entity := 'profile';
    v_fields := array['email','full_name','role','is_active'];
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
  if tg_table_name = 'permits'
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

-- Trigger su veicoli, permessi, profili e impostazioni notifiche.
drop trigger if exists trg_vehicles_activity_log on public.vehicles;
create trigger trg_vehicles_activity_log
  after insert or update or delete on public.vehicles
  for each row execute function public.log_activity();

drop trigger if exists trg_permits_activity_log on public.permits;
create trigger trg_permits_activity_log
  after insert or update or delete on public.permits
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
-- Sicurezza: lettura SOLO amministratore attivo.
-- Nessun insert/update/delete da client: scrive solo il trigger
-- (security definer), così la cronologia non si può falsificare.
-- ----------------------------------------------------------------------------

alter table public.activity_log enable row level security;

revoke all on public.activity_log from anon, public, authenticated;
grant select on public.activity_log to authenticated;

drop policy if exists activity_log_select_admin on public.activity_log;
create policy activity_log_select_admin on public.activity_log
  for select to authenticated
  using (public.is_admin());
