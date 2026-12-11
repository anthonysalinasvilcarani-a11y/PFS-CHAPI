import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { fmtPct } from '../../lib/formato';
import {
  COLOR_TIPO_PERFORACION, DETALLE_TIPO, TIPOS_PERFORACION, type Avance, type ResumenPerforacion, type TipoPerforacion,
} from '../../lib/perforacionEnVivo';

const EJE = { fontSize: 11, fill: '#6f6f6f', fontFamily: 'Poppins' };
const GRID = '#ececec';

export function MarcaTipo({ tipo }: { tipo: TipoPerforacion }) {
  return <span aria-hidden className="inline-block h-2.5 w-2.5 shrink-0 rounded-sm" style={{ background: COLOR_TIPO_PERFORACION[tipo] }} />;
}

export function LeyendaTipos() {
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-gris">
      {TIPOS_PERFORACION.map((t) => (
        <span key={t} className="flex items-center gap-1.5"><MarcaTipo tipo={t} />{t}{t === 'Hidrogeológicos' && ' (piezómetros)'}</span>
      ))}
    </div>
  );
}

/** % de avance de perforación (metros, máx. 100 %) por zona, una barra por tipo. */
export function GraficoAvanceZonaTipo({ d }: { d: ResumenPerforacion }) {
  const datos = d.zonas.map((z) => ({
    zona: z.zona,
    ...Object.fromEntries(TIPOS_PERFORACION.map((t) => [t, z.porTipo[t] ? Math.round(z.porTipo[t]!.pct * 10) / 10 : null])),
    _z: z,
  }));
  const marcas = [0, 25, 50, 75, 100];
  return (
    <ResponsiveContainer width="100%" height={280}>
      <BarChart data={datos} margin={{ left: -4, right: 8, top: 8 }} barGap={2} barCategoryGap="26%">
        <CartesianGrid vertical={false} stroke={GRID} />
        <XAxis dataKey="zona" tick={EJE} axisLine={{ stroke: GRID }} tickLine={false} interval={0} />
        <YAxis domain={[0, 100]} ticks={marcas} tickFormatter={(v) => `${v}%`} tick={EJE} axisLine={false} tickLine={false} />
        <Tooltip
          cursor={{ fill: '#f9f0ec' }}
          content={({ active, payload, label }) => {
            if (!active || !payload?.length) return null;
            const z = (payload[0].payload as { _z: ResumenPerforacion['zonas'][number] })._z;
            return (
              <div className="rounded-lg border border-linea bg-white px-3 py-2 text-xs text-navy-800 shadow">
                <div className="mb-1 font-semibold">{label}</div>
                {TIPOS_PERFORACION.filter((t) => z.porTipo[t]).map((t) => (
                  <div key={t} className="flex items-center gap-2">
                    <MarcaTipo tipo={t} />{t}: <strong>{fmtPct(z.porTipo[t]!.pct)}</strong>
                    {t === 'Hidrogeológicos' && <span>· inst. <strong>{fmtPct(z.porTipo[t]!.pctInstalacion)}</strong></span>}
                    <span className="text-gris">({cantidades(z.porTipo[t]!)}{z.porTipo[t]!.porNumero ? ` · ${NOTA_POR_NUMERO}` : ''})</span>
                  </div>
                ))}
              </div>
            );
          }}
        />
        {TIPOS_PERFORACION.map((t) => (
          <Bar key={t} dataKey={t} name={t} fill={COLOR_TIPO_PERFORACION[t]} radius={[4, 4, 0, 0]} maxBarSize={26} />
        ))}
      </BarChart>
    </ResponsiveContainer>
  );
}

export const NOTA_POR_NUMERO = '% por n.º de sondajes (temporal)';

/** "2 de 7 terminados · 3 en ejecución" (sin metros: ese detalle está en el dashboard de perforación). */
export function cantidades(a: Avance) {
  return `${a.completadas} de ${a.total} terminados${a.enEjecucion ? ` · ${a.enEjecucion} en ejecución` : ''}`;
}

export function InsigniaCompletado() {
  return <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-emerald-800 ring-1 ring-inset ring-emerald-200">Completado</span>;
}

function BarraPct({ etiqueta, valor, color, fuerte }: { etiqueta?: string; valor: number; color: string; fuerte?: boolean }) {
  return (
    <div>
      <div className={`flex items-baseline justify-between gap-2 tabular-nums ${fuerte ? 'font-semibold text-navy-800' : 'text-tinta'}`}>
        <span className="text-xs text-gris">{etiqueta}</span>
        <span className="flex items-center gap-1.5 font-medium text-navy-800">{valor >= 100 && <InsigniaCompletado />}{fmtPct(valor)}</span>
      </div>
      <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-navy-100">
        <div className="h-full rounded-full" style={{ width: `${Math.min(100, Math.max(0, valor))}%`, background: color }} />
      </div>
    </div>
  );
}

/** Celda compacta: % de perforación (y de instalación para piezómetros) y cantidades. */
export function CeldaAvance({ a, fuerte, tipo }: { a?: Avance; fuerte?: boolean; tipo?: TipoPerforacion }) {
  if (!a) return <span className="text-gray-300">—</span>;
  const color = tipo ? COLOR_TIPO_PERFORACION[tipo] : '#B46B52';
  const hidro = tipo === 'Hidrogeológicos';
  return (
    <div className="min-w-36 space-y-1.5">
      <BarraPct etiqueta={hidro ? 'Perforación' : undefined} valor={a.pct} color={color} fuerte={fuerte} />
      {hidro && <BarraPct etiqueta="Instalación" valor={a.pctInstalacion} color="#28374B" fuerte={fuerte} />}
      <div className="text-[11px] text-gris">{cantidades(a)}</div>
      {a.porNumero && <div className="text-[11px] italic text-cobre-600">{NOTA_POR_NUMERO}</div>}
    </div>
  );
}

/** Cuadro Zona × Tipo (escritorio) / tarjetas por zona (celular). */
export function MatrizZonaTipo({ d }: { d: ResumenPerforacion }) {
  return (
    <>
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-linea font-mono text-[11px] uppercase tracking-wider text-gris">
              <th scope="col" className="py-2 pr-4 text-left font-normal">Zona</th>
              {TIPOS_PERFORACION.map((t) => (
                <th key={t} scope="col" className="px-3 py-2 text-left font-normal">
                  <span className="flex items-center gap-1.5"><MarcaTipo tipo={t} />{t}</span>
                  <span className="block normal-case tracking-normal text-gris/80">{DETALLE_TIPO[t]}</span>
                </th>
              ))}
              <th scope="col" className="py-2 pl-3 text-right font-normal">Máquinas</th>
            </tr>
          </thead>
          <tbody>
            {d.zonas.map((z) => (
              <tr key={z.zona} className="border-b border-linea/60 align-top">
                <th scope="row" className="py-3 pr-4 text-left font-medium text-navy-800">{z.zona}
                  </th>
                {TIPOS_PERFORACION.map((t) => <td key={t} className="px-3 py-3"><CeldaAvance a={z.porTipo[t]} tipo={t} /></td>)}
                <td className="py-3 pl-3 text-right tabular-nums">{z.maquinasPerforando}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-2 text-xs text-gris">% de avance = metros perforados ÷ programados (máx. 100 %). Piezómetros: perforación e instalación (instalados = terminados en el dashboard). El detalle de metros y sondajes está en el dashboard de perforación.</p>
      </div>

      <ul className="space-y-2 md:hidden">
        {d.zonas.map((z) => (
          <li key={z.zona} className="rounded-lg border border-linea p-3">
            <div className="flex items-baseline justify-between gap-2">
              <span className="font-semibold text-navy-800">{z.zona}</span>
              <span className="text-xs text-gris">{z.maquinasPerforando} máq. perforando</span>
            </div>
            <dl className="mt-2 space-y-2 text-xs">
              {TIPOS_PERFORACION.filter((t) => z.porTipo[t]).map((t) => (
                <div key={t}>
                  <dt className="flex items-center gap-1.5 text-gris"><MarcaTipo tipo={t} />{t}</dt>
                  <dd className="mt-0.5"><CeldaAvance a={z.porTipo[t]} tipo={t} /></dd>
                </div>
              ))}
            </dl>
          </li>
        ))}
      </ul>
    </>
  );
}

/** Lista compacta zona · tipo con su % (para la banda del Resumen, fondo oscuro). */
export function ListaZonaTipo({ d }: { d: ResumenPerforacion }) {
  const filas = d.zonas.flatMap((z) => TIPOS_PERFORACION.filter((t) => z.porTipo[t]).map((t) => ({ zona: z.zona, tipo: t, a: z.porTipo[t]! })));
  return (
    <ul className="grid gap-x-5 gap-y-2.5 sm:grid-cols-2">
      {filas.map(({ zona, tipo, a }) => (
        <li key={zona + tipo}>
          <div className="flex items-baseline justify-between gap-2 text-xs">
            <span className="flex min-w-0 items-center gap-1.5 truncate"><MarcaTipo tipo={tipo} /><span className="truncate">{zona} · {tipo === 'Hidrogeológicos' ? 'Hidro' : 'Geomet'}</span></span>
            <span className="shrink-0 tabular-nums">
              {tipo === 'Hidrogeológicos'
                ? <><span className="text-claro/70">Perf.</span> <strong className="text-white">{fmtPct(a.pct)}</strong> <span className="text-claro/70">· Inst.</span> <strong className="text-white">{fmtPct(a.pctInstalacion)}</strong></>
                : <strong className="text-white">{fmtPct(a.pct)}</strong>}
            </span>
          </div>
          <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-white/15">
            <div className="h-full rounded-full" style={{ width: `${Math.min(100, a.pct)}%`, background: COLOR_TIPO_PERFORACION[tipo] }} />
          </div>
          <div className="mt-0.5 text-[11px] text-claro/70">{a.completado && tipo !== 'Hidrogeológicos' ? 'Completado · ' : ''}{cantidades(a)}{a.porNumero ? ` · ${NOTA_POR_NUMERO}` : ''}</div>
        </li>
      ))}
    </ul>
  );
}
