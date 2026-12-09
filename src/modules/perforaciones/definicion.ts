import { ESTADOS_PERFORACION, LABORATORIOS_SUGERIDOS, TIPOS_SONDAJE, ZONAS } from '../../config/catalogos';
import type { ModuloDef } from '../../lib/modulo';
import { pct, totalesPerforacion } from '../../lib/calculos';
import { fmtNum, fmtPct } from '../../lib/formato';

export const defPerforaciones: ModuloDef<'perforaciones'> = {
  tabla: 'perforaciones',
  titulo: 'Perforaciones y muestras',
  descripcion: 'Avance de sondajes DDH/RC por zona y seguimiento de muestras enviadas a laboratorio.',
  singular: 'sondaje',
  archivo: 'perforaciones_pfs_chapi',
  campos: [
    { key: 'sondaje', etiqueta: 'Sondaje', tipo: 'texto', requerido: true, placeholder: 'PN-DDH-001', principal: true },
    { key: 'zona', etiqueta: 'Zona', tipo: 'opcion', opciones: ZONAS, requerido: true },
    { key: 'tipo', etiqueta: 'Tipo', tipo: 'opcion', opciones: TIPOS_SONDAJE, requerido: true },
    { key: 'metros_plan', etiqueta: 'M. planificados', tipo: 'numero', min: 0 },
    { key: 'metros_ejec', etiqueta: 'M. ejecutados', tipo: 'numero', min: 0 },
    { key: 'estado', etiqueta: 'Estado', tipo: 'opcion', opciones: ESTADOS_PERFORACION, requerido: true },
    { key: 'muestras_enviadas', etiqueta: 'Muestras enviadas', tipo: 'entero', min: 0, ocultoEnTabla: true },
    { key: 'muestras_resultados', etiqueta: 'Muestras con resultados', tipo: 'entero', min: 0, ocultoEnTabla: true },
    { key: 'laboratorio', etiqueta: 'Laboratorio', tipo: 'texto', sugerencias: LABORATORIOS_SUGERIDOS },
  ],
  calculadas: [
    { key: 'pct_metros', etiqueta: '% Metros', tipo: 'porcentaje', valor: (f) => pct(f.metros_ejec, f.metros_plan) },
    { key: 'pct_resultados', etiqueta: '% Resultados', tipo: 'porcentaje', valor: (f) => (f.muestras_enviadas ? pct(f.muestras_resultados, f.muestras_enviadas) : null) },
  ],
  filtros: ['zona', 'tipo', 'estado'],
  enTarjeta: ['metros_ejec', 'laboratorio', 'pct_metros', 'pct_resultados'],
  porDefecto: () => ({ tipo: 'DDH', estado: 'Programado', metros_plan: 0, metros_ejec: 0, muestras_enviadas: 0, muestras_resultados: 0, laboratorio: '' }),
  validar: (f) =>
    (f.muestras_resultados ?? 0) > (f.muestras_enviadas ?? 0) ? ['Las muestras con resultados no pueden superar a las enviadas.'] : [],
  advertencias: (f) => {
    const a: string[] = [];
    if ((f.metros_ejec ?? 0) > (f.metros_plan ?? 0)) a.push('Los metros ejecutados superan a los planificados.');
    if (f.estado === 'Completado' && (f.metros_ejec ?? 0) < (f.metros_plan ?? 0)) a.push('Sondaje “Completado” con menos metros que los planificados.');
    return a;
  },
  resaltar: (f) => (f.estado === 'Suspendido' ? 'ambar' : null),
  totales: (fs) => {
    const t = totalesPerforacion(fs);
    return {
      metros_plan: fmtNum(t.plan, 1),
      metros_ejec: fmtNum(t.ejec, 1),
      muestras_enviadas: fmtNum(t.enviadas),
      muestras_resultados: fmtNum(t.resultados),
      pct_metros: fmtPct(t.pctMetros),
      pct_resultados: fmtPct(t.pctResultados),
    };
  },
};
