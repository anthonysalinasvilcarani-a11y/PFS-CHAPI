import { AREAS_CRONOGRAMA, FORMAS_ACTIVIDAD, RESPONSABLES_CRONOGRAMA, TIPOS_ACTIVIDAD } from '../../config/catalogos';
import type { ModuloDef } from '../../lib/modulo';
import { hoyISO } from '../../lib/formato';
import { actividadAtrasada, parsearDependencias } from './escala';

export const defCronograma: ModuloDef<'cronograma'> = {
  tabla: 'cronograma',
  titulo: 'Cronograma',
  descripcion: 'Macro PFS Schedule: actividades, hitos y dependencias por área y responsable.',
  singular: 'actividad',
  nuevo: 'Nueva actividad',
  archivo: 'cronograma_pfs_chapi',
  campos: [
    { key: 'codigo', etiqueta: 'Código', tipo: 'texto', requerido: true, principal: true, placeholder: 'GEO-03', ayuda: 'Código corto y único; se usa en "Depende de".' },
    { key: 'actividad', etiqueta: 'Actividad', tipo: 'texto', requerido: true },
    { key: 'area', etiqueta: 'Área', tipo: 'opcion', opciones: AREAS_CRONOGRAMA, requerido: true },
    { key: 'responsable', etiqueta: 'Responsable', tipo: 'texto', sugerencias: RESPONSABLES_CRONOGRAMA },
    { key: 'forma', etiqueta: 'Barra o hito', tipo: 'opcion', opciones: FORMAS_ACTIVIDAD, requerido: true },
    { key: 'tipo', etiqueta: 'Tipo', tipo: 'opcion', opciones: TIPOS_ACTIVIDAD, requerido: true },
    { key: 'fecha_inicio', etiqueta: 'Inicio', tipo: 'fecha', ayuda: 'No se usa en los hitos.' },
    { key: 'fecha_fin', etiqueta: 'Fin / fecha del hito', tipo: 'fecha', requerido: true },
    { key: 'avance_pct', etiqueta: '% Avance', tipo: 'porcentaje', min: 0, max: 100 },
    { key: 'orden', etiqueta: 'Orden en el área', tipo: 'entero', min: 0, ocultoEnTabla: true, ayuda: 'Posición de la fila dentro del área en el Gantt.' },
    { key: 'depende_de', etiqueta: 'Depende de', tipo: 'texto', ancho: true, placeholder: 'GEO-03, CSX-02', ayuda: 'Códigos de las actividades predecesoras, separados por coma. Se dibuja una flecha desde cada una.' },
  ],
  calculadas: [
    { key: 'atrasada', etiqueta: 'Atrasada', tipo: 'texto', valor: (f) => (actividadAtrasada(f, hoyISO()) ? 'Sí' : null), ocultoEnTabla: true },
  ],
  filtros: ['area', 'forma', 'tipo'],
  subtitulo: 'actividad',
  enTarjeta: ['responsable', 'fecha_inicio', 'fecha_fin', 'avance_pct'],
  porDefecto: () => ({ forma: 'Barra', tipo: 'Estudios de ingeniería', avance_pct: 0, orden: 1, depende_de: '', responsable: '' }),
  validar: (f) => {
    const e: string[] = [];
    if (f.codigo && !/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(f.codigo)) e.push('Código: usa solo letras, números, guion o punto, sin espacios (p. ej. GEO-03).');
    if (f.forma === 'Barra' && !f.fecha_inicio) e.push('Inicio: obligatorio en las barras.');
    if (f.fecha_inicio && f.fecha_fin && f.fecha_fin < f.fecha_inicio) e.push('El fin no puede ser anterior al inicio.');
    if (f.codigo && parsearDependencias(f.depende_de).includes(f.codigo.toUpperCase())) e.push('Una actividad no puede depender de sí misma.');
    return e;
  },
  resaltar: (f) => (actividadAtrasada(f, hoyISO()) ? 'rojo' : null),
};

export const defEstadoAreas: ModuloDef<'estado_areas'> = {
  tabla: 'estado_areas',
  titulo: 'Estado por área',
  descripcion: 'Notas breves de avance por área o frente, con su fecha de corte.',
  singular: 'nota',
  nuevo: 'Nueva nota',
  archivo: 'estado_areas_pfs_chapi',
  campos: [
    { key: 'tema', etiqueta: 'Área / tema', tipo: 'texto', requerido: true, principal: true, sugerencias: ['FTA', 'DIA', 'Explodrilling', 'Conceptual', 'Metalurgia', 'Geotecnia', 'Hidrogeología', 'PFS'] },
    { key: 'nota', etiqueta: 'Nota', tipo: 'textoLargo', requerido: true, ancho: true },
    { key: 'fecha', etiqueta: 'Fecha', tipo: 'fecha' },
    { key: 'orden', etiqueta: 'Orden', tipo: 'entero', min: 0, ocultoEnTabla: true },
  ],
  filtros: [],
  porDefecto: () => ({ fecha: hoyISO(), orden: 99 }),
};
