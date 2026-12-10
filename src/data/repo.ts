import type { ConfigProyecto, NombreTabla, Nueva, Tablas } from '../types/models';

/** Contrato común para los dos adaptadores de datos (local y Supabase). */
export interface Repo {
  readonly modo: 'local' | 'supabase';
  list<K extends NombreTabla>(tabla: K): Promise<Tablas[K][]>;
  create<K extends NombreTabla>(tabla: K, datos: Nueva<Tablas[K]>): Promise<Tablas[K]>;
  update<K extends NombreTabla>(tabla: K, id: string, datos: Partial<Nueva<Tablas[K]>>): Promise<Tablas[K]>;
  remove(tabla: NombreTabla, id: string): Promise<void>;
  bulkInsert<K extends NombreTabla>(tabla: K, filas: Nueva<Tablas[K]>[]): Promise<void>;
  /** Elimina todas las filas (reales y de ejemplo) de la tabla. */
  removeAll(tabla: NombreTabla): Promise<void>;
  /** Elimina solo las filas marcadas como ejemplo. */
  removeEjemplo(tabla: NombreTabla): Promise<void>;
  getConfig(): Promise<ConfigProyecto>;
  saveConfig(cfg: Omit<ConfigProyecto, 'id'>): Promise<ConfigProyecto>;
}

export const CONFIG_POR_DEFECTO: ConfigProyecto = {
  id: 1,
  fecha_inicio_pfs: '2026-03-01',
  fecha_fin_pfs: '2027-06-30',
};

/** Inicio del mensaje de error cuando la tabla aún no existe en Supabase. */
export const TABLA_FALTANTE = 'Falta crear esta tabla en Supabase';

/** Evento global para que las vistas recarguen cuando cambian los datos. */
const EVENTO = 'chapi-datos-cambiados';
export function notificarCambio(tabla: NombreTabla | 'config' | '*') {
  window.dispatchEvent(new CustomEvent(EVENTO, { detail: tabla }));
}
export function escucharCambios(fn: (tabla: string) => void): () => void {
  const h = (e: Event) => fn((e as CustomEvent<string>).detail);
  window.addEventListener(EVENTO, h);
  return () => window.removeEventListener(EVENTO, h);
}
