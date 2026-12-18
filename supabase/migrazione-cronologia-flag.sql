-- ============================================================================
-- Migrazione: flag «🕘 Vede la Cronologia» per profilo
-- Portale permessi speciali eccezionali — Camillo Vismara SA
--
-- Cosa fa:
--   1. Aggiunge profiles.can_view_history (default false = spento per
--      tutti, anche per i nuovi inviti: nessun cambio finché
--      l'amministratore non accende l'interruttore in
--      Impostazioni → 👥 Persone con accesso).
--   2. La Cronologia (activity_log) diventa leggibile, oltre che
--      dall'amministratore, dai profili attivi con il flag acceso.
--   3. Nessuno può accendersi il flag da solo: i profili si aggiornano
--      solo da amministratore (policy esistente) e il trigger di
--      protezione blocca comunque l'auto-modifica di ruolo, stato e
--      flag Cronologia.
--   4. Accendere/spegnere il flag finisce in Cronologia come evento.
--
-- Come si esegue (una volta sola): Supabase → SQL Editor → incolla
-- tutto questo file → Run. Esito atteso: «Success».
-- Idempotente: si può rieseguire senza danni.
-- Prerequisito: migrazione-cronologia.sql già eseguita (activity_log).
-- ============================================================================

-- 1) Colonna flag ------------------------------------------------------------
alter table public.profiles
  add column if not exists can_view_history boolean not null default false;

-- 2) Helper: profilo attivo con flag acceso ----------------------------------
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

revoke all on function public.can_view_history() from public, anon;
grant execute on function public.can_view_history() to authenticated;

-- 3) Protezione anti-auto-assegnazione ---------------------------------------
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

-- 4) Registrazione in Cronologia anche del flag ------------------------------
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

-- 5) Lettura Cronologia: admin oppure flag acceso ----------------------------
alter table public.activity_log enable row level security;

revoke all on public.activity_log from anon, public, authenticated;
grant select on public.activity_log to authenticated;

drop policy if exists activity_log_select_admin on public.activity_log;
drop policy if exists activity_log_select on public.activity_log;
create policy activity_log_select on public.activity_log
  for select to authenticated
  using (public.is_admin() or public.can_view_history());
