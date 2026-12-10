import type { NombreTabla, Nueva, Tablas } from '../types/models';

export type TipoCampo = 'texto' | 'textoLargo' | 'numero' | 'entero' | 'moneda' | 'porcentaje' | 'fecha' | 'opcion';

export interface CampoDef<T> {
  key: Extract<keyof T, string>;
  etiqueta: string;
  tipo: TipoCampo;
  /** Opciones cerradas (tipo 'opcion'). */
  opciones?: readonly string[];
  /** Sugerencias abiertas para campos de texto. */
  sugerencias?: readonly string[];
  requerido?: boolean;
  min?: number;
  max?: number;
  placeholder?: string;
  ayuda?: string;
  /** No mostrar como columna en la tabla (sí en el formulario y en Excel). */
  ocultoEnTabla?: boolean;
  /** Texto principal en la vista de tarjetas (móvil). */
  principal?: boolean;
  /** Ocupa todo el ancho en el formulario. */
  ancho?: boolean;
}

export interface CalculadaDef<T> {
  key: string;
  etiqueta: string;
  tipo: 'numero' | 'moneda' | 'porcentaje' | 'texto';
  valor: (fila: T) => number | string | null;
  ocultoEnTabla?: boolean;
}

export type Resaltado = 'rojo' | 'ambar' | null;

export interface ModuloDef<K extends NombreTabla> {
  tabla: K;
  titulo: string;
  descripcion: string;
  singular: string;
  /** Texto del botón/título de alta, p. ej. "Nueva partida" (por defecto "Nuevo {singular}"). */
  nuevo?: string;
  /** Nombre base para los archivos exportados. */
  archivo: string;
  campos: CampoDef<Tablas[K]>[];
  calculadas?: CalculadaDef<Tablas[K]>[];
  /** Campos de tipo 'opcion' que aparecen como filtros. */
  filtros: Extract<keyof Tablas[K], string>[];
  porDefecto: () => Partial<Nueva<Tablas[K]>>;
  /** Errores que impiden guardar. */
  validar?: (fila: Partial<Tablas[K]>) => string[];
  /** Advertencias que no impiden guardar. */
  advertencias?: (fila: Partial<Tablas[K]>) => string[];
  resaltar?: (fila: Tablas[K]) => Resaltado;
  /** Campo que se muestra como título bajo el principal (p. ej. el nombre bajo el código). */
  subtitulo?: Extract<keyof Tablas[K], string>;
  /** Claves (campos o calculadas) que aparecen en la tarjeta compacta del celular. */
  enTarjeta?: string[];
  /** Fila de totales (clave del campo o calculada → texto). */
  totales?: (filas: Tablas[K][]) => Record<string, string>;
}
