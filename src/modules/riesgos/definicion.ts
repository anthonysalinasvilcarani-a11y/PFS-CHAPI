import { ESPECIALIDADES, ESTADOS_REGISTRO, NIVELES, TIPOS_REGISTRO } from '../../config/catalogos';
import type { ModuloDef } from '../../lib/modulo';
import { registroVencido } from '../../lib/calculos';
import { hoyISO } from '../../lib/formato';

export const defRiesgos: ModuloDef<'riesgos'> = {
  tabla: 'riesgos',
  titulo: 'Riesgos, RFIs y minutas',
  descripcion: 'Registro de riesgos, solicitudes de información (RFI) y acuerdos de reunión con su referencia de minuta.',
  singular: 'registro',
  archivo: 'riesgos_rfis_pfs_chapi',
  campos: [
    { key: 'descripcion', etiqueta: 'Descripción', tipo: 'textoLargo', requerido: true, principal: true },
    { key: 'tipo', etiqueta: 'Tipo', tipo: 'opcion', opciones: TIPOS_REGISTRO, requerido: true },
    { key: 'especialidad', etiqueta: 'Especialidad', tipo: 'opcion', opciones: ESPECIALIDADES, ocultoEnTabla: true },
    { key: 'responsable', etiqueta: 'Responsable', tipo: 'texto' },
    { key: 'fecha', etiqueta: 'Fecha', tipo: 'fecha', ocultoEnTabla: true },
    { key: 'fecha_limite', etiqueta: 'Fecha límite', tipo: 'fecha' },
    { key: 'nivel', etiqueta: 'Nivel', tipo: 'opcion', opciones: NIVELES, requerido: true },
    { key: 'estado', etiqueta: 'Estado', tipo: 'opcion', opciones: ESTADOS_REGISTRO, requerido: true },
    { key: 'ref_minuta', etiqueta: 'Ref. minuta', tipo: 'texto', placeholder: 'MIN-2026-001' },
  ],
  calculadas: [
    { key: 'vencido', etiqueta: 'Vencido', tipo: 'texto', valor: (f) => (registroVencido(f, hoyISO()) ? 'Sí' : null), ocultoEnTabla: true },
  ],
  filtros: ['tipo', 'especialidad', 'nivel', 'estado'],
  enTarjeta: ['responsable', 'fecha_limite', 'ref_minuta'],
  porDefecto: () => ({ tipo: 'Riesgo', nivel: 'Medio', estado: 'Abierto', fecha: hoyISO(), ref_minuta: '', responsable: '' }),
  validar: (f) => (f.fecha && f.fecha_limite && f.fecha_limite < f.fecha ? ['La fecha límite no puede ser anterior a la fecha.'] : []),
  resaltar: (f) => (registroVencido(f, hoyISO()) ? 'rojo' : null),
};
