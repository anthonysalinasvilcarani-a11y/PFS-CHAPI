// CRONOGRAMA MACRO DE LA PFS – DATOS REALES transcritos de la lámina "Macro PFS Schedule".
// Las fechas son aproximadas al mes (leídas del gráfico); el editor las ajusta en la app.
// Si cambias estas filas, vuelve a generar supabase/migracion_cronograma.sql con:
//   node scripts/generar-sql-cronograma.mjs
import type { ActividadCronograma, NotaEstado, Nueva } from '../types/models';
import type { AreaCronograma, TipoActividad } from '../config/catalogos';

type Fila = [codigo: string, actividad: string, forma: 'B' | 'H', tipo: TipoActividad, inicio: string | null, fin: string, avance: number, depende?: string];

const LIC: TipoActividad = 'Licitación';
const PERM: TipoActividad = 'Permisos ambientales';
const PERF: TipoActividad = 'Perforación';
const DATA: TipoActividad = 'Modelo 3D, ensayos, QAQC';
const ING: TipoActividad = 'Estudios de ingeniería';
const MET: TipoActividad = 'Pruebas metalúrgicas';
const DEV: TipoActividad = 'Desarrollo / evaluación';

const AREAS: [AreaCronograma, string, Fila[]][] = [
  ['Exploration Permits', 'MPC', [
    ['EXP-01', 'FTA', 'B', PERM, '2026-06-01', '2026-07-18', 100],
    ['EXP-02', 'Approved', 'B', ING, '2026-07-19', '2026-10-27', 100, 'EXP-01'],
    ['EXP-03', 'Tender', 'B', LIC, '2026-06-01', '2026-07-31', 100],
    ['EXP-04', 'DIA', 'B', PERM, '2026-08-01', '2027-03-24', 60, 'EXP-03'],
    ['EXP-05', 'Approved', 'B', ING, '2027-03-25', '2027-05-15', 0, 'EXP-04'],
  ]],
  ['Geology', 'GEODESIA', [
    ['GEO-01', 'Cuprita + Atahualpa', 'B', PERF, '2026-02-01', '2026-08-31', 100],
    ['GEO-02', 'Geomet (Cuprita + Atahualpa)', 'B', PERF, '2026-09-01', '2026-10-31', 100, 'GEO-01'],
    ['GEO-03', 'Data (Cuprita + Atahualpa)', 'B', DATA, '2026-11-01', '2026-12-31', 60, 'GEO-02'],
    ['GEO-04', 'Pampa Negra', 'B', PERF, '2026-12-01', '2026-12-31', 30],
    ['GEO-05', 'Geomet (Pampa Negra)', 'B', PERF, '2027-01-01', '2027-02-06', 0, 'GEO-04'],
    ['GEO-06', 'Data (Pampa Negra)', 'B', DATA, '2027-02-07', '2027-02-24', 0, 'GEO-05'],
    ['GEO-07', 'Candelaria', 'B', PERF, '2026-10-16', '2026-12-31', 50, 'EXP-02'],
    ['GEO-08', 'Geomet (Candelaria)', 'B', PERF, '2027-01-01', '2027-02-06', 0, 'GEO-07'],
    ['GEO-09', 'Data (Candelaria)', 'B', DATA, '2027-02-07', '2027-02-24', 0, 'GEO-08'],
    ['GEO-10', 'Structural Geo Mapping', 'H', DATA, null, '2026-10-10', 100],
  ]],
  ['PEA', 'STANTEC', [
    ['PEA-01', 'PEA', 'B', ING, '2026-03-01', '2026-06-24', 100],
  ]],
  ['Conceptual SX-EW', 'HLC', [
    ['CSX-01', 'SX-EW', 'B', ING, '2026-05-01', '2026-07-31', 100, 'PEA-01'],
    ['CSX-02', 'CH-LIX-PZ', 'B', ING, '2026-09-01', '2026-12-18', 86],
  ]],
  ['Metallurgical Tests', 'MPC', [
    ['MET-01', 'Cuprita + Atahualpa', 'B', MET, '2026-11-25', '2027-04-30', 5, 'GEO-03, CSX-02'],
    ['MET-02', 'Pampa Negra', 'B', MET, '2027-01-01', '2027-06-30', 0, 'GEO-06'],
    ['MET-03', 'Candelaria', 'B', MET, '2026-11-25', '2027-05-31', 0, 'GEO-09'],
    ['MET-04', 'Geomet Model', 'H', MET, null, '2027-06-07', 0, 'MET-01, MET-02, MET-03'],
  ]],
  ['Geotech', 'TBD', [
    ['GTC-01', 'Geotech DDH', 'B', DEV, '2026-11-25', '2027-03-15', 10, 'GEO-09'],
    ['GTC-02', 'Geotech Model & Logging', 'B', DEV, '2026-11-25', '2027-06-30', 5],
  ]],
  ['Hydrogeology', 'AMPHOS', [
    ['HYD-01', 'South Zone, Conceptual Model', 'B', DEV, '2026-04-01', '2026-10-12', 100],
    ['HYD-02', 'Numerical Model', 'B', DEV, '2026-10-13', '2027-07-31', 5, 'HYD-03'],
    ['HYD-03', '05 Anex', 'H', DEV, null, '2026-10-12', 100, 'HYD-01'],
  ]],
  ['Pre-Feasibility', 'TBD', [
    ['PFS-01', 'Tender', 'B', LIC, '2026-06-16', '2026-12-27', 90],
    ['PFS-02', 'Common ToR / MRE / PFS', 'B', ING, '2026-12-28', '2027-10-18', 0, 'PFS-01'],
    ['PFS-03', 'MRE Update', 'H', DATA, null, '2027-04-19', 0, 'GEO-03, GEO-06, GEO-09'],
    ['PFS-04', 'MEIA Package', 'H', PERM, null, '2027-10-18', 0, 'PFS-02'],
    ['PFS-05', 'NI 43-101 Report', 'H', ING, null, '2027-11-01', 0, 'PFS-02'],
  ]],
  ['MEIAd', 'MPC', [
    ['MEI-01', 'Tender', 'B', LIC, '2026-06-07', '2026-11-30', 100],
    ['MEI-02', 'Support and Follow Up', 'B', PERM, '2027-01-01', '2027-05-31', 0],
    ['MEI-03', 'Development', 'B', PERM, '2027-01-01', '2028-03-31', 0, 'MEI-01'],
    ['MEI-04', 'Evaluation', 'B', PERM, '2028-04-01', '2029-09-30', 0, 'MEI-03'],
    ['MEI-05', 'Construction & Authorization', 'B', DEV, '2030-07-01', '2031-11-30', 0],
    ['MEI-06', 'Layout Definition', 'H', PERM, null, '2026-07-13', 100],
    ['MEI-07', 'Presentation DP & BL', 'H', PERM, null, '2027-11-01', 0, 'PFS-04'],
    ['MEI-08', 'Approved', 'H', PERM, null, '2028-04-15', 0, 'MEI-03'],
    ['MEI-09', 'PCM Approved', 'H', PERM, null, '2029-11-05', 0, 'MEI-04'],
    ['MEI-10', 'Production Start', 'H', DEV, null, '2030-04-01', 0],
  ]],
  ['Power Line', 'MPC', [
    ['PWL-01', 'Engineering Power Line FS', 'B', DEV, '2026-12-01', '2027-06-30', 0],
    ['PWL-02', 'Evaluation & Development ITS', 'B', DEV, '2027-07-01', '2028-03-31', 0, 'PWL-01'],
    ['PWL-03', 'Evaluation & Development ITM', 'B', DEV, '2028-07-01', '2028-12-31', 0, 'PWL-02'],
    ['PWL-04', 'Upgrade Power Line', 'B', DEV, '2029-02-01', '2029-08-07', 0, 'PWL-03'],
  ]],
];

export const CRONOGRAMA_INICIAL: Nueva<ActividadCronograma>[] = AREAS.flatMap(([area, responsable, filas]) =>
  filas.map(([codigo, actividad, forma, tipo, inicio, fin, avance, depende], i) => ({
    codigo,
    area,
    responsable,
    actividad,
    forma: forma === 'H' ? ('Hito' as const) : ('Barra' as const),
    tipo,
    fecha_inicio: inicio,
    fecha_fin: fin,
    avance_pct: avance,
    orden: i + 1,
    depende_de: depende ?? '',
    es_ejemplo: false,
  })),
);

const F = '2026-12-09';
export const ESTADO_AREAS_INICIAL: Nueva<NotaEstado>[] = [
  ['FTA', 'Se coordina la ejecución de 11 taladros pendientes.'],
  ['DIA', 'Definición de puntos y plataformas por parte de Geología y MMAA.'],
  ['Explodrilling', '3 equipos en mina en ejecución (2 en HQ y 1 en PQ).'],
  ['Conceptual', 'Fin al 18-dic. Planos de chancado en Rev. 0; pendiente planos de tuberías en Rev. B.'],
  ['Metalurgia', 'Se enviaron muestras de 2 sondajes en PQ de Cuprita–Atahualpa.'],
  ['Geotecnia', 'Logueo geomecánico (PN 47 %, Cu-Ata 98 %, CN 59 %). Revisión de RFI N1 con Geoconsultora.'],
  ['Hidrogeología', 'Piezómetros instalados (Casagrande 1; CV 2). Modelo conceptual Zona Sur en Rev. 0.'],
  ['PFS', 'En cierre de contrato, fecha prevista 27/12.'],
].map(([tema, nota], i) => ({ tema, nota, fecha: F, orden: i + 1, es_ejemplo: false }));
