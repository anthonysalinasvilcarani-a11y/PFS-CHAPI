import { useMemo, useState } from 'react';
import type { Costo, MontosPeriodo, Nueva } from '../../types/models';
import { Aviso, BadgeEjemplo, Modal } from '../../components/ui';
import { fmtNum, fmtPct, fmtUSD } from '../../lib/formato';
import { leerArchivo } from '../../lib/excel';
import {
  claveCosto, esMensual, etiquetaPeriodo, leerTablaCapex, mesRegistrado, periodosDe, plan, porCentroCosto, real,
} from '../../lib/costosCapex';

const aNumero = (t: string): number | null => {
  const s = t.trim().replace(/,/g, '');
  if (s === '') return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : NaN;
};

/** Registra el gasto real de un mes para las partidas en curso (PFS, PEA y Conceptual). */
export function RegistrarMes({ fs, mesInicial, onGuardar, onCerrar }: {
  fs: Costo[];
  mesInicial: string;
  onGuardar: (cambios: { id: string; real_mensual: MontosPeriodo }[]) => Promise<void>;
  onCerrar: () => void;
}) {
  const meses = periodosDe(fs).filter(esMensual);
  const [mes, setMes] = useState(mesInicial);
  const valoresDe = (m: string) => Object.fromEntries(fs.map((c) => [c.id, real(c, m) == null ? '' : String(real(c, m))]));
  const [valores, setValores] = useState<Record<string, string>>(() => valoresDe(mesInicial));
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);
  const registrado = mesRegistrado(fs, mes);

  const cambiarMes = (m: string) => { setMes(m); setValores(valoresDe(m)); setError(null); };
  const total = Object.values(valores).reduce((s, v) => s + (Number(v.replace(/,/g, '')) || 0), 0);
  const totalPlan = fs.reduce((s, c) => s + plan(c, mes), 0);

  const guardar = async () => {
    const cambios: { id: string; real_mensual: MontosPeriodo }[] = [];
    for (const c of fs) {
      const n = aNumero(valores[c.id] ?? '');
      if (Number.isNaN(n) || (n != null && n < 0)) return setError(`Monto no válido en "${c.partida}".`);
      // Las partidas sin monto se guardan como 0 para dejar el mes registrado.
      const nuevo = { ...(c.real_mensual ?? {}), [mes]: n ?? 0 };
      if (c.real_mensual?.[mes] !== nuevo[mes]) cambios.push({ id: c.id, real_mensual: nuevo });
    }
    setGuardando(true);
    try {
      await onGuardar(cambios);
      onCerrar();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setGuardando(false);
    }
  };

  return (
    <Modal titulo="Registrar gasto del mes" subtitulo="Gasto real por partida (US$). Las vacías se guardan como 0." onCerrar={onCerrar} ancho="max-w-3xl"
      pie={<>
        <button className="btn-sec mr-auto" onClick={() => setValores(Object.fromEntries(fs.map((c) => [c.id, plan(c, mes) ? String(plan(c, mes)) : ''])))}>Copiar plan del mes</button>
        <button className="btn-sec" onClick={onCerrar}>Cancelar</button>
        <button className="btn-primario" onClick={guardar} disabled={guardando}>{guardando ? 'Guardando…' : `Guardar ${etiquetaPeriodo(mes)}`}</button>
      </>}>
      <div className="mb-3 flex flex-wrap items-end gap-3">
        <label className="text-sm">
          <span className="mb-1 block text-xs text-gris">Mes</span>
          <select className="input !w-auto" value={mes} onChange={(e) => cambiarMes(e.target.value)}>
            {meses.map((m) => <option key={m} value={m}>{etiquetaPeriodo(m)}{mesRegistrado(fs, m) ? ' · registrado' : ''}</option>)}
          </select>
        </label>
        <div className="text-sm text-gris">Plan del mes <strong className="text-navy-800">{fmtUSD(totalPlan)}</strong> · Real ingresado <strong className="text-cobre-700">{fmtUSD(total)}</strong></div>
      </div>
      {registrado && <Aviso tipo="info">Este mes ya tiene gasto registrado: lo que guardes lo reemplaza.</Aviso>}
      {error && <Aviso tipo="error">{error}</Aviso>}
      <div className="mt-2 space-y-4">
        {porCentroCosto(fs).map((g) => (
          <fieldset key={g.clave}>
            <legend className="mb-1 text-xs font-semibold text-navy-800">{g.centro && `${g.centro} · `}{g.nombre}</legend>
            <div className="divide-y divide-linea/60 rounded-lg border border-linea">
              {g.partidas.map((c) => (
                <label key={c.id} className="flex items-center gap-3 px-3 py-2 text-sm">
                  <span className="min-w-0 flex-1 truncate" title={c.partida}>{(c.etapa ?? 'PFS') !== 'PFS' && <span className="mr-1.5 rounded bg-navy-100 px-1.5 py-0.5 text-[10px] font-semibold text-navy-800">{c.etapa}</span>}{c.partida}</span>
                  <span className="hidden w-28 text-right text-xs text-gris sm:block">plan {fmtNum(plan(c, mes))}</span>
                  <input inputMode="decimal" className="input !w-32 text-right tabular-nums" placeholder="0" aria-label={`Real ${c.partida}`}
                    value={valores[c.id] ?? ''} onChange={(e) => setValores({ ...valores, [c.id]: e.target.value })} />
                </label>
              ))}
            </div>
          </fieldset>
        ))}
      </div>
    </Modal>
  );
}

/** Detalle de una partida con su plan y real por periodo; el editor puede corregirlos. */
export function DetallePartida({ c, esEditor, onGuardarMontos, onEditar, onEliminar, onCerrar }: {
  c: Costo;
  esEditor: boolean;
  onGuardarMontos: (d: { plan_mensual: MontosPeriodo; real_mensual: MontosPeriodo }) => Promise<void>;
  onEditar: () => void;
  onEliminar: () => void;
  onCerrar: () => void;
}) {
  const ps = periodosDe([c]);
  const [editando, setEditando] = useState(false);
  const inicial = useMemo(() => Object.fromEntries(ps.map((p) => [p, {
    plan: plan(c, p) ? String(plan(c, p)) : '',
    real: real(c, p) == null ? '' : String(real(c, p)),
  }])), [c]); // eslint-disable-line react-hooks/exhaustive-deps
  const [v, setV] = useState(inicial);
  const [error, setError] = useState<string | null>(null);

  const guardar = async () => {
    const pl: MontosPeriodo = {}, re: MontosPeriodo = {};
    for (const p of ps) {
      const a = aNumero(v[p].plan), b = aNumero(v[p].real);
      if (Number.isNaN(a) || Number.isNaN(b) || (a ?? 0) < 0 || (b ?? 0) < 0) return setError(`Monto no válido en ${etiquetaPeriodo(p)}.`);
      if (a) pl[p] = a;
      if (b != null && esMensual(p)) re[p] = b;
    }
    try {
      await onGuardarMontos({ plan_mensual: pl, real_mensual: re });
      setEditando(false);
    } catch (e) { setError((e as Error).message); }
  };

  const p = c.presupuesto_usd ? (c.ejecutado_usd / c.presupuesto_usd) * 100 : 0;
  return (
    <Modal titulo={c.partida}
      subtitulo={<span className="flex items-center gap-2">{c.etapa} · {c.centro_costo} {c.centro_costo_nombre} · {c.especialidad}{c.es_ejemplo && <BadgeEjemplo />}</span>}
      onCerrar={onCerrar} ancho="max-w-2xl"
      pie={editando
        ? <><button className="btn-sec" onClick={() => { setV(inicial); setEditando(false); setError(null); }}>Cancelar</button><button className="btn-primario" onClick={guardar}>Guardar montos</button></>
        : <>
          {esEditor && <button className="btn-sec mr-auto !border-red-300 !text-red-700 hover:!bg-red-50" onClick={onEliminar}>Eliminar</button>}
          <button className="btn-sec" onClick={onCerrar}>Cerrar</button>
          {esEditor && <button className="btn-sec" onClick={onEditar}>Editar datos</button>}
          {esEditor && <button className="btn-primario" onClick={() => setEditando(true)}>Editar montos</button>}
        </>}>
      <dl className="grid grid-cols-2 gap-x-6 gap-y-3 text-sm sm:grid-cols-4">
        <div><dt className="text-xs text-gris">Presupuesto</dt><dd className="font-semibold tabular-nums text-navy-800">{fmtUSD(c.presupuesto_usd)}</dd></div>
        <div><dt className="text-xs text-gris">Real acumulado</dt><dd className="font-semibold tabular-nums text-cobre-700">{fmtUSD(c.ejecutado_usd)} <span className="font-normal text-gris">({fmtPct(p)})</span></dd></div>
        <div><dt className="text-xs text-gris">Saldo</dt><dd className="font-semibold tabular-nums text-navy-800">{fmtUSD(c.presupuesto_usd - c.ejecutado_usd)}</dd></div>
        <div><dt className="text-xs text-gris">Comprometido</dt><dd className="font-semibold tabular-nums text-navy-800">{fmtUSD(c.comprometido_usd)}</dd></div>
        {c.proveedor && <div className="col-span-2"><dt className="text-xs text-gris">Proveedor</dt><dd>{c.proveedor}</dd></div>}
      </dl>
      {c.ejecutado_usd > c.presupuesto_usd && <div className="mt-3"><Aviso tipo="error">El real supera al presupuesto de la partida.</Aviso></div>}
      {error && <div className="mt-3"><Aviso tipo="error">{error}</Aviso></div>}
      <table className="mt-4 w-full text-sm">
        <thead><tr className="border-b border-linea font-mono text-[11px] uppercase tracking-wider text-gris">
          <th className="py-2 text-left font-normal">Periodo</th><th className="py-2 text-right font-normal">Plan</th><th className="py-2 text-right font-normal">Real</th>
        </tr></thead>
        <tbody>
          {ps.filter((x) => editando || plan(c, x) || real(c, x) != null).map((x) => (
            <tr key={x} className="border-b border-linea/60 last:border-0">
              <td className="py-1.5">{etiquetaPeriodo(x)}</td>
              {editando ? <>
                <td className="py-1 text-right"><input inputMode="decimal" className="input !w-32 text-right" value={v[x].plan} aria-label={`Plan ${x}`} onChange={(e) => setV({ ...v, [x]: { ...v[x], plan: e.target.value } })} /></td>
                <td className="py-1 text-right">{esMensual(x)
                  ? <input inputMode="decimal" className="input !w-32 text-right" value={v[x].real} aria-label={`Real ${x}`} onChange={(e) => setV({ ...v, [x]: { ...v[x], real: e.target.value } })} />
                  : <span className="text-gris">—</span>}</td>
              </> : <>
                <td className="py-1.5 text-right tabular-nums text-gris">{plan(c, x) ? fmtNum(plan(c, x)) : '–'}</td>
                <td className="py-1.5 text-right tabular-nums text-cobre-700">{real(c, x) == null ? '' : fmtNum(real(c, x))}</td>
              </>}
            </tr>
          ))}
        </tbody>
      </table>
    </Modal>
  );
}

/** Importa el formato de "Excel ↓" (columnas Plan AAAA-MM / Real AAAA-MM): actualiza las partidas que coinciden y crea las nuevas. */
export function ImportarCapex({ existentes, onImportar, onCerrar }: {
  existentes: Costo[];
  onImportar: (actualizar: { id: string; datos: Nueva<Costo> }[], crear: Nueva<Costo>[]) => Promise<void>;
  onCerrar: () => void;
}) {
  const [leido, setLeido] = useState<ReturnType<typeof leerTablaCapex> | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);
  const porClave = new Map(existentes.map((c) => [claveCosto(c), c]));
  const actualizar = leido?.partidas.filter((p) => porClave.has(claveCosto(p))) ?? [];
  const crear = leido?.partidas.filter((p) => !porClave.has(claveCosto(p))) ?? [];

  const elegir = async (f: File | undefined) => {
    if (!f) return;
    setError(null);
    try { setLeido(leerTablaCapex(await leerArchivo(f))); } catch (e) { setError((e as Error).message); }
  };
  const importar = async () => {
    setGuardando(true);
    try {
      await onImportar(actualizar.map((d) => ({ id: porClave.get(claveCosto(d))!.id, datos: d })), crear);
      onCerrar();
    } catch (e) { setError((e as Error).message); } finally { setGuardando(false); }
  };

  return (
    <Modal titulo="Importar presupuesto y gasto" subtitulo="Usa el archivo de «Excel ↓» de esta página (una fila por partida, columnas Plan AAAA-MM y Real AAAA-MM)." onCerrar={onCerrar}
      pie={<>
        <button className="btn-sec" onClick={onCerrar}>Cancelar</button>
        <button className="btn-primario" disabled={!leido || !leido.partidas.length || leido.errores.length > 0 || guardando} onClick={importar}>
          {guardando ? 'Importando…' : 'Importar'}
        </button>
      </>}>
      <input type="file" accept=".xlsx,.csv" className="block w-full text-sm" onChange={(e) => elegir(e.target.files?.[0])} />
      {error && <div className="mt-3"><Aviso tipo="error">{error}</Aviso></div>}
      {leido && (
        <div className="mt-3 space-y-2 text-sm">
          <p>{leido.partidas.length} partidas leídas: <strong>{actualizar.length}</strong> se actualizan y <strong>{crear.length}</strong> son nuevas.
            Las partidas que no estén en el archivo no se tocan.</p>
          {leido.errores.length > 0 && <Aviso tipo="error"><ul className="list-disc pl-4">{leido.errores.slice(0, 8).map((x) => <li key={x}>{x}</li>)}</ul></Aviso>}
        </div>
      )}
    </Modal>
  );
}

