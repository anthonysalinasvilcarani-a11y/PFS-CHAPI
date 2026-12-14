import { useMemo, useState, type ReactNode } from 'react';
import { useAuth } from '../../auth/AuthContext';
import { useTabla } from '../../hooks/useTabla';
import { Aviso, Barra, Confirmar, Encabezado } from '../../components/ui';
import { RowForm } from '../../components/RowForm';
import { exportarTabla } from '../../lib/excel';
import { fmtPct, fmtUSD, hoyISO } from '../../lib/formato';
import {
  conTotales, curvaSCostos, deEtapa, etiquetaPeriodo, mesDe, resumenCapex, tablaCapex,
} from '../../lib/costosCapex';
import { REVISION_PRESUPUESTO } from '../../data/presupuestoBase';
import type { Costo, EtapaCosto } from '../../types/models';
import { defCostos } from './definicion';
import { BarrasMensuales, CuadroResumenEtapas, CurvaSCostos, LeyendaPlanReal, TablaMensual } from './componentes';
import { DetallePartida, ImportarCapex, RegistrarMes } from './dialogos';

/** Etapas distintas de PFS: se muestran plegadas y no entran en los indicadores. */
const OTRAS_ETAPAS: { etapa: EtapaCosto; titulo: string; marca: string }[] = [
  { etapa: 'PEA', titulo: 'Etapa PEA – Evaluación económica preliminar', marca: 'Anterior' },
  { etapa: 'CONCEPTUAL', titulo: 'Etapa Conceptual – Ingeniería conceptual', marca: 'Anterior' },
  { etapa: 'FS', titulo: 'Etapa FS – Estudio de factibilidad', marca: 'Posterior' },
  { etapa: 'DETALLE', titulo: 'Etapa Detail – Ingeniería de detalle', marca: 'Posterior' },
];

function Dato({ titulo, valor, detalle, pct, alerta }: { titulo: string; valor: ReactNode; detalle: ReactNode; pct?: number; alerta?: boolean }) {
  return (
    <div className="rounded-lg border border-white/10 bg-white/[0.06] p-4">
      <div className="sobretitulo !text-claro/70">{titulo}</div>
      <div className={`mt-1 text-xl font-semibold tabular-nums sm:text-2xl ${alerta ? 'text-[#ffb4a1]' : 'text-white'}`}>{valor}</div>
      {pct != null && <div className="mt-2"><Barra pct={pct} color="bg-cobre-400" /></div>}
      <div className="mt-1.5 text-xs text-claro/80">{detalle}</div>
    </div>
  );
}

export default function CostosPage() {
  const { esEditor } = useAuth();
  const t = useTabla('costos');
  const hoy = hoyISO();
  const pfs = useMemo(() => deEtapa(t.filas, 'PFS'), [t.filas]);
  // Partidas que se registran mes a mes: PFS y las etapas con gasto en curso (PEA y Conceptual).
  const registrables = useMemo(() => t.filas.filter((c) => ['PFS', 'PEA', 'CONCEPTUAL'].includes(c.etapa ?? 'PFS')), [t.filas]);
  const r = useMemo(() => resumenCapex(pfs, hoy), [pfs, hoy]);
  const curva = useMemo(() => curvaSCostos(pfs), [pfs]);

  const [registrando, setRegistrando] = useState(false);
  const [importando, setImportando] = useState(false);
  const [viendo, setViendo] = useState<Costo | null>(null);
  const [editando, setEditando] = useState<Costo | 'nueva' | null>(null);
  const [borrando, setBorrando] = useState<Costo | null>(null);
  const [abiertas, setAbiertas] = useState<Set<EtapaCosto>>(new Set());
  const irAEtapa = (e: EtapaCosto) => {
    if (e !== 'PFS') setAbiertas((a) => new Set(a).add(e));
    setTimeout(() => document.getElementById(`etapa-${e}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
  };
  const [error, setError] = useState<string | null>(null);

  const exportar = async (formato: 'xlsx' | 'csv') => {
    setError(null);
    try {
      const x = tablaCapex(t.filas);
      await exportarTabla('costos_capex_pfs_chapi', 'Presupuesto', x.encabezados, x.datos, formato);
    } catch (e) { setError((e as Error).message); }
  };

  const mesSugerido = r.pendientes[0] ?? mesDe(hoy);
  const anioGrafico = r.ultimoMes?.slice(0, 4) ?? hoy.slice(0, 4);
  const vacia = !t.cargando && t.filas.length === 0;

  return (
    <div className="space-y-4">
      <Encabezado
        sobretitulo="PFS Chapi 30 KTPA · Control CAPEX"
        titulo="Costos y presupuesto"
        descripcion={<>Presupuesto base {REVISION_PRESUPUESTO}{r.ultimoMes && <> · real registrado hasta {etiquetaPeriodo(r.ultimoMes)}</>}</>}
        acciones={<>
          {esEditor && <button className="btn-claro" onClick={() => setRegistrando(true)} disabled={!pfs.length}>＋ Registrar gasto del mes</button>}
          {esEditor && <button className="btn-borde-claro" onClick={() => setImportando(true)}>Importar</button>}
          {esEditor && <button className="btn-borde-claro" onClick={() => setEditando('nueva')}>Nueva partida</button>}
          <button className="btn-borde-claro" onClick={() => exportar('xlsx')} disabled={!t.filas.length}>Excel ↓</button>
          <button className="btn-borde-claro" onClick={() => exportar('csv')} disabled={!t.filas.length}>CSV ↓</button>
        </>}
      >
        {pfs.length > 0 && (
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
            <Dato titulo="Presupuesto base PFS" valor={fmtUSD(r.presupuesto)} detalle={`${pfs.length} partidas`} />
            <Dato titulo="Real acumulado" valor={fmtUSD(r.ejecutado)} pct={r.pctEjecutado}
              detalle={`${fmtPct(r.pctEjecutado)} del presupuesto${r.ultimoMes ? ` · hasta ${etiquetaPeriodo(r.ultimoMes)}` : ''}`} />
            <Dato titulo={`Plan acumulado${r.ultimoMes ? ` a ${etiquetaPeriodo(r.ultimoMes)}` : ''}`} valor={fmtUSD(r.planAcumulado)} alerta={r.desviacion > 0.5}
              detalle={<>Desviación real − plan: <strong className={r.desviacion > 0.5 ? 'text-[#ffb4a1]' : 'text-emerald-300'}>{r.desviacion >= 0 ? '+' : '−'}{fmtUSD(Math.abs(r.desviacion))}</strong></>} />
            <Dato titulo="Saldo por ejecutar" valor={fmtUSD(r.saldo)}
              detalle={`Plan ${r.anioSiguiente}: ${fmtUSD(r.planAnioSiguiente)}`} />
            <div className="col-span-2 lg:col-span-1">
              <Dato titulo="Comprometido" valor={fmtUSD(r.comprometido)} pct={r.pctComprometido}
                detalle={r.comprometido ? `${fmtPct(r.pctComprometido)} del presupuesto` : 'Por registrar (OC / contratos)'} />
            </div>
          </div>
        )}
      </Encabezado>

      {(t.error || error) && <Aviso tipo="error">{t.error ?? error}</Aviso>}
      {vacia && <Aviso tipo="info">Aún no hay partidas cargadas. Ejecuta <code>supabase/migracion_costos_capex.sql</code> en Supabase para cargar el presupuesto base.</Aviso>}
      {r.pendientes.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <span>⚠ Gasto real pendiente de registrar: <strong>{r.pendientes.map((p) => etiquetaPeriodo(p)).join(', ')}</strong>.</span>
          {esEditor && <button className="btn-sec !py-1 text-xs" onClick={() => setRegistrando(true)}>Registrar {etiquetaPeriodo(mesSugerido)}</button>}
        </div>
      )}
      {r.sobrePresupuesto.length > 0 && (
        <Aviso tipo="error">{r.sobrePresupuesto.length} partida(s) con real mayor a su presupuesto: {r.sobrePresupuesto.slice(0, 3).map((c) => c.partida).join(' · ')}</Aviso>
      )}

      {pfs.length > 0 && (
        <div className="grid gap-4 lg:grid-cols-[1.6fr_1fr]">
          <section className="tarjeta min-w-0 p-4 sm:p-5">
            <div className="sobretitulo">Curva S de costos · PFS</div>
            <h2 className="mb-2 text-base font-semibold text-navy-800">Plan acumulado vs real (US$)</h2>
            <LeyendaPlanReal />
            <CurvaSCostos datos={curva} hoy={hoy} />
          </section>
          <section className="tarjeta min-w-0 p-4 sm:p-5">
            <div className="sobretitulo">{anioGrafico} · mensual</div>
            <h2 className="mb-2 text-base font-semibold text-navy-800">Gasto del mes: plan vs real</h2>
            <LeyendaPlanReal />
            <BarrasMensuales fs={pfs} anio={anioGrafico} />
            <dl className="mt-2 divide-y divide-linea/70 text-sm">
              <div className="flex justify-between gap-3 py-2"><dt className="text-gris">Gasto real promedio mensual {r.anioActual}</dt><dd className="font-semibold tabular-nums text-navy-800">{fmtUSD(r.promedioMensualReal)}</dd></div>
              <div className="flex justify-between gap-3 py-2"><dt className="text-gris">Ritmo del plan {r.anioSiguiente}</dt><dd className="font-semibold tabular-nums text-navy-800">{fmtUSD(r.planAnioSiguiente / 12)} / mes</dd></div>
            </dl>
          </section>
        </div>
      )}

      {t.filas.length > 0 && (
        <section className="tarjeta min-w-0 p-4 sm:p-5">
          <div className="sobretitulo">Cuadro resumen · hoja PPTO</div>
          <h2 className="mb-3 text-base font-semibold text-navy-800">Presupuesto por etapa</h2>
          <CuadroResumenEtapas fs={t.filas} onEtapa={irAEtapa} />
        </section>
      )}

      {pfs.length > 0 && (
        <section id="etapa-PFS" className="tarjeta min-w-0 scroll-mt-20 p-4 sm:p-5">
          <div className="sobretitulo">Presupuesto base por centro de costo</div>
          <h2 className="mb-3 text-base font-semibold text-navy-800">Etapa PFS · {fmtUSD(r.presupuesto)}</h2>
          <TablaMensual fs={pfs} pendientes={r.pendientes} onPartida={setViendo} />
        </section>
      )}

      {OTRAS_ETAPAS.map(({ etapa, titulo, marca }) => {
        const lista = deEtapa(t.filas, etapa);
        if (!lista.length) return null;
        const abierta = abiertas.has(etapa);
        return (
          <section key={etapa} id={`etapa-${etapa}`} className="scroll-mt-20 rounded-xl border border-dashed border-linea bg-arena p-4 sm:p-5">
            <button className="flex w-full flex-wrap items-center justify-between gap-2 text-left" aria-expanded={abierta}
              onClick={() => setAbiertas((a) => { const n = new Set(a); if (n.has(etapa)) n.delete(etapa); else n.add(etapa); return n; })}>
              <span className="flex flex-wrap items-center gap-2">
                <span className="font-semibold text-navy-800">{abierta ? '▾' : '▸'} {titulo}</span>
                <span className="rounded bg-navy-100 px-2 py-0.5 text-xs text-navy-800">{marca}</span>
                <span className="text-sm text-gris">{lista.length} partida{lista.length === 1 ? '' : 's'}</span>
              </span>
              <span className="text-sm"><strong className="text-navy-800">{fmtUSD(lista.reduce((s, c) => s + c.presupuesto_usd, 0))}</strong> <span className="text-gris">{abierta ? 'Plegar' : 'Desplegar'}</span></span>
            </button>
            {abierta && <div className="mt-4"><TablaMensual fs={lista} pendientes={[]} onPartida={setViendo} aniosIniciales={[]} grupoInicial /></div>}
          </section>
        );
      })}

      {registrando && (
        <RegistrarMes fs={registrables} mesInicial={mesSugerido} onCerrar={() => setRegistrando(false)}
          onGuardar={async (cambios) => {
            for (const c of cambios) await t.actualizar(c.id, conTotales({ real_mensual: c.real_mensual }) as never);
          }} />
      )}
      {importando && (
        <ImportarCapex existentes={t.filas} onCerrar={() => setImportando(false)}
          onImportar={async (act, nuevas) => {
            for (const a of act) await t.actualizar(a.id, a.datos);
            if (nuevas.length) await t.importar(nuevas, false);
          }} />
      )}
      {viendo && (
        <DetallePartida c={viendo} esEditor={esEditor} onCerrar={() => setViendo(null)}
          onEditar={() => { setEditando(viendo); setViendo(null); }}
          onEliminar={() => { setBorrando(viendo); setViendo(null); }}
          onGuardarMontos={async (m) => {
            const x = await t.actualizar(viendo.id, conTotales(m) as never);
            setViendo(x);
          }} />
      )}
      {editando && (
        <RowForm def={defCostos} fila={editando === 'nueva' ? null : editando} onCerrar={() => setEditando(null)}
          onGuardar={async (datos) => {
            if (editando === 'nueva') await t.crear({ ...defCostos.porDefecto(), ...datos } as never);
            else await t.actualizar(editando.id, datos);
          }} />
      )}
      {borrando && (
        <Confirmar titulo="Eliminar partida" mensaje={`¿Eliminar "${borrando.partida}" con todo su plan y real? No se puede deshacer.`}
          onCancelar={() => setBorrando(null)} onOk={async () => { await t.eliminar(borrando.id); setBorrando(null); }} />
      )}
    </div>
  );
}
