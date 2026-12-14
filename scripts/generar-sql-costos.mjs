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
const valores = (lista) => lista.map((c) => `  (${[
  q(c.partida), q(c.especialidad), q(c.proveedor), c.presupuesto_usd, c.comprometido_usd, c.ejecutado_usd,
  q(c.etapa), q(c.centro_costo), q(c.centro_costo_nombre), j(c.plan_mensual), j(c.real_mensual),
].join(', ')})`).join(',\n');

const RESTRICCION = `alter table public.costos drop constraint if exists costos_etapa_check;
alter table public.costos add constraint costos_etapa_check
  check (etapa in ('PEA','CONCEPTUAL','PFS','FS','DETALLE'));`;

const INSERTAR = (lista) => `insert into public.costos
  (partida, especialidad, proveedor, presupuesto_usd, comprometido_usd, ejecutado_usd,
   etapa, centro_costo, centro_costo_nombre, plan_mensual, real_mensual)
select v.* from (values
${valores(lista)}
) as v(partida, especialidad, proveedor, presupuesto_usd, comprometido_usd, ejecutado_usd,
       etapa, centro_costo, centro_costo_nombre, plan_mensual, real_mensual)
where not exists (
  select 1 from public.costos c
  where c.etapa = v.etapa and c.centro_costo = v.centro_costo and c.partida = v.partida
);`;

const COMPROBACION = `select etapa, count(*) as partidas, sum(presupuesto_usd) as presupuesto, sum(ejecutado_usd) as real
from public.costos group by etapa
order by array_position(array['PEA','CONCEPTUAL','PFS','FS','DETALLE'], etapa);`;

const sql = `-- =====================================================================
-- PFS Chapi 30 KTPA · Migración: COSTOS · Control CAPEX
-- Presupuesto base ${REVISION_PRESUPUESTO}: ${PRESUPUESTO_BASE.length} partidas (PEA, Conceptual, PFS, FS y Detail),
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
${RESTRICCION}

begin;

delete from public.entregables where es_ejemplo;
delete from public.costos where es_ejemplo;
delete from public.riesgos where es_ejemplo;
delete from public.perforaciones where es_ejemplo;

${INSERTAR(PRESUPUESTO_BASE)}

commit;

-- Comprobación
${COMPROBACION}
`;
writeFileSync(join(raiz, 'supabase/migracion_costos_capex.sql'), sql);

// Migración corta para bases que ya tienen PFS y FS: agrega PEA, Conceptual e Ingeniería de detalle.
const extra = PRESUPUESTO_BASE.filter((c) => !['PFS', 'FS'].includes(c.etapa));
const tot = (e) => PRESUPUESTO_BASE.filter((c) => c.etapa === e);
const linea = (e) => `--   ${e.padEnd(10)} ${tot(e).length} partida(s) · presupuesto ${tot(e).reduce((s, c) => s + c.presupuesto_usd, 0).toFixed(2)} · real ${tot(e).reduce((s, c) => s + c.ejecutado_usd, 0).toFixed(2)}`;
const sql2 = `-- =====================================================================
-- PFS Chapi 30 KTPA · Migración: COSTOS · etapas PEA, Conceptual y Detail
-- Agrega ${extra.length} partidas del presupuesto base ${REVISION_PRESUPUESTO} para el cuadro resumen por etapa.
-- No toca las partidas PFS ni FS ni el gasto ya registrado; se puede volver a ejecutar sin duplicar.
-- Ejecutar en Supabase → SQL Editor → New query → Run.
-- (Archivo generado por scripts/generar-sql-costos.mjs; no editar a mano.)
-- =====================================================================

${RESTRICCION}

${INSERTAR(extra)}

-- Comprobación: debe mostrar
${['PEA', 'CONCEPTUAL', 'PFS', 'FS', 'DETALLE'].map(linea).join('\n')}
${COMPROBACION}
`;
writeFileSync(join(raiz, 'supabase/migracion_costos_etapas.sql'), sql2);
console.log('OK', PRESUPUESTO_BASE.length, 'partidas;', extra.length, 'en migracion_costos_etapas.sql');
