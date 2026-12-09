import { useEffect, useState } from 'react';
import { escucharCambios, notificarCambio, repo } from '../data';
import { CONFIG_POR_DEFECTO } from '../data/repo';
import type { ConfigProyecto } from '../types/models';

export function useConfig() {
  const [cfg, setCfg] = useState<ConfigProyecto>(CONFIG_POR_DEFECTO);
  useEffect(() => {
    const cargar = () => repo.getConfig().then(setCfg).catch(() => undefined);
    cargar();
    return escucharCambios((t) => (t === 'config' || t === '*') && cargar());
  }, []);
  const guardar = async (c: Omit<ConfigProyecto, 'id'>) => {
    setCfg(await repo.saveConfig(c));
    notificarCambio('config');
  };
  return { cfg, guardar };
}
