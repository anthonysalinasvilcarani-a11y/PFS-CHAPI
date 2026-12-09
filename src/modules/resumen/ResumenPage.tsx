import { useMemo, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useTabla } from '../../hooks/useTabla';
import { useConfig } from '../../hooks/useConfig';
import { Aviso, Barra, KpiCard } from '../../components/ui';
import {
  avancePlanificadoPonderado, avancePonderado, avancePorEspecialidad, curvaS, entregableVencido, metrosPorZona,
  ms, resumenRegistros, totalesCostos, totalesPerforacion,
} from '../../lib/calculos';
import { fmtFecha, fmtNum, fmtPct, fmtUSDCompacto, hoyISO } from '../../lib/formato';
import { PROYECTO } from '../../config/catalogos';
import { GraficoCurvaS, GraficoEspecialidad, GraficoMetrosZona } from './graficos';

function Panel({ titulo, children, accion }: { titulo: string; children: ReactNode; accion?: ReactNode }) {
  return (
    <section className="tarjeta p-4">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-slate-800">{titulo}</h2>
        {accion}
      </div>
      {children}
    </section>
  );
}

export default function ResumenPage() {
  const ent = useTabla('entregables');
  const per = useTabla('perforaciones');
  const cos = useTabla('costos');
  const rie = useTabla('riesgos');
  const { cfg } = useConfig();
  const hoy = hoyISO();

  const d = useMemo(() => {
    const e = ent.filas;
    return {
      avance: avancePonderado(e),
      plan: avancePlanificadoPonderado(e, ms(hoy)!),
      porEsp: avancePorEspecialidad(e).filter((x) => x.n > 0),
      curva: curvaS(e, cfg, hoy),
      vencidos: e.filter((x) => entregableVencido(x, hoy)).length,
      perf: totalesPerforacion(per.filas),
      zonas: metrosPorZona(per.filas),
      costos: totalesCostos(cos.filas),
      reg: resumenRegistros(rie.filas, hoy),
      hayEjemplo: [e, per.filas, cos.filas, rie.filas].some((t) => t.some((f) => f.es_ejemplo)),
    };
  }, [ent.filas, per.filas, cos.filas, rie.filas, cfg, hoy]);

  const cargando = ent.cargando || per.cargando || cos.cargando || rie.cargando;
  const errores = [ent.error, per.error, cos.error, rie.error].filter(Boolean);
  const desvio = d.avance - d.plan;
  const verMas = (a: string) => <Link to={a} className="text-xs font-medium text-marca-600 hover:underline">Ver detalle →</Link>;

  return (
    <div className="space-y-4">
      <header>
        <h1 className="text-xl font-semibold text-slate-900 sm:text-2xl">Resumen de la PFS</h1>
        <p className="text-sm text-slate-500">
          {PROYECTO.nombre} · {PROYECTO.empresa} · Periodo {fmtFecha(cfg.fecha_inicio_pfs)} – {fmtFecha(cfg.fecha_fin_pfs)} · Corte {fmtFecha(hoy)}
        </p>
      </header>

      {d.hayEjemplo && (
        <Aviso tipo="ejemplo">
          <strong>Atención:</strong> este tablero incluye <strong>datos de ejemplo</strong> (marcados “EJEMPLO”) que no son reales.
          Puedes borrarlos desde <Link to="/ajustes" className="underline">Ajustes</Link>.
        </Aviso>
      )}
      {errores.map((e) => <Aviso key={e} tipo="error">{e}</Aviso>)}
      {cargando && <p className="text-sm text-slate-500">Cargando…</p>}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <KpiCard titulo="Avance ponderado PFS" valor={fmtPct(d.avance)} pct={d.avance}
          detalle={<>Plan a hoy {fmtPct(d.plan)} · <span className={desvio < 0 ? 'font-semibold text-red-600' : 'font-semibold text-emerald-700'}>{desvio >= 0 ? '+' : ''}{fmtNum(desvio, 1)} pp</span></>} />
        <KpiCard titulo="Metros perforados" valor={`${fmtNum(d.perf.ejec)} m`} pct={d.perf.pctMetros}
          detalle={`de ${fmtNum(d.perf.plan)} m planificados (${fmtPct(d.perf.pctMetros)})`} />
        <KpiCard titulo="Costo ejecutado" valor={fmtUSDCompacto(d.costos.ejecutado)} pct={d.costos.pctEjecutado}
          detalle={`de ${fmtUSDCompacto(d.costos.presupuesto)} (${fmtPct(d.costos.pctEjecutado)}) · comprometido ${fmtPct(d.costos.pctComprometido)}`} />
        <KpiCard titulo="Riesgos abiertos" valor={d.reg.riesgosAbiertos} alerta={d.reg.riesgosPorNivel.Alto > 0}
          detalle={`${d.reg.riesgosPorNivel.Alto} alto · ${d.reg.riesgosPorNivel.Medio} medio · ${d.reg.riesgosPorNivel.Bajo} bajo`} />
        <KpiCard titulo="RFIs abiertos" valor={d.reg.rfisAbiertos} alerta={d.reg.vencidos > 0}
          detalle={`${d.reg.vencidos} registro(s) vencido(s) · ${d.vencidos} entregable(s) vencido(s)`} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel titulo="Curva S – avance ponderado planificado vs real" accion={verMas('/entregables')}>
          {d.curva.length ? <GraficoCurvaS datos={d.curva} hoy={hoy} /> : <p className="text-sm text-slate-500">Configura las fechas de la PFS en Ajustes.</p>}
          <p className="mt-2 text-xs text-slate-500">
            Planificado: cada entregable avanza linealmente entre su inicio y su fin planificado, ponderado por su peso.
            Real: se usa el % de avance actual; para fechas pasadas se supone avance lineal hasta hoy o hasta el fin real.
          </p>
        </Panel>
        <Panel titulo="Metros por zona – planificados vs ejecutados" accion={verMas('/perforaciones')}>
          <GraficoMetrosZona datos={d.zonas} />
        </Panel>
      </div>

      <Panel titulo="Avance por especialidad" accion={verMas('/entregables')}>
        <div className="grid gap-4 lg:grid-cols-[3fr_2fr]">
          <GraficoEspecialidad datos={d.porEsp} />
          <table className="w-full self-start text-sm">
            <thead className="text-left text-xs uppercase text-slate-500">
              <tr><th className="py-1.5">Especialidad</th><th className="py-1.5 text-right">N.º</th><th className="py-1.5 text-right">Peso</th><th className="py-1.5 pl-3">Real</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {d.porEsp.map((x) => (
                <tr key={x.especialidad}>
                  <td className="py-1.5 text-slate-800">{x.especialidad}</td>
                  <td className="py-1.5 text-right tabular-nums">{x.n}</td>
                  <td className="py-1.5 text-right tabular-nums">{fmtNum(x.peso, 1)}</td>
                  <td className="py-1.5 pl-3">
                    <div className="flex items-center gap-2"><Barra pct={x.avance} color="bg-[#257de0]" /><span className="w-14 shrink-0 whitespace-nowrap text-right text-xs tabular-nums">{fmtPct(x.avance)}</span></div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  );
}
