-- =====================================================================
-- PFS Chapi 30 KTPA · Migración: módulo CRONOGRAMA (Macro PFS Schedule)
-- Ejecutar UNA vez en Supabase → SQL Editor → New query → Run.
-- Es seguro volver a ejecutarlo: no duplica actividades ni notas.
-- (Archivo generado por scripts/generar-sql-cronograma.mjs; no editar a mano.)
-- =====================================================================

create table if not exists public.cronograma (
  id uuid primary key default gen_random_uuid(),
  codigo text not null unique,
  area text not null,
  responsable text not null default '',
  actividad text not null,
  forma text not null default 'Barra' check (forma in ('Barra','Hito')),
  tipo text not null,
  fecha_inicio date,
  fecha_fin date,
  avance_pct numeric not null default 0 check (avance_pct between 0 and 100),
  orden integer not null default 0,
  depende_de text not null default '',
  es_ejemplo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.estado_areas (
  id uuid primary key default gen_random_uuid(),
  tema text not null,
  nota text not null,
  fecha date,
  orden integer not null default 0,
  es_ejemplo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Fecha de actualización, lectura pública y escritura solo para el editor (igual que las demás tablas).
do $$
declare t text;
begin
  foreach t in array array['cronograma','estado_areas'] loop
    execute format('drop trigger if exists trg_updated_at on public.%I', t);
    execute format('create trigger trg_updated_at before update on public.%I
                    for each row execute function public.tocar_updated_at()', t);
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "lectura publica" on public.%I', t);
    execute format('drop policy if exists "escritura editor" on public.%I', t);
    execute format('create policy "lectura publica" on public.%I for select to anon, authenticated using (true)', t);
    execute format('create policy "escritura editor" on public.%I for all to authenticated
                    using (public.es_editor()) with check (public.es_editor())', t);
  end loop;
end $$;

grant select on public.cronograma, public.estado_areas to anon, authenticated;
grant insert, update, delete on public.cronograma, public.estado_areas to authenticated;

-- Datos iniciales: actividades e hitos de la lámina (fechas aproximadas al mes).
insert into public.cronograma (codigo, area, responsable, actividad, forma, tipo, fecha_inicio, fecha_fin, avance_pct, orden, depende_de) values
  ('EXP-01', 'Exploration Permits', 'MPC', 'FTA', 'Barra', 'Permisos ambientales', '2026-06-01', '2026-07-18', 100, 1, ''),
  ('EXP-02', 'Exploration Permits', 'MPC', 'Approved', 'Barra', 'Estudios de ingeniería', '2026-07-19', '2026-10-27', 100, 2, 'EXP-01'),
  ('EXP-03', 'Exploration Permits', 'MPC', 'Tender', 'Barra', 'Licitación', '2026-06-01', '2026-07-31', 100, 3, ''),
  ('EXP-04', 'Exploration Permits', 'MPC', 'DIA', 'Barra', 'Permisos ambientales', '2026-08-01', '2027-03-24', 60, 4, 'EXP-03'),
  ('EXP-05', 'Exploration Permits', 'MPC', 'Approved', 'Barra', 'Estudios de ingeniería', '2027-03-25', '2027-05-15', 0, 5, 'EXP-04'),
  ('GEO-01', 'Geology', 'GEODESIA', 'Cuprita + Atahualpa', 'Barra', 'Perforación', '2026-02-01', '2026-08-31', 100, 1, ''),
  ('GEO-02', 'Geology', 'GEODESIA', 'Geomet (Cuprita + Atahualpa)', 'Barra', 'Perforación', '2026-09-01', '2026-10-31', 100, 2, 'GEO-01'),
  ('GEO-03', 'Geology', 'GEODESIA', 'Data (Cuprita + Atahualpa)', 'Barra', 'Modelo 3D, ensayos, QAQC', '2026-11-01', '2026-12-31', 60, 3, 'GEO-02'),
  ('GEO-04', 'Geology', 'GEODESIA', 'Pampa Negra', 'Barra', 'Perforación', '2026-12-01', '2026-12-31', 30, 4, ''),
  ('GEO-05', 'Geology', 'GEODESIA', 'Geomet (Pampa Negra)', 'Barra', 'Perforación', '2027-01-01', '2027-02-06', 0, 5, 'GEO-04'),
  ('GEO-06', 'Geology', 'GEODESIA', 'Data (Pampa Negra)', 'Barra', 'Modelo 3D, ensayos, QAQC', '2027-02-07', '2027-02-24', 0, 6, 'GEO-05'),
  ('GEO-07', 'Geology', 'GEODESIA', 'Candelaria', 'Barra', 'Perforación', '2026-10-16', '2026-12-31', 50, 7, 'EXP-02'),
  ('GEO-08', 'Geology', 'GEODESIA', 'Geomet (Candelaria)', 'Barra', 'Perforación', '2027-01-01', '2027-02-06', 0, 8, 'GEO-07'),
  ('GEO-09', 'Geology', 'GEODESIA', 'Data (Candelaria)', 'Barra', 'Modelo 3D, ensayos, QAQC', '2027-02-07', '2027-02-24', 0, 9, 'GEO-08'),
  ('GEO-10', 'Geology', 'GEODESIA', 'Structural Geo Mapping', 'Hito', 'Modelo 3D, ensayos, QAQC', null, '2026-10-10', 100, 10, ''),
  ('PEA-01', 'PEA', 'STANTEC', 'PEA', 'Barra', 'Estudios de ingeniería', '2026-03-01', '2026-06-24', 100, 1, ''),
  ('CSX-01', 'Conceptual SX-EW', 'HLC', 'SX-EW', 'Barra', 'Estudios de ingeniería', '2026-05-01', '2026-07-31', 100, 1, 'PEA-01'),
  ('CSX-02', 'Conceptual SX-EW', 'HLC', 'CH-LIX-PZ', 'Barra', 'Estudios de ingeniería', '2026-09-01', '2026-12-18', 86, 2, ''),
  ('MET-01', 'Metallurgical Tests', 'MPC', 'Cuprita + Atahualpa', 'Barra', 'Pruebas metalúrgicas', '2026-11-25', '2027-04-30', 5, 1, 'GEO-03, CSX-02'),
  ('MET-02', 'Metallurgical Tests', 'MPC', 'Pampa Negra', 'Barra', 'Pruebas metalúrgicas', '2027-01-01', '2027-06-30', 0, 2, 'GEO-06'),
  ('MET-03', 'Metallurgical Tests', 'MPC', 'Candelaria', 'Barra', 'Pruebas metalúrgicas', '2026-11-25', '2027-05-31', 0, 3, 'GEO-09'),
  ('MET-04', 'Metallurgical Tests', 'MPC', 'Geomet Model', 'Hito', 'Pruebas metalúrgicas', null, '2027-06-07', 0, 4, 'MET-01, MET-02, MET-03'),
  ('GTC-01', 'Geotech', 'TBD', 'Geotech DDH', 'Barra', 'Desarrollo / evaluación', '2026-11-25', '2027-03-15', 10, 1, 'GEO-09'),
  ('GTC-02', 'Geotech', 'TBD', 'Geotech Model & Logging', 'Barra', 'Desarrollo / evaluación', '2026-11-25', '2027-06-30', 5, 2, ''),
  ('HYD-01', 'Hydrogeology', 'AMPHOS', 'South Zone, Conceptual Model', 'Barra', 'Desarrollo / evaluación', '2026-04-01', '2026-10-12', 100, 1, ''),
  ('HYD-02', 'Hydrogeology', 'AMPHOS', 'Numerical Model', 'Barra', 'Desarrollo / evaluación', '2026-10-13', '2027-07-31', 5, 2, 'HYD-03'),
  ('HYD-03', 'Hydrogeology', 'AMPHOS', '05 Anex', 'Hito', 'Desarrollo / evaluación', null, '2026-10-12', 100, 3, 'HYD-01'),
  ('PFS-01', 'Pre-Feasibility', 'TBD', 'Tender', 'Barra', 'Licitación', '2026-06-16', '2026-12-27', 90, 1, ''),
  ('PFS-02', 'Pre-Feasibility', 'TBD', 'Common ToR / MRE / PFS', 'Barra', 'Estudios de ingeniería', '2026-12-28', '2027-10-18', 0, 2, 'PFS-01'),
  ('PFS-03', 'Pre-Feasibility', 'TBD', 'MRE Update', 'Hito', 'Modelo 3D, ensayos, QAQC', null, '2027-04-19', 0, 3, 'GEO-03, GEO-06, GEO-09'),
  ('PFS-04', 'Pre-Feasibility', 'TBD', 'MEIA Package', 'Hito', 'Permisos ambientales', null, '2027-10-18', 0, 4, 'PFS-02'),
  ('PFS-05', 'Pre-Feasibility', 'TBD', 'NI 43-101 Report', 'Hito', 'Estudios de ingeniería', null, '2027-11-01', 0, 5, 'PFS-02'),
  ('MEI-01', 'MEIAd', 'MPC', 'Tender', 'Barra', 'Licitación', '2026-06-07', '2026-11-30', 100, 1, ''),
  ('MEI-02', 'MEIAd', 'MPC', 'Support and Follow Up', 'Barra', 'Permisos ambientales', '2027-01-01', '2027-05-31', 0, 2, ''),
  ('MEI-03', 'MEIAd', 'MPC', 'Development', 'Barra', 'Permisos ambientales', '2027-01-01', '2028-03-31', 0, 3, 'MEI-01'),
  ('MEI-04', 'MEIAd', 'MPC', 'Evaluation', 'Barra', 'Permisos ambientales', '2028-04-01', '2029-09-30', 0, 4, 'MEI-03'),
  ('MEI-05', 'MEIAd', 'MPC', 'Construction & Authorization', 'Barra', 'Desarrollo / evaluación', '2030-07-01', '2031-11-30', 0, 5, ''),
  ('MEI-06', 'MEIAd', 'MPC', 'Layout Definition', 'Hito', 'Permisos ambientales', null, '2026-07-13', 100, 6, ''),
  ('MEI-07', 'MEIAd', 'MPC', 'Presentation DP & BL', 'Hito', 'Permisos ambientales', null, '2027-11-01', 0, 7, 'PFS-04'),
  ('MEI-08', 'MEIAd', 'MPC', 'Approved', 'Hito', 'Permisos ambientales', null, '2028-04-15', 0, 8, 'MEI-03'),
  ('MEI-09', 'MEIAd', 'MPC', 'PCM Approved', 'Hito', 'Permisos ambientales', null, '2029-11-05', 0, 9, 'MEI-04'),
  ('MEI-10', 'MEIAd', 'MPC', 'Production Start', 'Hito', 'Desarrollo / evaluación', null, '2030-04-01', 0, 10, ''),
  ('PWL-01', 'Power Line', 'MPC', 'Engineering Power Line FS', 'Barra', 'Desarrollo / evaluación', '2026-12-01', '2027-06-30', 0, 1, ''),
  ('PWL-02', 'Power Line', 'MPC', 'Evaluation & Development ITS', 'Barra', 'Desarrollo / evaluación', '2027-07-01', '2028-03-31', 0, 2, 'PWL-01'),
  ('PWL-03', 'Power Line', 'MPC', 'Evaluation & Development ITM', 'Barra', 'Desarrollo / evaluación', '2028-07-01', '2028-12-31', 0, 3, 'PWL-02'),
  ('PWL-04', 'Power Line', 'MPC', 'Upgrade Power Line', 'Barra', 'Desarrollo / evaluación', '2029-02-01', '2029-08-07', 0, 4, 'PWL-03')
on conflict (codigo) do nothing;

-- Notas de "Estado por área" (solo si la tabla está vacía).
insert into public.estado_areas (tema, nota, fecha, orden)
select * from (values
  ('FTA', 'Se coordina la ejecución de 11 taladros pendientes.', '2026-12-09'::date, 1),
  ('DIA', 'Definición de puntos y plataformas por parte de Geología y MMAA.', '2026-12-09'::date, 2),
  ('Explodrilling', '3 equipos en mina en ejecución (2 en HQ y 1 en PQ).', '2026-12-09'::date, 3),
  ('Conceptual', 'Fin al 18-dic. Planos de chancado en Rev. 0; pendiente planos de tuberías en Rev. B.', '2026-12-09'::date, 4),
  ('Metalurgia', 'Se enviaron muestras de 2 sondajes en PQ de Cuprita–Atahualpa.', '2026-12-09'::date, 5),
  ('Geotecnia', 'Logueo geomecánico (PN 47 %, Cu-Ata 98 %, CN 59 %). Revisión de RFI N1 con Geoconsultora.', '2026-12-09'::date, 6),
  ('Hidrogeología', 'Piezómetros instalados (Casagrande 1; CV 2). Modelo conceptual Zona Sur en Rev. 0.', '2026-12-09'::date, 7),
  ('PFS', 'En cierre de contrato, fecha prevista 27/12.', '2026-12-09'::date, 8)
) as v(tema, nota, fecha, orden)
where not exists (select 1 from public.estado_areas);
