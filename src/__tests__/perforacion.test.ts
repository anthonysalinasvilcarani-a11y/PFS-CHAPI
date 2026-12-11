import { describe, expect, it } from 'vitest';
import fixture from './fixtures/dashboard-perforacion.json';
import { resumirPerforacion, tablaPerforacion, tipoDe } from '../lib/perforacionEnVivo';
import { generarCSV, leerCSV } from '../lib/excel';

// Copia recortada de la respuesta real del dashboard de perforación (reporte del 10/12/2026).
const d = resumirPerforacion(fixture);

describe('perforación en vivo', () => {
  it('reconoce los tipos en español e inglés', () => {
    expect(tipoDe('Recurso')).toBe('Recursos');
    expect(tipoDe('Resource')).toBe('Recursos');
    expect(tipoDe('Geometallurgical')).toBe('Geometalúrgicos');
    expect(tipoDe('Hidrogeológico')).toBe('Hidrogeológicos');
    expect(tipoDe('Piezómetro')).toBe('Hidrogeológicos');
    expect(tipoDe('Otro')).toBeNull();
  });
  it('totales iguales al dashboard (119 perforaciones, 80 completadas, 7 en ejecución, 70,7 %)', () => {
    expect(d.totales).toMatchObject({ total: 119, completadas: 80, enEjecucion: 7, pendientes: 32 });
    expect(d.totales.pctMetros).toBeCloseTo(70.7, 1);
    expect(d.maquinas).toMatchObject({ perforando: 7, total: 8 });
    expect(d.corte).toBe('2026-12-10');
  });
  it('por zona y tipo', () => {
    expect(d.zonas.map((z) => z.zona)).toEqual(['Pampa Negra', 'Candelaria', 'Cuprita-Atahualpa']);
    const pn = d.zonas[0];
    expect(pn.porTipo.Recursos).toMatchObject({ total: 28, completadas: 14 });
    expect(pn.porTipo.Geometalúrgicos).toMatchObject({ total: 7, completadas: 2 });
    expect(pn.porTipo.Hidrogeológicos).toMatchObject({ total: 4, completadas: 3, enEjecucion: 1 });
    expect(pn.pctMetros).toBeCloseTo(56.4, 1);
    const cu = d.zonas[2];
    expect(cu.pctMetros).toBeCloseTo(101.3, 1); // incluye gemelos, como el dashboard
    expect(cu.porTipo.Hidrogeológicos).toBeUndefined();
  });
  it('por tipo (todas las zonas)', () => {
    expect(d.porTipo.Recursos).toMatchObject({ total: 95, completadas: 68, enEjecucion: 3, maquinasPerforando: 3 });
    expect(d.porTipo.Geometalúrgicos).toMatchObject({ total: 18, completadas: 9, enEjecucion: 3 });
    expect(d.porTipo.Hidrogeológicos).toMatchObject({ total: 6, completadas: 3, enEjecucion: 1 });
  });
  it('rechaza respuestas sin la forma esperada y tolera campos faltantes', () => {
    expect(() => resumirPerforacion({ hola: 1 })).toThrow(/formato/);
    const r = resumirPerforacion({ tablero: { proyectos: { lista: [{ proyecto: 'Candelaria', tipos: [{ dhType: 'Recurso' }] }] } } });
    expect(r.totales).toMatchObject({ total: 0, pctMetros: 0 });
    expect(r.maquinas.lista).toEqual([]);
  });
  it('exporta una fila por zona × tipo más totales', () => {
    const t = tablaPerforacion(d);
    const filas = leerCSV(generarCSV(t.encabezados, t.datos));
    expect(filas).toHaveLength(7 + 3 + 3 + 1);
    expect(filas.at(-1)).toMatchObject({ Zona: 'Todas', Tipo: 'Total' });
    expect(String(filas.at(-1)!['Perforaciones total'])).toBe('119');
  });
});
