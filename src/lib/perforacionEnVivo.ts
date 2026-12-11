// Lectura en vivo del "MPC Surface Drilling Report" (dashboard-gerencial-ten.vercel.app).
// La app no guarda perforaciones: las lee de ese dashboard a través del proxy /api/perforacion.
import { z } from 'zod';
import { ZONAS } from '../config/catalogos';
import { normalizar } from './formato';
import { pct } from './calculos';

export const URL_DASHBOARD_PERFORACION = 'https://dashboard-gerencial-ten.vercel.app/';
export const RUTA_API_PERFORACION = '/api/perforacion';

/**
 * La PFS solo controla perforación geometalúrgica e hidrogeológica (piezómetros).
 * Los sondajes de recursos los controla Geología y se descartan.
 */
export const TIPOS_PERFORACION = ['Geometalúrgicos', 'Hidrogeológicos'] as const;
export type TipoPerforacion = (typeof TIPOS_PERFORACION)[number];
export const DETALLE_TIPO: Record<TipoPerforacion, string> = {
  Geometalúrgicos: 'Muestras para pruebas metalúrgicas',
  Hidrogeológicos: 'Piezómetros',
};
/** Colores validados (contraste/daltonismo) para los tres tipos. */
export const COLOR_TIPO_PERFORACION: Record<TipoPerforacion, string> = {
  Geometalúrgicos: '#B46B52',
  Hidrogeológicos: '#00B894',
};

/** 'Geometalúrgico' / 'Hidrogeológico' / 'Piezómetro'… → tipo de la app. Recursos y otros → null (no se consideran). */
export function tipoDe(dhType: string | null | undefined): TipoPerforacion | null {
  const n = normalizar(dhType ?? '');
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
  /** % de avance = perforaciones completadas / programadas (las en ejecución no suman). */
  pct: number;
  /** Metros, solo como dato de referencia. */
  metrosPlan: number;
  metrosEjec: number;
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
  /** Suma de Geomet + Hidro (no se muestra como % único: el control es por zona y tipo). */
  totales: Avance;
  /** Solo zonas con perforación geometalúrgica o hidrogeológica. */
  zonas: ZonaPerforacion[];
  porTipo: Record<TipoPerforacion, Avance & { maquinasPerforando: number }>;
  /** Solo máquinas en perforación geometalúrgica o hidrogeológica. */
  maquinas: { perforando: number; total: number; lista: Maquina[] };
  dia: { metros: number; meta: number };
  alertas: { titulo: string; detalle: string }[];
}

const vacio = (): Avance => ({ total: 0, completadas: 0, enEjecucion: 0, pendientes: 0, pct: 0, metrosPlan: 0, metrosEjec: 0 });

function deBloque(b: z.infer<typeof bloque>): Avance {
  const s = b.sondajes ?? {};
  const a: Avance = {
    total: s.total ?? 0,
    completadas: s.completado ?? 0,
    enEjecucion: s.ejecucion ?? 0,
    pendientes: (s.pendiente ?? 0) + (s.detenido ?? 0),
    pct: 0,
    metrosPlan: b.programadoPlan || b.programado || 0,
    // Igual que el dashboard: los gemelos (re-perforaciones) suman a lo ejecutado.
    metrosEjec: (b.ejecutado ?? 0) + (b.gemelos ?? 0),
  };
  return conPct(a);
}
function conPct(a: Avance): Avance {
  return { ...a, pct: pct(a.completadas, a.total) };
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
  })).filter((m) => m.tipo !== null);

  const zonas: ZonaPerforacion[] = d.tablero.proyectos.lista
    .map((p) => {
      const porTipo: Partial<Record<TipoPerforacion, Avance>> = {};
      for (const t of p.tipos) {
        const tipo = tipoDe(t.dhType);
        if (tipo) porTipo[tipo] = porTipo[tipo] ? sumar([porTipo[tipo]!, deBloque(t)]) : deBloque(t);
      }
      return { zona: p.proyecto, ...sumar(Object.values(porTipo)), porTipo, maquinasPerforando: lista.filter((m) => m.perforando && m.zona === p.proyecto).length };
    })
    .filter((z) => z.total > 0)
    .sort((a, b) => ordenZona(a.zona) - ordenZona(b.zona) || a.zona.localeCompare(b.zona));

  const porTipo = Object.fromEntries(TIPOS_PERFORACION.map((t) => [t, {
    ...sumar(zonas.map((z) => z.porTipo[t]).filter(Boolean) as Avance[]),
    maquinasPerforando: lista.filter((m) => m.perforando && m.tipo === t).length,
  }])) as ResumenPerforacion['porTipo'];

  // Alertas propias: las de la fuente son por zona completa e incluyen Recursos.
  const alertas: ResumenPerforacion['alertas'] = [];
  for (const m of lista) if (!m.perforando) {
    alertas.push({ titulo: `${m.maquina} (${m.tipo}, ${m.zona}) sin perforar`, detalle: [m.estado, m.motivo].filter(Boolean).join(' · ') });
  }
  for (const z of zonas) for (const t of TIPOS_PERFORACION) {
    const a = z.porTipo[t];
    if (a && a.completadas === 0 && a.enEjecucion === 0 && a.pendientes > 0) {
      alertas.push({ titulo: `${z.zona} · ${t}: sin avance`, detalle: `0 de ${a.total} perforaciones completadas y ninguna en ejecución` });
    }
  }

  return {
    corte: d.tablero.dia ?? d.meta?.refDate ?? null,
    generado: d.meta?.generatedAt ?? null,
    totales: sumar(zonas),
    zonas,
    porTipo,
    maquinas: { perforando: lista.filter((m) => m.perforando).length, total: lista.length, lista },
    dia: { metros: lista.reduce((s, m) => s + m.metrosDia, 0), meta: lista.reduce((s, m) => s + m.metaDia, 0) },
    alertas,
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

/** Filas para exportar a Excel/CSV: una por zona × tipo (el control es por zona y tipo). */
export function tablaPerforacion(d: ResumenPerforacion) {
  const encabezados = ['Zona', 'Tipo', 'Perforaciones programadas', 'Completadas', 'En ejecución', 'Pendientes', '% avance (completadas / programadas)', 'Metros programados', 'Metros ejecutados', 'Máquinas perforando'];
  const datos: (string | number | null)[][] = [];
  for (const z of d.zonas) for (const t of TIPOS_PERFORACION) {
    const a = z.porTipo[t];
    if (!a) continue;
    const maq = d.maquinas.lista.filter((m) => m.perforando && m.zona === z.zona && m.tipo === t).length;
    datos.push([z.zona, t, a.total, a.completadas, a.enEjecucion, a.pendientes, Math.round(a.pct * 10) / 10,
      Math.round(a.metrosPlan * 10) / 10, Math.round(a.metrosEjec * 10) / 10, maq]);
  }
  return { encabezados, datos };
}
