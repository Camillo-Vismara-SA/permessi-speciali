-- ============================================================================
-- Migrazione: terzo ruolo "Gestore" (manager) — Permessi speciali eccezionali
--
-- Esegui questo file UNA volta in Supabase Dashboard > SQL Editor > Run,
-- nel progetto permessi-speciali. È idempotente: rieseguirlo non cancella
-- dati e non deve dare errori.
--
-- Ruoli dopo la migrazione:
--   admin   = Amministratore: tutto, unico che modifica Impostazioni
--             (notifiche email, inviti, ruoli/profili).
--   manager = Gestore: carica/modifica/elimina veicoli, permessi e file
--             (inclusa la lettura automatica), NON Impostazioni/inviti/ruoli.
--   viewer  = Solo visualizzazione: vede tutto, non modifica niente.
-- ============================================================================

-- 1) Consenti il nuovo ruolo nella tabella profiles.
alter table public.profiles
  drop constraint if exists profiles_role_check;
alter table public.profiles
  add constraint profiles_role_check
  check (role in ('admin', 'manager', 'viewer'));

-- 2) Helper: chi può modificare veicoli/permessi/file (admin o gestore attivo).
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

revoke all on function public.is_manager() from public, anon;
grant execute on function public.is_manager() to authenticated;

-- 3) Veicoli: lettura utenti attivi, scrittura admin o gestore.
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

-- 4) Permessi: lettura utenti attivi, scrittura admin o gestore.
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

-- 5) File (bucket privato permit-files): lettura utenti attivi,
--    caricamento/sostituzione/eliminazione admin o gestore.
drop policy if exists permit_files_insert_admin on storage.objects;
drop policy if exists permit_files_insert_editor on storage.objects;
create policy permit_files_insert_editor on storage.objects
  for insert to authenticated
  with check (bucket_id = 'permit-files' and public.is_manager());

drop policy if exists permit_files_update_admin on storage.objects;
drop policy if exists permit_files_update_editor on storage.objects;
create policy permit_files_update_editor on storage.objects
  for update to authenticated
  using (bucket_id = 'permit-files' and public.is_manager())
  with check (bucket_id = 'permit-files' and public.is_manager());

drop policy if exists permit_files_delete_admin on storage.objects;
drop policy if exists permit_files_delete_editor on storage.objects;
create policy permit_files_delete_editor on storage.objects
  for delete to authenticated
  using (bucket_id = 'permit-files' and public.is_manager());

-- Restano SOLO amministratore (invariate, già così):
--   profiles select-all/update (ruoli e accessi),
--   notification_settings update (notifiche email),
--   notification_log.
-- Il trigger anti auto-declassamento resta attivo: nessuno cambia il
-- proprio ruolo/stato da solo; il gestore non può toccare i profili
-- perché la policy profiles_update_admin richiede is_admin().

-- Controllo finale (deve mostrare i profili con i loro ruoli):
select email, full_name, role, is_active from public.profiles order by full_name;
