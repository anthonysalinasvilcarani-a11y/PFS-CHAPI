// Lectura en vivo del "MPC Surface Drilling Report" (dashboard-gerencial-ten.vercel.app).
// La app no guarda perforaciones: las lee de ese dashboard a través del proxy /api/perforacion.
import { z } from 'zod';
import { ZONAS } from '../config/catalogos';
import { normalizar } from './formato';
import { pct } from './calculos';

export const URL_DASHBOARD_PERFORACION = 'https://dashboard-gerencial-ten.vercel.app/';
export const RUTA_API_PERFORACION = '/api/perforacion';

export const TIPOS_PERFORACION = ['Recursos', 'Geometalúrgicos', 'Hidrogeológicos'] as const;
export type TipoPerforacion = (typeof TIPOS_PERFORACION)[number];
export const DETALLE_TIPO: Record<TipoPerforacion, string> = {
  Recursos: 'Estimación de recursos',
  Geometalúrgicos: 'Muestras para pruebas metalúrgicas',
  Hidrogeológicos: 'Piezómetros',
};
/** Colores validados (contraste/daltonismo) para los tres tipos. */
export const COLOR_TIPO_PERFORACION: Record<TipoPerforacion, string> = {
  Recursos: '#3A6EA5',
  Geometalúrgicos: '#B46B52',
  Hidrogeológicos: '#00B894',
};

/** 'Recurso' / 'Resource' / 'Geometalúrgico' / 'Hidrogeológico'… → tipo de la app. */
export function tipoDe(dhType: string | null | undefined): TipoPerforacion | null {
  const n = normalizar(dhType ?? '');
  if (n.startsWith('recur') || n.startsWith('resour')) return 'Recursos';
  if (n.startsWith('geomet')) return 'Geometalúrgicos';
  if (n.startsWith('hidro') || n.startsWith('hydro') || n.includes('piezo')) return 'Hidrogeológicos';
  return null;
}

// ---------- Esquema mínimo de la respuesta (tolera campos extra o nuevos) ----------
const num = z.coerce.number().catch(0);
const conteo = z.object({ total: num, completado: num, ejecucion: num, detenido: num, pendiente: num }).partial().catch({});
const bloque = z.object({
  programado: num.optional(),
  programadoPlan: num.optional(),
  ejecutado: num.optional(),
  gemelos: num.optional(),
  sondajes: conteo.optional(),
});
const esquema = z.object({
  meta: z.object({ generatedAt: z.string().optional(), refDate: z.string().optional() }).partial().optional(),
  tablero: z.object({
    dia: z.string().optional(),
    kpis: z.object({ metrosDia: num, metaDia: num, activas: num, flota: num }).partial().optional(),
    proyectos: z.object({
      lista: z.array(bloque.extend({ proyecto: z.string(), tipos: z.array(bloque.extend({ dhType: z.string() })).catch([]) })),
    }),
    maquinas: z.array(z.object({
      maquina: z.string(),
      empresa: z.string().nullish(),
      estado: z.string().nullish(),
      ddhid: z.string().nullish(),
      dhType: z.string().nullish(),
      proyecto: z.string().nullish(),
      motivo: z.string().nullish(),
      total: num.optional(),
      meta: num.optional(),
    })).catch([]),
  }),
  alertas: z.array(z.object({ titulo: z.string(), detalle: z.string().nullish(), severidad: z.string().nullish() })).catch([]),
});

// ---------- Modelo de la app ----------
export interface Avance {
  /** Perforaciones (sondajes/piezómetros). */
  total: number;
  completadas: number;
  enEjecucion: number;
  pendientes: number;
  /** % por número = completadas / total. */
  pctNumero: number;
  metrosPlan: number;
  metrosEjec: number;
  /** % por metros = ejecutados / programados. */
  pctMetros: number;
}
export interface ZonaPerforacion extends Avance {
  zona: string;
  porTipo: Partial<Record<TipoPerforacion, Avance>>;
  maquinasPerforando: number;
}
export interface Maquina {
  maquina: string;
  empresa: string;
  zona: string;
  tipo: TipoPerforacion | null;
  sondaje: string;
  perforando: boolean;
  estado: string;
  metrosDia: number;
  metaDia: number;
  motivo: string;
}
export interface ResumenPerforacion {
  /** Día del último reporte (AAAA-MM-DD). */
  corte: string | null;
  /** Fecha y hora en que la fuente generó los datos (ISO). */
  generado: string | null;
  totales: Avance;
  zonas: ZonaPerforacion[];
  porTipo: Record<TipoPerforacion, Avance & { maquinasPerforando: number }>;
  maquinas: { perforando: number; total: number; lista: Maquina[] };
  dia: { metros: number; meta: number };
  alertas: { titulo: string; detalle: string }[];
}

const vacio = (): Avance => ({ total: 0, completadas: 0, enEjecucion: 0, pendientes: 0, pctNumero: 0, metrosPlan: 0, metrosEjec: 0, pctMetros: 0 });

function deBloque(b: z.infer<typeof bloque>): Avance {
  const s = b.sondajes ?? {};
  const a: Avance = {
    total: s.total ?? 0,
    completadas: s.completado ?? 0,
    enEjecucion: s.ejecucion ?? 0,
    pendientes: (s.pendiente ?? 0) + (s.detenido ?? 0),
    pctNumero: 0,
    metrosPlan: b.programadoPlan || b.programado || 0,
    // Igual que el dashboard: los gemelos (re-perforaciones) suman a lo ejecutado.
    metrosEjec: (b.ejecutado ?? 0) + (b.gemelos ?? 0),
    pctMetros: 0,
  };
  return conPct(a);
}
function conPct(a: Avance): Avance {
  return { ...a, pctNumero: pct(a.completadas, a.total), pctMetros: pct(a.metrosEjec, a.metrosPlan) };
}
function sumar(xs: Avance[]): Avance {
  const t = vacio();
  for (const x of xs) {
    t.total += x.total; t.completadas += x.completadas; t.enEjecucion += x.enEjecucion; t.pendientes += x.pendientes;
    t.metrosPlan += x.metrosPlan; t.metrosEjec += x.metrosEjec;
  }
  return conPct(t);
}
const ordenZona = (z: string) => {
  const i = (ZONAS as readonly string[]).indexOf(z);
  return i < 0 ? 99 : i;
};

/** Convierte la respuesta del dashboard en el resumen que usa la app. Lanza error si no tiene la forma esperada. */
export function resumirPerforacion(json: unknown): ResumenPerforacion {
  const r = esquema.safeParse(json);
  if (!r.success) throw new Error('El dashboard de perforación respondió en un formato no reconocido.');
  const d = r.data;

  const lista: Maquina[] = d.tablero.maquinas.map((m) => ({
    maquina: m.maquina,
    empresa: m.empresa ?? '',
    zona: m.proyecto ?? '',
    tipo: tipoDe(m.dhType),
    sondaje: m.ddhid ?? '',
    perforando: normalizar(m.estado ?? '') === 'perforando',
    estado: m.estado ?? '',
    metrosDia: m.total ?? 0,
    metaDia: m.meta ?? 0,
    motivo: m.motivo ?? '',
  }));

  const zonas: ZonaPerforacion[] = d.tablero.proyectos.lista
    .map((p) => {
      const porTipo: Partial<Record<TipoPerforacion, Avance>> = {};
      for (const t of p.tipos) {
        const tipo = tipoDe(t.dhType);
        if (tipo) porTipo[tipo] = porTipo[tipo] ? sumar([porTipo[tipo]!, deBloque(t)]) : deBloque(t);
      }
      return { zona: p.proyecto, ...deBloque(p), porTipo, maquinasPerforando: lista.filter((m) => m.perforando && m.zona === p.proyecto).length };
    })
    .sort((a, b) => ordenZona(a.zona) - ordenZona(b.zona) || a.zona.localeCompare(b.zona));

  const porTipo = Object.fromEntries(TIPOS_PERFORACION.map((t) => [t, {
    ...sumar(zonas.map((z) => z.porTipo[t]).filter(Boolean) as Avance[]),
    maquinasPerforando: lista.filter((m) => m.perforando && m.tipo === t).length,
  }])) as ResumenPerforacion['porTipo'];

  const k = d.tablero.kpis ?? {};
  return {
    corte: d.tablero.dia ?? d.meta?.refDate ?? null,
    generado: d.meta?.generatedAt ?? null,
    totales: sumar(zonas),
    zonas,
    porTipo,
    maquinas: { perforando: k.activas ?? lista.filter((m) => m.perforando).length, total: k.flota ?? lista.length, lista },
    dia: { metros: k.metrosDia ?? 0, meta: k.metaDia ?? 0 },
    alertas: d.alertas.map((a) => ({ titulo: a.titulo, detalle: a.detalle ?? '' })),
  };
}

// ---------- Descarga con respaldo local ----------
const CLAVE_RESPALDO = 'chapi-pfs:perforacion-en-vivo';

export interface LecturaPerforacion {
  datos: ResumenPerforacion;
  /** true si la fuente no respondió y se muestran los últimos datos guardados. */
  desdeRespaldo: boolean;
}

export async function leerPerforacion(): Promise<LecturaPerforacion> {
  try {
    const r = await fetch(RUTA_API_PERFORACION, { headers: { Accept: 'application/json' }, cache: 'no-store' });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const datos = resumirPerforacion(await r.json());
    try { localStorage.setItem(CLAVE_RESPALDO, JSON.stringify(datos)); } catch { /* sin espacio: se ignora */ }
    return { datos, desdeRespaldo: false };
  } catch (e) {
    const guardado = localStorage.getItem(CLAVE_RESPALDO);
    if (guardado) return { datos: JSON.parse(guardado) as ResumenPerforacion, desdeRespaldo: true };
    throw new Error(`No se pudo leer el dashboard de perforación (${(e as Error).message}).`);
  }
}

/** Filas para exportar a Excel/CSV: una por zona × tipo, más totales. */
export function tablaPerforacion(d: ResumenPerforacion) {
  const encabezados = ['Zona', 'Tipo', 'Perforaciones total', 'Completadas', 'En ejecución', 'Pendientes', '% avance (n.º)', 'Metros programados', 'Metros ejecutados', '% avance (m)', 'Máquinas perforando'];
  const fila = (zona: string, tipo: string, a: Avance, maq: number | null) => [
    zona, tipo, a.total, a.completadas, a.enEjecucion, a.pendientes, Math.round(a.pctNumero * 10) / 10,
    Math.round(a.metrosPlan * 10) / 10, Math.round(a.metrosEjec * 10) / 10, Math.round(a.pctMetros * 10) / 10, maq,
  ];
  const datos: (string | number | null)[][] = [];
  for (const z of d.zonas) {
    for (const t of TIPOS_PERFORACION) if (z.porTipo[t]) datos.push(fila(z.zona, t, z.porTipo[t]!, null));
    datos.push(fila(z.zona, 'Total zona', z, z.maquinasPerforando));
  }
  for (const t of TIPOS_PERFORACION) datos.push(fila('Todas', t, d.porTipo[t], d.porTipo[t].maquinasPerforando));
  datos.push(fila('Todas', 'Total', d.totales, d.maquinas.perforando));
  return { encabezados, datos };
}
