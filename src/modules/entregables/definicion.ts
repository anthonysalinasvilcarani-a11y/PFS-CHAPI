import { ESPECIALIDADES, ESTADOS_ENTREGABLE } from '../../config/catalogos';
import type { ModuloDef } from '../../lib/modulo';
import { validarCodigo } from '../../lib/codigoEntregable';
import { avancePonderado, entregableVencido } from '../../lib/calculos';
import { fmtNum, fmtPct, hoyISO } from '../../lib/formato';

export const defEntregables: ModuloDef<'entregables'> = {
  tabla: 'entregables',
  titulo: 'Entregables',
  descripcion: 'Documentos y productos de la PFS por especialidad, con avance y peso para el cálculo ponderado.',
  singular: 'entregable',
  archivo: 'entregables_pfs_chapi',
  campos: [
    { key: 'codigo', etiqueta: 'Código', tipo: 'texto', requerido: true, placeholder: 'CHP-1100-GEO-INF-001-RevA',
      ayuda: 'Formato CHP-WBS-Disciplina-Tipo-Correlativo-Rev', principal: true },
    { key: 'nombre', etiqueta: 'Nombre', tipo: 'texto', requerido: true, ancho: true },
    { key: 'especialidad', etiqueta: 'Especialidad', tipo: 'opcion', opciones: ESPECIALIDADES, requerido: true },
    { key: 'responsable', etiqueta: 'Responsable', tipo: 'texto' },
    { key: 'fecha_inicio', etiqueta: 'Inicio', tipo: 'fecha', ocultoEnTabla: true },
    { key: 'fecha_fin_plan', etiqueta: 'Fin planificado', tipo: 'fecha' },
    { key: 'fecha_fin_real', etiqueta: 'Fin real', tipo: 'fecha', ocultoEnTabla: true },
    { key: 'avance_pct', etiqueta: '% Avance', tipo: 'porcentaje', min: 0, max: 100 },
    { key: 'peso', etiqueta: 'Peso', tipo: 'numero', min: 0, ocultoEnTabla: true, ayuda: 'Peso relativo dentro de la PFS (se normaliza automáticamente).' },
    { key: 'estado', etiqueta: 'Estado', tipo: 'opcion', opciones: ESTADOS_ENTREGABLE, requerido: true },
  ],
  filtros: ['especialidad', 'estado'],
  subtitulo: 'nombre',
  enTarjeta: ['responsable', 'fecha_fin_plan', 'avance_pct'],
  porDefecto: () => ({ estado: 'No iniciado', avance_pct: 0, peso: 1 }),
  validar: (f) => {
    const e: string[] = [];
    if (f.fecha_inicio && f.fecha_fin_plan && f.fecha_fin_plan < f.fecha_inicio) e.push('El fin planificado no puede ser anterior al inicio.');
    if (f.fecha_inicio && f.fecha_fin_real && f.fecha_fin_real < f.fecha_inicio) e.push('El fin real no puede ser anterior al inicio.');
    return e;
  },
  advertencias: (f) => {
    const a = f.codigo ? validarCodigo(f.codigo, f.especialidad) : [];
    if (f.estado === 'Aprobado' && (f.avance_pct ?? 0) < 100) a.push('El entregable está “Aprobado” pero su avance es menor a 100 %.');
    if (f.fecha_fin_real && (f.avance_pct ?? 0) < 100) a.push('Tiene fecha de fin real pero su avance es menor a 100 %.');
    return a;
  },
  resaltar: (f) => (entregableVencido(f, hoyISO()) ? 'rojo' : null),
  totales: (fs) => ({
    avance_pct: fmtPct(avancePonderado(fs)),
    peso: fmtNum(fs.reduce((s, f) => s + (f.peso || 0), 0), 1),
  }),
};
