import { useEffect, type ReactNode } from 'react';
import { COLOR_ESTADO } from '../config/catalogos';

export function Badge({ valor }: { valor: string | null | undefined }) {
  if (!valor) return <span className="text-gray-400">—</span>;
  return (
    <span className={`inline-block whitespace-nowrap rounded px-2 py-0.5 text-xs font-medium ${COLOR_ESTADO[valor] ?? 'bg-arena text-gris'}`}>
      {valor}
    </span>
  );
}

export function BadgeEjemplo() {
  return (
    <span title="Dato de ejemplo, no real" className="inline-block shrink-0 rounded border border-dashed border-violet-400 bg-violet-50 px-1.5 py-px font-mono text-[10px] uppercase tracking-wider text-violet-700">
      Ejemplo
    </span>
  );
}

export function Barra({ pct, color = 'bg-cobre-500', alto = 'h-1.5' }: { pct: number; color?: string; alto?: string }) {
  const p = Math.max(0, Math.min(100, pct || 0));
  return (
    <div className={`${alto} w-full min-w-12 overflow-hidden rounded-full bg-navy-100`}>
      <div className={`h-full rounded-full ${pct > 100 ? 'bg-red-600' : color}`} style={{ width: `${p}%` }} />
    </div>
  );
}

/** Encabezado de página: banda azul marino como en quillaresources.com. */
export function Encabezado({ sobretitulo, titulo, descripcion, acciones, children }: {
  sobretitulo?: string;
  titulo: string;
  descripcion?: ReactNode;
  acciones?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <section className="relative overflow-hidden rounded-xl bg-gradient-to-br from-navy-800 via-navy-900 to-navy-950 px-5 py-6 text-white sm:px-8 sm:py-8">
      <svg aria-hidden className="pointer-events-none absolute -right-16 -top-24 h-72 w-72 text-cobre-500/25" viewBox="0 0 200 200" fill="none" stroke="currentColor" strokeWidth="1.2">
        <circle cx="100" cy="100" r="98" /><circle cx="100" cy="100" r="70" /><circle cx="100" cy="100" r="42" />
      </svg>
      <div className="relative flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-3xl">
          <div className="mb-3 h-px w-24 bg-white/30" />
          {sobretitulo && <div className="sobretitulo mb-1 text-cobre-400">{sobretitulo}</div>}
          <h1 className="text-2xl font-bold leading-tight sm:text-3xl">{titulo}</h1>
          {descripcion && <p className="mt-2 text-sm text-claro/90">{descripcion}</p>}
        </div>
        {acciones && <div className="flex flex-wrap gap-2">{acciones}</div>}
      </div>
      {children && <div className="relative mt-6">{children}</div>}
    </section>
  );
}

export function Modal({ titulo, subtitulo, onCerrar, children, pie, ancho = 'max-w-2xl' }: {
  titulo: string;
  subtitulo?: ReactNode;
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
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-navy-950/60 backdrop-blur-[1px] sm:items-center sm:p-4" onMouseDown={onCerrar}>
      <div role="dialog" aria-modal="true" aria-label={titulo}
        className={`flex max-h-[92vh] w-full ${ancho} flex-col rounded-t-2xl bg-white shadow-2xl sm:rounded-xl`}
        onMouseDown={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-3 border-b border-linea px-5 py-4">
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-navy-800">{titulo}</h2>
            {subtitulo && <div className="mt-0.5 text-xs text-gris">{subtitulo}</div>}
          </div>
          <button className="btn-icono -mr-2 -mt-1" onClick={onCerrar} aria-label="Cerrar">✕</button>
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-4">{children}</div>
        {pie && <div className="flex flex-wrap justify-end gap-2 border-t border-linea bg-arena-2 px-5 py-3">{pie}</div>}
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
      <div className="text-sm text-tinta">{mensaje}</div>
    </Modal>
  );
}

export function KpiCard({ titulo, valor, detalle, pct, alerta, icono }: {
  titulo: string;
  valor: ReactNode;
  detalle?: ReactNode;
  pct?: number;
  alerta?: boolean;
  icono?: ReactNode;
}) {
  return (
    <div className={`tarjeta relative overflow-hidden p-4 ${alerta ? 'border-red-200' : ''}`}>
      <div className={`absolute inset-y-0 left-0 w-1 ${alerta ? 'bg-red-600' : 'bg-cobre-500'}`} />
      <div className="flex items-start justify-between gap-2">
        <div className="sobretitulo !text-gris">{titulo}</div>
        {icono && <div className="text-cobre-500">{icono}</div>}
      </div>
      <div className={`mt-1.5 text-2xl font-semibold tabular-nums ${alerta ? 'text-red-700' : 'text-navy-800'}`}>{valor}</div>
      {pct != null && <div className="mt-2"><Barra pct={pct} /></div>}
      {detalle && <div className="mt-1.5 text-xs leading-relaxed text-gris">{detalle}</div>}
    </div>
  );
}

export function Aviso({ tipo = 'info', children }: { tipo?: 'info' | 'error' | 'ejemplo' | 'ok'; children: ReactNode }) {
  const c = {
    info: 'border-navy-100 bg-navy-50 text-navy-800',
    error: 'border-red-200 bg-red-50 text-red-800',
    ejemplo: 'border-violet-300 border-dashed bg-violet-50 text-violet-800',
    ok: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  }[tipo];
  return <div className={`rounded-md border px-3 py-2 text-sm ${c}`}>{children}</div>;
}
