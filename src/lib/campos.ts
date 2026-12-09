import { z } from 'zod';
import type { CampoDef, ModuloDef } from './modulo';
import type { NombreTabla, Nueva, Tablas } from '../types/models';
import { normalizar } from './formato';

/** Convierte texto numérico en formato es/en ("1.234,5", "1,234.5", "US$ 12 000", "45 %") a número. */
export function parsearNumero(v: unknown): number | null {
  if (v == null || v === '') return null;
  if (typeof v === 'number') return Number.isFinite(v) ? v : null;
  let s = String(v).replace(/[^\d.,\-]/g, '');
  if (!s || s === '-') return null;
  const ic = s.lastIndexOf(','), ip = s.lastIndexOf('.');
  if (ic >= 0 && ip >= 0) {
    // el último separador es el decimal
    s = ic > ip ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '');
  } else if (ic >= 0) {
    // solo comas: decimal si hay una sola y no forma grupos de miles exactos
    s = /^-?\d{1,3}(,\d{3})+$/.test(s) ? s.replace(/,/g, '') : s.replace(',', '.');
  } else if (ip >= 0 && /^-?\d{1,3}(\.\d{3}){2,}$/.test(s)) {
    s = s.replace(/\./g, '');
  }
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

/** Convierte fechas (Date, serial de Excel, 'DD/MM/AAAA', 'AAAA-MM-DD') a 'AAAA-MM-DD'. */
export function parsearFecha(v: unknown): string | null | undefined {
  if (v == null || v === '') return null;
  const iso = (d: Date) =>
    `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
  if (v instanceof Date) return Number.isNaN(v.getTime()) ? undefined : iso(v);
  if (typeof v === 'number') return iso(new Date(Math.round((v - 25569) * 86400000))); // serial Excel
  const s = String(v).trim();
  let m = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(s);
  if (m) return `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
  m = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})$/.exec(s);
  if (m) {
    const a = m[3].length === 2 ? `20${m[3]}` : m[3];
    return `${a}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
  }
  return undefined; // inválida
}

/** Busca la opción canónica ignorando mayúsculas y tildes. */
export function buscarOpcion(opciones: readonly string[], v: unknown): string | undefined {
  const n = normalizar(String(v ?? ''));
  return opciones.find((o) => normalizar(o) === n);
}

export function esquemaCampo<T>(c: CampoDef<T>): z.ZodType {
  switch (c.tipo) {
    case 'numero':
    case 'entero':
    case 'moneda':
    case 'porcentaje': {
      let n = z.number({ error: `${c.etiqueta}: debe ser un número` });
      if (c.tipo === 'entero') n = n.int(`${c.etiqueta}: debe ser un número entero`);
      if (c.min != null) n = n.min(c.min, `${c.etiqueta}: mínimo ${c.min}`);
      if (c.max != null) n = n.max(c.max, `${c.etiqueta}: máximo ${c.max}`);
      return n;
    }
    case 'fecha':
      return c.requerido
        ? z.string({ error: `${c.etiqueta}: fecha obligatoria` }).regex(/^\d{4}-\d{2}-\d{2}$/, `${c.etiqueta}: fecha inválida`)
        : z.string().regex(/^\d{4}-\d{2}-\d{2}$/, `${c.etiqueta}: fecha inválida`).nullable();
    case 'opcion': {
      const e = z.enum(c.opciones as [string, ...string[]], {
        error: `${c.etiqueta}: valor no válido (opciones: ${c.opciones?.join(', ')})`,
      });
      return c.requerido ? e : e.nullable();
    }
    default:
      return c.requerido
        ? z.string({ error: `${c.etiqueta}: obligatorio` }).trim().min(1, `${c.etiqueta}: obligatorio`)
        : z.string().trim();
  }
}

/** Normaliza un valor crudo (de formulario o de Excel/CSV) según el tipo del campo. */
export function coaccionar<T>(c: CampoDef<T>, v: unknown): unknown {
  switch (c.tipo) {
    case 'numero':
    case 'entero':
    case 'moneda':
    case 'porcentaje': {
      const n = parsearNumero(v);
      if (n == null) return v === '' || v == null ? 0 : v; // texto no numérico → error de validación
      return n;
    }
    case 'fecha': {
      const f = parsearFecha(v);
      return f === undefined ? String(v) : f;
    }
    case 'opcion':
      if (v == null || v === '') return null;
      return buscarOpcion(c.opciones ?? [], v) ?? String(v);
    default:
      return v == null ? '' : String(v instanceof Date ? parsearFecha(v) : v).trim();
  }
}

export interface ResultadoValidacion<K extends NombreTabla> {
  datos: Nueva<Tablas[K]> | null;
  errores: string[];
  advertencias: string[];
}

/** Coacciona y valida una fila completa. */
export function validarFila<K extends NombreTabla>(
  def: ModuloDef<K>,
  crudo: Record<string, unknown>,
  esEjemplo = false,
): ResultadoValidacion<K> {
  const forma: Record<string, z.ZodType> = {};
  const valores: Record<string, unknown> = {};
  for (const c of def.campos) {
    forma[c.key] = esquemaCampo(c);
    valores[c.key] = coaccionar(c, crudo[c.key]);
  }
  const r = z.object(forma).safeParse(valores);
  const errores = r.success ? [] : r.error.issues.map((i) => i.message);
  const datos = r.success ? ({ ...r.data, es_ejemplo: esEjemplo } as Nueva<Tablas[K]>) : null;
  if (datos && def.validar) errores.push(...def.validar(datos as Partial<Tablas[K]>));
  const advertencias = datos && def.advertencias ? def.advertencias(datos as Partial<Tablas[K]>) : [];
  return { datos: errores.length ? null : datos, errores, advertencias };
}
