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
