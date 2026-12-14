-- =====================================================================
-- PFS Chapi 30 KTPA · Migración: COSTOS · etapas PEA, Conceptual y Detail
-- Agrega 4 partidas del presupuesto base CHP-1311-PM-REG-001 Rv00 (09/12/2026) para el cuadro resumen por etapa.
-- No toca las partidas PFS ni FS ni el gasto ya registrado; se puede volver a ejecutar sin duplicar.
-- Ejecutar en Supabase → SQL Editor → New query → Run.
-- (Archivo generado por scripts/generar-sql-costos.mjs; no editar a mano.)
-- =====================================================================

alter table public.costos drop constraint if exists costos_etapa_check;
alter table public.costos add constraint costos_etapa_check
  check (etapa in ('PEA','CONCEPTUAL','PFS','FS','DETALLE'));

insert into public.costos
  (partida, especialidad, proveedor, presupuesto_usd, comprometido_usd, ejecutado_usd,
   etapa, centro_costo, centro_costo_nombre, plan_mensual, real_mensual)
select v.* from (values
  ('PEA - Stantec', 'Procesos', '', 500705.77, 0, 420859.37, 'PEA', '807010', 'Gerencia de Servicios Técnicos', '{"2026-02":9425,"2026-03":31380.97,"2026-04":58660.38,"2026-05":82968.13,"2026-06":76923.42,"2026-07":107576.49,"2026-08":28393.41,"2026-09":14034.96,"2026-10":11496.61,"2026-11":22846.4,"2026-12":28500,"2027-01":28500}'::jsonb, '{"2026-01":0,"2026-02":9425,"2026-03":31380.97,"2026-04":58660.38,"2026-05":82968.13,"2026-06":76923.42,"2026-07":107576.49,"2026-08":28393.41,"2026-09":14034.96,"2026-10":11496.61}'::jsonb),
  ('Ingeniería Conceptual Ampliación Planta SX-EW 20000 TN (HLC)', 'Procesos', '', 49814.56, 0, 49814.56, 'CONCEPTUAL', '807010', 'Gerencia de Servicios Técnicos', '{"2026-08":49814.56}'::jsonb, '{"2026-01":0,"2026-02":0,"2026-03":0,"2026-04":0,"2026-05":0,"2026-06":0,"2026-07":0,"2026-08":49814.56,"2026-09":0,"2026-10":0}'::jsonb),
  ('Ingeniería de Conceptual Complementaria Planta Chancado SX-EW (HLC)', 'Procesos', '', 59827.67, 0, 0, 'CONCEPTUAL', '807010', 'Gerencia de Servicios Técnicos', '{"2026-11":23669,"2026-12":25000,"2027-01":11158.67}'::jsonb, '{"2026-01":0,"2026-02":0,"2026-03":0,"2026-04":0,"2026-05":0,"2026-06":0,"2026-07":0,"2026-08":0,"2026-09":0,"2026-10":0}'::jsonb),
  ('Detailed Engineering', 'Procesos', '', 2500000, 0, 0, 'DETALLE', '707201', 'Ingenieria de detalle', '{"2030":2500000}'::jsonb, '{"2026-01":0,"2026-02":0,"2026-03":0,"2026-04":0,"2026-05":0,"2026-06":0,"2026-07":0,"2026-08":0,"2026-09":0,"2026-10":0}'::jsonb)
) as v(partida, especialidad, proveedor, presupuesto_usd, comprometido_usd, ejecutado_usd,
       etapa, centro_costo, centro_costo_nombre, plan_mensual, real_mensual)
where not exists (
  select 1 from public.costos c
  where c.etapa = v.etapa and c.centro_costo = v.centro_costo and c.partida = v.partida
);

-- Comprobación: debe mostrar
--   PEA        1 partida(s) · presupuesto 500705.77 · real 420859.37
--   CONCEPTUAL 2 partida(s) · presupuesto 109642.23 · real 49814.56
--   PFS        23 partida(s) · presupuesto 8451174.68 · real 694992.38
--   FS         10 partida(s) · presupuesto 3135000.00 · real 0.00
--   DETALLE    1 partida(s) · presupuesto 2500000.00 · real 0.00
select etapa, count(*) as partidas, sum(presupuesto_usd) as presupuesto, sum(ejecutado_usd) as real
from public.costos group by etapa
order by array_position(array['PEA','CONCEPTUAL','PFS','FS','DETALLE'], etapa);
