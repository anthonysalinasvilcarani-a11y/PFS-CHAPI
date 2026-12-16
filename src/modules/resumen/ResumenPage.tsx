import { useMemo, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useTabla } from '../../hooks/useTabla';
import { useConfig } from '../../hooks/useConfig';
import { Aviso, Barra, Encabezado } from '../../components/ui';
import { IcoAlerta, IcoFlecha } from '../../components/iconos';
import {
  avancePlanificadoPonderado, avancePonderado, avancePorEspecialidad, curvaS, entregableVencido,
  ms, registroAbierto, registroVencido, resumenRegistros, totalesCostos,
} from '../../lib/calculos';
import { fmtFecha, fmtNum, fmtPct, fmtUSDCompacto, hoyISO } from '../../lib/formato';
import { actividadAtrasada, proximosHitos } from '../cronograma/escala';
import { TABLA_FALTANTE } from '../../data/repo';
import { GraficoCurvaS, GraficoEspecialidad, COLOR_PLAN, COLOR_REAL } from './graficos';
import { usePerforacionEnVivo } from '../../hooks/usePerforacionEnVivo';
import { TIPOS_PERFORACION } from '../../lib/perforacionEnVivo';
import { GraficoAvanceZonaTipo, LeyendaTipos, ListaZonaTipo, MarcaTipo } from '../perforaciones/componentes';

function Panel({ titulo, sobretitulo, children, enlace, className = '' }: {
  titulo: string; sobretitulo?: string; children: ReactNode; enlace?: string; className?: string;
}) {
  return (
    <section className={`tarjeta min-w-0 p-4 sm:p-5 ${className}`}>
      <div className="mb-4 flex items-start justify-between gap-2">
        <div>
          {sobretitulo && <div className="sobretitulo">{sobretitulo}</div>}
          <h2 className="text-base font-semibold text-navy-800">{titulo}</h2>
        </div>
        {enlace && <Link to={enlace} className="flex shrink-0 items-center gap-1 text-xs font-medium text-cobre-600 hover:underline">Ver detalle <IcoFlecha /></Link>}
      </div>
      {children}
    </section>
  );
}

function DatoBanda({ titulo, valor, detalle, pct, alerta, a }: { titulo: string; valor: ReactNode; detalle: ReactNode; pct?: number; alerta?: boolean; a: string }) {
  return (
    <Link to={a} className="group block h-full rounded-lg border border-white/10 bg-white/[0.06] p-4 transition-colors hover:bg-white/[0.12]">
      <div className="sobretitulo !text-claro/70">{titulo}</div>
      <div className={`mt-1 text-2xl font-semibold tabular-nums ${alerta ? 'text-[#ffb4a1]' : 'text-white'}`}>{valor}</div>
      {pct != null && <div className="mt-2"><Barra pct={pct} color="bg-cobre-400" /></div>}
      <div className="mt-1.5 text-xs text-claro/80">{detalle}</div>
    </Link>
  );
}

function Leyenda() {
  return (
    <div className="flex gap-4 text-xs text-gris">
      <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: COLOR_REAL }} />Real</span>
      <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: COLOR_PLAN }} />Planificado</span>
    </div>
  );
}

export default function ResumenPage() {
  const ent = useTabla('entregables');
  const perf = usePerforacionEnVivo();
  const p = perf.datos;
  const cos = useTabla('costos');
  const rie = useTabla('riesgos');
  const cro = useTabla('cronograma');
  const { cfg } = useConfig();
  const hoy = hoyISO();

  const d = useMemo(() => {
    // El avance de la PFS considera solo sus entregables (el Estudio Conceptual ya está cerrado).
    const e = ent.filas.filter((x) => (x.etapa ?? 'PFS') === 'PFS');
    const t = ms(hoy)!;
    const ini = ms(cfg.fecha_inicio_pfs)!, fin = ms(cfg.fecha_fin_pfs)!;
    return {
      avance: avancePonderado(e),
      plan: avancePlanificadoPonderado(e, t),
      tiempo: fin > ini ? Math.max(0, Math.min(100, ((t - ini) / (fin - ini)) * 100)) : 0,
      porEsp: avancePorEspecialidad(e).filter((x) => x.n > 0),
      curva: curvaS(e, cfg, hoy),
      entVencidos: e.filter((x) => entregableVencido(x, hoy)),
      // Solo la etapa PFS: FS es posterior y no entra en el control actual.
      costos: totalesCostos(cos.filas.filter((c) => (c.etapa ?? 'PFS') === 'PFS')),
      sobrecosto: cos.filas.filter((c) => (c.etapa ?? 'PFS') === 'PFS' && c.ejecutado_usd > c.presupuesto_usd),
      reg: resumenRegistros(rie.filas, hoy),
      altos: rie.filas.filter((r) => r.tipo === 'Riesgo' && r.nivel === 'Alto' && registroAbierto(r)),
      regVencidos: rie.filas.filter((r) => registroVencido(r, hoy)),
      hitos: proximosHitos(cro.filas, hoy, 5),
      croAtrasadas: cro.filas.filter((a) => actividadAtrasada(a, hoy)),
      hayEjemplo: [e, cos.filas, rie.filas].some((x) => x.some((f) => f.es_ejemplo)),
      vacio: [e, cos.filas, rie.filas].every((x) => !x.length),
    };
  }, [ent.filas, cos.filas, rie.filas, cro.filas, cfg, hoy]);

  const cargando = ent.cargando || cos.cargando || rie.cargando;
  // Si falta la tabla del cronograma en Supabase, el aviso se muestra solo en la página Cronograma.
  const errores = [ent.error, cos.error, rie.error, cro.error].filter((e) => e && !e.includes(TABLA_FALTANTE)) as string[];
  const desvio = d.avance - d.plan;

  const alertas: { texto: ReactNode; detalle: string; a: string; grave: boolean }[] = [
    ...(d.altos.length ? [{ texto: <><strong>{d.altos.length}</strong> riesgo(s) alto(s) abierto(s)</>, detalle: d.altos.slice(0, 2).map((r) => r.descripcion).join(' · '), a: '/riesgos', grave: true }] : []),
    ...(d.entVencidos.length ? [{ texto: <><strong>{d.entVencidos.length}</strong> entregable(s) vencido(s)</>, detalle: d.entVencidos.slice(0, 2).map((x) => x.codigo).join(' · '), a: '/entregables', grave: true }] : []),
    ...(d.croAtrasadas.length ? [{ texto: <><strong>{d.croAtrasadas.length}</strong> actividad(es) del cronograma atrasada(s)</>, detalle: d.croAtrasadas.slice(0, 2).map((a) => `${a.area}: ${a.actividad}`).join(' · '), a: '/cronograma', grave: true }] : []),
    ...(d.regVencidos.length ? [{ texto: <><strong>{d.regVencidos.length}</strong> riesgo(s)/RFI(s)/acuerdo(s) vencido(s)</>, detalle: 'Fecha límite pasada y no cerrados', a: '/riesgos', grave: true }] : []),
    ...(d.sobrecosto.length ? [{ texto: <><strong>{d.sobrecosto.length}</strong> partida(s) sobre presupuesto</>, detalle: d.sobrecosto.slice(0, 2).map((c) => c.partida).join(' · '), a: '/costos', grave: true }] : []),
    ...(p?.alertas ?? []).map((a) => ({ texto: <>Perforación · {a.titulo}</>, detalle: a.detalle, a: '/perforaciones', grave: false })),
  ];

  return (
    <div className="space-y-4">
      <Encabezado
        sobretitulo="Estudio de Prefactibilidad · Quilla Resources"
        titulo="Proyecto Chapi 30 KTPA"
        descripcion={<>Periodo PFS {fmtFecha(cfg.fecha_inicio_pfs)} – {fmtFecha(cfg.fecha_fin_pfs)} · Corte al {fmtFecha(hoy)}</>}
      >
        <div className="grid gap-4 lg:grid-cols-[1.1fr_2fr]">
          <div className="rounded-lg bg-white p-5 text-tinta">
            <div className="sobretitulo">Avance ponderado de la PFS</div>
            <div className="mt-1 flex items-end gap-3">
              <span className="text-5xl font-bold tabular-nums text-navy-800">{fmtNum(d.avance, 1)}<span className="text-2xl">%</span></span>
              <span className={`mb-2 rounded px-2 py-0.5 text-sm font-semibold ${desvio < 0 ? 'bg-red-50 text-red-700' : 'bg-emerald-50 text-emerald-700'}`}>
                {desvio >= 0 ? '+' : ''}{fmtNum(desvio, 1)} pp
              </span>
            </div>
            <div className="mt-4 space-y-2.5 text-xs">
              <div><div className="mb-1 flex justify-between"><span>Real</span><span className="tabular-nums">{fmtPct(d.avance)}</span></div><Barra pct={d.avance} alto="h-2" color="bg-cobre-500" /></div>
              <div><div className="mb-1 flex justify-between"><span>Planificado a hoy</span><span className="tabular-nums">{fmtPct(d.plan)}</span></div><Barra pct={d.plan} alto="h-2" color="bg-[#3A6EA5]" /></div>
              <div><div className="mb-1 flex justify-between text-gris"><span>Tiempo transcurrido</span><span className="tabular-nums">{fmtPct(d.tiempo)}</span></div><Barra pct={d.tiempo} alto="h-2" color="bg-gray-400" /></div>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <div className="col-span-2 sm:col-span-1"><DatoBanda a="/costos" titulo="Costo ejecutado" valor={fmtUSDCompacto(d.costos.ejecutado)} pct={d.costos.pctEjecutado}
              detalle={`de ${fmtUSDCompacto(d.costos.presupuesto)} · comprometido ${fmtPct(d.costos.pctComprometido)}`} /></div>
            <DatoBanda a="/riesgos" titulo="Riesgos abiertos" valor={d.reg.riesgosAbiertos} alerta={d.reg.riesgosPorNivel.Alto > 0}
              detalle={`${d.reg.riesgosPorNivel.Alto} altos · ${d.reg.riesgosPorNivel.Medio} medios · ${d.reg.riesgosPorNivel.Bajo} bajos`} />
            <DatoBanda a="/riesgos" titulo="RFIs abiertos" valor={d.reg.rfisAbiertos} alerta={d.reg.vencidos > 0}
              detalle={`${d.reg.acuerdosAbiertos} acuerdos pendientes · ${d.reg.vencidos} vencidos`} />
            <Link to="/perforaciones" className="col-span-2 rounded-lg border border-white/10 bg-white/[0.06] p-4 text-claro transition-colors hover:bg-white/[0.12] sm:col-span-3">
              <div className="mb-2.5 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                <span className="sobretitulo !text-claro/70">Perforación · avance por zona y tipo</span>
                {p && <span className="text-xs text-claro/80">Máquinas perforando <strong className="text-white">{p.maquinas.perforando}/{p.maquinas.total}</strong></span>}
              </div>
              {p ? <ListaZonaTipo d={p} /> : <div className="text-xs text-claro/80">{perf.cargando ? 'Leyendo el dashboard de perforación…' : 'Dashboard de perforación no disponible'}</div>}
            </Link>
          </div>
        </div>
      </Encabezado>

      {d.hayEjemplo && (
        <Aviso tipo="ejemplo">
          Este tablero incluye <strong>datos de ejemplo</strong> que no son reales. Puedes borrarlos en <Link to="/ajustes" className="font-medium underline">Ajustes</Link>.
        </Aviso>
      )}
      {d.vacio && !cargando && (
        <Aviso tipo="info">
          Aún no hay datos. El editor puede cargarlos en cada módulo con <strong>＋ Nuevo</strong> o <strong>Importar</strong> (Excel/CSV),
          o cargar datos de ejemplo desde <Link to="/ajustes" className="font-medium underline">Ajustes</Link>.
        </Aviso>
      )}
      {errores.map((e) => <Aviso key={e} tipo="error">{e}</Aviso>)}

      <div className="grid gap-4 xl:grid-cols-3">
        <Panel className="xl:col-span-2" sobretitulo="Entregables ponderados" titulo="Curva S – planificado vs real" enlace="/entregables">
          <div className="mb-2"><Leyenda /></div>
          {d.curva.length ? <GraficoCurvaS datos={d.curva} hoy={hoy} /> : <p className="text-sm text-gris">Configura las fechas de la PFS en Ajustes.</p>}
          <p className="mt-3 text-xs leading-relaxed text-gris">
            Planificado: cada entregable avanza linealmente entre su inicio y su fin planificado, ponderado por su peso.
            Real: % de avance actual; para fechas pasadas se supone avance lineal hasta hoy o hasta su fin real.
          </p>
        </Panel>
<div className="min-w-0 space-y-4">
                <Panel sobretitulo="Seguimiento" titulo="Requiere atención">
          {alertas.length ? (
            <ul className="space-y-2">
              {alertas.map((al, i) => (
                <li key={i}>
                  <Link to={al.a} className={`flex gap-3 rounded-md border p-3 transition-colors hover:bg-arena ${al.grave ? 'border-red-200' : 'border-linea'}`}>
                    <span className={`mt-0.5 ${al.grave ? 'text-red-600' : 'text-amber-600'}`}><IcoAlerta /></span>
                    <span className="min-w-0 text-sm">
                      <span className="block text-navy-800">{al.texto}</span>
                      {al.detalle && <span className="mt-0.5 block truncate text-xs text-gris">{al.detalle}</span>}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : <p className="rounded-md bg-emerald-50 p-3 text-sm text-emerald-800">✓ Sin alertas por ahora.</p>}
        </Panel>
        <Panel sobretitulo="Cronograma" titulo="Próximos hitos" enlace="/cronograma">
          {d.hitos.length ? (
            <ul className="divide-y divide-linea/70 text-sm">
              {d.hitos.map((h) => (
                <li key={h.id} className="flex items-center justify-between gap-3 py-2">
                  <span className="min-w-0"><span className="text-amber-500">★</span> <span className="text-navy-800">{h.actividad}</span>
                    <span className="block truncate text-xs text-gris">{h.area}{h.responsable ? ` · ${h.responsable}` : ''}</span></span>
                  <span className="shrink-0 font-mono text-xs text-cobre-600">{fmtFecha(h.fecha_fin)}</span>
                </li>
              ))}
            </ul>
          ) : <p className="text-sm text-gris">{cro.error ? 'El cronograma aún no está disponible.' : 'No hay hitos pendientes.'}</p>}
        </Panel>
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <Panel sobretitulo="Entregables" titulo="Avance por especialidad" enlace="/entregables">
          <div className="mb-2"><Leyenda /></div>
          <GraficoEspecialidad datos={d.porEsp} />
          <table className="mt-4 w-full text-sm">
            <thead><tr className="border-b border-linea font-mono text-[11px] uppercase tracking-wider text-gris">
              <th className="py-2 text-left font-normal">Especialidad</th><th className="py-2 text-right font-normal">Entreg.</th>
              <th className="py-2 text-right font-normal">Peso</th><th className="py-2 text-right font-normal">Plan</th><th className="py-2 text-right font-normal">Real</th>
            </tr></thead>
            <tbody>
              {d.porEsp.map((x) => (
                <tr key={x.especialidad} className="border-b border-linea/60 last:border-0">
                  <td className="py-2 text-navy-800">{x.especialidad}</td>
                  <td className="py-2 text-right tabular-nums">{x.n}</td>
                  <td className="py-2 text-right tabular-nums">{fmtNum(x.peso, 1)}</td>
                  <td className="py-2 text-right tabular-nums text-gris">{fmtPct(x.planificado)}</td>
                  <td className={`py-2 text-right font-medium tabular-nums ${x.avance < x.planificado - 5 ? 'text-red-700' : 'text-navy-800'}`}>{fmtPct(x.avance)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>
        <Panel sobretitulo="Perforaciones · en vivo" titulo="Avance por zona y tipo" enlace="/perforaciones">
          {p ? (
            <>
              <div className="mb-2"><LeyendaTipos /></div>
              <GraficoAvanceZonaTipo d={p} />
              <table className="mt-4 w-full text-sm">
                <thead><tr className="border-b border-linea font-mono text-[11px] uppercase tracking-wider text-gris">
                  <th className="py-2 text-left font-normal">Zona</th>
                  {TIPOS_PERFORACION.map((t) => (
                    <th key={t} className="py-2 text-right font-normal"><span className="inline-flex items-center gap-1"><MarcaTipo tipo={t} /><span>{t === 'Hidrogeológicos' ? 'Hidro' : 'Geomet'}</span></span></th>
                  ))}
                </tr></thead>
                <tbody>
                  {p.zonas.map((z) => (
                    <tr key={z.zona} className="border-b border-linea/60 last:border-0">
                      <td className="py-2 text-navy-800">{z.zona}</td>
                      {TIPOS_PERFORACION.map((t) => (
                        <td key={t} className="py-2 text-right tabular-nums">
                          {z.porTipo[t] ? <>
                            <span className="font-medium text-navy-800">{fmtPct(z.porTipo[t]!.pct)}</span>
                            {t === 'Hidrogeológicos' && <span className="block text-xs text-navy-800">inst. {fmtPct(z.porTipo[t]!.pctInstalacion)}</span>}
                            <span className="block text-xs font-normal text-gris">{z.porTipo[t]!.completadas}/{z.porTipo[t]!.total} term.{z.porTipo[t]!.enEjecucion ? ` · ${z.porTipo[t]!.enEjecucion} en ejec.` : ''}</span>
                          </> : <span className="text-gray-300">—</span>}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="mt-2 text-xs text-gris">% de avance = metros perforados ÷ programados (máx. 100 %); piezómetros con perforación e instalación. Solo geometalúrgicas e hidrogeológicas. Fuente: MPC Surface Drilling Report{p.corte ? `, reporte del ${fmtFecha(p.corte)}` : ''}{perf.desdeRespaldo ? ' (últimos datos guardados)' : ''}.</p>
            </>
          ) : <p className="text-sm text-gris">{perf.cargando ? 'Leyendo el dashboard de perforación…' : perf.error}</p>}
        </Panel>
      </div>
    </div>
  );
}
