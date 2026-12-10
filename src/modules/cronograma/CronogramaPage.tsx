import { useMemo, useState } from 'react';
import { useTabla } from '../../hooks/useTabla';
import { useAuth } from '../../auth/AuthContext';
import { TABLA_FALTANTE } from '../../data/repo';
import { exportar } from '../../lib/excel';
import { fmtFecha, hoyISO } from '../../lib/formato';
import type { ModuloDef } from '../../lib/modulo';
import type { ActividadCronograma, NotaEstado, Nueva } from '../../types/models';
import { AREAS_CRONOGRAMA, TIPOS_ACTIVIDAD } from '../../config/catalogos';
import { ModuloPage } from '../../components/ModuloPage';
import { RowForm } from '../../components/RowForm';
import { DetalleFila } from '../../components/DetalleFila';
import { ImportDialog } from '../../components/ImportDialog';
import { Aviso, Confirmar, Encabezado } from '../../components/ui';
import { defCronograma, defEstadoAreas } from './definicion';
import { actividadAtrasada, codigosEnCiclo, dependenciasDesconocidas, proximosHitos } from './escala';
import { Gantt, LeyendaGantt } from './Gantt';

type Vista = 'gantt' | 'tabla';

export default function CronogramaPage() {
  const cron = useTabla('cronograma');
  const notas = useTabla('estado_areas');
  const { esEditor, modo } = useAuth();
  const hoy = hoyISO();
  const [vista, setVista] = useState<Vista>('gantt');
  const [fArea, setFArea] = useState('');
  const [fResp, setFResp] = useState('');
  const [fTipo, setFTipo] = useState('');
  const [viendo, setViendo] = useState<ActividadCronograma | null>(null);
  const [editando, setEditando] = useState<ActividadCronograma | 'nueva' | null>(null);
  const [borrando, setBorrando] = useState<ActividadCronograma | null>(null);
  const [importando, setImportando] = useState(false);
  const [notaViendo, setNotaViendo] = useState<NotaEstado | null>(null);
  const [notaEditando, setNotaEditando] = useState<NotaEstado | 'nueva' | null>(null);
  const [notaBorrando, setNotaBorrando] = useState<NotaEstado | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [errAccion, setErrAccion] = useState<string | null>(null);

  // Definición con avisos que dependen del resto de actividades (códigos inexistentes, ciclos).
  const def: ModuloDef<'cronograma'> = useMemo(() => {
    const ciclos = codigosEnCiclo(cron.filas);
    return {
      ...defCronograma,
      advertencias: (f) => {
        const av: string[] = [];
        const desc = dependenciasDesconocidas(f, cron.filas);
        if (desc.length) av.push(`"Depende de" menciona códigos que no existen: ${desc.join(', ')}.`);
        if (f.codigo && ciclos.has(f.codigo.toUpperCase())) av.push('Esta actividad forma parte de un ciclo de dependencias (A depende de B y B de A).');
        return av;
      },
    };
  }, [cron.filas]);

  const responsables = useMemo(() => [...new Set(cron.filas.map((a) => a.responsable).filter(Boolean))].sort(), [cron.filas]);
  const visibles = useMemo(
    () => cron.filas.filter((a) => (!fArea || a.area === fArea) && (!fResp || a.responsable === fResp) && (!fTipo || a.tipo === fTipo)),
    [cron.filas, fArea, fResp, fTipo],
  );
  const atrasadas = useMemo(() => cron.filas.filter((a) => actividadAtrasada(a, hoy)), [cron.filas, hoy]);
  const hitos = useMemo(() => proximosHitos(cron.filas, hoy, 6), [cron.filas, hoy]);
  const notasOrdenadas = useMemo(
    () => [...notas.filas].sort((a, b) => (a.orden ?? 0) - (b.orden ?? 0) || (b.fecha ?? '').localeCompare(a.fecha ?? '')),
    [notas.filas],
  );
  const nHitos = visibles.filter((a) => a.forma === 'Hito').length;
  const nFiltros = [fArea, fResp, fTipo].filter(Boolean).length;
  const faltaTabla = [cron.error, notas.error].some((e) => e?.includes(TABLA_FALTANTE));

  const aviso = (m: string) => { setMsg(m); setTimeout(() => setMsg(null), 3500); };
  const accion = async (fn: () => Promise<unknown>, ok?: string) => {
    setErrAccion(null);
    try { await fn(); if (ok) aviso(ok); } catch (e) { setErrAccion((e as Error).message); }
  };
  const guardarActividad = async (d: Nueva<ActividadCronograma>) => {
    const id = editando && editando !== 'nueva' ? editando.id : null;
    const datos = { ...d, codigo: d.codigo.toUpperCase() };
    if (cron.filas.some((a) => a.id !== id && a.codigo.toUpperCase() === datos.codigo)) throw new Error(`Ya existe una actividad con el código ${datos.codigo}.`);
    if (id) await cron.actualizar(id, datos);
    else await cron.crear(datos);
    aviso('Cambios guardados');
  };
  const sel = (activo: boolean) => `input sm:w-auto ${activo ? '!border-cobre-500 !bg-cobre-50 font-medium' : ''}`;

  return (
    <div className="space-y-4">
      <Encabezado
        sobretitulo="PFS Chapi 30 KTPA · Macro PFS Schedule"
        titulo="Cronograma"
        descripcion={<>Áreas, responsables, actividades e hitos de la PFS hasta el inicio de producción · Corte al {fmtFecha(hoy)}</>}
        acciones={<>
          {esEditor && <button className="btn-claro" onClick={() => setEditando('nueva')} disabled={faltaTabla}>＋ Nueva actividad</button>}
          {esEditor && <button className="btn-borde-claro" onClick={() => setImportando(true)} disabled={faltaTabla}>Importar</button>}
          <button className="btn-borde-claro" onClick={() => accion(() => exportar(def, visibles, 'xlsx'))} disabled={!visibles.length}>Excel ↓</button>
          <button className="btn-borde-claro" onClick={() => accion(() => exportar(def, visibles, 'csv'))} disabled={!visibles.length}>CSV ↓</button>
        </>}
      />

      {faltaTabla && (
        <Aviso tipo="error">
          <strong>Falta crear las tablas del cronograma en Supabase.</strong>{' '}
          {esEditor || modo === 'supabase'
            ? <>Abre el SQL Editor de Supabase, pega el contenido de <code>supabase/migracion_cronograma.sql</code> y presiona <strong>Run</strong> (una sola vez). Luego recarga esta página.</>
            : 'Avisa al editor.'}
        </Aviso>
      )}
      {!faltaTabla && cron.error && <Aviso tipo="error">{cron.error}</Aviso>}
      {errAccion && <Aviso tipo="error">{errAccion}</Aviso>}
      {msg && <div className="fixed bottom-24 left-1/2 z-50 -translate-x-1/2 rounded-md bg-navy-800 px-4 py-2 text-sm text-white shadow-lg lg:bottom-8">{msg}</div>}

      {/* Vista y filtros */}
      <div className="tarjeta flex flex-col gap-2 p-3 lg:flex-row lg:items-center">
        <div className="inline-flex shrink-0 rounded-md border border-linea p-0.5" role="tablist" aria-label="Vista">
          {(['gantt', 'tabla'] as Vista[]).map((v) => (
            <button key={v} role="tab" aria-selected={vista === v} onClick={() => setVista(v)}
              className={`rounded px-4 py-1.5 text-sm transition-colors ${vista === v ? 'bg-navy-800 font-medium text-white' : 'text-tinta hover:text-cobre-600'}`}>
              {v === 'gantt' ? 'Gantt' : 'Tabla'}
            </button>
          ))}
        </div>
        {vista === 'gantt' && (
          <>
            <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
              <select aria-label="Área" className={sel(!!fArea)} value={fArea} onChange={(e) => setFArea(e.target.value)}>
                <option value="">Área: todas</option>
                {AREAS_CRONOGRAMA.map((o) => <option key={o}>{o}</option>)}
              </select>
              <select aria-label="Responsable" className={sel(!!fResp)} value={fResp} onChange={(e) => setFResp(e.target.value)}>
                <option value="">Responsable: todos</option>
                {responsables.map((o) => <option key={o}>{o}</option>)}
              </select>
              <select aria-label="Tipo" className={`${sel(!!fTipo)} col-span-2`} value={fTipo} onChange={(e) => setFTipo(e.target.value)}>
                <option value="">Tipo: todos</option>
                {TIPOS_ACTIVIDAD.map((o) => <option key={o}>{o}</option>)}
              </select>
            </div>
            <div className="flex items-center justify-between gap-3 text-xs text-gris lg:ml-auto">
              <span><strong className="text-navy-800">{visibles.length - nHitos}</strong> actividades · <strong className="text-navy-800">{nHitos}</strong> hitos
                {atrasadas.length > 0 && <> · <strong className="text-red-700">{atrasadas.length} atrasada(s)</strong></>}</span>
              {nFiltros > 0 && <button className="font-medium text-cobre-600 hover:underline" onClick={() => { setFArea(''); setFResp(''); setFTipo(''); }}>Limpiar filtros ({nFiltros})</button>}
            </div>
          </>
        )}
      </div>

      {vista === 'tabla' ? (
        <ModuloPage def={def} sinEncabezado />
      ) : (
        <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
          <section className="tarjeta min-w-0 overflow-hidden">
            {cron.cargando ? <p className="py-12 text-center text-sm text-gris">Cargando…</p>
              : visibles.length ? <Gantt actividades={visibles} hoy={hoy} onSeleccionar={setViendo} />
                : <p className="px-6 py-12 text-center text-sm text-gris">{cron.filas.length ? 'Ninguna actividad coincide con los filtros.' : 'Aún no hay actividades.'}</p>}
            <div className="border-t border-linea px-4 py-3"><LeyendaGantt /></div>
            <p className="border-t border-linea px-4 py-2 text-xs text-gris">
              {esEditor ? 'Haz clic en una barra o hito para ver el detalle y editarlo.' : 'Haz clic en una barra o hito para ver su detalle.'} En el celular, desliza el diagrama hacia los lados.
            </p>
          </section>

          <aside className="space-y-4">
            <section className="tarjeta p-4" aria-labelledby="t-estado">
              <div className="mb-2 flex items-center justify-between gap-2">
                <h2 id="t-estado" className="text-base font-semibold text-navy-800">Estado por área</h2>
                {esEditor && !faltaTabla && <button className="text-xs font-medium text-cobre-600 hover:underline" onClick={() => setNotaEditando('nueva')}>＋ Nota</button>}
              </div>
              {notasOrdenadas.length ? (
                <ul className="space-y-2">
                  {notasOrdenadas.map((n) => (
                    <li key={n.id}>
                      <button onClick={() => setNotaViendo(n)} className="block w-full rounded-r-md border-l-[3px] border-cobre-500 bg-arena-2 px-3 py-2 text-left text-xs leading-relaxed text-tinta transition-colors hover:bg-cobre-50">
                        <span className="float-right ml-2 font-mono text-[10px] text-gris">{n.fecha ? fmtFecha(n.fecha).slice(0, 5) : ''}</span>
                        <strong className="text-navy-800">{n.tema}:</strong> {n.nota}
                      </button>
                    </li>
                  ))}
                </ul>
              ) : <p className="text-sm text-gris">Sin notas.</p>}
            </section>

            <section className="tarjeta p-4" aria-labelledby="t-hitos">
              <h2 id="t-hitos" className="mb-2 text-base font-semibold text-navy-800">Próximos hitos</h2>
              {hitos.length ? (
                <ul className="divide-y divide-linea/70 text-sm">
                  {hitos.map((h) => (
                    <li key={h.id}>
                      <button className="flex w-full items-center justify-between gap-2 py-2 text-left hover:text-cobre-600" onClick={() => setViendo(h)}>
                        <span className="min-w-0"><span className="text-amber-500">★</span> {h.actividad}<span className="block truncate text-xs text-gris">{h.area}</span></span>
                        <span className="shrink-0 font-mono text-xs text-cobre-600">{fmtFecha(h.fecha_fin)}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              ) : <p className="text-sm text-gris">No hay hitos pendientes.</p>}
            </section>

            {atrasadas.length > 0 && (
              <section className="tarjeta border-red-200 p-4" aria-labelledby="t-atrasadas">
                <h2 id="t-atrasadas" className="mb-2 text-base font-semibold text-red-800">Atrasadas</h2>
                <ul className="divide-y divide-linea/70 text-sm">
                  {atrasadas.map((a) => (
                    <li key={a.id}>
                      <button className="flex w-full items-center justify-between gap-2 py-2 text-left hover:text-cobre-600" onClick={() => setViendo(a)}>
                        <span className="min-w-0">{a.actividad}<span className="block truncate text-xs text-gris">{a.area} · {a.avance_pct} %</span></span>
                        <span className="shrink-0 font-mono text-xs text-red-700">{fmtFecha(a.fecha_fin)}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </aside>
        </div>
      )}

      {viendo && (
        <DetalleFila def={def} fila={viendo} esEditor={esEditor} onCerrar={() => setViendo(null)}
          onEditar={() => { setEditando(viendo); setViendo(null); }}
          onEliminar={() => { setBorrando(viendo); setViendo(null); }} />
      )}
      {editando && (
        <RowForm def={def} fila={editando === 'nueva' ? null : editando} onCerrar={() => setEditando(null)} onGuardar={guardarActividad} />
      )}
      {borrando && (
        <Confirmar titulo="Eliminar actividad"
          mensaje={<>¿Eliminar <strong>{borrando.codigo} · {borrando.actividad}</strong>? Las flechas que dependen de ella dejarán de dibujarse.</>}
          onCancelar={() => setBorrando(null)}
          onOk={() => { const f = borrando; setBorrando(null); accion(() => cron.eliminar(f.id), 'Actividad eliminada'); }} />
      )}
      {importando && (
        <ImportDialog def={def} onCerrar={() => setImportando(false)}
          onImportar={async (d, reemplazar) => {
            await cron.importar(d.map((x) => ({ ...x, codigo: x.codigo.toUpperCase() })), reemplazar);
            aviso(`${d.length} filas importadas`);
          }} />
      )}

      {notaViendo && (
        <DetalleFila def={defEstadoAreas} fila={notaViendo} esEditor={esEditor} onCerrar={() => setNotaViendo(null)}
          onEditar={() => { setNotaEditando(notaViendo); setNotaViendo(null); }}
          onEliminar={() => { setNotaBorrando(notaViendo); setNotaViendo(null); }} />
      )}
      {notaEditando && (
        <RowForm def={defEstadoAreas} fila={notaEditando === 'nueva' ? null : notaEditando} onCerrar={() => setNotaEditando(null)}
          onGuardar={async (d) => {
            if (notaEditando === 'nueva') await notas.crear(d);
            else await notas.actualizar(notaEditando.id, d);
            aviso('Nota guardada');
          }} />
      )}
      {notaBorrando && (
        <Confirmar titulo="Eliminar nota" mensaje={<>¿Eliminar la nota <strong>{notaBorrando.tema}</strong>?</>}
          onCancelar={() => setNotaBorrando(null)}
          onOk={() => { const n = notaBorrando; setNotaBorrando(null); accion(() => notas.eliminar(n.id), 'Nota eliminada'); }} />
      )}
    </div>
  );
}
