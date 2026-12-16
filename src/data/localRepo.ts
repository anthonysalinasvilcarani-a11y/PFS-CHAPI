import type { ConfigProyecto, NombreTabla, Nueva, Tablas } from '../types/models';
import { TABLAS_CON_EJEMPLO } from '../types/models';
import { CONFIG_POR_DEFECTO, type Repo } from './repo';
import { DATOS_EJEMPLO } from './ejemplo';
import { CRONOGRAMA_INICIAL, ESTADO_AREAS_INICIAL } from './cronogramaInicial';
import { PRESUPUESTO_BASE } from './presupuestoBase';
import { ENTREGABLES_CONCEPTUAL } from './entregablesConceptual';
import { claveCosto } from '../lib/costosCapex';

const PREFIJO = 'chapi-pfs:';
const CLAVE_INICIALIZADO = PREFIJO + 'inicializado';
const CLAVE_CRONOGRAMA = PREFIJO + 'cronograma-inicializado';
const CLAVE_PRESUPUESTO = PREFIJO + 'presupuesto-base-rv00';
const CLAVE_ETAPAS = PREFIJO + 'presupuesto-base-rv00-etapas';
const CLAVE_CONCEPTUAL = PREFIJO + 'entregables-conceptual-rev0';

function leer<K extends NombreTabla>(tabla: K): Tablas[K][] {
  try {
    return JSON.parse(localStorage.getItem(PREFIJO + tabla) ?? '[]');
  } catch {
    return [];
  }
}
function escribir<K extends NombreTabla>(tabla: K, filas: Tablas[K][]) {
  localStorage.setItem(PREFIJO + tabla, JSON.stringify(filas));
}
function ahora() {
  return new Date().toISOString();
}
function nuevaFila<K extends NombreTabla>(datos: Nueva<Tablas[K]>): Tablas[K] {
  const t = ahora();
  return { ...datos, id: crypto.randomUUID(), created_at: t, updated_at: t } as Tablas[K];
}

/** En el primer uso del navegador, carga los datos de ejemplo para que la app no se vea vacía. */
function inicializar() {
  if (!localStorage.getItem(CLAVE_INICIALIZADO)) {
    for (const tabla of TABLAS_CON_EJEMPLO) {
      const filas = (DATOS_EJEMPLO[tabla] as Nueva<Tablas[typeof tabla]>[]).map((d) => nuevaFila(d));
      escribir(tabla, filas as never);
    }
    localStorage.setItem(CLAVE_INICIALIZADO, '1');
  }
  // El cronograma (datos reales de la lámina) se agregó después: se siembra una sola vez.
  if (!localStorage.getItem(CLAVE_CRONOGRAMA)) {
    escribir('cronograma', CRONOGRAMA_INICIAL.map((d) => nuevaFila<'cronograma'>(d)));
    escribir('estado_areas', ESTADO_AREAS_INICIAL.map((d) => nuevaFila<'estado_areas'>(d)));
    localStorage.setItem(CLAVE_CRONOGRAMA, '1');
  }
  // Presupuesto base real (Excel CHP-1311 Rv00): reemplaza los antiguos costos de ejemplo, una sola vez.
  if (!localStorage.getItem(CLAVE_PRESUPUESTO)) {
    escribir('costos', PRESUPUESTO_BASE.map((d) => nuevaFila<'costos'>(d)));
    localStorage.setItem(CLAVE_PRESUPUESTO, '1');
    localStorage.setItem(CLAVE_ETAPAS, '1');
  }
  // Etapas PEA, Conceptual e Ingeniería de detalle (agregadas después): solo se suman las que falten.
  if (!localStorage.getItem(CLAVE_ETAPAS)) {
    const actuales = leer('costos');
    const claves = new Set(actuales.map(claveCosto));
    const nuevas = PRESUPUESTO_BASE.filter((d) => !claves.has(claveCosto(d)));
    escribir('costos', [...actuales, ...nuevas.map((d) => nuevaFila<'costos'>(d))]);
    localStorage.setItem(CLAVE_ETAPAS, '1');
  }
  // Entregables del Estudio Conceptual (listado HLC Rev. 0): se agregan los que falten, por código.
  if (!localStorage.getItem(CLAVE_CONCEPTUAL)) {
    const actuales = leer('entregables');
    const codigos = new Set(actuales.map((e) => e.codigo));
    const nuevos = ENTREGABLES_CONCEPTUAL.filter((d) => !codigos.has(d.codigo));
    escribir('entregables', [...actuales, ...nuevos.map((d) => nuevaFila<'entregables'>(d))]);
    localStorage.setItem(CLAVE_CONCEPTUAL, '1');
  }
}

export function crearLocalRepo(): Repo {
  inicializar();
  return {
    modo: 'local',
    async list(tabla) {
      return leer(tabla);
    },
    async create(tabla, datos) {
      const fila = nuevaFila(datos);
      escribir(tabla, [...leer(tabla), fila]);
      return fila;
    },
    async update(tabla, id, datos) {
      const filas = leer(tabla);
      const i = filas.findIndex((f) => f.id === id);
      if (i < 0) throw new Error('No se encontró la fila a actualizar.');
      const actualizada = { ...filas[i], ...datos, updated_at: ahora() } as (typeof filas)[number];
      filas[i] = actualizada;
      escribir(tabla, filas);
      return actualizada;
    },
    async remove(tabla, id) {
      escribir(tabla, leer(tabla).filter((f) => f.id !== id));
    },
    async bulkInsert(tabla, filas) {
      escribir(tabla, [...leer(tabla), ...filas.map((d) => nuevaFila(d))]);
    },
    async removeAll(tabla) {
      escribir(tabla, []);
    },
    async removeEjemplo(tabla) {
      escribir(tabla, leer(tabla).filter((f) => !f.es_ejemplo));
    },
    async getConfig() {
      try {
        const raw = localStorage.getItem(PREFIJO + 'config');
        return raw ? (JSON.parse(raw) as ConfigProyecto) : CONFIG_POR_DEFECTO;
      } catch {
        return CONFIG_POR_DEFECTO;
      }
    },
    async saveConfig(cfg) {
      const c = { ...cfg, id: 1 };
      localStorage.setItem(PREFIJO + 'config', JSON.stringify(c));
      return c;
    },
  };
}
