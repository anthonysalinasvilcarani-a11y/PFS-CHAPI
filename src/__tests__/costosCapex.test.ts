import { describe, expect, it } from 'vitest';
import { PRESUPUESTO_BASE } from '../data/presupuestoBase';
import {
  conTotales, curvaSCostos, deEtapa, leerTablaCapex, mensualAnio, mesesPendientes, periodosDe, planAcumulado, planAnio,
  porCentroCosto, resumenCapex, tablaCapex, ultimoMesConReal,
} from '../lib/costosCapex';
import { generarCSV, leerCSV } from '../lib/excel';
import type { Costo } from '../types/models';

const filas = PRESUPUESTO_BASE.map((d, i) => ({ ...d, id: String(i), created_at: '', updated_at: '' })) as Costo[];
const pfs = deEtapa(filas, 'PFS');
const fs = deEtapa(filas, 'FS');

describe('presupuesto base CHP-1311 Rv00', () => {
  it('cuadra con el Excel', () => {
    expect(pfs).toHaveLength(23);
    expect(fs).toHaveLength(10);
    const r = resumenCapex(pfs, '2026-12-11');
    expect(r.presupuesto).toBeCloseTo(8451174.68, 1);
    expect(r.ejecutado).toBeCloseTo(694992.38, 1);
    expect(fs.reduce((s, c) => s + c.presupuesto_usd, 0)).toBeCloseTo(3135000, 1);
    expect(planAnio(pfs, '2026')).toBeCloseTo(939182, 0);
    expect(planAnio(pfs, '2027')).toBeCloseTo(5984119.7, 0);
    expect(porCentroCosto(pfs)).toHaveLength(8);
    for (const c of filas) expect(Object.values(c.plan_mensual).reduce((s, v) => s + v, 0)).toBeCloseTo(c.presupuesto_usd, 1);
  });
  it('real hasta oct-26: plan acumulado igual al real, nov-26 pendiente', () => {
    const r = resumenCapex(pfs, '2026-12-11');
    expect(ultimoMesConReal(pfs)).toBe('2026-10');
    expect(r.planAcumulado).toBeCloseTo(r.ejecutado, 1);
    expect(r.desviacion).toBeCloseTo(0, 1);
    expect(mesesPendientes(pfs, '2026-12-11')).toEqual(['2026-11']);
    expect(mesesPendientes(pfs, '2026-11-20')).toEqual([]);
    expect(periodosDe(pfs).slice(-3)).toEqual(['2028', '2029', '2030']);
  });
  it('registrar el real de un mes actualiza ejecutado, curva S y pendientes', () => {
    const mod = pfs.map((c) => ({ ...c, ...conTotales({ plan_mensual: c.plan_mensual, real_mensual: { ...c.real_mensual, '2026-11': c.partida === 'Flight ticket' ? 1000 : 0 } }) }));
    const r = resumenCapex(mod, '2026-12-11');
    expect(r.ejecutado).toBeCloseTo(694992.38 + 1000, 1);
    expect(r.ultimoMes).toBe('2026-11');
    expect(r.pendientes).toEqual([]);
    expect(r.planAcumulado).toBeCloseTo(planAcumulado(pfs, '2026-11'), 1);
    const nov = mensualAnio(mod, '2026')[10];
    expect(nov).toMatchObject({ periodo: '2026-11', real: 1000 });
    const curva = curvaSCostos(mod);
    expect(curva.find((p) => p.periodo === '2026-11')!.real).toBeCloseTo(695992.38, 1);
    expect(curva.find((p) => p.periodo === '2026-12')!.real).toBeNull();
    expect(curva.at(-1)!.plan).toBeCloseTo(8451174.68, 1);
  });
  it('exporta e importa con columnas por mes sin perder datos', () => {
    const t = tablaCapex(filas);
    expect(t.encabezados).toContain('Plan 2026-01');
    expect(t.encabezados).toContain('Plan 2030');
    expect(t.encabezados).toContain('Real 2026-10');
    expect(t.encabezados).not.toContain('Real 2026-11');
    const { partidas, errores } = leerTablaCapex(leerCSV(generarCSV(t.encabezados, t.datos)));
    expect(errores).toEqual([]);
    expect(partidas).toHaveLength(33);
    partidas.forEach((p, i) => {
      expect(p.plan_mensual).toEqual(filas[i].plan_mensual);
      expect(p.real_mensual).toEqual(filas[i].real_mensual);
      expect(p.presupuesto_usd).toBeCloseTo(filas[i].presupuesto_usd, 1);
      expect(p).toMatchObject({ etapa: filas[i].etapa, centro_costo: filas[i].centro_costo, especialidad: filas[i].especialidad });
    });
  });
  it('rechaza montos y especialidades no válidos al importar', () => {
    const r = leerTablaCapex([{ Etapa: 'PFS', Partida: 'X', Especialidad: 'Otra', 'Plan 2026-01': 'abc' }]);
    expect(r.errores).toHaveLength(2);
  });
});
