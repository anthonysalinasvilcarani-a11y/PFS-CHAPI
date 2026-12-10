// Genera supabase/migracion_cronograma.sql a partir de src/data/cronogramaInicial.ts
// Uso: node scripts/generar-sql-cronograma.mjs
import { build } from 'esbuild';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const r = await build({
  entryPoints: [join(raiz, 'src/data/cronogramaInicial.ts')],
  bundle: true, write: false, format: 'esm', platform: 'node',
});
const mod = await import('data:text/javascript;base64,' + Buffer.from(r.outputFiles[0].text).toString('base64'));
const { CRONOGRAMA_INICIAL, ESTADO_AREAS_INICIAL } = mod;

const q = (v) => (v == null ? 'null' : typeof v === 'number' ? String(v) : `'${String(v).replace(/'/g, "''")}'`);

const actividades = CRONOGRAMA_INICIAL.map((a) =>
  `  (${[a.codigo, a.area, a.responsable, a.actividad, a.forma, a.tipo, a.fecha_inicio, a.fecha_fin, a.avance_pct, a.orden, a.depende_de].map(q).join(', ')})`,
).join(',\n');
const notas = ESTADO_AREAS_INICIAL.map((n) => `  (${q(n.tema)}, ${q(n.nota)}, ${q(n.fecha)}::date, ${n.orden})`).join(",\n");

const sql = `-- =====================================================================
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
${actividades}
on conflict (codigo) do nothing;

-- Notas de "Estado por área" (solo si la tabla está vacía).
insert into public.estado_areas (tema, nota, fecha, orden)
select * from (values
${notas}
) as v(tema, nota, fecha, orden)
where not exists (select 1 from public.estado_areas);
`;
writeFileSync(join(raiz, 'supabase/migracion_cronograma.sql'), sql);
console.log(`supabase/migracion_cronograma.sql: ${CRONOGRAMA_INICIAL.length} actividades, ${ESTADO_AREAS_INICIAL.length} notas`);
