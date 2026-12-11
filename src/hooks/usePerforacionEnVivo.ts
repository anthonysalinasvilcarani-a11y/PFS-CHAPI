import { useCallback, useEffect, useState } from 'react';
import { leerPerforacion, type LecturaPerforacion } from '../lib/perforacionEnVivo';

const REFRESCO_MS = 10 * 60 * 1000;

/** Lee el dashboard de perforación al abrir la vista y cada 10 minutos. */
export function usePerforacionEnVivo() {
  const [lectura, setLectura] = useState<LecturaPerforacion | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const actualizar = useCallback(async () => {
    setCargando(true);
    try {
      setLectura(await leerPerforacion());
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    actualizar();
    const t = setInterval(actualizar, REFRESCO_MS);
    return () => clearInterval(t);
  }, [actualizar]);

  return { datos: lectura?.datos ?? null, desdeRespaldo: lectura?.desdeRespaldo ?? false, cargando, error, actualizar };
}
