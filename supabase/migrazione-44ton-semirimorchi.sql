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
