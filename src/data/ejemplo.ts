// DATOS DE EJEMPLO – NO SON DATOS REALES DEL PROYECTO.
// Todas las filas llevan es_ejemplo = true y el prefijo "[EJEMPLO]" en su texto principal.
import type { Entregable, Nueva, Registro, Tablas, TablaConEjemplo } from '../types/models';

const E = '[EJEMPLO] ';

const entregables: Nueva<Entregable>[] = [
  ['CHP-1100-GEO-BDD-001-RevB', 'Base de datos de sondajes validada', 'Geología', 'J. Quispe', '2026-03-02', '2026-07-31', '2026-08-10', 100, 6, 'Aprobado'],
  ['CHP-1100-GEO-MOD-002-RevA', 'Modelo geológico 3D Pampa Negra', 'Geología', 'J. Quispe', '2026-06-01', '2026-11-30', null, 80, 8, 'En curso'],
  ['CHP-1100-GEO-INF-003-Rev0', 'Estimación de recursos minerales', 'Geología', 'M. Huamán', '2026-10-01', '2027-02-28', null, 15, 10, 'En curso'],
  ['CHP-1200-HID-INF-001-RevA', 'Línea base hidrogeológica', 'Hidrogeología', 'R. Flores', '2026-04-01', '2026-10-31', null, 70, 5, 'Atrasado'],
  ['CHP-1200-HID-MOD-002-Rev0', 'Modelo numérico de flujo subterráneo', 'Hidrogeología', 'R. Flores', '2026-11-01', '2027-03-31', null, 5, 5, 'En curso'],
  ['CHP-1300-GMC-INF-001-RevA', 'Caracterización geomecánica de taludes', 'Geomecánica', 'L. Torres', '2026-05-01', '2026-12-15', null, 60, 6, 'En curso'],
  ['CHP-1300-GMC-MEM-002-Rev0', 'Diseño de pilas de lixiviación – estabilidad', 'Geomecánica', 'L. Torres', '2027-01-04', '2027-04-30', null, 0, 4, 'No iniciado'],
  ['CHP-1400-MET-INF-001-RevB', 'Pruebas de lixiviación en columnas – fase 1', 'Metalurgia', 'C. Mendoza', '2026-03-15', '2026-09-30', '2026-10-05', 100, 8, 'Aprobado'],
  ['CHP-1400-MET-INF-002-RevA', 'Pruebas de lixiviación en columnas – fase 2', 'Metalurgia', 'C. Mendoza', '2026-10-01', '2027-03-31', null, 25, 8, 'En curso'],
  ['CHP-1500-PRO-CRT-001-RevA', 'Criterios de diseño de procesos SX-EW', 'Procesos', 'A. Rojas', '2026-07-01', '2026-11-30', null, 90, 5, 'En revisión'],
  ['CHP-1500-PRO-PLN-002-Rev0', 'Diagramas de flujo y balance de masa', 'Procesos', 'A. Rojas', '2026-11-15', '2027-03-15', null, 10, 6, 'En curso'],
  ['CHP-1600-INF-PLN-001-Rev0', 'Disposición general de instalaciones', 'Infraestructura', 'D. Castillo', '2026-12-01', '2027-04-30', null, 5, 6, 'En curso'],
  ['CHP-1600-INF-INF-002-Rev0', 'Estudio de abastecimiento de agua y energía', 'Infraestructura', 'D. Castillo', '2027-01-15', '2027-05-15', null, 0, 4, 'No iniciado'],
  ['CHP-1700-AMB-INF-001-RevA', 'Línea base ambiental y social', 'Ambiental', 'P. Salazar', '2026-03-01', '2027-01-31', null, 65, 7, 'En curso'],
  ['CHP-1800-COS-EST-001-Rev0', 'Estimado de CAPEX y OPEX (±25 %)', 'Costos', 'G. Vargas', '2027-02-01', '2027-06-15', null, 0, 12, 'No iniciado'],
].map(([codigo, nombre, especialidad, responsable, fecha_inicio, fecha_fin_plan, fecha_fin_real, avance_pct, peso, estado]) => ({
  codigo, nombre: E + nombre, especialidad, responsable, fecha_inicio, fecha_fin_plan, fecha_fin_real,
  avance_pct, peso, estado, es_ejemplo: true,
  etapa: 'PFS', disciplina: '', tipo_doc: String(codigo).includes('-PLN-') ? 'Plano' : 'Documento',
  revision: String(codigo).split('-Rev')[1] ?? '', area: '',
})) as Nueva<Entregable>[];

const riesgos: Nueva<Registro>[] = [
  ['Riesgo', 'Recuperación metalúrgica menor a la esperada en mineral mixto', 'Metalurgia', 'C. Mendoza', '2026-08-12', '2027-01-31', 'Alto', 'Abierto', 'MIN-2026-014'],
  ['Riesgo', 'Retraso en permisos de uso de agua', 'Hidrogeología', 'R. Flores', '2026-06-20', '2026-12-31', 'Alto', 'En proceso', 'MIN-2026-009'],
  ['Riesgo', 'Disponibilidad de equipos de perforación en temporada de lluvias', 'Geología', 'J. Quispe', '2026-09-05', '2027-02-15', 'Medio', 'Abierto', 'MIN-2026-018'],
  ['Riesgo', 'Inestabilidad de taludes en zona Cuprita', 'Geomecánica', 'L. Torres', '2026-07-10', '2026-11-30', 'Medio', 'En proceso', 'MIN-2026-012'],
  ['Riesgo', 'Conflicto social con comunidades vecinas', 'Ambiental', 'P. Salazar', '2026-04-15', '2027-06-30', 'Bajo', 'Abierto', 'MIN-2026-005'],
  ['RFI', 'Confirmar densidad aparente por litología para la estimación', 'Geología', 'M. Huamán', '2026-11-03', '2026-11-20', 'Medio', 'Abierto', 'MIN-2026-021'],
  ['RFI', 'Definir granulometría de diseño para las pilas', 'Procesos', 'A. Rojas', '2026-10-22', '2026-12-20', 'Alto', 'Abierto', 'MIN-2026-020'],
  ['RFI', 'Ubicación preliminar de la planta SX-EW', 'Infraestructura', 'D. Castillo', '2026-09-30', '2026-10-31', 'Bajo', 'Cerrado', 'MIN-2026-019'],
  ['Acuerdo', 'Enviar duplicados de control al laboratorio secundario (5 %)', 'Geología', 'J. Quispe', '2026-05-18', '2026-06-30', 'Medio', 'Cerrado', 'MIN-2026-007'],
  ['Acuerdo', 'Reunión semanal de avance PFS los martes', null, 'G. Vargas', '2026-03-10', '2026-03-17', 'Bajo', 'Cerrado', 'MIN-2026-001'],
].map(([tipo, descripcion, especialidad, responsable, fecha, fecha_limite, nivel, estado, ref_minuta]) => ({
  tipo, descripcion: E + descripcion, especialidad, responsable, fecha, fecha_limite, nivel, estado,
  ref_minuta, es_ejemplo: true,
})) as Nueva<Registro>[];

export const DATOS_EJEMPLO: { [K in TablaConEjemplo]: Nueva<Tablas[K]>[] } = {
  entregables,
  riesgos,
};
