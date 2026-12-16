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

/** Etapa del estudio a la que pertenece el entregable. Solo PFS entra en el avance ponderado. */
export const ETAPAS_ENTREGABLE = ['Conceptual', 'PFS', 'FS'] as const;
export type EtapaEntregable = (typeof ETAPAS_ENTREGABLE)[number];

export const CLASES_DOCUMENTO = ['Documento', 'Plano'] as const;
export type TipoDocumento = (typeof CLASES_DOCUMENTO)[number];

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

// ---------- Cronograma macro (Macro PFS Schedule) ----------
/** Áreas del cronograma, en inglés como en la lámina del proyecto. */
export const AREAS_CRONOGRAMA = [
  'Exploration Permits',
  'Geology',
  'PEA',
  'Conceptual SX-EW',
  'Metallurgical Tests',
  'Geotech',
  'Hydrogeology',
  'Pre-Feasibility',
  'MEIAd',
  'Power Line',
] as const;
export type AreaCronograma = (typeof AREAS_CRONOGRAMA)[number];

export const RESPONSABLES_CRONOGRAMA = ['MPC', 'GEODESIA', 'STANTEC', 'HLC', 'AMPHOS', 'TBD'] as const;

export const FORMAS_ACTIVIDAD = ['Barra', 'Hito'] as const;
export type FormaActividad = (typeof FORMAS_ACTIVIDAD)[number];

/** Tipos de actividad (leyenda de la lámina) con su color en el Gantt. */
export const TIPOS_ACTIVIDAD = [
  'Licitación',
  'Permisos ambientales',
  'Perforación',
  'Modelo 3D, ensayos, QAQC',
  'Estudios de ingeniería',
  'Pruebas metalúrgicas',
  'Desarrollo / evaluación',
] as const;
export type TipoActividad = (typeof TIPOS_ACTIVIDAD)[number];
export const COLOR_TIPO_ACTIVIDAD: Record<TipoActividad, { fondo: string; borde?: string }> = {
  Licitación: { fondo: '#4E9A3A' },
  'Permisos ambientales': { fondo: '#CDEBC6', borde: '#7FB877' },
  Perforación: { fondo: '#2FA8E0' },
  'Modelo 3D, ensayos, QAQC': { fondo: '#1F4E6E' },
  'Estudios de ingeniería': { fondo: '#EFB08C' },
  'Pruebas metalúrgicas': { fondo: '#C25AB8' },
  'Desarrollo / evaluación': { fondo: '#9FB3C8' },
};

/** Colores por estado / nivel para las insignias (paleta Quilla: navy + cobre, semáforo suave). */
const GRIS = 'bg-arena text-gris ring-1 ring-inset ring-linea';
const NAVY = 'bg-navy-100 text-navy-800';
const VERDE = 'bg-emerald-50 text-emerald-800 ring-1 ring-inset ring-emerald-200';
const AMBAR = 'bg-amber-50 text-amber-800 ring-1 ring-inset ring-amber-200';
const ROJO = 'bg-red-50 text-red-800 ring-1 ring-inset ring-red-200';
export const COLOR_ESTADO: Record<string, string> = {
  'No iniciado': GRIS,
  'En curso': NAVY,
  'En revisión': AMBAR,
  Aprobado: VERDE,
  Atrasado: ROJO,
  Programado: GRIS,
  'En ejecución': NAVY,
  Completado: VERDE,
  Suspendido: ROJO,
  Abierto: ROJO,
  'En proceso': AMBAR,
  Cerrado: VERDE,
  Alto: 'bg-red-700 text-white',
  Medio: 'bg-amber-400 text-amber-950',
  Bajo: 'bg-emerald-700 text-white',
  Riesgo: 'bg-cobre-50 text-cobre-700 ring-1 ring-inset ring-cobre-100',
  RFI: NAVY,
  Acuerdo: GRIS,
  DDH: 'bg-navy-800 text-white',
  RC: 'bg-cobre-500 text-white',
  Barra: NAVY,
  Hito: 'bg-amber-100 text-amber-900 ring-1 ring-inset ring-amber-300',
};
