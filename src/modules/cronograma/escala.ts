// Lógica pura del Gantt: escala de tiempo, filas, dependencias y alertas.
import { AREAS_CRONOGRAMA } from '../../config/catalogos';
import type { ActividadCronograma } from '../../types/models';

const DIA = 86_400_000;
const MESES = ['E', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'];

/** 'AAAA-MM-DD' → milisegundos UTC (null si no es fecha). */
export function msFecha(f: string | null | undefined): number | null {
  const m = f ? /^(\d{4})-(\d{2})-(\d{2})/.exec(f) : null;
  return m ? Date.UTC(+m[1], +m[2] - 1, +m[3]) : null;
}

export interface Columna {
  anio: number;
  etiqueta: string;
  /** Inicio y fin (exclusivo) en ms UTC. */
  ini: number;
  fin: number;
}

/**
 * Columnas de detalle decreciente desde `anioIni`: meses los 2 primeros años,
 * trimestres los 2 siguientes, semestres el quinto y años después (como la lámina).
 */
export function construirColumnas(anioIni: number, anioFin: number): Columna[] {
  const cols: Columna[] = [];
  for (let y = anioIni; y <= Math.max(anioFin, anioIni + 1); y++) {
    const k = y - anioIni;
    const partes = k <= 1 ? 12 : k <= 3 ? 4 : k === 4 ? 2 : 1;
    const meses = 12 / partes;
    for (let p = 0; p < partes; p++) {
      const etiqueta = partes === 12 ? MESES[p] : partes === 4 ? `T${p + 1}` : partes === 2 ? `S${p + 1}` : String(y);
      cols.push({ anio: y, etiqueta, ini: Date.UTC(y, p * meses, 1), fin: Date.UTC(y, (p + 1) * meses, 1) });
    }
  }
  return cols;
}

/** Años que abarcan las actividades (por defecto, el año de `hoy` y el siguiente). */
export function rangoAnios(acts: ActividadCronograma[], hoy: string): [number, number] {
  const anios = acts.flatMap((a) => [a.fecha_inicio, a.fecha_fin]).filter(Boolean).map((f) => +f!.slice(0, 4));
  const h = +hoy.slice(0, 4);
  if (!anios.length) return [h, h + 1];
  return [Math.min(...anios), Math.max(...anios)];
}

/** Posición x (en píxeles desde el inicio de la zona de tiempo) de un instante. */
export function xDe(t: number, cols: Columna[], anchoCol: number): number {
  if (!cols.length) return 0;
  if (t <= cols[0].ini) return 0;
  for (let i = 0; i < cols.length; i++) {
    const c = cols[i];
    if (t < c.fin) return (i + (t - c.ini) / (c.fin - c.ini)) * anchoCol;
  }
  return cols.length * anchoCol;
}

/** Inicio y fin (x) de una barra; la fecha de fin es inclusiva (termina al final de ese día). */
export function tramo(a: ActividadCronograma, cols: Columna[], anchoCol: number) {
  const fin = msFecha(a.fecha_fin);
  const ini = msFecha(a.fecha_inicio) ?? fin;
  if (fin == null || ini == null) return null;
  return { x1: xDe(ini, cols, anchoCol), x2: xDe(fin + DIA, cols, anchoCol), xHito: xDe(fin + DIA / 2, cols, anchoCol) };
}

export interface GrupoArea {
  area: string;
  responsables: string;
  actividades: ActividadCronograma[];
}

/** Agrupa por área (en el orden de la lámina) y ordena por `orden` y código. */
export function agruparPorArea(acts: ActividadCronograma[]): GrupoArea[] {
  const pos = (a: string) => {
    const i = (AREAS_CRONOGRAMA as readonly string[]).indexOf(a);
    return i < 0 ? 999 : i;
  };
  const areas = [...new Set(acts.map((a) => a.area))].sort((a, b) => pos(a) - pos(b) || a.localeCompare(b));
  return areas.map((area) => {
    const actividades = acts
      .filter((a) => a.area === area)
      .sort((a, b) => (a.orden ?? 0) - (b.orden ?? 0) || a.codigo.localeCompare(b.codigo, 'es', { numeric: true }));
    return { area, responsables: [...new Set(actividades.map((a) => a.responsable).filter(Boolean))].join(' / '), actividades };
  });
}

/** 'GEO-03, csx-02' → ['GEO-03', 'CSX-02'] */
export function parsearDependencias(s: string | null | undefined): string[] {
  return [...new Set((s ?? '').split(/[,;\s]+/).map((c) => c.trim().toUpperCase()).filter(Boolean))];
}

/** Códigos usados en `depende_de` que no existen entre las actividades. */
export function dependenciasDesconocidas(a: Partial<ActividadCronograma>, todas: ActividadCronograma[]): string[] {
  const existentes = new Set(todas.map((x) => x.codigo.toUpperCase()));
  return parsearDependencias(a.depende_de).filter((c) => !existentes.has(c));
}

/** Códigos de actividades que forman parte de un ciclo de dependencias. */
export function codigosEnCiclo(acts: ActividadCronograma[]): Set<string> {
  const deps = new Map(acts.map((a) => [a.codigo.toUpperCase(), parsearDependencias(a.depende_de)]));
  const enCiclo = new Set<string>();
  const estado = new Map<string, 1 | 2>(); // 1 = visitando, 2 = terminado
  const pila: string[] = [];
  const visitar = (c: string) => {
    if (estado.get(c) === 2 || !deps.has(c)) return;
    if (estado.get(c) === 1) {
      pila.slice(pila.indexOf(c)).forEach((x) => enCiclo.add(x));
      return;
    }
    estado.set(c, 1);
    pila.push(c);
    for (const d of deps.get(c)!) visitar(d);
    pila.pop();
    estado.set(c, 2);
  };
  for (const c of deps.keys()) visitar(c);
  return enCiclo;
}

/** Fin pasado y avance < 100 %. */
export function actividadAtrasada(a: Pick<ActividadCronograma, 'fecha_fin' | 'avance_pct'>, hoy: string): boolean {
  return !!a.fecha_fin && a.fecha_fin < hoy && (a.avance_pct ?? 0) < 100;
}

/** Hitos pendientes desde hoy, del más cercano al más lejano. */
export function proximosHitos(acts: ActividadCronograma[], hoy: string, n = 5): ActividadCronograma[] {
  return acts
    .filter((a) => a.forma === 'Hito' && a.fecha_fin && a.fecha_fin >= hoy && (a.avance_pct ?? 0) < 100)
    .sort((a, b) => a.fecha_fin!.localeCompare(b.fecha_fin!))
    .slice(0, n);
}
