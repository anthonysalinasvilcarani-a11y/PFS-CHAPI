import type {
  Especialidad,
  EtapaEntregable,
  TipoDocumento,
  EstadoEntregable,
  EstadoPerforacion,
  EstadoRegistro,
  Nivel,
  TipoRegistro,
  TipoSondaje,
  Zona,
  AreaCronograma,
  TipoActividad,
  FormaActividad,
} from '../config/catalogos';

/** Campos comunes a todas las tablas. */
export interface Base {
  id: string;
  /** true = dato de ejemplo (demo), no real. */
  es_ejemplo: boolean;
  created_at?: string;
  updated_at?: string;
}

/** Fechas en formato ISO 'AAAA-MM-DD' o null. */
export type Fecha = string | null;

export interface Entregable extends Base {
  codigo: string;
  nombre: string;
  especialidad: Especialidad;
  responsable: string;
  fecha_inicio: Fecha;
  fecha_fin_plan: Fecha;
  fecha_fin_real: Fecha;
  /** 0–100 */
  avance_pct: number;
  /** Peso relativo dentro de la PFS (se normaliza al sumar). */
  peso: number;
  estado: EstadoEntregable;
  /** Etapa del estudio (Conceptual, PFS, FS). Solo PFS entra en el avance ponderado. */
  etapa: EtapaEntregable;
  /** Disciplina tal como la usa el emisor (p. ej. "Movimiento de tierras" en el listado de HLC). */
  disciplina: string;
  tipo_doc: TipoDocumento;
  /** Revisión vigente (A, B, C, 0…). */
  revision: string;
  /** Área de la planta (p. ej. "500 - Extracción por solventes (SX)"). */
  area: string;
}

export interface Perforacion extends Base {
  zona: Zona;
  sondaje: string;
  tipo: TipoSondaje;
  metros_plan: number;
  metros_ejec: number;
  estado: EstadoPerforacion;
  muestras_enviadas: number;
  muestras_resultados: number;
  laboratorio: string;
}

export type EtapaCosto = 'PEA' | 'CONCEPTUAL' | 'PFS' | 'FS' | 'DETALLE';
export const ETAPAS_COSTO: EtapaCosto[] = ['PEA', 'CONCEPTUAL', 'PFS', 'FS', 'DETALLE'];

/** Montos por periodo: 'AAAA-MM' (2026–2027, mensual) o 'AAAA' (2028 en adelante, anual). */
export type MontosPeriodo = Record<string, number>;

export interface Costo extends Base {
  partida: string;
  especialidad: Especialidad;
  proveedor: string;
  /** Suma del plan (presupuesto base). */
  presupuesto_usd: number;
  comprometido_usd: number;
  /** Suma del real registrado. */
  ejecutado_usd: number;
  etapa: EtapaCosto;
  centro_costo: string;
  centro_costo_nombre: string;
  plan_mensual: MontosPeriodo;
  real_mensual: MontosPeriodo;
}

export interface Registro extends Base {
  tipo: TipoRegistro;
  descripcion: string;
  especialidad: Especialidad | null;
  responsable: string;
  fecha: Fecha;
  fecha_limite: Fecha;
  nivel: Nivel;
  estado: EstadoRegistro;
  ref_minuta: string;
}

/** Actividad o hito del cronograma macro de la PFS (Gantt). */
export interface ActividadCronograma extends Base {
  /** Código corto único, p. ej. GEO-03; se usa en las dependencias. */
  codigo: string;
  area: AreaCronograma;
  responsable: string;
  actividad: string;
  forma: FormaActividad;
  tipo: TipoActividad;
  /** Opcional en hitos. */
  fecha_inicio: Fecha;
  fecha_fin: Fecha;
  avance_pct: number;
  /** Orden dentro del área (filas del Gantt). */
  orden: number;
  /** Códigos de las actividades predecesoras separados por coma. */
  depende_de: string;
}

/** Nota del cuadro "Estado por área" del cronograma. */
export interface NotaEstado extends Base {
  tema: string;
  nota: string;
  fecha: Fecha;
  orden: number;
}

export interface ConfigProyecto {
  id: number;
  fecha_inicio_pfs: string;
  fecha_fin_pfs: string;
}

export interface Tablas {
  entregables: Entregable;
  perforaciones: Perforacion;
  costos: Costo;
  riesgos: Registro;
  cronograma: ActividadCronograma;
  estado_areas: NotaEstado;
}
export type NombreTabla = keyof Tablas;
/** Tablas que tienen datos de ejemplo (el cronograma se carga con datos reales de la lámina;
 *  las perforaciones se leen en vivo del dashboard de perforación). */
export const TABLAS_CON_EJEMPLO = ['entregables', 'riesgos'] as const;
export type TablaConEjemplo = (typeof TABLAS_CON_EJEMPLO)[number];
/** 'perforaciones' es la tabla antigua por sondaje: ya no se muestra, solo se limpian sus ejemplos. */
export const NOMBRES_TABLA: NombreTabla[] = [...TABLAS_CON_EJEMPLO, 'perforaciones', 'cronograma', 'estado_areas'];

/** Datos de una fila sin los campos gestionados por el sistema. */
export type Nueva<T extends Base> = Omit<T, 'id' | 'created_at' | 'updated_at'>;
