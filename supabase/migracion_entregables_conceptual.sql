-- =====================================================================
-- PFS Chapi 30 KTPA · Migración: ENTREGABLES · Estudio Conceptual
-- 1. Agrega a "entregables" las columnas etapa, disciplina, tipo de documento, revisión y área.
-- 2. Carga los 43 entregables del Estudio Conceptual (HLC Chile) según el Listado de Documentos
--    GI41301005-000-99-LD-001 Rev. 0 (08-10-2026): 17 documentos y 26 planos, todos en Rev. 0 y al 100 %.
-- Es seguro volver a ejecutarlo: solo agrega los códigos que falten.
-- Ejecutar en Supabase → SQL Editor → New query → Run.
-- (Archivo generado por scripts/generar-sql-entregables.mjs; no editar a mano.)
-- =====================================================================

alter table public.entregables add column if not exists etapa text not null default 'PFS';
alter table public.entregables add column if not exists disciplina text not null default '';
alter table public.entregables add column if not exists tipo_doc text not null default 'Documento';
alter table public.entregables add column if not exists revision text not null default '';
alter table public.entregables add column if not exists area text not null default '';
alter table public.entregables drop constraint if exists entregables_etapa_check;
alter table public.entregables add constraint entregables_etapa_check check (etapa in ('Conceptual','PFS','FS'));
alter table public.entregables drop constraint if exists entregables_tipo_doc_check;
alter table public.entregables add constraint entregables_tipo_doc_check check (tipo_doc in ('Documento','Plano'));

insert into public.entregables (codigo, nombre, especialidad, responsable, fecha_inicio, fecha_fin_plan, fecha_fin_real, avance_pct, peso, estado, etapa, disciplina, tipo_doc, revision, area)
select v.* from (values
  ('GI41301005-000-99-LD-001', 'Listado de documentos', 'Procesos', 'HLC Chile', null::date, null::date, '2026-10-08'::date, 100, 1, 'Aprobado', 'Conceptual', 'Generales', 'Documento', '0', '000 - Generales'),
  ('GI41301005-000-99-IN-001', 'Informe de visita técnica', 'Procesos', 'HLC Chile', null::date, null::date, '2026-10-08'::date, 100, 1, 'Aprobado', 'Conceptual', 'Generales', 'Documento', '0', '000 - Generales'),
  ('GI41301005-000-99-IN-002', 'Informe final de estudio conceptual', 'Procesos', 'HLC Chile', null::date, null::date, '2026-10-08'::date, 100, 1, 'Aprobado', 'Conceptual', 'Generales', 'Documento', '0', '000 - Generales'),
  ('GI41301005-000-99-NI-001', 'Estimación de costo de capital clase 5 - CAPEX', 'Costos', 'HLC Chile', null::date, null::date, '2026-10-08'::date, 100, 1, 'Aprobado', 'Conceptual', 'Generales', 'Documento', '0', '000 - Generales'),
  ('GI41301005-000-99-ECO-001', 'Estimación del costo operativo clase 5 - OPEX', 'Costos', 'HLC Chile', null::date, null::date, '2026-10-08'::date, 100, 1, 'Aprobado', 'Conceptual', 'Generales', 'Documento', '0', '000 - Generales'),
  ('GI41301005-000-99-VE-001', 'Informe de Taller de Valor - 4 alternativas', 'Procesos', 'HLC Chile', null::date, null::date, '2026-10-08'::date, 100, 1, 'Aprobado', 'Conceptual', 'Generales', 'Documento', '0', '000 - Generales'),
  ('GI41301005-000-99-VE-002', 'Informe de Taller de Valor - 2 alternativas', 'Procesos', 'HLC Chile', null::date, null::date, '2026-10-08'::date, 100, 1, 'Aprobado', 'Conceptual', 'Generales', 'Documento', '0', '000 - Generales'),
  ('GI41301005-000-99-PL-001', 'Arreglo general planta - SX/EW', 'Procesos', 'HLC Chile', null::date, null::date, '2026-10-08'::date, 100, 1, 'Aprobado', 'Conceptual', 'Generales', 'Plano', '0', '000 - Generales'),
  ('GI41301005-000-04-CD-001', 'Criterio de diseño - SX/EW', 'Procesos', 'HLC Chile', null::date, null::date, '2026-10-08'::date, 100, 1, 'Aprobado', 'Conceptual', 'Procesos', 'Documento', '0', '000 - Generales'),
  ('GI41301005-000-04-MC-001', 'Memoria de cálculo balance de masa - SX/EW', 'Procesos', 'HLC Chile', null::date, null::date, '2026-10-08'::date, 100, 1, 'Aprobado', 'Conceptual', 'Procesos', 'Documento', '0', '000 - Generales'),
  ('GI41301005-000-04-MC-002', 'Memoria de cálculo balance de agua y ácido - SX/EW', 'Procesos', 'HLC Chile', null::date, null::date, '2026-10-08'::date, 100, 1, 'Aprobado', 'Conceptual', 'Procesos', 'Documento', '0', '000 - Generales'),
  ('GI41301005-000-04-IN-001', 'Informe de dimensionamiento general equipos - SX/TF', 'Procesos', 'HLC Chile', null::date, null::date, '2026-10-08'::date, 100, 1, 'Aprobado', 'Conceptual', 'Procesos', 'Documento', '0', '000 - Generales'),
  ('GI41301005-000-04-IN-002', 'Informe de dimensionamiento general equipos - EW', 'Procesos', 'HLC Chile', null::date, null::date, '2026-10-08'::date, 100, 1, 'Aprobado', 'Conceptual', 'Procesos', 'Documento', '0', '000 - Generales'),
  ('GI41301005-000-04-IN-003', 'Informe consumo de reactivos planta', 'Procesos', 'HLC Chile', null::date, null::date, '2026-10-08'::date, 100, 1, 'Aprobado', 'Conceptual', 'Procesos', 'Documento', '0', '000 - Generales'),
  ('GI41301005-000-04-MD-001', 'Memoria descriptiva', 'Procesos', 'HLC Chile', null::date, null::date, '2026-10-08'::date, 100, 1, 'Aprobado', 'Conceptual', 'Procesos', 'Documento', '0', '000 - Generales'),
  ('GI41301005-000-04-PL-001', 'Diagrama de bloques', 'Procesos', 'HLC Chile', null::date, null::date, '2026-10-08'::date, 100, 1, 'Aprobado', 'Conceptual', 'Procesos', 'Plano', '0', '000 - Generales'),
  ('GI41301005-000-04-PL-002', 'Diagrama de flujo - Proceso general - Hoja 1 de 2', 'Procesos', 'HLC Chile', null::date, null::date, '2026-10-08'::date, 100, 1, 'Aprobado', 'Conceptual', 'Procesos', 'Plano', '0', '000 - Generales'),
  ('GI41301005-000-04-PL-003', 'Diagrama de flujo - Proceso general - Hoja 2 de 2', 'Procesos', 'HLC Chile', null::date, null::date, '2026-10-08'::date, 100, 1, 'Aprobado', 'Conceptual', 'Procesos', 'Plano', '0', '000 - Generales'),
  ('GI41301005-000-04-PL-004', 'Diagrama de flujo y balance másico - Hoja 1 de 2', 'Procesos', 'HLC Chile', null::date, null::date, '2026-10-08'::date, 100, 1, 'Aprobado', 'Conceptual', 'Procesos', 'Plano', '0', '000 - Generales'),
  ('GI41301005-000-04-PL-005', 'Diagrama de flujo y balance másico - Hoja 2 de 2', 'Procesos', 'HLC Chile', null::date, null::date, '2026-10-08'::date, 100, 1, 'Aprobado', 'Conceptual', 'Procesos', 'Plano', '0', '000 - Generales'),
  ('GI41301005-400-11-PL-001', 'Plano de pozas de solución de refino - Hoja 1 de 4', 'Infraestructura', 'HLC Chile', null::date, null::date, '2026-10-08'::date, 100, 1, 'Aprobado', 'Conceptual', 'Movimiento de tierras', 'Plano', '0', '400 - Refino'),
  ('GI41301005-400-11-PL-002', 'Plano de pozas de solución de refino - Hoja 2 de 4', 'Infraestructura', 'HLC Chile', null::date, null::date, '2026-10-08'::date, 100, 1, 'Aprobado', 'Conceptual', 'Movimiento de tierras', 'Plano', '0', '400 - Refino'),
  ('GI41301005-400-11-PL-003', 'Plano de pozas detección de fugas - Hoja 3 de 4', 'Infraestructura', 'HLC Chile', null::date, null::date, '2026-10-08'::date, 100, 1, 'Aprobado', 'Conceptual', 'Movimiento de tierras', 'Plano', '0', '400 - Refino'),
  ('GI41301005-400-11-PL-004', 'Plano general de detalle de pozas - Hoja 4 de 4', 'Infraestructura', 'HLC Chile', null::date, null::date, '2026-10-08'::date, 100, 1, 'Aprobado', 'Conceptual', 'Movimiento de tierras', 'Plano', '0', '400 - Refino'),
  ('GI41301005-500-11-PL-001', 'Plano de plataforma - SX - Hoja 1 de 2', 'Infraestructura', 'HLC Chile', null::date, null::date, '2026-10-08'::date, 100, 1, 'Aprobado', 'Conceptual', 'Movimiento de tierras', 'Plano', '0', '500 - Extracción por solventes (SX)'),
  ('GI41301005-500-11-PL-002', 'Plano de plataforma - SX - Hoja 2 de 2', 'Infraestructura', 'HLC Chile', null::date, null::date, '2026-10-08'::date, 100, 1, 'Aprobado', 'Conceptual', 'Movimiento de tierras', 'Plano', '0', '500 - Extracción por solventes (SX)'),
  ('GI41301005-600-11-PL-001', 'Plano de plataforma - Tanques', 'Infraestructura', 'HLC Chile', null::date, null::date, '2026-10-08'::date, 100, 1, 'Aprobado', 'Conceptual', 'Movimiento de tierras', 'Plano', '0', '600 - Tanques (TF)'),
  ('GI41301005-700-11-PL-001', 'Plano de plataforma - EW - Hoja 1 de 2', 'Infraestructura', 'HLC Chile', null::date, null::date, '2026-10-08'::date, 100, 1, 'Aprobado', 'Conceptual', 'Movimiento de tierras', 'Plano', '0', '700 - Electrodeposición (EW)'),
  ('GI41301005-700-11-PL-002', 'Plano de plataforma - EW - Hoja 2 de 2', 'Infraestructura', 'HLC Chile', null::date, null::date, '2026-10-08'::date, 100, 1, 'Aprobado', 'Conceptual', 'Movimiento de tierras', 'Plano', '0', '700 - Electrodeposición (EW)'),
  ('GI41301005-000-03-LE-001', 'Listado de equipos mecánicos', 'Infraestructura', 'HLC Chile', null::date, null::date, '2026-10-08'::date, 100, 1, 'Aprobado', 'Conceptual', 'Mecánica', 'Documento', '0', '000 - Generales'),
  ('GI41301005-500-03-PL-001', 'Arreglo mecánico - Extracción por solventes (SX) - Planta', 'Infraestructura', 'HLC Chile', null::date, null::date, '2026-10-08'::date, 100, 1, 'Aprobado', 'Conceptual', 'Mecánica', 'Plano', '0', '500 - Extracción por solventes (SX)'),
  ('GI41301005-500-03-PL-002', 'Arreglo mecánico - Extracción por solventes (SX) - Sección - Hoja 1 de 2', 'Infraestructura', 'HLC Chile', null::date, null::date, '2026-10-08'::date, 100, 1, 'Aprobado', 'Conceptual', 'Mecánica', 'Plano', '0', '500 - Extracción por solventes (SX)'),
  ('GI41301005-500-03-PL-003', 'Arreglo mecánico - Extracción por solventes (SX) - Sección - Hoja 2 de 2', 'Infraestructura', 'HLC Chile', null::date, null::date, '2026-10-08'::date, 100, 1, 'Aprobado', 'Conceptual', 'Mecánica', 'Plano', '0', '500 - Extracción por solventes (SX)'),
  ('GI41301005-600-03-PL-001', 'Arreglo mecánico - Tanques (TF) - Planta', 'Infraestructura', 'HLC Chile', null::date, null::date, '2026-10-08'::date, 100, 1, 'Aprobado', 'Conceptual', 'Mecánica', 'Plano', '0', '600 - Tanques (TF)'),
  ('GI41301005-600-03-PL-002', 'Arreglo mecánico - Tanques (TF) - Sección - Hoja 1 de 2', 'Infraestructura', 'HLC Chile', null::date, null::date, '2026-10-08'::date, 100, 1, 'Aprobado', 'Conceptual', 'Mecánica', 'Plano', '0', '600 - Tanques (TF)'),
  ('GI41301005-600-03-PL-003', 'Arreglo mecánico - Tanques (TF) - Sección - Hoja 2 de 2', 'Infraestructura', 'HLC Chile', null::date, null::date, '2026-10-08'::date, 100, 1, 'Aprobado', 'Conceptual', 'Mecánica', 'Plano', '0', '600 - Tanques (TF)'),
  ('GI41301005-700-03-PL-001', 'Arreglo mecánico - Electrodeposición (EW) - Planta', 'Infraestructura', 'HLC Chile', null::date, null::date, '2026-10-08'::date, 100, 1, 'Aprobado', 'Conceptual', 'Mecánica', 'Plano', '0', '700 - Electrodeposición (EW)'),
  ('GI41301005-700-03-PL-002', 'Arreglo mecánico - Electrodeposición (EW) - Sección - Hoja 1 de 2', 'Infraestructura', 'HLC Chile', null::date, null::date, '2026-10-08'::date, 100, 1, 'Aprobado', 'Conceptual', 'Mecánica', 'Plano', '0', '700 - Electrodeposición (EW)'),
  ('GI41301005-700-03-PL-003', 'Arreglo mecánico - Electrodeposición (EW) - Sección - Hoja 2 de 2', 'Infraestructura', 'HLC Chile', null::date, null::date, '2026-10-08'::date, 100, 1, 'Aprobado', 'Conceptual', 'Mecánica', 'Plano', '0', '700 - Electrodeposición (EW)'),
  ('GI41301005-000-06-LE-001', 'Listado de equipos eléctricos', 'Infraestructura', 'HLC Chile', null::date, null::date, '2026-10-08'::date, 100, 1, 'Aprobado', 'Conceptual', 'Eléctrica', 'Documento', '0', '000 - Generales'),
  ('GI41301005-000-06-MC-001', 'Memoria de cálculo de máxima demanda', 'Infraestructura', 'HLC Chile', null::date, null::date, '2026-10-08'::date, 100, 1, 'Aprobado', 'Conceptual', 'Eléctrica', 'Documento', '0', '000 - Generales'),
  ('GI41301005-000-06-PL-001', 'Diagrama unifilar - General - Hoja 1 de 2', 'Infraestructura', 'HLC Chile', null::date, null::date, '2026-10-08'::date, 100, 1, 'Aprobado', 'Conceptual', 'Eléctrica', 'Plano', '0', '000 - Generales'),
  ('GI41301005-000-06-PL-002', 'Diagrama unifilar - General - Hoja 2 de 2', 'Infraestructura', 'HLC Chile', null::date, null::date, '2026-10-08'::date, 100, 1, 'Aprobado', 'Conceptual', 'Eléctrica', 'Plano', '0', '000 - Generales')
) as v(codigo, nombre, especialidad, responsable, fecha_inicio, fecha_fin_plan, fecha_fin_real, avance_pct, peso, estado, etapa, disciplina, tipo_doc, revision, area)
where not exists (select 1 from public.entregables e where e.codigo = v.codigo);

-- Comprobación: debe mostrar Conceptual · Documento 17 y Conceptual · Plano 26
select etapa, tipo_doc, count(*) as entregables, round(avg(avance_pct), 1) as avance
from public.entregables group by etapa, tipo_doc order by etapa, tipo_doc;
