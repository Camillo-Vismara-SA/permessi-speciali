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
