import { describe, expect, it } from 'vitest';
import fixture from './fixtures/dashboard-perforacion.json';
import { resumirPerforacion, tablaPerforacion, tipoDe, TIPOS_PERFORACION } from '../lib/perforacionEnVivo';
import { generarCSV, leerCSV } from '../lib/excel';

// Copia recortada de la respuesta real del dashboard de perforación (reporte del 10/12/2026).
const d = resumirPerforacion(fixture);

describe('perforación en vivo (solo Geomet e Hidrogeología)', () => {
  it('reconoce Geomet e Hidro en español e inglés y descarta Recursos', () => {
    expect(TIPOS_PERFORACION).toEqual(['Geometalúrgicos', 'Hidrogeológicos']);
    expect(tipoDe('Geometallurgical')).toBe('Geometalúrgicos');
    expect(tipoDe('Hidrogeológico')).toBe('Hidrogeológicos');
    expect(tipoDe('Piezómetro')).toBe('Hidrogeológicos');
    expect(tipoDe('Recurso')).toBeNull();
    expect(tipoDe('Resource')).toBeNull();
    expect(tipoDe('Otro')).toBeNull();
  });
  it('% de avance = completadas / programadas, por zona y tipo', () => {
    expect(d.zonas.map((z) => z.zona)).toEqual(['Pampa Negra', 'Candelaria', 'Cuprita-Atahualpa']);
    const [pn, ca, cu] = d.zonas;
    expect(pn.porTipo.Geometalúrgicos).toMatchObject({ total: 7, completadas: 2 });
    expect(pn.porTipo.Geometalúrgicos!.pct).toBeCloseTo(28.6, 1);
    expect(pn.porTipo.Hidrogeológicos).toMatchObject({ total: 4, completadas: 3, enEjecucion: 1, pct: 75 });
    expect(pn).toMatchObject({ total: 11, completadas: 5 });
    expect(cu.porTipo.Geometalúrgicos!.pct).toBeCloseTo(63.6, 1);
    expect(cu.porTipo.Hidrogeológicos).toBeUndefined();
    expect(ca).toMatchObject({ total: 2, completadas: 0, pct: 0 });
    expect(ca.porTipo.Geometalúrgicos).toBeUndefined();
    expect(d.zonas.every((z) => TIPOS_PERFORACION.every((t) => (z.porTipo[t]?.pct ?? 0) <= 100))).toBe(true);
  });
  it('por tipo y totales sin Recursos', () => {
    expect(d.porTipo.Geometalúrgicos).toMatchObject({ total: 18, completadas: 9, enEjecucion: 3, pct: 50 });
    expect(d.porTipo.Hidrogeológicos).toMatchObject({ total: 6, completadas: 3, enEjecucion: 1, pct: 50 });
    expect(d.totales).toMatchObject({ total: 24, completadas: 12, pct: 50 });
    expect('Recursos' in d.porTipo).toBe(false);
    expect(d.corte).toBe('2026-12-10');
  });
  it('solo máquinas Geomet e Hidro, con alerta para las que no perforan', () => {
    expect(d.maquinas).toMatchObject({ perforando: 4, total: 5 });
    expect(d.maquinas.lista.every((m) => m.tipo !== null)).toBe(true);
    expect(d.alertas.map((a) => a.titulo)).toEqual([
      'N18A (Geometalúrgicos, Cuprita-Atahualpa) sin perforar',
      'Candelaria · Hidrogeológicos: sin avance',
    ]);
  });
  it('rechaza respuestas sin la forma esperada y tolera campos faltantes', () => {
    expect(() => resumirPerforacion({ hola: 1 })).toThrow(/formato/);
    const r = resumirPerforacion({ tablero: { proyectos: { lista: [{ proyecto: 'Candelaria', tipos: [{ dhType: 'Recurso' }] }] } } });
    expect(r.zonas).toEqual([]);
    expect(r.totales).toMatchObject({ total: 0, pct: 0 });
    expect(r.maquinas.lista).toEqual([]);
  });
  it('exporta una fila por zona × tipo, sin totales', () => {
    const t = tablaPerforacion(d);
    const filas = leerCSV(generarCSV(t.encabezados, t.datos));
    expect(filas).toHaveLength(4);
    expect(filas.map((f) => `${f.Zona}|${f.Tipo}`)).toEqual([
      'Pampa Negra|Geometalúrgicos', 'Pampa Negra|Hidrogeológicos', 'Candelaria|Hidrogeológicos', 'Cuprita-Atahualpa|Geometalúrgicos',
    ]);
    expect(String(filas[3]['Máquinas perforando'])).toBe('3');
  });
});
