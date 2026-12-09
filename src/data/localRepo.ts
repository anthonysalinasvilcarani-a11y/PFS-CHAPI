import type { ConfigProyecto, NombreTabla, Nueva, Tablas } from '../types/models';
import { NOMBRES_TABLA } from '../types/models';
import { CONFIG_POR_DEFECTO, type Repo } from './repo';
import { DATOS_EJEMPLO } from './ejemplo';

const PREFIJO = 'chapi-pfs:';
const CLAVE_INICIALIZADO = PREFIJO + 'inicializado';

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
  if (localStorage.getItem(CLAVE_INICIALIZADO)) return;
  for (const tabla of NOMBRES_TABLA) {
    const filas = (DATOS_EJEMPLO[tabla] as Nueva<Tablas[typeof tabla]>[]).map((d) => nuevaFila(d));
    escribir(tabla, filas as never);
  }
  localStorage.setItem(CLAVE_INICIALIZADO, '1');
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
