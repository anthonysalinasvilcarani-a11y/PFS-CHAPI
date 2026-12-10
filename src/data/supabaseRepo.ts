import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { ConfigProyecto, NombreTabla, Tablas } from '../types/models';
import { CONFIG_POR_DEFECTO, TABLA_FALTANTE, type Repo } from './repo';

function fallo(error: { message: string } | null, accion: string): void {
  if (error) {
    const msg = /row-level security|permission denied/i.test(error.message)
      ? 'No tienes permisos de edición (inicia sesión como editor).'
      : /could not find the table|relation .* does not exist|schema cache/i.test(error.message)
        ? `${TABLA_FALTANTE} (ejecuta supabase/migracion_cronograma.sql en el SQL Editor).`
        : /duplicate key|unique constraint/i.test(error.message)
          ? 'Ya existe un registro con ese código.'
          : error.message;
    throw new Error(`Error al ${accion}: ${msg}`);
  }
}

export function crearSupabaseRepo(cliente: SupabaseClient): Repo {
  // Cliente sin tipos generados: se tipa en esta frontera.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const t = (tabla: string) => cliente.from(tabla) as any;
  return {
    modo: 'supabase',
    async list<K extends NombreTabla>(tabla: K) {
      const { data, error } = await cliente.from(tabla).select('*').order('created_at', { ascending: true });
      fallo(error, `leer ${tabla}`);
      return (data ?? []) as Tablas[K][];
    },
    async create(tabla, datos) {
      const { data, error } = await t(tabla).insert(datos).select().single();
      fallo(error, 'crear la fila');
      return data;
    },
    async update(tabla, id, datos) {
      const { data, error } = await t(tabla).update(datos).eq('id', id).select().single();
      fallo(error, 'actualizar la fila');
      return data;
    },
    async remove(tabla, id) {
      const { error } = await cliente.from(tabla).delete().eq('id', id);
      fallo(error, 'eliminar la fila');
    },
    async bulkInsert(tabla, filas) {
      for (let i = 0; i < filas.length; i += 500) {
        const { error } = await t(tabla).insert(filas.slice(i, i + 500));
        fallo(error, 'importar filas');
      }
    },
    async removeAll(tabla) {
      const { error } = await cliente.from(tabla).delete().not('id', 'is', null);
      fallo(error, 'vaciar la tabla');
    },
    async removeEjemplo(tabla) {
      const { error } = await cliente.from(tabla).delete().eq('es_ejemplo', true);
      fallo(error, 'borrar los datos de ejemplo');
    },
    async getConfig() {
      const { data, error } = await cliente.from('config_proyecto').select('*').eq('id', 1).maybeSingle();
      fallo(error, 'leer la configuración');
      return (data as ConfigProyecto | null) ?? CONFIG_POR_DEFECTO;
    },
    async saveConfig(cfg) {
      const { data, error } = await cliente
        .from('config_proyecto')
        .upsert({ ...cfg, id: 1 })
        .select()
        .single();
      fallo(error, 'guardar la configuración');
      return data as ConfigProyecto;
    },
  };
}

export function crearClienteSupabase(url: string, key: string): SupabaseClient {
  return createClient(url, key, { auth: { persistSession: true, autoRefreshToken: true } });
}
