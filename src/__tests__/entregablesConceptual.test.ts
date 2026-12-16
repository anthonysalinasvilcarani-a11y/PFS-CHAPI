import { describe, expect, it } from 'vitest';
import { ENTREGABLES_CONCEPTUAL } from '../data/entregablesConceptual';
import { defEntregables } from '../modules/entregables/definicion';
import { ESPECIALIDADES } from '../config/catalogos';

describe('Estudio Conceptual (listado HLC GI41301005-000-99-LD-001 Rev. 0)', () => {
  const L = ENTREGABLES_CONCEPTUAL;
  it('cuadra con el resumen del listado: 17 documentos y 26 planos', () => {
    expect(L).toHaveLength(43);
    expect(L.filter((e) => e.tipo_doc === 'Documento')).toHaveLength(17);
    expect(L.filter((e) => e.tipo_doc === 'Plano')).toHaveLength(26);
    const cuenta = (d: string, t: string) => L.filter((e) => e.disciplina === d && e.tipo_doc === t).length;
    expect([cuenta('Generales', 'Documento'), cuenta('Generales', 'Plano')]).toEqual([7, 1]);
    expect([cuenta('Movimiento de tierras', 'Documento'), cuenta('Movimiento de tierras', 'Plano')]).toEqual([0, 9]);
    expect([cuenta('Procesos', 'Documento'), cuenta('Procesos', 'Plano')]).toEqual([7, 5]);
    expect([cuenta('Mecánica', 'Documento'), cuenta('Mecánica', 'Plano')]).toEqual([1, 9]);
    expect([cuenta('Eléctrica', 'Documento'), cuenta('Eléctrica', 'Plano')]).toEqual([2, 2]);
  });
  it('todos en Rev. 0, aprobados al 100 %, con código único y especialidad válida', () => {
    expect(new Set(L.map((e) => e.codigo)).size).toBe(43);
    for (const e of L) {
      expect(e).toMatchObject({ etapa: 'Conceptual', revision: '0', avance_pct: 100, estado: 'Aprobado', fecha_fin_real: '2026-10-08' });
      expect(e.codigo).toMatch(/^GI41301005-\d{3}-\d{2}-[A-Z]+-\d{3}$/);
      expect(ESPECIALIDADES).toContain(e.especialidad);
    }
  });
  it('no avisa por el formato de código Quilla (se implementó en la PFS)', () => {
    for (const e of L) expect(defEntregables.advertencias!(e as never)).toEqual([]);
    expect(defEntregables.advertencias!({ ...L[0], etapa: 'PFS' } as never).length).toBeGreaterThan(0);
  });
});
