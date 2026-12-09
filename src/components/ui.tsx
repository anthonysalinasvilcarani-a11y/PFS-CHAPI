import { useEffect, type ReactNode } from 'react';
import { COLOR_ESTADO } from '../config/catalogos';

export function Badge({ valor }: { valor: string | null | undefined }) {
  if (!valor) return <span className="text-slate-400">—</span>;
  return (
    <span className={`inline-block whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ${COLOR_ESTADO[valor] ?? 'bg-slate-100 text-slate-700'}`}>
      {valor}
    </span>
  );
}

export function BadgeEjemplo() {
  return (
    <span title="Dato de ejemplo, no real" className="inline-block rounded border border-dashed border-violet-400 bg-violet-50 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-violet-700">
      Ejemplo
    </span>
  );
}

export function Barra({ pct, color = 'bg-marca-500' }: { pct: number; color?: string }) {
  const p = Math.max(0, Math.min(100, pct || 0));
  return (
    <div className="h-1.5 w-full min-w-12 overflow-hidden rounded-full bg-slate-200">
      <div className={`h-full rounded-full ${pct > 100 ? 'bg-red-500' : color}`} style={{ width: `${p}%` }} />
    </div>
  );
}

export function Modal({ titulo, onCerrar, children, pie, ancho = 'max-w-2xl' }: {
  titulo: string;
  onCerrar: () => void;
  children: ReactNode;
  pie?: ReactNode;
  ancho?: string;
}) {
  useEffect(() => {
    const h = (e: KeyboardEvent) => e.key === 'Escape' && onCerrar();
    window.addEventListener('keydown', h);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', h);
      document.body.style.overflow = '';
    };
  }, [onCerrar]);
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 sm:items-center sm:p-4" onMouseDown={onCerrar}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={titulo}
        className={`flex max-h-[92vh] w-full ${ancho} flex-col rounded-t-2xl bg-white shadow-xl sm:rounded-2xl`}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3">
          <h2 className="text-base font-semibold text-slate-900">{titulo}</h2>
          <button className="btn-icono" onClick={onCerrar} aria-label="Cerrar">✕</button>
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-4">{children}</div>
        {pie && <div className="flex flex-wrap justify-end gap-2 border-t border-slate-200 px-5 py-3">{pie}</div>}
      </div>
    </div>
  );
}

export function Confirmar({ titulo, mensaje, textoOk = 'Eliminar', onOk, onCancelar }: {
  titulo: string;
  mensaje: ReactNode;
  textoOk?: string;
  onOk: () => void;
  onCancelar: () => void;
}) {
  return (
    <Modal titulo={titulo} onCerrar={onCancelar} ancho="max-w-md"
      pie={<>
        <button className="btn-sec" onClick={onCancelar}>Cancelar</button>
        <button className="btn-peligro" onClick={onOk}>{textoOk}</button>
      </>}>
      <div className="text-sm text-slate-700">{mensaje}</div>
    </Modal>
  );
}

export function KpiCard({ titulo, valor, detalle, pct, alerta }: {
  titulo: string;
  valor: ReactNode;
  detalle?: ReactNode;
  pct?: number;
  alerta?: boolean;
}) {
  return (
    <div className={`tarjeta p-4 ${alerta ? 'border-red-300' : ''}`}>
      <div className="text-xs font-medium uppercase tracking-wide text-slate-500">{titulo}</div>
      <div className={`mt-1 text-2xl font-semibold tabular-nums ${alerta ? 'text-red-700' : 'text-slate-900'}`}>{valor}</div>
      {pct != null && <div className="mt-2"><Barra pct={pct} /></div>}
      {detalle && <div className="mt-1.5 text-xs text-slate-500">{detalle}</div>}
    </div>
  );
}

export function Aviso({ tipo = 'info', children }: { tipo?: 'info' | 'error' | 'ejemplo' | 'ok'; children: ReactNode }) {
  const c = {
    info: 'border-blue-200 bg-blue-50 text-blue-800',
    error: 'border-red-200 bg-red-50 text-red-800',
    ejemplo: 'border-violet-300 bg-violet-50 text-violet-800 border-dashed',
    ok: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  }[tipo];
  return <div className={`rounded-lg border px-3 py-2 text-sm ${c}`}>{children}</div>;
}
