import { useMemo, useState, type ReactNode } from 'react';
import type { ModuloDef } from '../lib/modulo';
import type { NombreTabla, Tablas } from '../types/models';
import { useTabla } from '../hooks/useTabla';
import { useAuth } from '../auth/AuthContext';
import { normalizar } from '../lib/formato';
import { exportar } from '../lib/excel';
import { Celda, esNumerico } from './Celda';
import { RowForm } from './RowForm';
import { ImportDialog } from './ImportDialog';
import { Aviso, BadgeEjemplo, Confirmar } from './ui';

type Orden = { key: string; asc: boolean } | null;

interface Props<K extends NombreTabla> {
  def: ModuloDef<K>;
  /** Contenido extra (KPIs del módulo) que recibe las filas filtradas. */
  resumen?: (filas: Tablas[K][]) => ReactNode;
}

const COLOR_RESALTADO = { rojo: 'bg-red-50/70', ambar: 'bg-amber-50/70' } as const;

export function ModuloPage<K extends NombreTabla>({ def, resumen }: Props<K>) {
  const { filas, cargando, error, crear, actualizar, eliminar, importar } = useTabla(def.tabla);
  const { esEditor } = useAuth();
  const [busqueda, setBusqueda] = useState('');
  const [filtros, setFiltros] = useState<Record<string, string>>({});
  const [soloEjemplo, setSoloEjemplo] = useState<'' | 'reales' | 'ejemplo'>('');
  const [orden, setOrden] = useState<Orden>(null);
  const [editando, setEditando] = useState<Tablas[K] | 'nueva' | null>(null);
  const [borrando, setBorrando] = useState<Tablas[K] | null>(null);
  const [importando, setImportando] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [errAccion, setErrAccion] = useState<string | null>(null);

  const columnas = useMemo(() => [
    ...def.campos.filter((c) => !c.ocultoEnTabla).map((c) => ({ key: c.key as string, etiqueta: c.etiqueta, tipo: c.tipo, valor: (f: Tablas[K]) => (f as unknown as Record<string, unknown>)[c.key], principal: c.principal })),
    ...(def.calculadas ?? []).map((c) => ({ key: c.key, etiqueta: c.etiqueta, tipo: c.tipo, valor: c.valor as (f: Tablas[K]) => unknown, principal: false })),
  ], [def]);

  const visibles = useMemo(() => {
    const q = normalizar(busqueda);
    const textos = def.campos.filter((c) => !['numero', 'entero', 'moneda', 'porcentaje'].includes(c.tipo));
    let r = filas.filter((f) => {
      const o = f as unknown as Record<string, unknown>;
      for (const [k, v] of Object.entries(filtros)) if (v && o[k] !== v) return false;
      if (soloEjemplo === 'reales' && f.es_ejemplo) return false;
      if (soloEjemplo === 'ejemplo' && !f.es_ejemplo) return false;
      if (q && !textos.some((c) => normalizar(String(o[c.key] ?? '')).includes(q))) return false;
      return true;
    });
    if (orden) {
      const col = columnas.find((c) => c.key === orden.key);
      if (col) {
        r = [...r].sort((a, b) => {
          const va = col.valor(a), vb = col.valor(b);
          if (va == null || va === '') return 1;
          if (vb == null || vb === '') return -1;
          const c = typeof va === 'number' && typeof vb === 'number' ? va - vb : String(va).localeCompare(String(vb), 'es', { numeric: true });
          return orden.asc ? c : -c;
        });
      }
    }
    return r;
  }, [filas, busqueda, filtros, soloEjemplo, orden, columnas, def.campos]);

  const totales = def.totales && visibles.length ? def.totales(visibles) : null;
  const hayFiltros = busqueda || soloEjemplo || Object.values(filtros).some(Boolean);
  const principal = columnas.find((c) => c.principal) ?? columnas[0];

  const accion = async (fn: () => Promise<unknown>, ok?: string) => {
    setErrAccion(null);
    try {
      await fn();
      if (ok) { setMsg(ok); setTimeout(() => setMsg(null), 3000); }
    } catch (e) {
      setErrAccion((e as Error).message);
    }
  };

  const ordenarPor = (key: string) =>
    setOrden((o) => (o?.key !== key ? { key, asc: true } : o.asc ? { key, asc: false } : null));

  return (
    <div className="space-y-4">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold text-slate-900 sm:text-2xl">{def.titulo}</h1>
          <p className="text-sm text-slate-500">{def.descripcion}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {esEditor && <button className="btn-primario" onClick={() => setEditando('nueva')}>＋ Nuevo</button>}
          {esEditor && <button className="btn-sec" onClick={() => setImportando(true)}>⬆ Importar</button>}
          <button className="btn-sec" onClick={() => accion(() => exportar(def, visibles, 'xlsx'))} disabled={!visibles.length}>⬇ Excel</button>
          <button className="btn-sec" onClick={() => accion(() => exportar(def, visibles, 'csv'))} disabled={!visibles.length}>⬇ CSV</button>
        </div>
      </header>

      {resumen && !cargando && resumen(visibles)}

      {/* Búsqueda y filtros */}
      <div className="tarjeta grid grid-cols-2 gap-2 p-3 sm:flex sm:flex-wrap sm:items-end">
        <div className="col-span-2 sm:w-64">
          <label className="etiqueta" htmlFor="buscar">Buscar</label>
          <input id="buscar" type="search" className="input" placeholder="Texto, código, responsable…" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} />
        </div>
        {def.filtros.map((k) => {
          const c = def.campos.find((x) => x.key === k)!;
          return (
            <div key={k} className="sm:w-44">
              <label className="etiqueta" htmlFor={`f-${k}`}>{c.etiqueta}</label>
              <select id={`f-${k}`} className="input" value={filtros[k] ?? ''} onChange={(e) => setFiltros((s) => ({ ...s, [k]: e.target.value }))}>
                <option value="">Todos</option>
                {c.opciones!.map((o) => <option key={o}>{o}</option>)}
              </select>
            </div>
          );
        })}
        <div className="sm:w-36">
          <label className="etiqueta" htmlFor="f-ejemplo">Origen</label>
          <select id="f-ejemplo" className="input" value={soloEjemplo} onChange={(e) => setSoloEjemplo(e.target.value as typeof soloEjemplo)}>
            <option value="">Todos</option>
            <option value="reales">Solo reales</option>
            <option value="ejemplo">Solo ejemplo</option>
          </select>
        </div>
        {hayFiltros && (
          <button className="btn-sec col-span-2 sm:col-span-1" onClick={() => { setBusqueda(''); setFiltros({}); setSoloEjemplo(''); }}>Limpiar</button>
        )}
        <div className="col-span-2 text-xs text-slate-500 sm:ml-auto sm:self-center">
          {visibles.length} de {filas.length} registros
        </div>
      </div>

      {error && <Aviso tipo="error">{error}</Aviso>}
      {errAccion && <Aviso tipo="error">{errAccion}</Aviso>}
      {msg && <Aviso tipo="ok">{msg}</Aviso>}
      {cargando && <p className="text-sm text-slate-500">Cargando…</p>}
      {!cargando && !visibles.length && (
        <div className="tarjeta p-8 text-center text-sm text-slate-500">
          {filas.length ? 'Ningún registro coincide con los filtros.' : 'Aún no hay registros.'}
        </div>
      )}

      {/* Escritorio: tabla */}
      {!!visibles.length && (
        <div className="tarjeta hidden overflow-x-auto md:block">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
              <tr>
                {columnas.map((c) => (
                  <th key={c.key} className={`cursor-pointer select-none whitespace-nowrap px-3 py-2.5 font-medium hover:text-slate-800 ${esNumerico(c.tipo) ? 'text-right' : ''}`} onClick={() => ordenarPor(c.key)}>
                    {c.etiqueta}{orden?.key === c.key ? (orden.asc ? ' ▲' : ' ▼') : ''}
                  </th>
                ))}
                {esEditor && <th className="px-3 py-2.5"><span className="sr-only">Acciones</span></th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visibles.map((f) => {
                const res = def.resaltar?.(f);
                return (
                  <tr key={f.id} className={`hover:bg-slate-50 ${res ? COLOR_RESALTADO[res] : ''}`}>
                    {columnas.map((c) => (
                      <td key={c.key} className={`px-3 py-2 ${esNumerico(c.tipo) ? 'text-right' : ''} ${c.principal ? 'font-medium text-slate-900' : 'text-slate-700'}`}>
                        <div className={c.principal ? 'flex items-center gap-1.5' : ''}>
                          <Celda tipo={c.tipo} valor={c.valor(f)} />
                          {c.principal && f.es_ejemplo && <BadgeEjemplo />}
                        </div>
                      </td>
                    ))}
                    {esEditor && (
                      <td className="whitespace-nowrap px-2 py-1 text-right">
                        <button className="btn-icono" title="Editar" aria-label="Editar" onClick={() => setEditando(f)}>✎</button>
                        <button className="btn-icono hover:text-red-600" title="Eliminar" aria-label="Eliminar" onClick={() => setBorrando(f)}>🗑</button>
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
            {totales && (
              <tfoot className="border-t-2 border-slate-200 bg-slate-50 font-semibold">
                <tr>
                  {columnas.map((c, i) => (
                    <td key={c.key} className={`px-3 py-2 ${esNumerico(c.tipo) ? 'text-right tabular-nums' : ''}`}>{totales[c.key] ?? (i === 0 ? 'Total' : '')}</td>
                  ))}
                  {esEditor && <td />}
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      )}

      {/* Móvil: tarjetas */}
      {!!visibles.length && (
        <ul className="space-y-2 md:hidden">
          {visibles.map((f) => {
            const res = def.resaltar?.(f);
            return (
              <li key={f.id} className={`tarjeta p-3 ${res === 'rojo' ? 'border-red-300' : res === 'ambar' ? 'border-amber-300' : ''}`}>
                <div className="mb-2 flex items-start justify-between gap-2">
                  <div className="min-w-0 font-medium text-slate-900">
                    <Celda tipo={principal.tipo} valor={principal.valor(f)} />
                    {f.es_ejemplo && <span className="ml-1.5 align-middle"><BadgeEjemplo /></span>}
                  </div>
                  {esEditor && (
                    <div className="flex shrink-0">
                      <button className="btn-icono" aria-label="Editar" onClick={() => setEditando(f)}>✎</button>
                      <button className="btn-icono" aria-label="Eliminar" onClick={() => setBorrando(f)}>🗑</button>
                    </div>
                  )}
                </div>
                <dl className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-xs">
                  {columnas.filter((c) => c !== principal).map((c) => (
                    <div key={c.key} className={c.tipo === 'porcentaje' || c.tipo === 'texto' ? 'col-span-2' : ''}>
                      <dt className="text-slate-500">{c.etiqueta}</dt>
                      <dd className="text-slate-800"><Celda tipo={c.tipo} valor={c.valor(f)} /></dd>
                    </div>
                  ))}
                </dl>
              </li>
            );
          })}
          {totales && (
            <li className="tarjeta bg-slate-50 p-3 text-xs">
              <div className="mb-1 font-semibold text-slate-800">Totales ({visibles.length})</div>
              <dl className="grid grid-cols-2 gap-1.5">
                {columnas.filter((c) => totales[c.key]).map((c) => (
                  <div key={c.key}><dt className="text-slate-500">{c.etiqueta}</dt><dd className="font-semibold">{totales[c.key]}</dd></div>
                ))}
              </dl>
            </li>
          )}
        </ul>
      )}

      {editando && (
        <RowForm
          def={def}
          fila={editando === 'nueva' ? null : editando}
          onCerrar={() => setEditando(null)}
          onGuardar={async (d) => {
            if (editando === 'nueva') await crear(d);
            else await actualizar(editando.id, d);
            setMsg('Cambios guardados.');
            setTimeout(() => setMsg(null), 3000);
          }}
        />
      )}
      {borrando && (
        <Confirmar
          titulo={`Eliminar ${def.singular}`}
          mensaje={<>¿Eliminar <strong>{String(principal.valor(borrando) ?? '')}</strong>? Esta acción no se puede deshacer.</>}
          onCancelar={() => setBorrando(null)}
          onOk={() => { const f = borrando; setBorrando(null); accion(() => eliminar(f.id), 'Registro eliminado.'); }}
        />
      )}
      {importando && (
        <ImportDialog
          def={def}
          onCerrar={() => setImportando(false)}
          onImportar={async (d, reemplazar) => {
            await importar(d, reemplazar);
            setMsg(`${d.length} filas importadas.`);
            setTimeout(() => setMsg(null), 4000);
          }}
        />
      )}
    </div>
  );
}
