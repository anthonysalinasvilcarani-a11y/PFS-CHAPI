import { useState } from 'react';
import { usePerforacionEnVivo } from '../../hooks/usePerforacionEnVivo';
import { Aviso, Encabezado, KpiCard } from '../../components/ui';
import { IcoAlerta } from '../../components/iconos';
import { exportarTabla } from '../../lib/excel';
import { fmtFecha, fmtNum, fmtPct } from '../../lib/formato';
import {
  DETALLE_TIPO, TIPOS_PERFORACION, URL_DASHBOARD_PERFORACION, tablaPerforacion, type ResumenPerforacion,
} from '../../lib/perforacionEnVivo';
import { GraficoAvanceZonaTipo, LeyendaTipos, MarcaTipo, MatrizZonaTipo } from './componentes';

function hora(iso: string | null) {
  if (!iso) return '';
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleString('es-PE', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
}

function Maquinas({ d }: { d: ResumenPerforacion }) {
  const lista = [...d.maquinas.lista].sort((a, b) => Number(b.perforando) - Number(a.perforando) || a.empresa.localeCompare(b.empresa) || a.maquina.localeCompare(b.maquina));
  const estado = (p: boolean, e: string) => (
    <span className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-xs font-medium ${p ? 'bg-emerald-50 text-emerald-800 ring-1 ring-inset ring-emerald-200' : 'bg-red-50 text-red-800 ring-1 ring-inset ring-red-200'}`}>
      {p ? '● Perforando' : `✖ ${e ? e[0].toUpperCase() + e.slice(1) : 'Sin perforar'}`}
    </span>
  );
  return (
    <>
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full text-sm">
          <thead><tr className="border-b border-linea font-mono text-[11px] uppercase tracking-wider text-gris">
            {['Máquina', 'Contratista', 'Zona', 'Tipo', 'Sondaje actual', 'Estado', 'Metros del día', 'Novedad'].map((h, i) => (
              <th key={h} scope="col" className={`py-2 pr-3 font-normal ${i === 6 ? 'text-right' : 'text-left'}`}>{h}</th>
            ))}
          </tr></thead>
          <tbody>
            {lista.map((m) => (
              <tr key={m.maquina} className="border-b border-linea/60 last:border-0">
                <td className="py-2.5 pr-3 font-medium text-navy-800">{m.maquina}</td>
                <td className="py-2.5 pr-3">{m.empresa}</td>
                <td className="py-2.5 pr-3">{m.zona}</td>
                <td className="py-2.5 pr-3">{m.tipo ? <span className="flex items-center gap-1.5"><MarcaTipo tipo={m.tipo} />{m.tipo}</span> : '—'}</td>
                <td className="py-2.5 pr-3 font-mono text-xs">{m.sondaje || '—'}</td>
                <td className="py-2.5 pr-3">{estado(m.perforando, m.estado)}</td>
                <td className="py-2.5 pr-3 text-right tabular-nums">{fmtNum(m.metrosDia, 1)}<span className="text-gris"> / {fmtNum(m.metaDia)} m</span></td>
                <td className="max-w-56 py-2.5 text-xs text-gris">{m.motivo || '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ul className="space-y-2 md:hidden">
        {lista.map((m) => (
          <li key={m.maquina} className="rounded-lg border border-linea p-3 text-sm">
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-navy-800">{m.maquina} <span className="font-normal text-gris">· {m.empresa}</span></span>
              {estado(m.perforando, m.estado)}
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-tinta">
              <span>{m.zona}</span>
              {m.tipo && <span className="flex items-center gap-1"><MarcaTipo tipo={m.tipo} />{m.tipo}</span>}
              <span className="font-mono">{m.sondaje}</span>
              <span className="tabular-nums">{fmtNum(m.metrosDia, 1)} / {fmtNum(m.metaDia)} m</span>
            </div>
            {m.motivo && <div className="mt-1 text-xs text-gris">{m.motivo}</div>}
          </li>
        ))}
      </ul>
    </>
  );
}

export default function PerforacionesPage() {
  const { datos: d, desdeRespaldo, cargando, error, actualizar } = usePerforacionEnVivo();
  const [errExport, setErrExport] = useState<string | null>(null);

  const exportar = async (formato: 'xlsx' | 'csv') => {
    if (!d) return;
    setErrExport(null);
    try {
      const t = tablaPerforacion(d);
      await exportarTabla('perforacion_pfs_chapi', 'Perforación', t.encabezados, t.datos, formato);
    } catch (e) { setErrExport((e as Error).message); }
  };

  return (
    <div className="space-y-4">
      <Encabezado
        sobretitulo="PFS Chapi 30 KTPA · Campaña de perforación"
        titulo="Perforaciones"
        descripcion={<>
          Avance general por zona y tipo: recursos, geometalúrgicos e hidrogeológicos (piezómetros).
          {d && <> Último reporte {fmtFecha(d.corte)}{hora(d.generado) && ` · actualizado ${hora(d.generado)}`}.</>}
        </>}
        acciones={<>
          <a className="btn-claro" href={URL_DASHBOARD_PERFORACION} target="_blank" rel="noreferrer">Ver detalle de sondajes ↗</a>
          <button className="btn-borde-claro" onClick={actualizar} disabled={cargando}>{cargando ? 'Actualizando…' : '↻ Actualizar'}</button>
          <button className="btn-borde-claro" onClick={() => exportar('xlsx')} disabled={!d}>Excel ↓</button>
          <button className="btn-borde-claro" onClick={() => exportar('csv')} disabled={!d}>CSV ↓</button>
        </>}
      />

      <Aviso tipo="info">
        Datos en vivo del <strong>MPC Surface Drilling Report</strong> (solo lectura). El detalle de cada sondaje se gestiona en ese dashboard.
      </Aviso>
      {desdeRespaldo && <Aviso tipo="error">El dashboard de perforación no responde ahora; se muestran los últimos datos guardados en este navegador ({fmtFecha(d?.corte)}).</Aviso>}
      {error && !d && <Aviso tipo="error">{error} Puedes revisarlo directamente en <a className="font-medium underline" href={URL_DASHBOARD_PERFORACION} target="_blank" rel="noreferrer">el dashboard</a>.</Aviso>}
      {errExport && <Aviso tipo="error">{errExport}</Aviso>}
      {cargando && !d && <p className="py-12 text-center text-sm text-gris">Leyendo el dashboard de perforación…</p>}

      {d && (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
            <KpiCard titulo="Avance de la campaña" valor={fmtPct(d.totales.pctMetros)} pct={d.totales.pctMetros}
              detalle={`${fmtNum(d.totales.metrosEjec)} de ${fmtNum(d.totales.metrosPlan)} m programados`} />
            <KpiCard titulo="Perforaciones" valor={`${d.totales.completadas} / ${d.totales.total}`} pct={d.totales.pctNumero}
              detalle={`${fmtPct(d.totales.pctNumero)} completadas · ${d.totales.enEjecucion} en ejecución · ${d.totales.pendientes} pendientes`} />
            <div className="col-span-2 lg:col-span-1"><KpiCard titulo="Máquinas perforando" valor={`${d.maquinas.perforando} / ${d.maquinas.total}`}
              detalle={`${fmtNum(d.dia.metros, 1)} m el ${fmtFecha(d.corte)} (meta ${fmtNum(d.dia.meta)} m)`} /></div>
          </div>

          <div className="grid gap-3 md:grid-cols-3">
            {TIPOS_PERFORACION.map((t) => {
              const a = d.porTipo[t];
              return (
                <section key={t} className="tarjeta p-4" aria-label={t}>
                  <div className="flex items-center gap-2"><MarcaTipo tipo={t} /><h2 className="font-semibold text-navy-800">{t}</h2></div>
                  <div className="text-xs text-gris">{DETALLE_TIPO[t]}</div>
                  <div className="mt-3 flex items-end justify-between gap-2">
                    <span className="text-3xl font-semibold tabular-nums text-navy-800">{a.completadas}<span className="text-lg text-gris"> / {a.total}</span></span>
                    <span className="text-lg font-semibold tabular-nums text-cobre-600">{fmtPct(a.pctMetros)}</span>
                  </div>
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-navy-100">
                    <div className="h-full rounded-full" style={{ width: `${Math.min(100, a.pctMetros)}%`, background: '#B46B52' }} />
                  </div>
                  <div className="mt-2 flex justify-between text-xs text-gris">
                    <span>{a.enEjecucion} en ejecución · {a.pendientes} pendientes</span>
                    <span>{a.maquinasPerforando} máq.</span>
                  </div>
                  <div className="mt-1 text-xs text-gris">{fmtNum(a.metrosEjec)} de {fmtNum(a.metrosPlan)} m</div>
                </section>
              );
            })}
          </div>

          {d.alertas.length > 0 && (
            <ul className="space-y-2">
              {d.alertas.map((a) => (
                <li key={a.titulo} className="flex gap-3 rounded-md border border-amber-200 bg-amber-50/60 p-3 text-sm">
                  <span className="mt-0.5 text-amber-600"><IcoAlerta /></span>
                  <span><span className="text-navy-800">{a.titulo}</span>{a.detalle && <span className="block text-xs text-gris">{a.detalle}</span>}</span>
                </li>
              ))}
            </ul>
          )}

          <section className="tarjeta min-w-0 p-4 sm:p-5">
            <div className="sobretitulo">Control general</div>
            <h2 className="mb-4 text-base font-semibold text-navy-800">Avance por zona y tipo de perforación</h2>
            <MatrizZonaTipo d={d} />
          </section>

          <section className="tarjeta min-w-0 p-4 sm:p-5">
            <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
              <div>
                <div className="sobretitulo">% de avance en metros</div>
                <h2 className="text-base font-semibold text-navy-800">Zona por tipo</h2>
              </div>
              <LeyendaTipos />
            </div>
            <GraficoAvanceZonaTipo d={d} />
          </section>

          <section className="tarjeta min-w-0 p-4 sm:p-5">
            <div className="sobretitulo">Equipos · {fmtFecha(d.corte)}</div>
            <h2 className="mb-4 text-base font-semibold text-navy-800">Máquinas de perforación</h2>
            <Maquinas d={d} />
          </section>
        </>
      )}
    </div>
  );
}
