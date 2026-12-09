import { useCallback, useEffect, useState } from 'react';
import { escucharCambios, notificarCambio, repo } from '../data';
import type { NombreTabla, Nueva, Tablas } from '../types/models';

/** Carga una tabla y expone las operaciones CRUD; recarga cuando otra vista cambia datos. */
export function useTabla<K extends NombreTabla>(tabla: K) {
  const [filas, setFilas] = useState<Tablas[K][]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const recargar = useCallback(async () => {
    try {
      setFilas(await repo.list(tabla));
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setCargando(false);
    }
  }, [tabla]);

  useEffect(() => {
    recargar();
    return escucharCambios((t) => {
      if (t === tabla || t === '*') recargar();
    });
  }, [tabla, recargar]);

  const conAviso = async <R,>(fn: () => Promise<R>): Promise<R> => {
    const r = await fn();
    notificarCambio(tabla);
    return r;
  };

  return {
    filas,
    cargando,
    error,
    recargar,
    crear: (d: Nueva<Tablas[K]>) => conAviso(() => repo.create(tabla, d)),
    actualizar: (id: string, d: Partial<Nueva<Tablas[K]>>) => conAviso(() => repo.update(tabla, id, d)),
    eliminar: (id: string) => conAviso(() => repo.remove(tabla, id)),
    importar: (d: Nueva<Tablas[K]>[], reemplazar: boolean) =>
      conAviso(async () => {
        if (reemplazar) await repo.removeAll(tabla);
        await repo.bulkInsert(tabla, d);
      }),
  };
}
