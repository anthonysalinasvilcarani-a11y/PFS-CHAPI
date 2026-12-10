import { useMemo, useState } from 'react';
import type { ModuloDef } from '../lib/modulo';
import type { NombreTabla, Nueva, Tablas } from '../types/models';
import { validarFila } from '../lib/campos';
import { Aviso, Modal } from './ui';

interface Props<K extends NombreTabla> {
  def: ModuloDef<K>;
  fila: Tablas[K] | null; // null = nueva
  onGuardar: (datos: Nueva<Tablas[K]>) => Promise<void>;
  onCerrar: () => void;
}

export function RowForm<K extends NombreTabla>({ def, fila, onGuardar, onCerrar }: Props<K>) {
  const inicial = useMemo(() => {
    const base: Record<string, unknown> = fila ? { ...fila } : { ...def.porDefecto() };
    const v: Record<string, string> = {};
    for (const c of def.campos) v[c.key] = base[c.key] == null ? '' : String(base[c.key]);
    return v;
  }, [def, fila]);
  const [valores, setValores] = useState(inicial);
  const [esEjemplo, setEsEjemplo] = useState(fila?.es_ejemplo ?? false);
  const [errores, setErrores] = useState<string[]>([]);
  const [guardando, setGuardando] = useState(false);

  const advertencias = useMemo(() => validarFila(def, valores).advertencias, [def, valores]);

  const guardar = async (e: React.FormEvent) => {
    e.preventDefault();
    const r = validarFila(def, valores, esEjemplo);
    if (!r.datos) return setErrores(r.errores);
    setGuardando(true);
    try {
      await onGuardar(r.datos);
      onCerrar();
    } catch (err) {
      setErrores([(err as Error).message]);
    } finally {
      setGuardando(false);
    }
  };

  const set = (k: string, v: string) => setValores((s) => ({ ...s, [k]: v }));

  return (
    <Modal
      titulo={fila ? `Editar ${def.singular}` : def.nuevo ?? `Nuevo ${def.singular}`}
      onCerrar={onCerrar}
      pie={<>
        <button type="button" className="btn-sec" onClick={onCerrar}>Cancelar</button>
        <button type="submit" form="form-fila" className="btn-primario" disabled={guardando}>
          {guardando ? 'Guardando…' : 'Guardar'}
        </button>
      </>}
    >
      <form id="form-fila" onSubmit={guardar} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {def.campos.map((c) => {
          const id = `campo-${c.key}`;
          const comun = { id, name: c.key, className: 'input', value: valores[c.key], required: c.requerido };
          let control;
          if (c.tipo === 'opcion') {
            control = (
              <select {...comun} onChange={(e) => set(c.key, e.target.value)}>
                {!c.requerido && <option value="">— Sin especificar —</option>}
                {c.requerido && !valores[c.key] && <option value="">Seleccionar…</option>}
                {c.opciones!.map((o) => <option key={o} value={o}>{o}</option>)}
              </select>
            );
          } else if (c.tipo === 'textoLargo') {
            control = <textarea {...comun} rows={3} placeholder={c.placeholder} onChange={(e) => set(c.key, e.target.value)} />;
          } else {
            const num = ['numero', 'entero', 'moneda', 'porcentaje'].includes(c.tipo);
            control = (
              <>
                <input
                  {...comun}
                  type={c.tipo === 'fecha' ? 'date' : num ? 'number' : 'text'}
                  inputMode={num ? 'decimal' : undefined}
                  step={c.tipo === 'entero' ? 1 : 'any'}
                  min={c.min}
                  max={c.max}
                  placeholder={c.placeholder}
                  list={c.sugerencias ? `${id}-sug` : undefined}
                  onChange={(e) => set(c.key, e.target.value)}
                />
                {c.sugerencias && (
                  <datalist id={`${id}-sug`}>{c.sugerencias.map((s) => <option key={s} value={s} />)}</datalist>
                )}
              </>
            );
          }
          return (
            <div key={c.key} className={c.ancho || c.tipo === 'textoLargo' ? 'sm:col-span-2' : ''}>
              <label htmlFor={id} className="etiqueta">
                {c.etiqueta}{c.requerido && <span className="text-red-500"> *</span>}
                {c.tipo === 'moneda' && ' (USD)'}{c.tipo === 'porcentaje' && ' (0–100)'}
              </label>
              {control}
              {c.ayuda && <p className="mt-1 text-xs text-gris">{c.ayuda}</p>}
            </div>
          );
        })}
        <label className="flex items-center gap-2 text-sm text-tinta sm:col-span-2">
          <input type="checkbox" checked={esEjemplo} onChange={(e) => setEsEjemplo(e.target.checked)} className="h-4 w-4 accent-violet-600" />
          Marcar como dato de <strong className="text-violet-700">ejemplo</strong> (no real)
        </label>
        {advertencias.length > 0 && (
          <div className="sm:col-span-2"><Aviso tipo="info"><ul className="list-disc pl-4">{advertencias.map((a) => <li key={a}>{a}</li>)}</ul></Aviso></div>
        )}
        {errores.length > 0 && (
          <div className="sm:col-span-2"><Aviso tipo="error"><ul className="list-disc pl-4">{errores.map((a) => <li key={a}>{a}</li>)}</ul></Aviso></div>
        )}
      </form>
    </Modal>
  );
}
