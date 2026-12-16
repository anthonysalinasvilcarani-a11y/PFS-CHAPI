import { useMemo, useState, type ReactNode } from 'react';
import type { ModuloDef, TipoCampo } from '../lib/modulo';
import type { NombreTabla, Tablas } from '../types/models';
import { useTabla } from '../hooks/useTabla';
import { useAuth } from '../auth/AuthContext';
import { normalizar } from '../lib/formato';
import { exportar } from '../lib/excel';
import { Celda, esNumerico } from './Celda';
import { RowForm } from './RowForm';
import { ImportDialog } from './ImportDialog';
import { DetalleFila } from './DetalleFila';
import { Aviso, Badge, BadgeEjemplo, Confirmar, Encabezado } from './ui';

type Orden = { key: string; asc: boolean } | null;
type Columna<K extends NombreTabla> = {
  key: string;
  etiqueta: string;
  tipo: TipoCampo | 'texto';
  valor: (f: Tablas[K]) => unknown;
  oculto?: boolean;
};

interface Props<K extends NombreTabla> {
  def: ModuloDef<K>;
  /** Indicadores del módulo, calculados sobre las filas filtradas. */
  resumen?: (filas: Tablas[K][]) => ReactNode;
  /** No mostrar la banda de título (cuando la página ya tiene la suya). */
  sinEncabezado?: boolean;
  /** Subconjunto de filas que muestra la página (p. ej. una etapa); los conteos se refieren a él. */
  alcance?: (f: Tablas[K]) => boolean;
  /** Contenido entre la banda de título y los indicadores (p. ej. pestañas). */
  barra?: ReactNode;
}

const FONDO_RESALTADO = { rojo: 'bg-red-50/60', ambar: 'bg-amber-50/60' } as const;
const BORDE_RESALTADO = { rojo: 'border-l-red-600', ambar: 'border-l-amber-500' } as const;

export function ModuloPage<K extends NombreTabla>({ def, resumen, sinEncabezado, alcance, barra }: Props<K>) {
  const { filas: todasLasFilas, cargando, error, crear, actualizar, eliminar, importar } = useTabla(def.tabla);
  const filas = useMemo(() => (alcance ? todasLasFilas.filter(alcance) : todasLasFilas), [todasLasFilas, alcance]);
  const { esEditor } = useAuth();
  const [busqueda, setBusqueda] = useState('');
  const [filtros, setFiltros] = useState<Record<string, string>>({});
  const [origen, setOrigen] = useState<'' | 'reales' | 'ejemplo'>('');
  const [orden, setOrden] = useState<Orden>(null);
  const [viendo, setViendo] = useState<Tablas[K] | null>(null);
  const [editando, setEditando] = useState<Tablas[K] | 'nueva' | null>(null);
  const [borrando, setBorrando] = useState<Tablas[K] | null>(null);
  const [importando, setImportando] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [errAccion, setErrAccion] = useState<string | null>(null);

  const principal = def.campos.find((c) => c.principal) ?? def.campos[0];
  const todas: Columna<K>[] = useMemo(() => [
    ...def.campos.map((c) => ({ key: c.key as string, etiqueta: c.etiqueta, tipo: c.tipo, oculto: c.ocultoEnTabla, valor: (f: Tablas[K]) => (f as unknown as Record<string, unknown>)[c.key] })),
    ...(def.calculadas ?? []).map((c) => ({ key: c.key, etiqueta: c.etiqueta, tipo: c.tipo, oculto: c.ocultoEnTabla, valor: c.valor as (f: Tablas[K]) => unknown })),
  ], [def]);
  const columnas = todas.filter((c) => !c.oculto && c.key !== def.subtitulo);
  const colTarjeta = (def.enTarjeta ?? []).map((k) => todas.find((c) => c.key === k)!).filter(Boolean);

  const visibles = useMemo(() => {
    const q = normalizar(busqueda);
    const textos = def.campos.filter((c) => !['numero', 'entero', 'moneda', 'porcentaje'].includes(c.tipo));
    let r = filas.filter((f) => {
      const o = f as unknown as Record<string, unknown>;
      for (const [k, v] of Object.entries(filtros)) if (v && o[k] !== v) return false;
      if (origen === 'reales' && f.es_ejemplo) return false;
      if (origen === 'ejemplo' && !f.es_ejemplo) return false;
      if (q && !textos.some((c) => normalizar(String(o[c.key] ?? '')).includes(q))) return false;
      return true;
    });
    if (orden) {
      const col = todas.find((c) => c.key === orden.key);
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
  }, [filas, busqueda, filtros, origen, orden, todas, def.campos]);

  const totales = def.totales && visibles.length ? def.totales(visibles) : null;
  const nFiltros = (busqueda ? 1 : 0) + (origen ? 1 : 0) + Object.values(filtros).filter(Boolean).length;

  const aviso = (m: string) => { setMsg(m); setTimeout(() => setMsg(null), 3500); };
  const accion = async (fn: () => Promise<unknown>, ok?: string) => {
    setErrAccion(null);
    try { await fn(); if (ok) aviso(ok); } catch (e) { setErrAccion((e as Error).message); }
  };
  const ordenarPor = (key: string) => setOrden((o) => (o?.key !== key ? { key, asc: true } : o.asc ? { key, asc: false } : null));
  const valorDe = (f: Tablas[K], k: string) => (f as unknown as Record<string, unknown>)[k];

  return (
    <div className="space-y-4">
      {!sinEncabezado && <Encabezado
        sobretitulo="PFS Chapi 30 KTPA"
        titulo={def.titulo}
        descripcion={def.descripcion}
        acciones={<>
          {esEditor && <button className="btn-claro" onClick={() => setEditando('nueva')}>＋ {def.nuevo ?? `Nuevo ${def.singular}`}</button>}
          {esEditor && <button className="btn-borde-claro" onClick={() => setImportando(true)}>Importar</button>}
          <button className="btn-borde-claro" onClick={() => accion(() => exportar(def, visibles, 'xlsx'))} disabled={!visibles.length}>Excel ↓</button>
          <button className="btn-borde-claro" onClick={() => accion(() => exportar(def, visibles, 'csv'))} disabled={!visibles.length}>CSV ↓</button>
        </>}
      />}

      {barra}
      {resumen && !cargando && resumen(visibles)}

      {/* Búsqueda y filtros */}
      <div className="tarjeta p-3">
        <div className="flex flex-col gap-2 lg:flex-row lg:items-center">
          <div className="relative lg:w-72">
            <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gris">⌕</span>
            <input type="search" aria-label="Buscar" className="input pl-8" placeholder="Buscar…" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
            {def.filtros.map((k) => {
              const c = def.campos.find((x) => x.key === k)!;
              return (
                <select key={k} id={`f-${k}`} aria-label={c.etiqueta} className={`input sm:w-auto ${filtros[k] ? '!border-cobre-500 !bg-cobre-50 font-medium' : ''}`}
                  value={filtros[k] ?? ''} onChange={(e) => setFiltros((s) => ({ ...s, [k]: e.target.value }))}>
                  <option value="">{c.etiqueta}: todas</option>
                  {c.opciones!.map((o) => <option key={o} value={o}>{o}</option>)}
                </select>
              );
            })}
            <select id="f-origen" aria-label="Origen" className={`input sm:w-auto ${origen ? '!border-cobre-500 !bg-cobre-50 font-medium' : ''}`} value={origen} onChange={(e) => setOrigen(e.target.value as typeof origen)}>
              <option value="">Reales y ejemplo</option>
              <option value="reales">Solo reales</option>
              <option value="ejemplo">Solo ejemplo</option>
            </select>
          </div>
          <div className="flex items-center justify-between gap-3 text-xs text-gris lg:ml-auto">
            <span><strong className="text-navy-800">{visibles.length}</strong> de {filas.length} registros</span>
            {nFiltros > 0 && <button className="font-medium text-cobre-600 hover:underline" onClick={() => { setBusqueda(''); setFiltros({}); setOrigen(''); }}>Limpiar filtros ({nFiltros})</button>}
          </div>
        </div>
      </div>

      {error && <Aviso tipo="error">{error}</Aviso>}
      {errAccion && <Aviso tipo="error">{errAccion}</Aviso>}
      {msg && <div className="fixed bottom-24 left-1/2 z-50 -translate-x-1/2 rounded-md bg-navy-800 px-4 py-2 text-sm text-white shadow-lg lg:bottom-8">{msg}</div>}
      {cargando && <p className="py-8 text-center text-sm text-gris">Cargando…</p>}
      {!cargando && !visibles.length && (
        <div className="tarjeta px-6 py-12 text-center">
          <p className="font-medium text-navy-800">{filas.length ? 'Ningún registro coincide con los filtros.' : 'Aún no hay registros.'}</p>
          {!filas.length && esEditor && (
            <p className="mt-1 text-sm text-gris">Agrega uno con <strong>＋ Nuevo</strong> o carga tu Excel con <strong>Importar</strong>.</p>
          )}
        </div>
      )}

      {/* Escritorio: tabla */}
      {!!visibles.length && (
        <div className="tarjeta hidden overflow-x-auto md:block">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-linea bg-arena-2">
                {columnas.map((c) => (
                  <th key={c.key} scope="col"
                    className={`cursor-pointer select-none whitespace-nowrap px-4 py-3 font-mono text-[11px] font-normal uppercase tracking-wider text-gris hover:text-cobre-600 ${esNumerico(c.tipo) ? 'text-right' : 'text-left'}`}
                    onClick={() => ordenarPor(c.key)}>
                    {c.etiqueta}<span className="text-cobre-500">{orden?.key === c.key ? (orden.asc ? ' ↑' : ' ↓') : ''}</span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {visibles.map((f) => {
                const res = def.resaltar?.(f);
                return (
                  <tr key={f.id} onClick={() => setViendo(f)} tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && setViendo(f)}
                    className={`cursor-pointer border-b border-l-2 border-b-linea/70 transition-colors last:border-b-0 hover:bg-cobre-50/50 focus:bg-cobre-50/50 focus:outline-none ${res ? `${FONDO_RESALTADO[res]} ${BORDE_RESALTADO[res]}` : 'border-l-transparent'}`}>
                    {columnas.map((c) => (
                      <td key={c.key} className={`px-4 py-3 align-middle ${esNumerico(c.tipo) ? 'text-right' : ''}`}>
                        {c.key === principal.key ? (
                          <div className="min-w-48 max-w-md">
                            <div className={`flex items-center gap-2 ${def.subtitulo ? 'font-mono text-xs text-cobre-600' : 'font-medium text-navy-800'}`}>
                              <span className={def.subtitulo ? '' : 'line-clamp-2'}>{String(c.valor(f) ?? '')}</span>
                              {f.es_ejemplo && <BadgeEjemplo />}
                            </div>
                            {def.subtitulo && <div className="mt-0.5 line-clamp-2 font-medium text-navy-800">{String(valorDe(f, def.subtitulo) ?? '')}</div>}
                          </div>
                        ) : <Celda tipo={c.tipo} valor={c.valor(f)} />}
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
            {totales && (
              <tfoot>
                <tr className="border-t-2 border-navy-800 bg-navy-50 font-semibold text-navy-800">
                  {columnas.map((c, i) => (
                    <td key={c.key} className={`px-4 py-3 tabular-nums ${esNumerico(c.tipo) ? 'text-right' : ''}`}>
                      {totales[c.key] ?? (i === 0 ? <span className="font-mono text-[11px] font-normal uppercase tracking-wider">Total ({visibles.length})</span> : '')}
                    </td>
                  ))}
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      )}

      {/* Celular: tarjetas compactas */}
      {!!visibles.length && (
        <ul className="space-y-2 md:hidden">
          {visibles.map((f) => {
            const res = def.resaltar?.(f);
            return (
              <li key={f.id}>
                <button onClick={() => setViendo(f)}
                  className="tarjeta relative block w-full overflow-hidden py-3.5 pl-4 pr-3.5 text-left active:bg-cobre-50">
                  <span aria-hidden className={`absolute inset-y-0 left-0 w-1 ${res === 'rojo' ? 'bg-red-600' : res === 'ambar' ? 'bg-amber-500' : 'bg-cobre-500'}`} />
                  {def.subtitulo && <div className="font-mono text-[11px] text-cobre-600">{String(valorDe(f, principal.key) ?? '')}</div>}
                  <div className="line-clamp-2 text-sm font-semibold leading-snug text-navy-800">
                    {String(valorDe(f, def.subtitulo ?? principal.key) ?? '')}
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-1.5">
                    {def.filtros.map((k) => <Badge key={k} valor={valorDe(f, k) as string} />)}
                    {f.es_ejemplo && <BadgeEjemplo />}
                  </div>
                  {colTarjeta.length > 0 && (
                    <div className="mt-2.5 grid grid-cols-2 gap-x-4 gap-y-2 border-t border-linea pt-2.5 text-xs">
                      {colTarjeta.map((c) => (
                        <div key={c.key} className={c.tipo === 'porcentaje' ? 'col-span-2' : ''}>
                          <div className="text-[10px] uppercase tracking-wider text-gris">{c.etiqueta}</div>
                          <div className="mt-0.5 text-tinta"><Celda tipo={c.tipo} valor={c.valor(f)} /></div>
                        </div>
                      ))}
                    </div>
                  )}
                </button>
              </li>
            );
          })}
          {totales && (
            <li className="rounded-lg bg-navy-800 p-3.5 text-xs text-white">
              <div className="sobretitulo mb-2 !text-cobre-400">Totales · {visibles.length} registros</div>
              <dl className="grid grid-cols-2 gap-2">
                {todas.filter((c) => totales[c.key]).map((c) => (
                  <div key={c.key}><dt className="text-claro/70">{c.etiqueta}</dt><dd className="font-semibold">{totales[c.key]}</dd></div>
                ))}
              </dl>
            </li>
          )}
        </ul>
      )}

      {viendo && (
        <DetalleFila def={def} fila={viendo} esEditor={esEditor} onCerrar={() => setViendo(null)}
          onEditar={() => { setEditando(viendo); setViendo(null); }}
          onEliminar={() => { setBorrando(viendo); setViendo(null); }} />
      )}
      {editando && (
        <RowForm def={def} fila={editando === 'nueva' ? null : editando} onCerrar={() => setEditando(null)}
          onGuardar={async (d) => {
            if (editando === 'nueva') await crear(d);
            else await actualizar(editando.id, d);
            aviso('Cambios guardados');
          }} />
      )}
      {borrando && (
        <Confirmar titulo={`Eliminar ${def.singular}`}
          mensaje={<>¿Eliminar <strong>{String(valorDe(borrando, principal.key) ?? '')}</strong>? Esta acción no se puede deshacer.</>}
          onCancelar={() => setBorrando(null)}
          onOk={() => { const f = borrando; setBorrando(null); accion(() => eliminar(f.id), 'Registro eliminado'); }} />
      )}
      {importando && (
        <ImportDialog def={def} onCerrar={() => setImportando(false)}
          onImportar={async (d, reemplazar) => {
            // Los campos vacíos toman el valor por defecto de la página (p. ej. la etapa de la pestaña).
            const base = def.porDefecto() as Record<string, unknown>;
            const filasNuevas = d.map((x) => {
              const o = { ...x } as Record<string, unknown>;
              for (const [k, v] of Object.entries(base)) if (o[k] == null || o[k] === '') o[k] = v;
              return o as typeof x;
            });
            if (alcance && reemplazar) {
              // Reemplazar solo afecta a las filas de esta vista, no al resto de la tabla.
              for (const f of filas) await eliminar(f.id);
              await importar(filasNuevas, false);
            } else await importar(filasNuevas, reemplazar);
            aviso(`${d.length} filas importadas`);
          }} />
      )}
    </div>
  );
}
