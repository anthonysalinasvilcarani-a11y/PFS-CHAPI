import { describe, expect, it } from 'vitest';
import {
  actividadAtrasada, agruparPorArea, codigosEnCiclo, construirColumnas, dependenciasDesconocidas,
  parsearDependencias, proximosHitos, rangoAnios, tramo, xDe,
} from '../modules/cronograma/escala';
import { CRONOGRAMA_INICIAL } from '../data/cronogramaInicial';
import { validarFila } from '../lib/campos';
import { defCronograma } from '../modules/cronograma/definicion';
import type { ActividadCronograma } from '../types/models';

const filas = CRONOGRAMA_INICIAL.map((d, i) => ({ ...d, id: String(i) })) as ActividadCronograma[];
const act = (p: Partial<ActividadCronograma>) => ({ ...filas[0], ...p }) as ActividadCronograma;

describe('escala del Gantt', () => {
  it('meses, trimestres, semestres y años como en la lámina', () => {
    const c = construirColumnas(2026, 2031);
    expect(c.filter((x) => x.anio === 2026)).toHaveLength(12);
    expect(c.filter((x) => x.anio === 2028).map((x) => x.etiqueta)).toEqual(['T1', 'T2', 'T3', 'T4']);
    expect(c.filter((x) => x.anio === 2030).map((x) => x.etiqueta)).toEqual(['S1', 'S2']);
    expect(c.filter((x) => x.anio === 2031)).toHaveLength(1);
    expect(c).toHaveLength(12 + 12 + 4 + 4 + 2 + 1);
  });
  it('convierte fechas a posición y respeta el fin inclusivo', () => {
    const c = construirColumnas(2026, 2027);
    expect(xDe(Date.UTC(2026, 0, 1), c, 10)).toBe(0);
    expect(xDe(Date.UTC(2026, 1, 1), c, 10)).toBe(10);
    expect(xDe(Date.UTC(2030, 0, 1), c, 10)).toBe(240);
    const t = tramo(act({ fecha_inicio: '2026-03-01', fecha_fin: '2026-03-31' }), c, 10)!;
    expect(t.x1).toBe(20);
    expect(t.x2).toBe(30);
  });
  it('rango de años de los datos de la lámina', () => {
    expect(rangoAnios(filas, '2026-12-10')).toEqual([2026, 2031]);
    expect(rangoAnios([], '2026-12-10')).toEqual([2026, 2027]);
  });
});

describe('agrupación y dependencias', () => {
  it('agrupa en el orden de la lámina y por orden dentro del área', () => {
    const g = agruparPorArea([...filas].reverse());
    expect(g[0].area).toBe('Exploration Permits');
    expect(g.at(-1)!.area).toBe('Power Line');
    expect(g[1].actividades.map((a) => a.codigo).slice(0, 3)).toEqual(['GEO-01', 'GEO-02', 'GEO-03']);
  });
  it('lee códigos separados por coma, punto y coma o espacios', () => {
    expect(parsearDependencias(' geo-03, CSX-02;MET-01  MET-01')).toEqual(['GEO-03', 'CSX-02', 'MET-01']);
    expect(parsearDependencias('')).toEqual([]);
  });
  it('todas las dependencias de la lámina existen y no hay ciclos', () => {
    expect(filas.flatMap((a) => dependenciasDesconocidas(a, filas))).toEqual([]);
    expect(codigosEnCiclo(filas).size).toBe(0);
    expect(new Set(filas.map((a) => a.codigo)).size).toBe(filas.length);
  });
  it('detecta ciclos', () => {
    const c = codigosEnCiclo([act({ codigo: 'A', depende_de: 'B' }), act({ codigo: 'B', depende_de: 'C' }), act({ codigo: 'C', depende_de: 'A' }), act({ codigo: 'D', depende_de: 'A' })]);
    expect([...c].sort()).toEqual(['A', 'B', 'C']);
  });
});

describe('alertas', () => {
  it('atrasada = fin pasado y avance < 100', () => {
    expect(actividadAtrasada({ fecha_fin: '2026-12-01', avance_pct: 50 }, '2026-12-10')).toBe(true);
    expect(actividadAtrasada({ fecha_fin: '2026-12-01', avance_pct: 100 }, '2026-12-10')).toBe(false);
    expect(actividadAtrasada({ fecha_fin: '2026-12-10', avance_pct: 0 }, '2026-12-10')).toBe(false);
  });
  it('próximos hitos pendientes en orden de fecha', () => {
    expect(proximosHitos(filas, '2026-12-10', 3).map((h) => h.actividad)).toEqual(['MRE Update', 'Geomet Model', 'MEIA Package']);
  });
});

describe('validación de actividades', () => {
  const base = { codigo: 'X-01', actividad: 'a', area: 'Geology', forma: 'Barra', tipo: 'Perforación', fecha_inicio: '2027-01-01', fecha_fin: '2027-02-01' };
  it('acepta una barra válida', () => expect(validarFila(defCronograma, base).errores).toEqual([]));
  it('barra sin inicio, fin antes del inicio, autodependencia y código con espacios', () => {
    expect(validarFila(defCronograma, { ...base, fecha_inicio: '' }).errores).toHaveLength(1);
    expect(validarFila(defCronograma, { ...base, fecha_fin: '2026-01-01' }).errores).toHaveLength(1);
    expect(validarFila(defCronograma, { ...base, depende_de: 'x-01' }).errores).toHaveLength(1);
    expect(validarFila(defCronograma, { ...base, codigo: 'X 01' }).errores).toHaveLength(1);
  });
  it('un hito no necesita inicio', () => expect(validarFila(defCronograma, { ...base, forma: 'Hito', fecha_inicio: '' }).errores).toEqual([]));
});
