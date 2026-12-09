// Catálogos del Proyecto Chapi 30 KTPA – PFS

export const PROYECTO = {
  nombre: 'Proyecto Chapi 30 KTPA',
  estudio: 'Estudio de Prefactibilidad (PFS)',
  empresa: 'Quilla Resources',
} as const;

export const ESPECIALIDADES = [
  'Geología',
  'Hidrogeología',
  'Geomecánica',
  'Metalurgia',
  'Procesos',
  'Infraestructura',
  'Ambiental',
  'Costos',
] as const;
export type Especialidad = (typeof ESPECIALIDADES)[number];

/** Código de disciplina usado en el código de entregable (CHP-WBS-Disciplina-Tipo-Correlativo-Rev). */
export const CODIGO_DISCIPLINA: Record<Especialidad, string> = {
  Geología: 'GEO',
  Hidrogeología: 'HID',
  Geomecánica: 'GMC',
  Metalurgia: 'MET',
  Procesos: 'PRO',
  Infraestructura: 'INF',
  Ambiental: 'AMB',
  Costos: 'COS',
};

/** Tipos de documento sugeridos para el código de entregable. */
export const TIPOS_DOCUMENTO: Record<string, string> = {
  INF: 'Informe',
  MEM: 'Memoria de cálculo',
  PLN: 'Plano',
  MOD: 'Modelo',
  BDD: 'Base de datos',
  EST: 'Estimado',
  ESP: 'Especificación',
  CRT: 'Criterios de diseño',
};

export const ESTADOS_ENTREGABLE = ['No iniciado', 'En curso', 'En revisión', 'Aprobado', 'Atrasado'] as const;
export type EstadoEntregable = (typeof ESTADOS_ENTREGABLE)[number];

export const ZONAS = ['Pampa Negra', 'Candelaria', 'Cuprita-Atahualpa', 'Cuprita UG'] as const;
export type Zona = (typeof ZONAS)[number];

export const TIPOS_SONDAJE = ['DDH', 'RC'] as const;
export type TipoSondaje = (typeof TIPOS_SONDAJE)[number];

export const ESTADOS_PERFORACION = ['Programado', 'En ejecución', 'Completado', 'Suspendido'] as const;
export type EstadoPerforacion = (typeof ESTADOS_PERFORACION)[number];

export const LABORATORIOS_SUGERIDOS = ['ALS', 'SGS', 'Certimin', 'Bureau Veritas', 'Laboratorio interno'] as const;

export const TIPOS_REGISTRO = ['Riesgo', 'RFI', 'Acuerdo'] as const;
export type TipoRegistro = (typeof TIPOS_REGISTRO)[number];

export const NIVELES = ['Alto', 'Medio', 'Bajo'] as const;
export type Nivel = (typeof NIVELES)[number];

export const ESTADOS_REGISTRO = ['Abierto', 'En proceso', 'Cerrado'] as const;
export type EstadoRegistro = (typeof ESTADOS_REGISTRO)[number];

/** Colores por estado / nivel para las insignias. */
export const COLOR_ESTADO: Record<string, string> = {
  'No iniciado': 'bg-slate-100 text-slate-700',
  'En curso': 'bg-blue-100 text-blue-800',
  'En revisión': 'bg-amber-100 text-amber-800',
  Aprobado: 'bg-emerald-100 text-emerald-800',
  Atrasado: 'bg-red-100 text-red-800',
  Programado: 'bg-slate-100 text-slate-700',
  'En ejecución': 'bg-blue-100 text-blue-800',
  Completado: 'bg-emerald-100 text-emerald-800',
  Suspendido: 'bg-red-100 text-red-800',
  Abierto: 'bg-red-50 text-red-700',
  'En proceso': 'bg-amber-100 text-amber-800',
  Cerrado: 'bg-emerald-100 text-emerald-800',
  Alto: 'bg-red-600 text-white',
  Medio: 'bg-amber-400 text-amber-950',
  Bajo: 'bg-emerald-600 text-white',
  Riesgo: 'bg-rose-100 text-rose-800',
  RFI: 'bg-indigo-100 text-indigo-800',
  Acuerdo: 'bg-teal-100 text-teal-800',
  DDH: 'bg-stone-200 text-stone-800',
  RC: 'bg-orange-100 text-orange-800',
};
