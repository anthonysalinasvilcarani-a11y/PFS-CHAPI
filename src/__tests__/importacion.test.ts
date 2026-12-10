import { describe, expect, it } from 'vitest';
import { validarCodigo } from '../lib/codigoEntregable';
import { parsearFecha, parsearNumero, validarFila } from '../lib/campos';
import { generarCSV, generarXLSX, leerCSV, leerXLSX, mapearEncabezados, tablaExportable } from '../lib/excel';
import { defEntregables } from '../modules/entregables/definicion';
import { defCostos } from '../modules/costos/definicion';
import { defPerforaciones } from '../modules/perforaciones/definicion';
import { defRiesgos } from '../modules/riesgos/definicion';
import { DATOS_EJEMPLO } from '../data/ejemplo';
import { CRONOGRAMA_INICIAL, ESTADO_AREAS_INICIAL } from '../data/cronogramaInicial';
import { defCronograma, defEstadoAreas } from '../modules/cronograma/definicion';
import type { ModuloDef } from '../lib/modulo';
import type { NombreTabla, Tablas } from '../types/models';

describe('código de entregable', () => {
  it('acepta el formato correcto', () => {
    expect(validarCodigo('CHP-1100-GEO-INF-001-RevA', 'Geología')).toEqual([]);
  });
  it('advierte formato inválido y disciplina distinta', () => {
    expect(validarCodigo('CHP-GEO-1', 'Geología')).toHaveLength(1);
    expect(validarCodigo('CHP-1100-MET-INF-001-Rev0', 'Geología')[0]).toMatch(/no coincide/);
  });
});

describe('parseo', () => {
  it('números en formato es y en', () => {
    expect(parsearNumero('1.234,5')).toBe(1234.5);
    expect(parsearNumero('1,234.5')).toBe(1234.5);
    expect(parsearNumero('US$ 12,000')).toBe(12000);
    expect(parsearNumero('45,5 %')).toBe(45.5);
    expect(parsearNumero('1.000.000')).toBe(1000000);
    expect(parsearNumero('')).toBeNull();
  });
  it('fechas', () => {
    expect(parsearFecha('05/03/2026')).toBe('2026-03-05');
    expect(parsearFecha('2026-3-5')).toBe('2026-03-05');
    expect(parsearFecha(new Date(Date.UTC(2026, 2, 5)))).toBe('2026-03-05');
    expect(parsearFecha(46086)).toBe('2026-03-05');
    expect(parsearFecha('mañana')).toBeUndefined();
  });
  it('opciones sin tildes ni mayúsculas', () => {
    const r = validarFila(defEntregables, { codigo: 'X', nombre: 'n', especialidad: 'geologia', estado: 'en revision' });
    expect(r.datos).toMatchObject({ especialidad: 'Geología', estado: 'En revisión' });
  });
  it('rechaza valores fuera de catálogo y avance > 100', () => {
    const r = validarFila(defEntregables, { codigo: 'X', nombre: 'n', especialidad: 'Minería', estado: 'En curso', avance_pct: 120 });
    expect(r.datos).toBeNull();
    expect(r.errores.length).toBe(2);
  });
});

const defs = {
  entregables: defEntregables, perforaciones: defPerforaciones, costos: defCostos, riesgos: defRiesgos,
  cronograma: defCronograma, estado_areas: defEstadoAreas,
} as const;
const DATOS = { ...DATOS_EJEMPLO, cronograma: CRONOGRAMA_INICIAL, estado_areas: ESTADO_AREAS_INICIAL };

describe('round-trip exportar → importar', () => {
  for (const [nombre, def] of Object.entries(defs) as [NombreTabla, ModuloDef<NombreTabla>][]) {
    const filas = DATOS[nombre].map((d, i) => ({ ...d, id: String(i) })) as Tablas[NombreTabla][];
    const reimportar = (crudas: Record<string, unknown>[]) =>
      mapearEncabezados(def, crudas).filas.map(({ valores, esEjemplo }) => validarFila(def, valores, esEjemplo));

    it(`${nombre}: CSV`, () => {
      const { encabezados, datos } = tablaExportable(def, filas);
      const res = reimportar(leerCSV(generarCSV(encabezados, datos)));
      expect(res.every((r) => r.datos)).toBe(true);
      expect(res.map((r) => r.datos)).toEqual(DATOS[nombre]);
    });
    it(`${nombre}: XLSX`, async () => {
      const { encabezados, datos } = tablaExportable(def, filas);
      const buf = await generarXLSX(def.titulo, encabezados, datos);
      const res = reimportar(await leerXLSX(buf));
      expect(res.map((r) => r.datos)).toEqual(DATOS[nombre]);
    });
  }
});
