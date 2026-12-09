import { useState } from 'react';
import type { ModuloDef } from '../lib/modulo';
import type { NombreTabla, Nueva, Tablas } from '../types/models';
import { descargarPlantilla, leerArchivo, mapearEncabezados } from '../lib/excel';
import { validarFila } from '../lib/campos';
import { Aviso, Modal } from './ui';

interface Analisis<K extends NombreTabla> {
  validas: Nueva<Tablas[K]>[];
  invalidas: { n: number; errores: string[] }[];
  avisos: number;
  ignorados: string[];
  faltantes: string[];
}

export function ImportDialog<K extends NombreTabla>({ def, onImportar, onCerrar }: {
  def: ModuloDef<K>;
  onImportar: (filas: Nueva<Tablas[K]>[], reemplazar: boolean) => Promise<void>;
  onCerrar: () => void;
}) {
  const [nombre, setNombre] = useState('');
  const [an, setAn] = useState<Analisis<K> | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [reemplazar, setReemplazar] = useState(false);
  const [ocupado, setOcupado] = useState(false);

  const analizar = async (f: File) => {
    setNombre(f.name);
    setAn(null);
    setError(null);
    setOcupado(true);
    try {
      const crudas = await leerArchivo(f);
      if (!crudas.length) throw new Error('El archivo no contiene filas de datos.');
      const m = mapearEncabezados(def, crudas);
      const res: Analisis<K> = { validas: [], invalidas: [], avisos: 0, ignorados: m.ignorados, faltantes: m.faltantes };
      m.filas.forEach(({ valores, esEjemplo }, i) => {
        const r = validarFila(def, valores, esEjemplo);
        if (r.datos) res.validas.push(r.datos);
        else res.invalidas.push({ n: i + 2, errores: r.errores });
        if (r.advertencias.length) res.avisos++;
      });
      setAn(res);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setOcupado(false);
    }
  };

  const confirmar = async () => {
    if (!an) return;
    setOcupado(true);
    try {
      await onImportar(an.validas, reemplazar);
      onCerrar();
    } catch (e) {
      setError((e as Error).message);
      setOcupado(false);
    }
  };

  return (
    <Modal
      titulo={`Importar ${def.titulo.toLowerCase()}`}
      onCerrar={onCerrar}
      pie={<>
        <button className="btn-sec" onClick={onCerrar}>Cancelar</button>
        <button className="btn-primario" disabled={!an?.validas.length || ocupado} onClick={confirmar}>
          {ocupado ? 'Procesando…' : `Importar ${an?.validas.length ?? 0} filas`}
        </button>
      </>}
    >
      <div className="space-y-4 text-sm">
        <p className="text-slate-600">
          Sube un archivo <strong>.xlsx</strong> o <strong>.csv</strong> cuya primera fila tenga los encabezados de la tabla
          (los mismos que genera “Exportar”). Las columnas “(calculado)” se ignoran.{' '}
          <button className="font-medium text-marca-600 underline" onClick={() => descargarPlantilla(def)}>Descargar plantilla</button>
        </p>
        <label className="flex cursor-pointer flex-col items-center gap-1 rounded-xl border-2 border-dashed border-slate-300 p-6 text-center hover:border-marca-500">
          <span className="text-2xl">📄</span>
          <span className="font-medium text-slate-700">{nombre || 'Seleccionar archivo'}</span>
          <span className="text-xs text-slate-500">.xlsx o .csv (separador ; o ,)</span>
          <input type="file" accept=".xlsx,.csv,.txt" className="hidden" onChange={(e) => e.target.files?.[0] && analizar(e.target.files[0])} />
        </label>
        {error && <Aviso tipo="error">{error}</Aviso>}
        {an && (
          <div className="space-y-3">
            <Aviso tipo={an.invalidas.length ? 'info' : 'ok'}>
              <strong>{an.validas.length}</strong> filas válidas · <strong>{an.invalidas.length}</strong> con errores (se omitirán)
              {an.avisos > 0 && <> · {an.avisos} con advertencias</>}
            </Aviso>
            {an.faltantes.length > 0 && <Aviso tipo="error">Faltan columnas obligatorias: {an.faltantes.join(', ')}</Aviso>}
            {an.ignorados.length > 0 && <p className="text-xs text-slate-500">Columnas ignoradas: {an.ignorados.join(', ')}</p>}
            {an.invalidas.length > 0 && (
              <div className="max-h-48 overflow-y-auto rounded-lg border border-red-200">
                <table className="w-full text-xs">
                  <thead className="sticky top-0 bg-red-50 text-left"><tr><th className="px-2 py-1">Fila</th><th className="px-2 py-1">Errores</th></tr></thead>
                  <tbody>
                    {an.invalidas.slice(0, 100).map((f) => (
                      <tr key={f.n} className="border-t border-red-100"><td className="px-2 py-1 align-top">{f.n}</td><td className="px-2 py-1">{f.errores.join(' · ')}</td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <fieldset className="space-y-1">
              <label className="flex items-center gap-2"><input type="radio" checked={!reemplazar} onChange={() => setReemplazar(false)} /> Agregar a los datos existentes</label>
              <label className="flex items-center gap-2"><input type="radio" checked={reemplazar} onChange={() => setReemplazar(true)} />
                <span>Reemplazar <strong className="text-red-700">todos</strong> los datos de esta tabla</span></label>
            </fieldset>
          </div>
        )}
      </div>
    </Modal>
  );
}
