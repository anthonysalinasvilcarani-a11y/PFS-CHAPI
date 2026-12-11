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
  it('% de avance por metros (ejecutado / programado, sin gemelos), por zona y tipo', () => {
    expect(d.zonas.map((z) => z.zona)).toEqual(['Pampa Negra', 'Candelaria', 'Cuprita-Atahualpa']);
    const [pn, ca, cu] = d.zonas;
    // Excepción temporal: PN · Geomet va por número de sondajes (el dashboard solo registra 3 de 7).
    expect(pn.porTipo.Geometalúrgicos).toMatchObject({ total: 7, completadas: 2, completado: false, porNumero: true });
    expect(pn.porTipo.Geometalúrgicos!.pct).toBeCloseTo(28.6, 1);
    // Piezómetros: perforación 100 % (990,3 de 990,3 m) e instalación 3 de 4.
    expect(pn.porTipo.Hidrogeológicos).toMatchObject({ total: 4, completadas: 3, enEjecucion: 1, pct: 100, completado: true, pctInstalacion: 75 });
    expect(cu.porTipo.Geometalúrgicos!.pct).toBeCloseTo(87.9, 1); // igual al dashboard, sin gemelos
    expect(cu.porTipo.Geometalúrgicos!.porNumero).toBeUndefined();
    expect(pn.porTipo.Hidrogeológicos!.porNumero).toBeUndefined();
    expect(cu.porTipo.Hidrogeológicos).toBeUndefined();
    expect(ca.porTipo.Hidrogeológicos).toMatchObject({ total: 2, completadas: 0, pct: 0, pctInstalacion: 0 });
    expect(ca.porTipo.Geometalúrgicos).toBeUndefined();
  });
  it('ningún % pasa de 100: lo perforado de más cuenta como completado', () => {
    const r = resumirPerforacion({ tablero: { proyectos: { lista: [{ proyecto: 'Pampa Negra', tipos: [
      { dhType: 'Geometalúrgico', programado: 1000, ejecutado: 1200, sondajes: { total: 5, completado: 5 } },
      { dhType: 'Hidrogeológico', programado: 1000, ejecutado: 500, sondajes: { total: 2, completado: 1, ejecucion: 1 } },
    ] }] } } });
    const z = r.zonas[0];
    expect(z.porTipo.Geometalúrgicos).toMatchObject({ pct: 100, completado: true, pctInstalacion: 100 });
    expect(z.porTipo.Hidrogeológicos).toMatchObject({ pct: 50, completado: false, pctInstalacion: 50 });
    expect(z.pct).toBe(75); // el exceso de Geomet no infla la zona
  });
  it('por tipo sin Recursos', () => {
    expect(d.porTipo.Geometalúrgicos).toMatchObject({ total: 18, completadas: 9, enEjecucion: 3 });
    expect(d.porTipo.Geometalúrgicos.pct).toBeCloseTo((((2 / 7) * 2129.5 + 2074.4) / (2129.5 + 2360.4)) * 100, 5);
    expect(d.porTipo.Hidrogeológicos).toMatchObject({ total: 6, completadas: 3, enEjecucion: 1, pctInstalacion: 50 });
    expect('Recursos' in d.porTipo).toBe(false);
    expect(d.corte).toBe('2026-12-10');
    const todos = d.zonas.flatMap((z) => Object.values(z.porTipo));
    expect(todos.every((a) => a!.pct <= 100 && a!.pctInstalacion <= 100)).toBe(true);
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
  it('exporta una fila por zona × tipo, con % y cantidades y sin metros', () => {
    const t = tablaPerforacion(d);
    expect(t.encabezados.some((h) => /(^|\s)metros?\b/i.test(h))).toBe(false);
    const filas = leerCSV(generarCSV(t.encabezados, t.datos));
    expect(filas.map((f) => `${f.Zona}|${f.Tipo}`)).toEqual([
      'Pampa Negra|Geometalúrgicos', 'Pampa Negra|Hidrogeológicos', 'Candelaria|Hidrogeológicos', 'Cuprita-Atahualpa|Geometalúrgicos',
    ]);
    expect(filas[0]['Base del %']).toBe('N.º de sondajes (temporal)');
    expect(String(filas[0]['% avance perforación'])).toBe('28,6');
    expect(filas[3]['Base del %']).toBe('Metros');
    expect(String(filas[1]['% avance perforación'])).toBe('100');
    expect(String(filas[1]['% instalación (piezómetros)'])).toBe('75');
    expect(String(filas[3]['% avance perforación'])).toBe('87,9');
    expect(String(filas[3]['Máquinas perforando'])).toBe('3');
  });
});
