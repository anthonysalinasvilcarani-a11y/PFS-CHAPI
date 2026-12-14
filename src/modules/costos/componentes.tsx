import { Fragment, useState } from 'react';
import { Bar, BarChart, CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { ETAPAS_COSTO, type Costo, type EtapaCosto } from '../../types/models';
import { fmtNum, fmtPct, fmtUSD } from '../../lib/formato';
import {
  ANIOS_MENSUALES, MESES_CORTOS, NOMBRE_ETAPA, anioDe, celdaResumen, columnasResumen, deEtapa, esMensual, etiquetaPeriodo,
  mensualAnio, mesRegistrado, periodosDe, plan, porCentroCosto, real, type PuntoCurvaCostos,
} from '../../lib/costosCapex';
import { COLOR_PLAN, COLOR_REAL } from '../resumen/graficos';

const EJE = { fontSize: 11, fill: '#6f6f6f', fontFamily: 'Poppins' };
const GRID = '#ececec';
const millones = (v: number) => `${fmtNum(v / 1e6, 1)} M`;

export function LeyendaPlanReal({ pendiente }: { pendiente?: boolean }) {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gris">
      <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: COLOR_REAL }} />Real</span>
      <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: COLOR_PLAN }} />Plan (presupuesto base)</span>
      {pendiente && <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-amber-200" />Mes por registrar</span>}
    </div>
  );
}

function TooltipUSD({ active, payload, label }: { active?: boolean; payload?: { name: string; value: number | null; color: string }[]; label?: string }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-linea bg-white px-3 py-2 text-xs text-navy-800 shadow">
      <div className="mb-1 font-semibold">{label}</div>
      {payload.filter((p) => p.value != null).map((p) => (
        <div key={p.name} className="flex items-center gap-2"><span className="h-2 w-2 rounded-sm" style={{ background: p.color }} />{p.name}: <strong>{fmtUSD(p.value)}</strong></div>
      ))}
    </div>
  );
}

/** Curva S de costos: plan acumulado vs real acumulado. */
export function CurvaSCostos({ datos, hoy }: { datos: PuntoCurvaCostos[]; hoy: string }) {
  const actual = datos.find((d) => d.periodo === hoy.slice(0, 7))?.etiqueta;
  return (
    <ResponsiveContainer width="100%" height={280}>
      <LineChart data={datos} margin={{ left: 0, right: 12, top: 12 }}>
        <CartesianGrid vertical={false} stroke={GRID} />
        <XAxis dataKey="etiqueta" tick={EJE} axisLine={{ stroke: GRID }} tickLine={false} interval="preserveStartEnd" minTickGap={18} />
        <YAxis tickFormatter={millones} tick={EJE} axisLine={false} tickLine={false} width={48} />
        <Tooltip content={<TooltipUSD />} />
        {actual && <ReferenceLine x={actual} stroke="#28374B" strokeDasharray="3 3" label={{ value: 'Hoy', position: 'insideTopRight', fontSize: 11, fill: '#28374B' }} />}
        <Line type="monotone" dataKey="plan" name="Plan acumulado" stroke={COLOR_PLAN} strokeWidth={2} strokeDasharray="5 4" dot={false} />
        <Line type="monotone" dataKey="real" name="Real acumulado" stroke={COLOR_REAL} strokeWidth={2.5} dot={false} connectNulls={false} />
      </LineChart>
    </ResponsiveContainer>
  );
}

/** Gasto de cada mes del año: plan vs real. */
export function BarrasMensuales({ fs, anio }: { fs: Costo[]; anio: string }) {
  const datos = mensualAnio(fs, anio);
  return (
    <ResponsiveContainer width="100%" height={230}>
      <BarChart data={datos} margin={{ left: 0, right: 4, top: 8 }} barGap={1} barCategoryGap="22%">
        <CartesianGrid vertical={false} stroke={GRID} />
        <XAxis dataKey="mes" tick={EJE} axisLine={{ stroke: GRID }} tickLine={false} interval={0} />
        <YAxis tickFormatter={(v) => `${fmtNum(v / 1e3)} k`} tick={EJE} axisLine={false} tickLine={false} width={44} />
        <Tooltip content={<TooltipUSD />} cursor={{ fill: '#f9f0ec' }} />
        <Bar dataKey="plan" name="Plan" fill={COLOR_PLAN} radius={[3, 3, 0, 0]} maxBarSize={16} />
        <Bar dataKey="real" name="Real" fill={COLOR_REAL} radius={[3, 3, 0, 0]} maxBarSize={16} />
      </BarChart>
    </ResponsiveContainer>
  );
}

const monto = (v: number) => (Math.abs(v) < 0.5 ? '–' : fmtNum(v));

/**
 * Tabla por centro de costo con columnas por mes, como el Excel. Los años 2026–2027 se despliegan en meses;
 * desde 2028 son anuales. Celda de mes: real (cobre) si está registrado, plan (gris) si no.
 */
export function TablaMensual({ fs, pendientes, onPartida, aniosIniciales = ['2026'], grupoInicial = false }: {
  fs: Costo[];
  pendientes: string[];
  onPartida: (c: Costo) => void;
  aniosIniciales?: string[];
  grupoInicial?: boolean;
}) {
  const ps = periodosDe(fs);
  const anios = [...new Set(ps.map(anioDe))];
  const [abiertos, setAbiertos] = useState<Set<string>>(new Set(aniosIniciales));
  const grupos = porCentroCosto(fs);
  const [gruposAbiertos, setGruposAbiertos] = useState<Set<string>>(new Set(grupoInicial ? grupos.map((g) => g.clave) : []));
  const toggle = (s: Set<string>, k: string) => { const n = new Set(s); if (n.has(k)) n.delete(k); else n.add(k); return n; };

  // Columnas: por cada año, sus meses si está abierto (+ total), o una sola columna con el año.
  type Col = { clave: string; tipo: 'mes' | 'anio'; periodo?: string; anio: string };
  const cols: Col[] = anios.flatMap((a) => {
    const meses = ps.filter((p) => esMensual(p) && anioDe(p) === a);
    if (meses.length && abiertos.has(a)) return [...meses.map((p) => ({ clave: p, tipo: 'mes' as const, periodo: p, anio: a })), { clave: `${a}-t`, tipo: 'anio' as const, anio: a }];
    return [{ clave: a, tipo: 'anio' as const, anio: a }];
  });
  const registrado = new Set(ps.filter((p) => mesRegistrado(fs, p)));
  const pend = new Set(pendientes);

  const valorCelda = (lista: Costo[], col: Col) => {
    if (col.tipo === 'mes') {
      const p = col.periodo!;
      const esReal = registrado.has(p);
      const v = lista.reduce((s, c) => s + (esReal ? real(c, p) ?? 0 : plan(c, p)), 0);
      return { v, cls: esReal ? 'text-cobre-700' : 'text-gris', fondo: pend.has(p) ? 'bg-amber-100' : '' };
    }
    // Total del año: real de los meses registrados + plan de los demás periodos del año.
    const v = lista.reduce((s, c) => s + ps.filter((p) => anioDe(p) === col.anio).reduce((a, p) => a + (registrado.has(p) ? real(c, p) ?? 0 : plan(c, p)), 0), 0);
    return { v, cls: 'font-medium text-navy-800', fondo: 'bg-arena/70' };
  };

  const fila = (lista: Costo[], etiqueta: React.ReactNode, tipo: 'grupo' | 'partida' | 'total', onClick?: () => void, key?: string) => {
    const pres = lista.reduce((s, c) => s + c.presupuesto_usd, 0);
    const ej = lista.reduce((s, c) => s + c.ejecutado_usd, 0);
    const p = pres ? (ej / pres) * 100 : 0;
    const fondo = tipo === 'total' ? 'bg-navy-50 font-semibold' : tipo === 'grupo' ? 'bg-arena' : 'bg-white';
    return (
      <tr key={key} className={`border-b border-linea/60 ${fondo} ${onClick ? 'cursor-pointer hover:bg-cobre-50' : ''}`} onClick={onClick}>
        <th scope="row" className={`sticky left-0 z-10 max-w-[18rem] truncate py-2 pr-3 text-left font-normal ${fondo} ${tipo === 'partida' ? 'pl-7' : 'pl-2'}`}>{etiqueta}</th>
        <td className="px-2 py-2 text-right tabular-nums">{monto(pres)}</td>
        <td className="px-2 py-2 text-right tabular-nums">{monto(ej)}</td>
        <td className={`px-2 py-2 text-right tabular-nums ${ej > pres ? 'font-semibold text-red-700' : ''}`}>{fmtPct(p)}</td>
        <td className="border-r-2 border-linea px-2 py-2 text-right tabular-nums">{monto(pres - ej)}</td>
        {cols.map((c) => {
          const x = valorCelda(lista, c);
          return <td key={c.clave} className={`px-2 py-2 text-right tabular-nums ${x.cls} ${x.fondo}`}>{monto(x.v)}</td>;
        })}
      </tr>
    );
  };

  const todosAbiertos = ANIOS_MENSUALES.every((a) => abiertos.has(a));
  return (
    <div>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <LeyendaPlanReal pendiente={pendientes.length > 0} />
        <div className="flex gap-2">
          <button className="btn-sec !py-1 text-xs" onClick={() => setAbiertos(new Set(todosAbiertos ? [] : ANIOS_MENSUALES))}>{todosAbiertos ? 'Plegar meses' : 'Ver todos los meses'}</button>
          <button className="btn-sec !py-1 text-xs" onClick={() => setGruposAbiertos(new Set(gruposAbiertos.size ? [] : grupos.map((g) => g.clave)))}>{gruposAbiertos.size ? 'Plegar partidas' : 'Ver todas las partidas'}</button>
        </div>
      </div>
      <div className="overflow-x-auto rounded-lg border border-linea">
        <table className="w-full whitespace-nowrap text-xs">
          <thead>
            <tr className="border-b border-linea bg-arena font-mono text-[10px] uppercase tracking-wider text-gris">
              <th rowSpan={2} scope="col" className="sticky left-0 z-20 bg-arena py-2 pl-2 pr-3 text-left font-normal">Centro de costo / partida</th>
              <th rowSpan={2} scope="col" className="px-2 text-right font-normal">Presupuesto</th>
              <th rowSpan={2} scope="col" className="px-2 text-right font-normal">Real acum.</th>
              <th rowSpan={2} scope="col" className="px-2 text-right font-normal">% ejec.</th>
              <th rowSpan={2} scope="col" className="border-r-2 border-linea px-2 text-right font-normal">Saldo</th>
              {anios.map((a) => {
                const n = cols.filter((c) => c.anio === a).length;
                const desplegable = ps.some((p) => esMensual(p) && anioDe(p) === a);
                return (
                  <th key={a} colSpan={n} scope="colgroup" className={`border-l border-linea px-2 py-1.5 text-center font-semibold ${abiertos.has(a) && desplegable ? 'bg-cobre-50 text-cobre-700' : 'text-navy-800'}`}>
                    {desplegable
                      ? <button className="w-full whitespace-nowrap" onClick={() => setAbiertos(toggle(abiertos, a))} aria-expanded={abiertos.has(a)}>{abiertos.has(a) ? `▾ ${a} · por mes` : `▸ ${a}`}</button>
                      : a}
                  </th>
                );
              })}
            </tr>
            <tr className="border-b border-linea font-mono text-[10px] uppercase tracking-wider text-gris">
              {cols.map((c) => (
                <th key={c.clave} scope="col" className={`px-2 py-1.5 text-right font-normal ${c.tipo === 'mes' && pend.has(c.periodo!) ? 'bg-amber-100 text-amber-800' : ''}`}>
                  {c.tipo === 'mes' ? MESES_CORTOS[Number(c.periodo!.slice(5, 7)) - 1] : c.clave.endsWith('-t') ? 'Total' : 'Año'}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {grupos.map((g) => (
              <Fragment key={g.clave}>
                {fila(g.partidas,
                  <button className="text-left" onClick={(e) => { e.stopPropagation(); setGruposAbiertos(toggle(gruposAbiertos, g.clave)); }} aria-expanded={gruposAbiertos.has(g.clave)}>
                    {gruposAbiertos.has(g.clave) ? '▾' : '▸'} {g.centro && <strong className="text-navy-800">{g.centro}</strong>}{g.centro && ' · '}{g.nombre} <span className="text-gris">({g.partidas.length})</span>
                  </button>, 'grupo', () => setGruposAbiertos(toggle(gruposAbiertos, g.clave)), g.clave)}
                {gruposAbiertos.has(g.clave) && g.partidas.map((c) => fila([c], <span className="text-tinta" title={c.partida}>{c.partida}</span>, 'partida', () => onPartida(c), c.id))}
              </Fragment>
            ))}
            {fila(fs, 'Total', 'total', undefined, 'total')}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-xs text-gris">
        Montos en US$. ▸ en el año abre sus 12 meses; desde 2028 los montos son anuales, como en el presupuesto base. Toca una partida para ver su detalle.
      </p>
    </div>
  );
}

/**
 * Cuadro resumen por etapa, como las filas 1–7 de la hoja PPTO del Excel. Usa las mismas fórmulas del Excel
 * (ver celdaResumen) y se alimenta de las partidas de la tabla principal: al registrar un mes, cambia aquí también.
 */
export function CuadroResumenEtapas({ fs, onEtapa }: { fs: Costo[]; onEtapa: (e: EtapaCosto) => void }) {
  const { anios, meses } = columnasResumen(fs);
  const [abiertos, setAbiertos] = useState<Set<string>>(new Set());
  const etapas = ETAPAS_COSTO.filter((e) => deEtapa(fs, e).length > 0);
  type Col = { clave: string; tipo: 'total' | 'anio' | 'mes' };
  const cols: Col[] = [{ clave: 'total', tipo: 'total' }, ...anios.flatMap((a) => {
    const ms = meses.filter((m) => anioDe(m) === a);
    return [{ clave: a, tipo: 'anio' as const }, ...(abiertos.has(a) ? ms.map((m) => ({ clave: m, tipo: 'mes' as const })) : [])];
  })];
  const conMeses = new Set(meses.map(anioDe));
  const hayReal = (e: EtapaCosto | 'TOTAL', m: string) => (e === 'TOTAL' ? fs : deEtapa(fs, e)).some((c) => real(c, m) != null);
  let difiere = false;

  const fila = (e: EtapaCosto | 'TOTAL') => {
    const total = e === 'TOTAL';
    const fondo = total ? 'bg-navy-50 font-semibold' : 'bg-white';
    return (
      <tr key={e} className={`border-b border-linea/60 ${fondo} ${total ? '' : 'cursor-pointer hover:bg-cobre-50'}`} onClick={total ? undefined : () => onEtapa(e)}>
        <th scope="row" className={`sticky left-0 z-10 border-r-2 border-linea py-2 pl-2 pr-3 text-left font-semibold text-navy-800 ${fondo}`}>
          {total ? 'Total' : NOMBRE_ETAPA[e]}
        </th>
        {cols.map((c) => {
          const x = celdaResumen(fs, e, c.clave);
          const distinto = x.excel != null && Math.abs(x.excel - x.suma) > 0.5;
          if (distinto) difiere = true;
          const cls = c.tipo === 'mes' ? (hayReal(e, c.clave) ? 'text-cobre-700' : 'text-gris') : c.tipo === 'total' ? 'font-semibold text-navy-800 bg-arena/70' : 'font-medium text-navy-800 bg-arena/70';
          return (
            <td key={c.clave} className={`px-2 py-2 text-right tabular-nums ${cls}`}
              title={distinto ? `Fórmula del Excel. Suma de todas las partidas: ${fmtNum(x.suma, 2)}` : undefined}>
              {x.excel == null ? '' : monto(x.excel)}{distinto && <sup className="ml-0.5 text-[9px] font-bold text-cobre-600">*</sup>}
            </td>
          );
        })}
      </tr>
    );
  };

  const cuerpo = [...etapas.map(fila), fila('TOTAL')];
  return (
    <div>
      <div className="-mx-4 overflow-x-auto sm:mx-0 sm:rounded-lg sm:border sm:border-linea">
        <table className="w-max min-w-full border-collapse text-xs sm:text-sm">
          <thead>
            <tr className="border-b border-linea bg-arena font-mono text-[10px] uppercase tracking-wider text-gris">
              <th scope="col" className="sticky left-0 z-10 border-r-2 border-linea bg-arena px-2 py-2 text-left font-normal">Etapa</th>
              {cols.map((c) => c.tipo === 'mes'
                ? <th key={c.clave} scope="col" className="bg-cobre-50 px-2 py-2 text-right font-normal">{etiquetaPeriodo(c.clave)}</th>
                : (
                  <th key={c.clave} scope="col" className="px-2 py-2 text-right font-semibold text-navy-800">
                    {c.tipo === 'anio' && conMeses.has(c.clave)
                      ? <button className="font-semibold uppercase text-cobre-700 hover:underline" aria-expanded={abiertos.has(c.clave)}
                          onClick={() => setAbiertos((s) => { const n = new Set(s); if (n.has(c.clave)) n.delete(c.clave); else n.add(c.clave); return n; })}>
                          {abiertos.has(c.clave) ? '▾' : '▸'} {c.clave}
                        </button>
                      : c.tipo === 'total' ? 'Total' : c.clave}
                  </th>
                ))}
            </tr>
          </thead>
          <tbody>{cuerpo}</tbody>
        </table>
      </div>
      <p className="mt-2 text-xs text-gris">
        Montos en US$, con las mismas fórmulas de la hoja PPTO del Excel. Se calcula con las partidas de abajo: al registrar el gasto de un mes, cambia aquí también. ▸ abre los meses del año; toca una etapa para ver sus partidas.
        {difiere && <> <sup className="font-bold text-cobre-600">*</sup> La fórmula del Excel no suma todas las partidas de la fila (PFS omite “Otros” en Total y años; el Total por año suma Conceptual en lugar del Estudio de Prefactibilidad). Pasa el cursor sobre la celda para ver la suma completa.</>}
      </p>
    </div>
  );
}
