import { ESPECIALIDADES, NIVELES, ZONAS } from '../config/catalogos';
import type { ConfigProyecto, Costo, Entregable, Perforacion, Registro } from '../types/models';

const DIA = 86400000;
/** 'AAAA-MM-DD' → milisegundos UTC (o null). */
export const ms = (f: string | null | undefined): number | null => {
  if (!f) return null;
  const [a, m, d] = f.slice(0, 10).split('-').map(Number);
  return a && m && d ? Date.UTC(a, m - 1, d) : null;
};
const iso = (t: number) => new Date(t).toISOString().slice(0, 10);
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const pct = (a: number, b: number) => (b ? (a / b) * 100 : 0);

// ------------------------------- Entregables -------------------------------

export function avancePonderado(es: Entregable[]): number {
  const peso = es.reduce((s, e) => s + (e.peso || 0), 0);
  if (!peso) return 0;
  return es.reduce((s, e) => s + (e.avance_pct || 0) * (e.peso || 0), 0) / peso;
}

export function avancePorEspecialidad(es: Entregable[]) {
  return ESPECIALIDADES.map((esp) => {
    const grupo = es.filter((e) => e.especialidad === esp);
    return {
      especialidad: esp,
      n: grupo.length,
      peso: grupo.reduce((s, e) => s + (e.peso || 0), 0),
      avance: avancePonderado(grupo),
      planificado: avancePlanificadoPonderado(grupo, Date.now()),
    };
  });
}

/** Fracción planificada (0–1) de un entregable a la fecha t: lineal entre inicio y fin planificado. */
export function fraccionPlanificada(e: Entregable, t: number): number {
  const ini = ms(e.fecha_inicio), fin = ms(e.fecha_fin_plan);
  if (fin == null) return 0;
  if (ini == null || fin <= ini) return t >= fin ? 1 : 0;
  return clamp01((t - ini) / (fin - ini));
}

/**
 * Fracción real (0–1) a la fecha t. Solo se conoce el avance actual, así que para fechas pasadas
 * se supone avance lineal desde el inicio hasta la fecha de fin real (o hasta hoy si no ha terminado).
 */
export function fraccionReal(e: Entregable, t: number, hoy: number): number {
  const actual = (e.avance_pct || 0) / 100;
  const ini = ms(e.fecha_inicio);
  const fin = Math.min(ms(e.fecha_fin_real) ?? hoy, hoy);
  if (t >= fin) return actual;
  if (ini == null || fin <= ini) return t >= fin ? actual : 0;
  return actual * clamp01((t - ini) / (fin - ini));
}

export function avancePlanificadoPonderado(es: Entregable[], t: number): number {
  const peso = es.reduce((s, e) => s + (e.peso || 0), 0);
  if (!peso) return 0;
  return (es.reduce((s, e) => s + fraccionPlanificada(e, t) * (e.peso || 0), 0) / peso) * 100;
}

export interface PuntoCurvaS {
  fecha: string;
  planificado: number;
  real: number | null;
}

/** Curva S semanal entre las fechas de la PFS (más la fecha de hoy). */
export function curvaS(es: Entregable[], cfg: ConfigProyecto, hoyISO: string): PuntoCurvaS[] {
  const ini = ms(cfg.fecha_inicio_pfs), fin = ms(cfg.fecha_fin_pfs), hoy = ms(hoyISO)!;
  if (ini == null || fin == null || fin <= ini) return [];
  const peso = es.reduce((s, e) => s + (e.peso || 0), 0);
  const fechas: number[] = [];
  for (let t = ini; t < fin; t += 7 * DIA) fechas.push(t);
  fechas.push(fin);
  if (hoy > ini && hoy < fin && !fechas.includes(hoy)) fechas.push(hoy);
  fechas.sort((a, b) => a - b);
  return fechas.map((t) => ({
    fecha: iso(t),
    planificado: peso ? (es.reduce((s, e) => s + fraccionPlanificada(e, t) * (e.peso || 0), 0) / peso) * 100 : 0,
    real: t > hoy ? null : peso ? (es.reduce((s, e) => s + fraccionReal(e, t, hoy) * (e.peso || 0), 0) / peso) * 100 : 0,
  }));
}

export function entregableVencido(e: Entregable, hoyISO: string): boolean {
  return !e.fecha_fin_real && e.avance_pct < 100 && !!e.fecha_fin_plan && e.fecha_fin_plan < hoyISO;
}

// ------------------------------- Perforaciones -------------------------------

export function metrosPorZona(ps: Perforacion[]) {
  return ZONAS.map((zona) => {
    const g = ps.filter((p) => p.zona === zona);
    const plan = g.reduce((s, p) => s + (p.metros_plan || 0), 0);
    const ejec = g.reduce((s, p) => s + (p.metros_ejec || 0), 0);
    return { zona, plan, ejec, pct: pct(ejec, plan), sondajes: g.length };
  });
}

export function totalesPerforacion(ps: Perforacion[]) {
  const plan = ps.reduce((s, p) => s + (p.metros_plan || 0), 0);
  const ejec = ps.reduce((s, p) => s + (p.metros_ejec || 0), 0);
  const enviadas = ps.reduce((s, p) => s + (p.muestras_enviadas || 0), 0);
  const resultados = ps.reduce((s, p) => s + (p.muestras_resultados || 0), 0);
  return { plan, ejec, pctMetros: pct(ejec, plan), enviadas, resultados, pendientes: enviadas - resultados, pctResultados: pct(resultados, enviadas) };
}

// ------------------------------- Costos -------------------------------

export const saldo = (c: Costo) => (c.presupuesto_usd || 0) - (c.ejecutado_usd || 0);
export const disponible = (c: Costo) => (c.presupuesto_usd || 0) - (c.comprometido_usd || 0);
export const pctEjecutado = (c: Costo) => pct(c.ejecutado_usd || 0, c.presupuesto_usd || 0);

export function totalesCostos(cs: Costo[]) {
  const presupuesto = cs.reduce((s, c) => s + (c.presupuesto_usd || 0), 0);
  const comprometido = cs.reduce((s, c) => s + (c.comprometido_usd || 0), 0);
  const ejecutado = cs.reduce((s, c) => s + (c.ejecutado_usd || 0), 0);
  return {
    presupuesto, comprometido, ejecutado,
    saldo: presupuesto - ejecutado,
    disponible: presupuesto - comprometido,
    pctEjecutado: pct(ejecutado, presupuesto),
    pctComprometido: pct(comprometido, presupuesto),
  };
}

// ------------------------------- Riesgos / RFIs -------------------------------

export const registroAbierto = (r: Registro) => r.estado !== 'Cerrado';
export const registroVencido = (r: Registro, hoyISO: string) => registroAbierto(r) && !!r.fecha_limite && r.fecha_limite < hoyISO;

export function resumenRegistros(rs: Registro[], hoyISO: string) {
  const abiertos = rs.filter(registroAbierto);
  const riesgos = abiertos.filter((r) => r.tipo === 'Riesgo');
  return {
    riesgosAbiertos: riesgos.length,
    riesgosPorNivel: Object.fromEntries(NIVELES.map((n) => [n, riesgos.filter((r) => r.nivel === n).length])) as Record<(typeof NIVELES)[number], number>,
    rfisAbiertos: abiertos.filter((r) => r.tipo === 'RFI').length,
    acuerdosAbiertos: abiertos.filter((r) => r.tipo === 'Acuerdo').length,
    vencidos: rs.filter((r) => registroVencido(r, hoyISO)).length,
  };
}
