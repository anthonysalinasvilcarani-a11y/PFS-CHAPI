// Genera supabase/migracion_entregables_conceptual.sql a partir de src/data/entregablesConceptual.ts
// Uso: node scripts/generar-sql-entregables.mjs
import { build } from 'esbuild';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const r = await build({ entryPoints: [join(raiz, 'src/data/entregablesConceptual.ts')], bundle: true, write: false, format: 'esm', platform: 'node' });
const { ENTREGABLES_CONCEPTUAL: L, LISTADO_CONCEPTUAL } = await import('data:text/javascript;base64,' + Buffer.from(r.outputFiles[0].text).toString('base64'));

const q = (v) => (v == null ? 'null' : typeof v === 'number' ? String(v) : `'${String(v).replace(/'/g, "''")}'`);
const COLS = ['codigo', 'nombre', 'especialidad', 'responsable', 'fecha_inicio', 'fecha_fin_plan', 'fecha_fin_real', 'avance_pct', 'peso', 'estado', 'etapa', 'disciplina', 'tipo_doc', 'revision', 'area'];
const filas = L.map((e) => `  (${COLS.map((c) => (c.startsWith('fecha') ? (e[c] ? `${q(e[c])}::date` : 'null::date') : q(e[c]))).join(', ')})`).join(',\n');
const docs = L.filter((e) => e.tipo_doc === 'Documento').length;

const sql = `-- =====================================================================
-- PFS Chapi 30 KTPA · Migración: ENTREGABLES · Estudio Conceptual
-- 1. Agrega a "entregables" las columnas etapa, disciplina, tipo de documento, revisión y área.
-- 2. Carga los ${L.length} entregables del Estudio Conceptual (HLC Chile) según el Listado de Documentos
--    ${LISTADO_CONCEPTUAL}: ${docs} documentos y ${L.length - docs} planos, todos en Rev. 0 y al 100 %.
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

insert into public.entregables (${COLS.join(', ')})
select v.* from (values
${filas}
) as v(${COLS.join(', ')})
where not exists (select 1 from public.entregables e where e.codigo = v.codigo);

-- Comprobación: debe mostrar Conceptual · Documento ${docs} y Conceptual · Plano ${L.length - docs}
select etapa, tipo_doc, count(*) as entregables, round(avg(avance_pct), 1) as avance
from public.entregables group by etapa, tipo_doc order by etapa, tipo_doc;
`;
writeFileSync(join(raiz, 'supabase/migracion_entregables_conceptual.sql'), sql);
console.log('OK', L.length, 'entregables');
