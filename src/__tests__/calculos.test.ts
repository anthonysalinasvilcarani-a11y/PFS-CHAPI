import { describe, expect, it } from 'vitest';
import {
  avancePonderado, curvaS, fraccionPlanificada, fraccionReal, metrosPorZona, ms, registroVencido, totalesCostos,
} from '../lib/calculos';
import type { Costo, Entregable, Perforacion, Registro } from '../types/models';

const ent = (p: Partial<Entregable>): Entregable => ({
  id: 'x', es_ejemplo: false, codigo: 'C', nombre: 'n', especialidad: 'Geología', responsable: '', fecha_inicio: '2026-01-01',
  fecha_fin_plan: '2026-01-11', fecha_fin_real: null, avance_pct: 0, peso: 1, estado: 'En curso', ...p,
});

describe('avance ponderado', () => {
  it('pondera por peso', () => {
    expect(avancePonderado([ent({ avance_pct: 100, peso: 3 }), ent({ avance_pct: 0, peso: 1 })])).toBe(75);
  });
  it('devuelve 0 sin pesos', () => {
    expect(avancePonderado([])).toBe(0);
    expect(avancePonderado([ent({ peso: 0, avance_pct: 50 })])).toBe(0);
  });
});

describe('curva S', () => {
  it('planificado lineal entre inicio y fin', () => {
    const e = ent({});
    expect(fraccionPlanificada(e, ms('2025-12-01')!)).toBe(0);
    expect(fraccionPlanificada(e, ms('2026-01-06')!)).toBeCloseTo(0.5);
    expect(fraccionPlanificada(e, ms('2026-02-01')!)).toBe(1);
  });
  it('real alcanza el avance actual a hoy', () => {
    const e = ent({ avance_pct: 40 });
    const hoy = ms('2026-01-11')!;
    expect(fraccionReal(e, hoy, hoy)).toBeCloseTo(0.4);
    expect(fraccionReal(e, ms('2026-01-06')!, hoy)).toBeCloseTo(0.2);
  });
  it('genera puntos sin real a futuro y termina en 100 % planificado', () => {
    const c = curvaS([ent({ avance_pct: 50 })], { id: 1, fecha_inicio_pfs: '2026-01-01', fecha_fin_pfs: '2026-03-01' }, '2026-01-20');
    expect(c[0].fecha).toBe('2026-01-01');
    expect(c.at(-1)!.planificado).toBe(100);
    expect(c.at(-1)!.real).toBeNull();
    expect(c.find((p) => p.fecha === '2026-01-20')!.real).toBeCloseTo(50);
  });
});

describe('perforaciones y costos', () => {
  it('agrega metros por zona', () => {
    const p = (zona: Perforacion['zona'], plan: number, ejec: number) =>
      ({ zona, metros_plan: plan, metros_ejec: ejec } as Perforacion);
    const r = metrosPorZona([p('Candelaria', 100, 50), p('Candelaria', 100, 100), p('Pampa Negra', 10, 0)]);
    expect(r.find((z) => z.zona === 'Candelaria')).toMatchObject({ plan: 200, ejec: 150, pct: 75 });
    expect(r).toHaveLength(4);
  });
  it('calcula saldo y % ejecutado', () => {
    const t = totalesCostos([{ presupuesto_usd: 1000, comprometido_usd: 800, ejecutado_usd: 250 } as Costo]);
    expect(t).toMatchObject({ saldo: 750, disponible: 200, pctEjecutado: 25 });
  });
  it('detecta registros vencidos', () => {
    const r = { estado: 'Abierto', fecha_limite: '2026-01-01' } as Registro;
    expect(registroVencido(r, '2026-02-01')).toBe(true);
    expect(registroVencido({ ...r, estado: 'Cerrado' }, '2026-02-01')).toBe(false);
  });
});
