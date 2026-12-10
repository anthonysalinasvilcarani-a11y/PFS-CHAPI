// DATOS DE EJEMPLO – NO SON DATOS REALES DEL PROYECTO.
// Todas las filas llevan es_ejemplo = true y el prefijo "[EJEMPLO]" en su texto principal.
import type { Costo, Entregable, Nueva, Perforacion, Registro, Tablas, TablaConEjemplo } from '../types/models';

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
})) as Nueva<Entregable>[];

const perforaciones: Nueva<Perforacion>[] = [
  ['Pampa Negra', 'PN-DDH-001', 'DDH', 350, 350, 'Completado', 175, 175, 'ALS'],
  ['Pampa Negra', 'PN-DDH-002', 'DDH', 400, 400, 'Completado', 200, 160, 'ALS'],
  ['Pampa Negra', 'PN-RC-003', 'RC', 250, 180, 'En ejecución', 90, 40, 'SGS'],
  ['Pampa Negra', 'PN-RC-004', 'RC', 250, 0, 'Programado', 0, 0, 'SGS'],
  ['Candelaria', 'CA-DDH-001', 'DDH', 300, 300, 'Completado', 150, 150, 'Certimin'],
  ['Candelaria', 'CA-RC-002', 'RC', 200, 120, 'En ejecución', 60, 20, 'Certimin'],
  ['Candelaria', 'CA-RC-003', 'RC', 200, 0, 'Programado', 0, 0, 'Certimin'],
  ['Cuprita-Atahualpa', 'CU-DDH-001', 'DDH', 450, 450, 'Completado', 220, 200, 'ALS'],
  ['Cuprita-Atahualpa', 'CU-DDH-002', 'DDH', 450, 210, 'Suspendido', 100, 60, 'ALS'],
  ['Cuprita-Atahualpa', 'CU-RC-003', 'RC', 300, 0, 'Programado', 0, 0, 'SGS'],
  ['Cuprita UG', 'CUG-DDH-001', 'DDH', 500, 280, 'En ejecución', 140, 50, 'Bureau Veritas'],
  ['Cuprita UG', 'CUG-DDH-002', 'DDH', 500, 0, 'Programado', 0, 0, 'Bureau Veritas'],
].map(([zona, sondaje, tipo, metros_plan, metros_ejec, estado, muestras_enviadas, muestras_resultados, laboratorio]) => ({
  zona, sondaje: `${sondaje} (ejemplo)`, tipo, metros_plan, metros_ejec, estado, muestras_enviadas,
  muestras_resultados, laboratorio, es_ejemplo: true,
})) as Nueva<Perforacion>[];

const costos: Nueva<Costo>[] = [
  ['Perforación diamantina (DDH)', 'Geología', 'Perforadora Andina SAC', 650000, 600000, 420000],
  ['Perforación de aire reverso (RC)', 'Geología', 'Perforadora Andina SAC', 280000, 250000, 95000],
  ['Análisis químicos de muestras', 'Geología', 'ALS Perú', 120000, 90000, 61000],
  ['Modelamiento y estimación de recursos', 'Geología', 'Consultora GeoMin', 95000, 95000, 40000],
  ['Piezómetros y pruebas de bombeo', 'Hidrogeología', 'HidroAndes', 140000, 120000, 98000],
  ['Logueo geotécnico y ensayos de laboratorio', 'Geomecánica', 'GeoTec Lab', 85000, 70000, 52000],
  ['Pruebas metalúrgicas en columnas', 'Metalurgia', 'Laboratorio Metalúrgico Sur', 210000, 210000, 160000],
  ['Ingeniería de procesos SX-EW', 'Procesos', 'Ingeniería Pacífico', 160000, 80000, 35000],
  ['Ingeniería de infraestructura', 'Infraestructura', 'Ingeniería Pacífico', 130000, 40000, 8000],
  ['Línea base ambiental y social', 'Ambiental', 'EcoConsult', 180000, 180000, 125000],
  ['Estimado de costos CAPEX/OPEX', 'Costos', 'Costos & Proyectos', 75000, 0, 0],
  ['Topografía y fotogrametría', 'Infraestructura', 'TopoDron', 45000, 45000, 48500],
].map(([partida, especialidad, proveedor, presupuesto_usd, comprometido_usd, ejecutado_usd]) => ({
  partida: E + partida, especialidad, proveedor, presupuesto_usd, comprometido_usd, ejecutado_usd, es_ejemplo: true,
})) as Nueva<Costo>[];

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
  perforaciones,
  costos,
  riesgos,
};
