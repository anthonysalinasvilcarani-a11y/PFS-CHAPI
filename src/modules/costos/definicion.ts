import { ESPECIALIDADES } from '../../config/catalogos';
import type { ModuloDef } from '../../lib/modulo';

/** Datos generales de la partida (el plan y el real por mes se editan en el detalle y en "Registrar gasto del mes"). */
export const defCostos: ModuloDef<'costos'> = {
  tabla: 'costos',
  titulo: 'Costos y presupuesto',
  descripcion: 'Presupuesto base y gasto real por partida (USD).',
  singular: 'partida',
  nuevo: 'Nueva partida',
  archivo: 'costos_pfs_chapi',
  campos: [
    { key: 'partida', etiqueta: 'Partida', tipo: 'texto', requerido: true, principal: true, ancho: true },
    { key: 'etapa', etiqueta: 'Etapa', tipo: 'opcion', opciones: ['PEA', 'CONCEPTUAL', 'PFS', 'FS', 'DETALLE'], requerido: true },
    { key: 'especialidad', etiqueta: 'Especialidad', tipo: 'opcion', opciones: ESPECIALIDADES, requerido: true },
    { key: 'centro_costo', etiqueta: 'Centro de costo', tipo: 'texto', placeholder: '707203' },
    { key: 'centro_costo_nombre', etiqueta: 'Nombre del centro de costo', tipo: 'texto', placeholder: 'Geotech Gaps' },
    { key: 'proveedor', etiqueta: 'Proveedor', tipo: 'texto' },
    { key: 'comprometido_usd', etiqueta: 'Comprometido (US$)', tipo: 'moneda', min: 0, ayuda: 'Órdenes de compra y contratos adjudicados.' },
  ],
  filtros: ['especialidad'],
  porDefecto: () => ({ etapa: 'PFS', comprometido_usd: 0, proveedor: '', centro_costo: '', centro_costo_nombre: '', plan_mensual: {}, real_mensual: {}, presupuesto_usd: 0, ejecutado_usd: 0 }),
};
