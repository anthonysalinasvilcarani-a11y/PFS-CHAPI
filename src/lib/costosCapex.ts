// Control CAPEX: presupuesto base (plan) y gasto real por periodo.
// Periodos: 'AAAA-MM' (mensual, 2026–2027) y 'AAAA' (anual, 2028 en adelante), como el Excel CHP-1311.
import { ETAPAS_COSTO, type Costo, type EtapaCosto, type MontosPeriodo, type Nueva } from '../types/models';
import { normalizar } from './formato';
import { ESPECIALIDADES } from '../config/catalogos';
import { pct } from './calculos';
import { parsearNumero } from './campos';

export const MESES_CORTOS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
/** Años que el Excel trae mes a mes. */
export const ANIOS_MENSUALES = ['2026', '2027'];

export const esMensual = (p: string) => /^\d{4}-\d{2}$/.test(p);
export const anioDe = (p: string) => p.slice(0, 4);
export function etiquetaPeriodo(p: string, conAnio = true) {
  if (!esMensual(p)) return p;
  const m = MESES_CORTOS[Number(p.slice(5, 7)) - 1] ?? p;
  return conAnio ? `${m}-${p.slice(2, 4)}` : m;
}
/** 'AAAA-MM-DD' → 'AAAA-MM' */
export const mesDe = (fechaISO: string) => fechaISO.slice(0, 7);

const suma = (m: MontosPeriodo | null | undefined) => Object.values(m ?? {}).reduce((s, v) => s + (Number(v) || 0), 0);
const redondear = (n: number) => Math.round(n * 100) / 100;

export const plan = (c: Costo, p: string) => Number(c.plan_mensual?.[p]) || 0;
/** Real del periodo; undefined si aún no se registró. */
export const real = (c: Costo, p: string): number | undefined => {
  const v = c.real_mensual?.[p];
  return v == null ? undefined : Number(v) || 0;
};

/** Al guardar: presupuesto = suma del plan; ejecutado = suma del real. */
export function conTotales<T extends Partial<Pick<Costo, 'plan_mensual' | 'real_mensual'>>>(c: T): T & { presupuesto_usd: number; ejecutado_usd: number } {
  return { ...c, presupuesto_usd: redondear(suma(c.plan_mensual)), ejecutado_usd: redondear(suma(c.real_mensual)) };
}

export const deEtapa = (fs: Costo[], etapa: EtapaCosto) => fs.filter((f) => (f.etapa ?? 'PFS') === etapa);

/** Todos los periodos con datos, más los 24 meses de 2026–2027, ordenados. */
export function periodosDe(fs: Costo[]): string[] {
  const s = new Set<string>();
  for (const a of ANIOS_MENSUALES) for (let m = 1; m <= 12; m++) s.add(`${a}-${String(m).padStart(2, '0')}`);
  for (const f of fs) for (const k of [...Object.keys(f.plan_mensual ?? {}), ...Object.keys(f.real_mensual ?? {})]) s.add(k);
  return [...s].sort();
}

/** Un mes está registrado si al menos una partida tiene su real (aunque sea 0). */
export const mesRegistrado = (fs: Costo[], p: string) => fs.some((f) => f.real_mensual?.[p] != null);

export function ultimoMesConReal(fs: Costo[]): string | null {
  const ps = periodosDe(fs).filter((p) => esMensual(p) && mesRegistrado(fs, p));
  return ps.length ? ps[ps.length - 1] : null;
}

/** Meses ya cerrados (anteriores al mes de hoy) sin real registrado, desde el primero del presupuesto. */
export function mesesPendientes(fs: Costo[], hoyISO: string): string[] {
  const actual = mesDe(hoyISO);
  return periodosDe(fs).filter((p) => esMensual(p) && p < actual && !mesRegistrado(fs, p));
}

export const totalPlan = (fs: Costo[], p: string) => fs.reduce((s, f) => s + plan(f, p), 0);
export const totalReal = (fs: Costo[], p: string) => fs.reduce((s, f) => s + (real(f, p) ?? 0), 0);
/** Plan del año: sus meses o su valor anual. */
export const planAnio = (fs: Costo[], anio: string) =>
  fs.reduce((s, f) => s + Object.entries(f.plan_mensual ?? {}).filter(([k]) => anioDe(k) === anio).reduce((a, [, v]) => a + (Number(v) || 0), 0), 0);
export const realAnio = (fs: Costo[], anio: string) =>
  fs.reduce((s, f) => s + Object.entries(f.real_mensual ?? {}).filter(([k]) => anioDe(k) === anio).reduce((a, [, v]) => a + (Number(v) || 0), 0), 0);

export function planAcumulado(fs: Costo[], hasta: string | null): number {
  if (!hasta) return 0;
  return periodosDe(fs).filter((p) => p <= hasta).reduce((s, p) => s + totalPlan(fs, p), 0);
}

/** Indicadores de la etapa (se usan con las partidas PFS). */
export function resumenCapex(fs: Costo[], hoyISO: string) {
  const presupuesto = fs.reduce((s, f) => s + (f.presupuesto_usd || 0), 0);
  const ejecutado = fs.reduce((s, f) => s + (f.ejecutado_usd || 0), 0);
  const comprometido = fs.reduce((s, f) => s + (f.comprometido_usd || 0), 0);
  const ultimo = ultimoMesConReal(fs);
  const planAc = planAcumulado(fs, ultimo);
  const anioActual = hoyISO.slice(0, 4);
  const mesesRegAnio = periodosDe(fs).filter((p) => esMensual(p) && anioDe(p) === anioActual && mesRegistrado(fs, p)).length;
  const sig = String(Number(anioActual) + 1);
  return {
    presupuesto, ejecutado, comprometido,
    pctEjecutado: pct(ejecutado, presupuesto),
    pctComprometido: pct(comprometido, presupuesto),
    saldo: presupuesto - ejecutado,
    ultimoMes: ultimo,
    planAcumulado: planAc,
    desviacion: ejecutado - planAc,
    pendientes: mesesPendientes(fs, hoyISO),
    anioActual,
    promedioMensualReal: mesesRegAnio ? realAnio(fs, anioActual) / mesesRegAnio : 0,
    anioSiguiente: sig,
    planAnioSiguiente: planAnio(fs, sig),
    sobrePresupuesto: fs.filter((f) => f.ejecutado_usd > f.presupuesto_usd),
  };
}

export interface PuntoCurvaCostos { periodo: string; etiqueta: string; plan: number; real: number | null }
/** Plan y real acumulados por periodo; el real llega hasta el último mes registrado. */
export function curvaSCostos(fs: Costo[]): PuntoCurvaCostos[] {
  const ultimo = ultimoMesConReal(fs);
  let ap = 0, ar = 0;
  return periodosDe(fs).map((p) => {
    ap += totalPlan(fs, p);
    ar += totalReal(fs, p);
    return { periodo: p, etiqueta: etiquetaPeriodo(p), plan: ap, real: ultimo && p <= ultimo ? ar : null };
  });
}

/** Plan y real de cada mes de un año (real = null si el mes no está registrado). */
export function mensualAnio(fs: Costo[], anio: string) {
  return MESES_CORTOS.map((m, i) => {
    const p = `${anio}-${String(i + 1).padStart(2, '0')}`;
    return { periodo: p, mes: m, plan: totalPlan(fs, p), real: mesRegistrado(fs, p) ? totalReal(fs, p) : null };
  });
}

export interface GrupoCentro { clave: string; centro: string; nombre: string; partidas: Costo[] }
/** Agrupa por centro de costo, en el orden en que aparecen. */
export function porCentroCosto(fs: Costo[]): GrupoCentro[] {
  const m = new Map<string, GrupoCentro>();
  for (const f of fs) {
    const clave = `${f.centro_costo ?? ''}|${f.centro_costo_nombre ?? ''}`;
    if (!m.has(clave)) m.set(clave, { clave, centro: f.centro_costo ?? '', nombre: f.centro_costo_nombre || 'Sin centro de costo', partidas: [] });
    m.get(clave)!.partidas.push(f);
  }
  return [...m.values()];
}

// ---------- Excel / CSV: una fila por partida, columnas por periodo (como el Excel CHP-1311) ----------
const FIJAS = ['Etapa', 'Centro de costo', 'Nombre centro de costo', 'Partida', 'Especialidad', 'Proveedor', 'Comprometido'] as const;

export function tablaCapex(fs: Costo[]) {
  const ps = periodosDe(fs);
  const mesesReales = ps.filter((p) => mesRegistrado(fs, p));
  const encabezados = [...FIJAS, 'Presupuesto', 'Real acumulado', ...ps.map((p) => `Plan ${p}`), ...mesesReales.map((p) => `Real ${p}`)];
  const datos = fs.map((f) => [
    f.etapa, f.centro_costo, f.centro_costo_nombre, f.partida, f.especialidad, f.proveedor, f.comprometido_usd,
    f.presupuesto_usd, f.ejecutado_usd,
    ...ps.map((p) => plan(f, p)),
    ...mesesReales.map((p) => real(f, p) ?? null),
  ]);
  return { encabezados, datos };
}

export const claveCosto = (f: Pick<Costo, 'etapa' | 'centro_costo' | 'partida'>) =>
  [f.etapa ?? 'PFS', String(f.centro_costo ?? ''), normalizar(f.partida ?? '')].join('|');

/** Lee filas exportadas con tablaCapex (o editadas en Excel). Devuelve partidas listas para guardar y errores por fila. */
export function leerTablaCapex(filas: Record<string, unknown>[]) {
  const errores: string[] = [];
  const partidas: Nueva<Costo>[] = [];
  const numero = (v: unknown) => {
    if (v == null || String(v).trim() === '') return null;
    if (!/\d/.test(String(v))) return NaN;
    const n = parsearNumero(v); // acepta 1,234.56 / 1.234,56 / 227,74
    return n == null || !Number.isFinite(n) ? NaN : n;
  };
  filas.forEach((r, i) => {
    const partida = String(r['Partida'] ?? '').trim();
    if (!partida) return;
    const et = String(r['Etapa'] ?? 'PFS').trim().toUpperCase();
    const etapa = (ETAPAS_COSTO as string[]).includes(et) ? et as EtapaCosto : 'PFS';
    const pl: MontosPeriodo = {}, re: MontosPeriodo = {};
    for (const [k, v] of Object.entries(r)) {
      const m = /^(Plan|Real) (\d{4}(?:-\d{2})?)$/.exec(k.trim());
      if (!m) continue;
      const n = numero(v);
      if (n == null) continue;
      if (Number.isNaN(n)) { errores.push(`Fila ${i + 2}: "${k}" no es un número.`); continue; }
      if (m[1] === 'Plan') { if (n) pl[m[2]] = n; } else re[m[2]] = n;
    }
    const esp = String(r['Especialidad'] ?? '').trim();
    if (!(ESPECIALIDADES as readonly string[]).includes(esp)) errores.push(`Fila ${i + 2}: especialidad "${esp}" no válida (${ESPECIALIDADES.join(', ')}).`);
    const comp = numero(r['Comprometido']);
    partidas.push(conTotales({
      etapa, partida,
      centro_costo: String(r['Centro de costo'] ?? '').trim(),
      centro_costo_nombre: String(r['Nombre centro de costo'] ?? '').trim(),
      especialidad: ((ESPECIALIDADES as readonly string[]).includes(esp) ? esp : 'Costos') as Costo['especialidad'],
      proveedor: String(r['Proveedor'] ?? '').trim(),
      comprometido_usd: comp && !Number.isNaN(comp) ? comp : 0,
      plan_mensual: pl, real_mensual: re, es_ejemplo: false,
    }));
  });
  return { partidas, errores };
}

// ---------- Cuadro resumen por etapa (filas 1–7 de la hoja PPTO del Excel CHP-1311) ----------
// Replica las fórmulas del Excel tal como están, incluidas sus omisiones:
//  · PFS (fila 3): en Total y columnas por año la fórmula es SUM(13:14)+SUM(18:20)+SUM(23:39), que deja
//    fuera la fila 21 "Otros"; en los meses usa SUM(18:21) y sí la incluye.
//  · Total (fila 7): en las columnas por año suma +V2 (subtotal Conceptual) en lugar de +V23 (Estudio de
//    Prefactibilidad) y no incluye la fila 21; la celda Total (U7) está vacía. En los meses suma todas las filas.

export const NOMBRE_ETAPA: Record<EtapaCosto, string> = {
  PEA: 'PEA', CONCEPTUAL: 'CONCEPTUAL', PFS: 'PFS', FS: 'FS', DETALLE: 'DETAIL',
};

/** Columna del cuadro: 'total', un año ('2026') o un mes ('2026-01'). */
export type ColResumen = string;

const esOtrosPFS = (c: Costo) => (c.etapa ?? 'PFS') === 'PFS' && normalizar(c.partida) === 'otros';
const esEstudioPFS = (c: Costo) => (c.etapa ?? 'PFS') === 'PFS' && String(c.centro_costo) === '707201';

/** Monto de una partida en un periodo: real si está registrado, plan si no (igual que la tabla principal). */
export const valorPeriodo = (c: Costo, p: string) => real(c, p) ?? plan(c, p);

/** Monto de una partida en una columna del cuadro (total, año o mes). */
export function valorColumna(c: Costo, col: ColResumen): number {
  if (esMensual(col)) return valorPeriodo(c, col);
  const ps = periodosDe([c]);
  return ps.filter((p) => col === 'total' || anioDe(p) === col).reduce((s, p) => s + valorPeriodo(c, p), 0);
}

const sumaCol = (fs: Costo[], col: ColResumen) => fs.reduce((s, c) => s + valorColumna(c, col), 0);

export interface CeldaResumen {
  /** Valor según la fórmula del Excel (null = celda vacía en el Excel). */
  excel: number | null;
  /** Suma de todas las partidas de la fila. */
  suma: number;
}

/** Valor de una celda del cuadro resumen con la fórmula del Excel, y la suma de partidas para comparar. */
export function celdaResumen(fs: Costo[], fila: EtapaCosto | 'TOTAL', col: ColResumen): CeldaResumen {
  const mes = esMensual(col);
  if (fila === 'TOTAL') {
    const suma = sumaCol(fs, col);
    if (mes) return { excel: suma, suma };
    if (col === 'total') return { excel: null, suma };
    const excel = sumaCol(fs.filter((c) => !esOtrosPFS(c) && !esEstudioPFS(c)), col) + sumaCol(deEtapa(fs, 'CONCEPTUAL'), col);
    return { excel, suma };
  }
  const deFila = deEtapa(fs, fila);
  const suma = sumaCol(deFila, col);
  if (fila === 'PFS' && !mes) return { excel: sumaCol(deFila.filter((c) => !esOtrosPFS(c)), col), suma };
  return { excel: suma, suma };
}

/** Columnas del cuadro como el Excel: Total, años 2026–2030 y meses de 2026–2027. */
export function columnasResumen(fs: Costo[]): { anios: string[]; meses: string[] } {
  const ps = periodosDe(fs);
  return { anios: [...new Set(ps.map(anioDe))], meses: ps.filter(esMensual) };
}
