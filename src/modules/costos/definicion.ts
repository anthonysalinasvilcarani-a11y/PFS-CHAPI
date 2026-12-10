import { ESPECIALIDADES } from '../../config/catalogos';
import type { ModuloDef } from '../../lib/modulo';
import { disponible, pctEjecutado, saldo, totalesCostos } from '../../lib/calculos';
import { fmtPct, fmtUSD } from '../../lib/formato';

export const defCostos: ModuloDef<'costos'> = {
  tabla: 'costos',
  titulo: 'Costos y presupuesto',
  descripcion: 'Presupuesto, comprometido y ejecutado por partida (USD). Saldo = presupuesto − ejecutado; disponible = presupuesto − comprometido.',
  singular: 'partida',
  nuevo: 'Nueva partida',
  archivo: 'costos_pfs_chapi',
  campos: [
    { key: 'partida', etiqueta: 'Partida', tipo: 'texto', requerido: true, principal: true, ancho: true },
    { key: 'especialidad', etiqueta: 'Especialidad', tipo: 'opcion', opciones: ESPECIALIDADES, requerido: true },
    { key: 'proveedor', etiqueta: 'Proveedor', tipo: 'texto', ocultoEnTabla: true },
    { key: 'presupuesto_usd', etiqueta: 'Presupuesto', tipo: 'moneda', min: 0 },
    { key: 'comprometido_usd', etiqueta: 'Comprometido', tipo: 'moneda', min: 0 },
    { key: 'ejecutado_usd', etiqueta: 'Ejecutado', tipo: 'moneda', min: 0 },
  ],
  calculadas: [
    { key: 'saldo', etiqueta: 'Saldo', tipo: 'moneda', valor: saldo },
    { key: 'disponible', etiqueta: 'Disponible', tipo: 'moneda', valor: disponible, ocultoEnTabla: true },
    { key: 'pct_ejecutado', etiqueta: '% Ejecutado', tipo: 'porcentaje', valor: pctEjecutado },
  ],
  filtros: ['especialidad'],
  enTarjeta: ['presupuesto_usd', 'ejecutado_usd', 'pct_ejecutado'],
  porDefecto: () => ({ presupuesto_usd: 0, comprometido_usd: 0, ejecutado_usd: 0, proveedor: '' }),
  advertencias: (f) => {
    const a: string[] = [];
    if ((f.ejecutado_usd ?? 0) > (f.presupuesto_usd ?? 0)) a.push('El ejecutado supera al presupuesto.');
    if ((f.comprometido_usd ?? 0) > (f.presupuesto_usd ?? 0)) a.push('El comprometido supera al presupuesto.');
    return a;
  },
  resaltar: (f) => (f.ejecutado_usd > f.presupuesto_usd ? 'rojo' : f.comprometido_usd > f.presupuesto_usd ? 'ambar' : null),
  totales: (fs) => {
    const t = totalesCostos(fs);
    return {
      presupuesto_usd: fmtUSD(t.presupuesto),
      comprometido_usd: fmtUSD(t.comprometido),
      ejecutado_usd: fmtUSD(t.ejecutado),
      saldo: fmtUSD(t.saldo),
      disponible: fmtUSD(t.disponible),
      pct_ejecutado: fmtPct(t.pctEjecutado),
    };
  },
};
