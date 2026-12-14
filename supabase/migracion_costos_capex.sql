-- =====================================================================
-- PFS Chapi 30 KTPA · Migración: COSTOS · Control CAPEX
-- Presupuesto base CHP-1311-PM-REG-001 Rv00 (09/12/2026): 37 partidas (PEA, Conceptual, PFS, FS y Detail),
-- plan mensual 2026–2027, anual 2028–2030 y real ene–oct 2026.
--
-- Ejecutar en Supabase → SQL Editor → New query → Run. Hace en un solo paso:
--   1. Agrega a "costos" las columnas de etapa, centro de costo y montos por periodo.
--   2. BORRA todos los datos de ejemplo (entregables, costos, riesgos y perforaciones).
--   3. Carga el presupuesto base. Es seguro volver a ejecutarlo: solo agrega las partidas que falten
--      (misma etapa, centro de costo y partida) y nunca borra el gasto ya registrado.
-- (Archivo generado por scripts/generar-sql-costos.mjs; no editar a mano.)
-- =====================================================================

alter table public.costos add column if not exists etapa text not null default 'PFS';
alter table public.costos add column if not exists centro_costo text not null default '';
alter table public.costos add column if not exists centro_costo_nombre text not null default '';
alter table public.costos add column if not exists plan_mensual jsonb not null default '{}'::jsonb;
alter table public.costos add column if not exists real_mensual jsonb not null default '{}'::jsonb;
alter table public.costos drop constraint if exists costos_etapa_check;
alter table public.costos add constraint costos_etapa_check
  check (etapa in ('PEA','CONCEPTUAL','PFS','FS','DETALLE'));

begin;

delete from public.entregables where es_ejemplo;
delete from public.costos where es_ejemplo;
delete from public.riesgos where es_ejemplo;
delete from public.perforaciones where es_ejemplo;

insert into public.costos
  (partida, especialidad, proveedor, presupuesto_usd, comprometido_usd, ejecutado_usd,
   etapa, centro_costo, centro_costo_nombre, plan_mensual, real_mensual)
select v.* from (values
  ('Flight ticket', 'Costos', '', 12064.63, 0, 3904.63, 'PFS', '807010', 'Gerencia de Servicios Técnicos', '{"2028":480,"2029":480,"2030":480,"2026-01":227.74,"2026-03":628.09,"2026-05":387.92,"2026-06":267.96,"2026-07":931.84,"2026-08":169.6,"2026-09":811.48,"2026-10":480,"2026-11":480,"2026-12":480,"2027-01":480,"2027-02":480,"2027-03":480,"2027-04":480,"2027-05":480,"2027-06":480,"2027-07":480,"2027-08":480,"2027-09":480,"2027-10":480,"2027-11":480,"2027-12":480}'::jsonb, '{"2026-01":227.74,"2026-02":0,"2026-03":628.09,"2026-04":0,"2026-05":387.92,"2026-06":267.96,"2026-07":931.84,"2026-08":169.6,"2026-09":811.48,"2026-10":480}'::jsonb),
  ('Office supplies', 'Costos', '', 240, 0, 0, 'PFS', '807010', 'Gerencia de Servicios Técnicos', '{"2029":30,"2026-12":30,"2027-02":30,"2027-04":30,"2027-06":30,"2027-08":30,"2027-10":30,"2027-12":30}'::jsonb, '{"2026-01":0,"2026-02":0,"2026-03":0,"2026-04":0,"2026-05":0,"2026-06":0,"2026-07":0,"2026-08":0,"2026-09":0,"2026-10":0}'::jsonb),
  ('RCarneiro Consulting', 'Costos', '', 75964.5, 0, 72764.5, 'PFS', '807010', 'Gerencia de Servicios Técnicos', '{"2026-01":15365,"2026-02":23625,"2026-05":5848.5,"2026-06":27926,"2026-11":3200}'::jsonb, '{"2026-01":15365,"2026-02":23625,"2026-03":0,"2026-04":0,"2026-05":5848.5,"2026-06":27926,"2026-07":0,"2026-08":0,"2026-09":0,"2026-10":0}'::jsonb),
  ('Heap leach optimization (phase 1)- Ausenco', 'Costos', '', 106550.41, 0, 106550.41, 'PFS', '807010', 'Gerencia de Servicios Técnicos', '{"2026-03":33543.45,"2026-06":22042.28,"2026-07":27974.47,"2026-08":22990.21}'::jsonb, '{"2026-01":0,"2026-02":0,"2026-03":33543.45,"2026-04":0,"2026-05":0,"2026-06":22042.28,"2026-07":27974.47,"2026-08":22990.21,"2026-09":0,"2026-10":0}'::jsonb),
  ('Evaluación Proyecto Marvel', 'Costos', '', 50692.19, 0, 50692.19, 'PFS', '807010', 'Gerencia de Servicios Técnicos', '{"2026-03":39156.03,"2026-05":11536.16}'::jsonb, '{"2026-01":0,"2026-02":0,"2026-03":39156.03,"2026-04":0,"2026-05":11536.16,"2026-06":0,"2026-07":0,"2026-08":0,"2026-09":0,"2026-10":0}'::jsonb),
  ('Otros', 'Costos', '', 104595.46, 0, 104595.46, 'PFS', '807010', 'Otros', '{"2026-01":8847.22,"2026-02":8643.93,"2026-03":8789.19,"2026-04":8322.99,"2026-05":11126.6,"2026-06":14259.88,"2026-07":302.87,"2026-08":17919.75,"2026-09":26383.03}'::jsonb, '{"2026-01":8847.22,"2026-02":8643.93,"2026-03":8789.19,"2026-04":8322.99,"2026-05":11126.6,"2026-06":14259.88,"2026-07":302.87,"2026-08":17919.75,"2026-09":26383.03,"2026-10":0}'::jsonb),
  ('Estudio de Ingenieria', 'Procesos', '', 2358884.8, 0, 39720.21, 'PFS', '707201', 'Estudio de Prefactibilidad', '{"2026-03":27956.37,"2026-04":10747.23,"2026-05":434.78,"2026-06":581.83,"2027-04":327354.69,"2027-05":163172.65,"2027-06":237421.8,"2027-07":328483.96,"2027-08":290018.51,"2027-09":296932.14,"2027-10":299604.99,"2027-11":257062.12,"2027-12":119113.73}'::jsonb, '{"2026-01":0,"2026-02":0,"2026-03":27956.37,"2026-04":10747.23,"2026-05":434.78,"2026-06":581.83,"2026-07":0,"2026-08":0,"2026-09":0,"2026-10":0}'::jsonb),
  ('Vertical Geotech Logging North Hub', 'Geomecánica', '', 183737.4, 0, 138737.4, 'PFS', '707203', 'Geotech Gaps', '{"2026-07":36166.84,"2026-08":28633.53,"2026-09":15018.03,"2026-10":58919,"2026-11":15000,"2026-12":15000,"2027-01":15000}'::jsonb, '{"2026-01":0,"2026-02":0,"2026-03":0,"2026-04":0,"2026-05":0,"2026-06":0,"2026-07":36166.84,"2026-08":28633.53,"2026-09":15018.03,"2026-10":58919}'::jsonb),
  ('Oriented Geotech Logging North Hub', 'Geomecánica', '', 200000, 0, 0, 'PFS', '707203', 'Geotech Gaps', '{"2027-04":50000,"2027-05":50000,"2027-06":50000,"2027-07":50000}'::jsonb, '{"2026-01":0,"2026-02":0,"2026-03":0,"2026-04":0,"2026-05":0,"2026-06":0,"2026-07":0,"2026-08":0,"2026-09":0,"2026-10":0}'::jsonb),
  ('QA/QC Geotech Supervision North Hub', 'Geomecánica', '', 117195, 0, 3195, 'PFS', '707203', 'Geotech Gaps', '{"2026-08":3195,"2026-11":16000,"2026-12":8000,"2027-01":10000,"2027-04":20000,"2027-05":20000,"2027-06":20000,"2027-07":20000}'::jsonb, '{"2026-01":0,"2026-02":0,"2026-03":0,"2026-04":0,"2026-05":0,"2026-06":0,"2026-07":0,"2026-08":3195,"2026-09":0,"2026-10":0}'::jsonb),
  ('Geotech Lab Testing South Hub + North Hub', 'Geomecánica', '', 309358.48, 0, 9358.48, 'PFS', '707203', 'Geotech Gaps', '{"2026-09":9358.48,"2027-04":100000,"2027-05":100000,"2027-06":100000}'::jsonb, '{"2026-01":0,"2026-02":0,"2026-03":0,"2026-04":0,"2026-05":0,"2026-06":0,"2026-07":0,"2026-08":0,"2026-09":9358.48,"2026-10":0}'::jsonb),
  ('Geotech Model & Structural Model South Hub + North Hub', 'Geomecánica', '', 206000, 0, 0, 'PFS', '707203', 'Geotech Gaps', '{"2026-12":26000,"2027-04":35000,"2027-05":50000,"2027-06":35000,"2027-07":60000}'::jsonb, '{"2026-01":0,"2026-02":0,"2026-03":0,"2026-04":0,"2026-05":0,"2026-06":0,"2026-07":0,"2026-08":0,"2026-09":0,"2026-10":0}'::jsonb),
  ('Risk Sismic', 'Geomecánica', '', 35970, 0, 35970, 'PFS', '707203', 'Geotech Gaps', '{"2026-10":35970}'::jsonb, '{"2026-01":0,"2026-02":0,"2026-03":0,"2026-04":0,"2026-05":0,"2026-06":0,"2026-07":0,"2026-08":0,"2026-09":0,"2026-10":35970}'::jsonb),
  ('Piezometers Installation North Hub GEODESIA - CS+CV', 'Hidrogeología', '', 433276.3, 0, 73276.3, 'PFS', '707204', 'Hydrogeological Gaps', '{"2026-08":62041.5,"2026-09":11234.8,"2026-11":30000,"2026-12":30000,"2027-01":30000,"2027-02":60000,"2027-03":60000,"2027-04":60000,"2027-05":90000}'::jsonb, '{"2026-01":0,"2026-02":0,"2026-03":0,"2026-04":0,"2026-05":0,"2026-06":0,"2026-07":0,"2026-08":62041.5,"2026-09":11234.8,"2026-10":0}'::jsonb),
  ('Piezometer Supervision North South Hub HYDROGEO', 'Hidrogeología', '', 186661, 0, 6661, 'PFS', '707204', 'Hydrogeological Gaps', '{"2026-09":6661,"2026-11":15000,"2026-12":15000,"2027-01":30000,"2027-02":30000,"2027-03":30000,"2027-04":30000,"2027-05":30000}'::jsonb, '{"2026-01":0,"2026-02":0,"2026-03":0,"2026-04":0,"2026-05":0,"2026-06":0,"2026-07":0,"2026-08":0,"2026-09":6661,"2026-10":0}'::jsonb),
  ('Piezometer Monitoring South Hub AMPHOS', 'Hidrogeología', '', 0, 0, 0, 'PFS', '707204', 'Hydrogeological Gaps', '{}'::jsonb, '{"2026-01":0,"2026-02":0,"2026-03":0,"2026-04":0,"2026-05":0,"2026-06":0,"2026-07":0,"2026-08":0,"2026-09":0,"2026-10":0}'::jsonb),
  ('Piezometer Monitoring North Hub TBD - AMPHOS', 'Hidrogeología', '', 10000, 0, 0, 'PFS', '707204', 'Hydrogeological Gaps', '{"2026-11":5000,"2026-12":5000}'::jsonb, '{"2026-01":0,"2026-02":0,"2026-03":0,"2026-04":0,"2026-05":0,"2026-06":0,"2026-07":0,"2026-08":0,"2026-09":0,"2026-10":0}'::jsonb),
  ('Hydrogeological Model South Hub AMPHOS', 'Hidrogeología', '', 66642.38, 0, 36642.38, 'PFS', '707204', 'Hydrogeological Gaps', '{"2026-05":25664.69,"2026-09":7142.4,"2026-10":3835.29,"2026-11":15000,"2026-12":15000}'::jsonb, '{"2026-01":0,"2026-02":0,"2026-03":0,"2026-04":0,"2026-05":25664.69,"2026-06":0,"2026-07":0,"2026-08":0,"2026-09":7142.4,"2026-10":3835.29}'::jsonb),
  ('Hydrogeological Model North Hub TBD - AMPHOS', 'Hidrogeología', '', 80000, 0, 0, 'PFS', '707204', 'Hydrogeological Gaps', '{"2026-11":10000,"2026-12":10000,"2027-05":60000}'::jsonb, '{"2026-01":0,"2026-02":0,"2026-03":0,"2026-04":0,"2026-05":0,"2026-06":0,"2026-07":0,"2026-08":0,"2026-09":0,"2026-10":0}'::jsonb),
  ('Geometallurgical Testing - 48 Column Tests', 'Metalurgia', '', 299440.36, 0, 9440.36, 'PFS', '707206', 'Metallurgical Gaps', '{"2026-09":4239.79,"2026-10":5200.57,"2026-11":5000,"2026-12":5000,"2027-01":5000,"2027-02":5000,"2027-04":110000,"2027-05":80000,"2027-06":80000}'::jsonb, '{"2026-01":0,"2026-02":0,"2026-03":0,"2026-04":0,"2026-05":0,"2026-06":0,"2026-07":0,"2026-08":0,"2026-09":4239.79,"2026-10":5200.57}'::jsonb),
  ('MEIAd Consulting Firm', 'Ambiental', '', 3313901.77, 0, 3484.06, 'PFS', '707101', 'Environmental Permits - MEIA', '{"2028":1107849.3,"2029":337048.9,"2030":81504.4,"2026-01":1562.71,"2026-08":1921.35,"2027-04":394422.51,"2027-05":146131.15,"2027-06":148042.3,"2027-07":167117.94,"2027-08":205645.59,"2027-09":208329.46,"2027-10":167311.31,"2027-11":173209.58,"2027-12":173805.27}'::jsonb, '{"2026-01":1562.71,"2026-02":0,"2026-03":0,"2026-04":0,"2026-05":0,"2026-06":0,"2026-07":0,"2026-08":1921.35,"2026-09":0,"2026-10":0}'::jsonb),
  ('Energy Permits', 'Ambiental', '', 150000, 0, 0, 'PFS', '707101', 'Environmental Permits - MEIA', '{"2027-05":50000,"2027-07":100000}'::jsonb, '{"2026-01":0,"2026-02":0,"2026-03":0,"2026-04":0,"2026-05":0,"2026-06":0,"2026-07":0,"2026-08":0,"2026-09":0,"2026-10":0}'::jsonb),
  ('Energy Consulting and Firm', 'Infraestructura', '', 150000, 0, 0, 'PFS', '707207', 'Energy Study', '{"2027-05":50000,"2027-07":100000}'::jsonb, '{"2026-01":0,"2026-02":0,"2026-03":0,"2026-04":0,"2026-05":0,"2026-06":0,"2026-07":0,"2026-08":0,"2026-09":0,"2026-10":0}'::jsonb),
  ('Estudio de Ingenieria', 'Procesos', '', 2000000, 0, 0, 'FS', '707201', 'Estudio de Factibilidad', '{"2028":700000,"2029":1300000}'::jsonb, '{}'::jsonb),
  ('Vertical Geotech Logging FS', 'Geomecánica', '', 75000, 0, 0, 'FS', '707203', 'Geotech Gaps', '{"2028":75000}'::jsonb, '{}'::jsonb),
  ('Oriented Geotech Logging FS', 'Geomecánica', '', 150000, 0, 0, 'FS', '707203', 'Geotech Gaps', '{"2028":150000}'::jsonb, '{}'::jsonb),
  ('QA/QC Geotech Supervision FS', 'Geomecánica', '', 60000, 0, 0, 'FS', '707203', 'Geotech Gaps', '{"2028":60000}'::jsonb, '{}'::jsonb),
  ('Geotech Lab Testing South Hub + North Hub', 'Geomecánica', '', 80000, 0, 0, 'FS', '707203', 'Geotech Gaps', '{"2028":80000}'::jsonb, '{}'::jsonb),
  ('Geotech Model & Structural Model South Hub + North Hub', 'Geomecánica', '', 200000, 0, 0, 'FS', '707203', 'Geotech Gaps', '{"2028":200000}'::jsonb, '{}'::jsonb),
  ('Piezometers Installation North Hub GEODESIA - CS+CV', 'Hidrogeología', '', 160000, 0, 0, 'FS', '707204', 'Hydrogeological Gaps', '{"2028":160000}'::jsonb, '{}'::jsonb),
  ('Piezometer Supervision North Hub HYDROGEO', 'Hidrogeología', '', 150000, 0, 0, 'FS', '707204', 'Hydrogeological Gaps', '{"2028":150000}'::jsonb, '{}'::jsonb),
  ('Integrated Hydrogeological Model Hub TBD - AMPHOS', 'Hidrogeología', '', 140000, 0, 0, 'FS', '707204', 'Hydrogeological Gaps', '{"2028":140000}'::jsonb, '{}'::jsonb),
  ('Geometallurgical Testing - 24 Column Tests', 'Metalurgia', '', 120000, 0, 0, 'FS', '707206', 'Metallurgical Gaps', '{"2028":120000}'::jsonb, '{}'::jsonb),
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

commit;

-- Comprobación
select etapa, count(*) as partidas, sum(presupuesto_usd) as presupuesto, sum(ejecutado_usd) as real
from public.costos group by etapa
order by array_position(array['PEA','CONCEPTUAL','PFS','FS','DETALLE'], etapa);
