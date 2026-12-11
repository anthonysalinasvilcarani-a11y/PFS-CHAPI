// Genera supabase/migracion_costos_capex.sql a partir de src/data/presupuestoBase.ts
// Uso: node scripts/generar-sql-costos.mjs
import { build } from 'esbuild';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const r = await build({ entryPoints: [join(raiz, 'src/data/presupuestoBase.ts')], bundle: true, write: false, format: 'esm', platform: 'node' });
const mod = await import('data:text/javascript;base64,' + Buffer.from(r.outputFiles[0].text).toString('base64'));
const { PRESUPUESTO_BASE, REVISION_PRESUPUESTO } = mod;

const q = (v) => (v == null ? 'null' : typeof v === 'number' ? String(v) : `'${String(v).replace(/'/g, "''")}'`);
const j = (o) => `${q(JSON.stringify(o))}::jsonb`;
const filas = PRESUPUESTO_BASE.map((c) => `  (${[
  q(c.partida), q(c.especialidad), q(c.proveedor), c.presupuesto_usd, c.comprometido_usd, c.ejecutado_usd,
  q(c.etapa), q(c.centro_costo), q(c.centro_costo_nombre), j(c.plan_mensual), j(c.real_mensual),
].join(', ')})`).join(',\n');

const sql = `-- =====================================================================
-- PFS Chapi 30 KTPA · Migración: COSTOS · Control CAPEX
-- Presupuesto base ${REVISION_PRESUPUESTO}: ${PRESUPUESTO_BASE.length} partidas (PFS y FS),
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
do $$ begin
  alter table public.costos add constraint costos_etapa_check check (etapa in ('PFS','FS'));
exception when duplicate_object then null; end $$;

begin;

delete from public.entregables where es_ejemplo;
delete from public.costos where es_ejemplo;
delete from public.riesgos where es_ejemplo;
delete from public.perforaciones where es_ejemplo;

insert into public.costos
  (partida, especialidad, proveedor, presupuesto_usd, comprometido_usd, ejecutado_usd,
   etapa, centro_costo, centro_costo_nombre, plan_mensual, real_mensual)
select v.* from (values
${filas}
) as v(partida, especialidad, proveedor, presupuesto_usd, comprometido_usd, ejecutado_usd,
       etapa, centro_costo, centro_costo_nombre, plan_mensual, real_mensual)
where not exists (
  select 1 from public.costos c
  where c.etapa = v.etapa and c.centro_costo = v.centro_costo and c.partida = v.partida
);

commit;

-- Comprobación: debe mostrar PFS 23 partidas / 8451174.68 / 694992.38 y FS 10 / 3135000.00 / 0
select etapa, count(*) as partidas, sum(presupuesto_usd) as presupuesto, sum(ejecutado_usd) as real
from public.costos group by etapa order by etapa desc;
`;
writeFileSync(join(raiz, 'supabase/migracion_costos_capex.sql'), sql);
console.log('OK', PRESUPUESTO_BASE.length, 'partidas');
