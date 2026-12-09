import { CODIGO_DISCIPLINA, TIPOS_DOCUMENTO, type Especialidad } from '../config/catalogos';

/** Formato: CHP-WBS-Disciplina-Tipo-Correlativo-Rev, p. ej. CHP-1100-GEO-INF-001-RevA */
export const REGEX_CODIGO = /^CHP-([A-Z0-9.]+)-([A-Z]{2,4})-([A-Z]{2,4})-(\d{3})-Rev([A-Z0-9]{1,2})$/;

export interface PartesCodigo {
  wbs: string;
  disciplina: string;
  tipo: string;
  correlativo: string;
  rev: string;
}

export function parsearCodigo(codigo: string): PartesCodigo | null {
  const m = REGEX_CODIGO.exec(codigo.trim());
  if (!m) return null;
  return { wbs: m[1], disciplina: m[2], tipo: m[3], correlativo: m[4], rev: m[5] };
}

/** Devuelve advertencias (no bloquean el guardado) sobre el código del entregable. */
export function validarCodigo(codigo: string, especialidad?: Especialidad | string | null): string[] {
  const p = parsearCodigo(codigo);
  if (!p) return ['El código no sigue el formato CHP-WBS-Disciplina-Tipo-Correlativo-Rev (ej. CHP-1100-GEO-INF-001-RevA).'];
  const avisos: string[] = [];
  const esperado = especialidad ? CODIGO_DISCIPLINA[especialidad as Especialidad] : undefined;
  if (esperado && p.disciplina !== esperado)
    avisos.push(`La disciplina del código (${p.disciplina}) no coincide con la especialidad ${especialidad} (${esperado}).`);
  if (!TIPOS_DOCUMENTO[p.tipo])
    avisos.push(`Tipo de documento "${p.tipo}" no reconocido (${Object.keys(TIPOS_DOCUMENTO).join(', ')}).`);
  return avisos;
}
