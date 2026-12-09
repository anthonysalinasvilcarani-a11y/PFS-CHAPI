import type {
  Especialidad,
  EstadoEntregable,
  EstadoPerforacion,
  EstadoRegistro,
  Nivel,
  TipoRegistro,
  TipoSondaje,
  Zona,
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

export interface Costo extends Base {
  partida: string;
  especialidad: Especialidad;
  proveedor: string;
  presupuesto_usd: number;
  comprometido_usd: number;
  ejecutado_usd: number;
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
}
export type NombreTabla = keyof Tablas;
export const NOMBRES_TABLA: NombreTabla[] = ['entregables', 'perforaciones', 'costos', 'riesgos'];

/** Datos de una fila sin los campos gestionados por el sistema. */
export type Nueva<T extends Base> = Omit<T, 'id' | 'created_at' | 'updated_at'>;
