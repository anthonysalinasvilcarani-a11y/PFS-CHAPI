import Papa from 'papaparse';
import type { ModuloDef } from './modulo';
import type { NombreTabla, Tablas } from '../types/models';
import { normalizar } from './formato';

const COL_EJEMPLO = 'Ejemplo';
type Celda = string | number | null;

/** Encabezados y filas listos para exportar (campos + columnas calculadas + marca de ejemplo). */
export function tablaExportable<K extends NombreTabla>(def: ModuloDef<K>, filas: Tablas[K][], conCalculadas = true) {
  const calc = conCalculadas ? def.calculadas ?? [] : [];
  const encabezados = [...def.campos.map((c) => c.etiqueta), ...calc.map((c) => `${c.etiqueta} (calculado)`), COL_EJEMPLO];
  const datos: Celda[][] = filas.map((f) => [
    ...def.campos.map((c) => {
      const v = (f as unknown as Record<string, unknown>)[c.key];
      return v == null ? null : typeof v === 'number' ? v : String(v);
    }),
    ...calc.map((c) => {
      const v = c.valor(f);
      return typeof v === 'number' ? Math.round(v * 100) / 100 : v;
    }),
    f.es_ejemplo ? 'Sí' : 'No',
  ]);
  return { encabezados, datos };
}

function descargar(blob: Blob, nombre: string) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = nombre;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

const sello = () => new Date().toISOString().slice(0, 10);

export function generarCSV(encabezados: string[], datos: Celda[][]): string {
  const conComa = datos.map((r) => r.map((v) => (typeof v === 'number' ? String(v).replace('.', ',') : v ?? '')));
  // BOM + ';' para que Excel en español lo abra correctamente
  return '﻿' + Papa.unparse({ fields: encabezados, data: conComa }, { delimiter: ';' });
}

export async function generarXLSX(hoja: string, encabezados: string[], datos: Celda[][]): Promise<ArrayBuffer> {
  const ExcelJS = (await import('exceljs')).default;
  const wb = new ExcelJS.Workbook();
  wb.creator = 'PFS Chapi 30 KTPA';
  const ws = wb.addWorksheet(hoja.slice(0, 31));
  ws.addRow(encabezados);
  datos.forEach((r) => ws.addRow(r));
  const h = ws.getRow(1);
  h.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  h.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1F2937' } };
  ws.views = [{ state: 'frozen', ySplit: 1 }];
  ws.columns.forEach((col, i) => {
    const largo = Math.max(encabezados[i].length, ...datos.slice(0, 200).map((r) => String(r[i] ?? '').length));
    col.width = Math.min(Math.max(largo + 2, 10), 60);
  });
  return (await wb.xlsx.writeBuffer()) as ArrayBuffer;
}

export async function exportar<K extends NombreTabla>(def: ModuloDef<K>, filas: Tablas[K][], formato: 'xlsx' | 'csv') {
  const { encabezados, datos } = tablaExportable(def, filas);
  const nombre = `${def.archivo}_${sello()}.${formato}`;
  if (formato === 'csv') {
    descargar(new Blob([generarCSV(encabezados, datos)], { type: 'text/csv;charset=utf-8' }), nombre);
  } else {
    const buf = await generarXLSX(def.titulo, encabezados, datos);
    descargar(new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), nombre);
  }
}

/** Exporta una tabla libre (encabezados + filas) a Excel o CSV. */
export async function exportarTabla(archivo: string, hoja: string, encabezados: string[], datos: Celda[][], formato: 'xlsx' | 'csv') {
  const nombre = `${archivo}_${sello()}.${formato}`;
  if (formato === 'csv') {
    descargar(new Blob([generarCSV(encabezados, datos)], { type: 'text/csv;charset=utf-8' }), nombre);
  } else {
    const buf = await generarXLSX(hoja, encabezados, datos);
    descargar(new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), nombre);
  }
}

/** Plantilla vacía con los encabezados esperados y una fila guía. */
export async function descargarPlantilla<K extends NombreTabla>(def: ModuloDef<K>) {
  const encabezados = def.campos.map((c) => c.etiqueta);
  const guia = def.campos.map((c) =>
    c.opciones ? c.opciones.join(' / ') : c.tipo === 'fecha' ? 'AAAA-MM-DD' : c.placeholder ?? '',
  );
  const buf = await generarXLSX(def.titulo, encabezados, [guia]);
  descargar(new Blob([buf]), `plantilla_${def.archivo}.xlsx`);
}

// ------------------------------- Importación -------------------------------

/** Lee un .xlsx o .csv y devuelve las filas como objetos {encabezado: valor}. */
export async function leerArchivo(archivo: File): Promise<Record<string, unknown>[]> {
  const ext = archivo.name.toLowerCase().split('.').pop();
  if (ext === 'csv' || ext === 'txt') return leerCSV(await archivo.text());
  if (ext === 'xlsx') return leerXLSX(await archivo.arrayBuffer());
  throw new Error('Formato no soportado. Usa un archivo .xlsx o .csv (los .xls antiguos deben guardarse como .xlsx).');
}

export function leerCSV(texto: string): Record<string, unknown>[] {
  const r = Papa.parse<Record<string, string>>(texto.replace(/^﻿/, ''), {
    header: true,
    skipEmptyLines: 'greedy',
    delimitersToGuess: [';', ',', '\t'],
  });
  return r.data;
}

export async function leerXLSX(buf: ArrayBuffer): Promise<Record<string, unknown>[]> {
  const ExcelJS = (await import('exceljs')).default;
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(buf);
  const ws = wb.worksheets[0];
  if (!ws) return [];
  const valorCelda = (v: unknown): unknown => {
    if (v && typeof v === 'object' && !(v instanceof Date)) {
      const o = v as { result?: unknown; text?: unknown; richText?: { text: string }[] };
      if ('result' in o) return o.result; // fórmula
      if (o.richText) return o.richText.map((t) => t.text).join('');
      if ('text' in o) return o.text; // hipervínculo
    }
    return v;
  };
  const enc: string[] = [];
  ws.getRow(1).eachCell({ includeEmpty: true }, (c, i) => (enc[i] = String(valorCelda(c.value) ?? '').trim()));
  const filas: Record<string, unknown>[] = [];
  ws.eachRow((row, n) => {
    if (n === 1) return;
    const o: Record<string, unknown> = {};
    let vacia = true;
    row.eachCell({ includeEmpty: false }, (c, i) => {
      if (!enc[i]) return;
      const v = valorCelda(c.value);
      if (v !== null && v !== '') vacia = false;
      o[enc[i]] = v;
    });
    if (!vacia) filas.push(o);
  });
  return filas;
}

/** Traduce los encabezados del archivo (etiqueta o clave) a las claves de los campos. */
export function mapearEncabezados<K extends NombreTabla>(def: ModuloDef<K>, filas: Record<string, unknown>[]) {
  const mapa = new Map<string, string>();
  for (const c of def.campos) {
    mapa.set(normalizar(c.etiqueta), c.key);
    mapa.set(normalizar(c.key), c.key);
  }
  const reconocidos = new Set<string>();
  const ignorados = new Set<string>();
  let colEjemplo: string | null = null;
  const enc = new Set(filas.flatMap((f) => Object.keys(f)));
  for (const h of enc) {
    if (mapa.has(normalizar(h))) reconocidos.add(mapa.get(normalizar(h))!);
    else if (normalizar(h) === normalizar(COL_EJEMPLO)) colEjemplo = h;
    else ignorados.add(h);
  }
  const salida = filas.map((f) => {
    const o: Record<string, unknown> = {};
    for (const [h, v] of Object.entries(f)) {
      const k = mapa.get(normalizar(h));
      if (k) o[k] = v;
    }
    const ej = colEjemplo ? normalizar(String(f[colEjemplo] ?? '')) : '';
    return { valores: o, esEjemplo: ej === 'si' || ej === 'true' || ej === '1' };
  });
  const faltantes = def.campos.filter((c) => c.requerido && !reconocidos.has(c.key)).map((c) => c.etiqueta);
  return { filas: salida, ignorados: [...ignorados], faltantes };
}
