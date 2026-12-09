import type { ModuloDef } from '../lib/modulo';
import type { NombreTabla, Tablas } from '../types/models';
import { fmtFecha } from '../lib/formato';
import { Celda } from './Celda';
import { Aviso, BadgeEjemplo, Modal } from './ui';

export function DetalleFila<K extends NombreTabla>({ def, fila, esEditor, onEditar, onEliminar, onCerrar }: {
  def: ModuloDef<K>;
  fila: Tablas[K];
  esEditor: boolean;
  onEditar: () => void;
  onEliminar: () => void;
  onCerrar: () => void;
}) {
  const o = fila as unknown as Record<string, unknown>;
  const principal = def.campos.find((c) => c.principal) ?? def.campos[0];
  const avisos = def.advertencias?.(fila) ?? [];
  const largo = (t: string) => t === 'textoLargo' || t === 'porcentaje';
  return (
    <Modal
      titulo={String(o[principal.key] ?? '')}
      subtitulo={<span className="flex items-center gap-2">{def.titulo}{fila.es_ejemplo && <BadgeEjemplo />}</span>}
      onCerrar={onCerrar}
      pie={<>
        {esEditor && <button className="btn-sec mr-auto !border-red-300 !text-red-700 hover:!bg-red-50" onClick={onEliminar}>Eliminar</button>}
        <button className="btn-sec" onClick={onCerrar}>Cerrar</button>
        {esEditor && <button className="btn-primario" onClick={onEditar}>Editar</button>}
      </>}
    >
      <dl className="grid grid-cols-2 gap-x-6 gap-y-4 text-sm">
        {def.campos.filter((c) => c !== principal).map((c) => (
          <div key={c.key} className={largo(c.tipo) || c.ancho ? 'col-span-2' : ''}>
            <dt className="sobretitulo !text-gris">{c.etiqueta}</dt>
            <dd className="mt-1 text-tinta"><Celda tipo={c.tipo} valor={o[c.key]} /></dd>
          </div>
        ))}
        {def.calculadas?.map((c) => (
          <div key={c.key} className={c.tipo === 'porcentaje' ? 'col-span-2' : ''}>
            <dt className="sobretitulo">{c.etiqueta} <span className="normal-case tracking-normal text-gris">(calculado)</span></dt>
            <dd className="mt-1 font-medium text-tinta"><Celda tipo={c.tipo} valor={c.valor(fila)} /></dd>
          </div>
        ))}
      </dl>
      {avisos.length > 0 && (
        <div className="mt-4"><Aviso tipo="info"><ul className="list-disc pl-4">{avisos.map((a) => <li key={a}>{a}</li>)}</ul></Aviso></div>
      )}
      {fila.updated_at && <p className="mt-4 text-xs text-gris">Última actualización: {fmtFecha(fila.updated_at)}</p>}
    </Modal>
  );
}
