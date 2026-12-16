import { useEffect, useMemo, useRef, useState } from 'react';
import { COLOR_TIPO_ACTIVIDAD, type TipoActividad } from '../../config/catalogos';
import type { ActividadCronograma } from '../../types/models';
import { fmtFecha } from '../../lib/formato';
import {
  actividadAtrasada, agruparPorArea, construirColumnas, msFecha, parsearDependencias, rangoAnios, tramo, xDe,
} from './escala';

const CW = 28; // ancho de cada periodo
const RH = 22; // alto de cada línea de actividad
const PAD = 8; // margen vertical de cada área
const HH = 44; // alto de la cabecera
const ROJO = '#D32F2F';
const FLECHA = '#C0392B';
const NAVY = '#28374B';
const GRIS = '#6F6F6F';

const COLOR_HITO = { pendiente: '#F2C200', cumplido: '#B9C3CE', atrasado: ROJO };

function estrella(cx: number, cy: number, r = 7.5) {
  const p: string[] = [];
  for (let k = 0; k < 10; k++) {
    const ang = (Math.PI / 5) * k - Math.PI / 2;
    const rr = k % 2 ? r * 0.43 : r;
    p.push(`${(cx + rr * Math.cos(ang)).toFixed(1)},${(cy + rr * Math.sin(ang)).toFixed(1)}`);
  }
  return p.join(' ');
}

/** true en pantallas angostas (celular): columna de áreas más estrecha. */
function useAngosto() {
  const mq = '(max-width: 639px)';
  const [v, setV] = useState(() => typeof window !== 'undefined' && window.matchMedia(mq).matches);
  useEffect(() => {
    const m = window.matchMedia(mq);
    const h = () => setV(m.matches);
    m.addEventListener('change', h);
    return () => m.removeEventListener('change', h);
  }, []);
  return v;
}

/** Parte un nombre largo en dos líneas por el espacio más cercano al centro. */
function dosLineas(t: string, max: number): string[] {
  if (t.length <= max || !t.includes(' ')) return [t];
  const esp = [...t].map((c, i) => (c === ' ' ? i : -1)).filter((i) => i > 0);
  const corte = esp.reduce((a, b) => (Math.abs(b - t.length / 2) < Math.abs(a - t.length / 2) ? b : a));
  return [t.slice(0, corte), t.slice(corte + 1)];
}

function textoTooltip(a: ActividadCronograma) {
  const fechas = a.forma === 'Hito' ? fmtFecha(a.fecha_fin) : `${fmtFecha(a.fecha_inicio)} – ${fmtFecha(a.fecha_fin)}`;
  const dep = parsearDependencias(a.depende_de);
  return [`${a.codigo} · ${a.actividad}`, `${a.area}${a.responsable ? ` · ${a.responsable}` : ''}`, fechas, `Avance ${a.avance_pct ?? 0} %`, dep.length ? `Depende de: ${dep.join(', ')}` : '']
    .filter(Boolean).join('\n');
}

interface Props {
  actividades: ActividadCronograma[];
  hoy: string;
  onSeleccionar: (a: ActividadCronograma) => void;
}

export function Gantt({ actividades, hoy, onSeleccionar }: Props) {
  const scroll = useRef<HTMLDivElement>(null);
  const angosto = useAngosto();
  const LW = angosto ? 104 : 150; // columna fija de área/responsable

  const g = useMemo(() => {
    const [a0, a1] = rangoAnios(actividades, hoy);
    const cols = construirColumnas(a0, a1);
    const W = cols.length * CW;
    const grupos = agruparPorArea(actividades);
    let y = HH;
    const filas = grupos.map((gr) => {
      const h = Math.max(2, gr.actividades.length) * RH + PAD * 2;
      const f = { ...gr, y, h };
      y += h;
      return f;
    });
    const H = y + 22;

    type Pos = { x1: number; x2: number; y: number };
    const pos = new Map<string, Pos>();
    const elementos = filas.flatMap((f) =>
      f.actividades.map((a, i) => {
        const t = tramo(a, cols, CW);
        const yl = f.y + PAD + i * RH; // parte superior de la línea
        if (t) {
          const yc = yl + RH / 2;
          pos.set(a.codigo.toUpperCase(), a.forma === 'Hito' ? { x1: t.xHito - 8, x2: t.xHito + 8, y: yc } : { x1: t.x1, x2: Math.max(t.x2, t.x1 + 4), y: yc });
        }
        return { a, t, yl };
      }),
    );

    // Flechas de dependencia (en codo), desde el fin de la predecesora al inicio de la sucesora.
    const flechas: { d: string; clave: string }[] = [];
    for (const { a } of elementos) {
      const B = pos.get(a.codigo.toUpperCase());
      if (!B) continue;
      for (const c of parsearDependencias(a.depende_de)) {
        const A = pos.get(c);
        if (!A) continue;
        const sx = A.x2, sy = A.y, tx = B.x1, ty = B.y;
        let d: string;
        if (tx >= sx + 10) d = `M${sx} ${sy} H${sx + 6} V${ty} H${tx - 1}`;
        else {
          const my = ty + (ty > sy ? -RH / 2 + 2 : RH / 2 - 2);
          d = `M${sx} ${sy} H${sx + 6} V${my} H${tx - 8} V${ty} H${tx - 1}`;
        }
        flechas.push({ d, clave: `${c}>${a.codigo}` });
      }
    }

    const anios = [...new Set(cols.map((c) => c.anio))].map((anio) => {
      const i0 = cols.findIndex((c) => c.anio === anio);
      const n = cols.filter((c) => c.anio === anio).length;
      return { anio, x: i0 * CW, w: n * CW };
    });
    const xHoy = xDe(msFecha(hoy)! + 43_200_000, cols, CW);
    return { cols, W, H, filas, elementos, flechas, anios, xHoy };
  }, [actividades, hoy]);

  // Si el diagrama no cabe, al abrir se desplaza para mostrar "hoy" a un tercio de la zona visible.
  useEffect(() => {
    const el = scroll.current;
    if (!el || el.scrollWidth <= el.clientWidth) return;
    const visible = el.clientWidth - LW;
    if (g.xHoy > visible * 0.6) el.scrollLeft = Math.max(0, g.xHoy - visible * 0.33);
  }, [g.xHoy, LW]);

  const { cols, W, H, filas, elementos, flechas, anios, xHoy } = g;

  return (
    <div ref={scroll} className="overflow-x-auto" data-testid="gantt">
      <div className="flex" style={{ width: LW + W }}>
        {/* Columna fija: área y responsable */}
        <svg width={LW} height={H} className="sticky left-0 z-10 shrink-0 bg-white" role="presentation">
          <rect width={LW} height={HH} fill={NAVY} />
          <text x={angosto ? 8 : 12} y={27} fill="#fff" fontSize={angosto ? 10 : 11} fontWeight={600}>{angosto ? 'ÁREA' : 'ÁREA · RESPONSABLE'}</text>
          {filas.map((f, k) => (
            <g key={f.area}>
              <rect y={f.y} width={LW} height={f.h} fill={k % 2 ? '#FAFAF8' : '#fff'} />
              <line x1={0} x2={LW} y1={f.y + f.h} y2={f.y + f.h} stroke="#E3E3E3" />
              {(() => {
                const lineas = angosto ? dosLineas(f.area, 12) : [f.area];
                const x = angosto ? 8 : 12;
                const y0 = f.y + f.h / 2 - 2 - (lineas.length - 1) * 6.5;
                return (
                  <>
                    <text x={x} y={y0} fontSize={angosto ? 10.5 : 11.5} fontWeight={600} fill={NAVY}>
                      {lineas.map((l, i) => <tspan key={i} x={x} dy={i ? 13 : 0}>{l}</tspan>)}
                    </text>
                    <text x={x} y={y0 + (lineas.length - 1) * 13 + 15} fontSize={angosto ? 9 : 10} fill={GRIS} fontFamily="Arial, Helvetica, sans-serif">{f.responsables || '—'}</text>
                  </>
                );
              })()}
            </g>
          ))}
          <line x1={LW - 0.5} x2={LW - 0.5} y1={0} y2={H} stroke="#D9D9D9" />
        </svg>

        {/* Zona de tiempo */}
        <svg width={W} height={H} className="shrink-0" role="img" aria-label="Diagrama de Gantt del cronograma">
          <defs>
            <marker id="punta-dep" viewBox="0 0 10 10" refX={9} refY={5} markerWidth={7} markerHeight={7} orient="auto-start-reverse">
              <path d="M0 0L10 5L0 10z" fill={FLECHA} />
            </marker>
          </defs>
          {anios.map((a) => (
            <g key={a.anio}>
              <rect x={a.x} y={0} width={a.w} height={20} fill={NAVY} stroke="#fff" />
              <text x={a.x + a.w / 2} y={14} fill="#fff" fontSize={11} fontWeight={600} textAnchor="middle">{a.anio}</text>
            </g>
          ))}
          {cols.map((c, i) => (
            <g key={c.ini}>
              <rect x={i * CW} y={20} width={CW} height={HH - 20} fill="#34465F" stroke="#fff" />
              {c.etiqueta !== String(c.anio) && <text x={i * CW + CW / 2} y={36} fill="#E6E7E2" fontSize={9.5} textAnchor="middle">{c.etiqueta}</text>}
            </g>
          ))}
          {filas.map((f, k) => (
            <g key={f.area}>
              <rect y={f.y} width={W} height={f.h} fill={k % 2 ? '#FAFAF8' : '#fff'} />
              <line x1={0} x2={W} y1={f.y + f.h} y2={f.y + f.h} stroke="#E3E3E3" />
            </g>
          ))}
          {cols.map((c, i) => (
            <line key={c.ini} x1={i * CW} x2={i * CW} y1={HH} y2={H} stroke={i > 0 && cols[i - 1].anio !== c.anio ? '#D9D9D9' : '#F0F0F0'} />
          ))}

          {/* Dependencias (debajo de las barras) */}
          <g data-testid="dependencias">
            {flechas.map((f) => (
              <path key={f.clave} data-dep={f.clave} d={f.d} fill="none" stroke={FLECHA} strokeWidth={1.2} strokeDasharray="4 3" markerEnd="url(#punta-dep)" opacity={0.85} />
            ))}
          </g>

          {elementos.map(({ a, t, yl }) => {
            if (!t) return null;
            const atrasada = actividadAtrasada(a, hoy);
            const av = Math.max(0, Math.min(100, a.avance_pct ?? 0));
            const comun = {
              role: 'button',
              tabIndex: 0,
              'data-codigo': a.codigo,
              'aria-label': `${a.codigo} ${a.actividad}`,
              className: 'cursor-pointer outline-none [&:focus>*:first-child]:stroke-cobre-500 [&:hover]:opacity-80',
              onClick: () => onSeleccionar(a),
              onKeyDown: (e: React.KeyboardEvent) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onSeleccionar(a)),
            };
            if (a.forma === 'Hito') {
              const cy = yl + RH / 2;
              const color = atrasada ? COLOR_HITO.atrasado : av >= 100 ? COLOR_HITO.cumplido : COLOR_HITO.pendiente;
              const izq = t.xHito > W - 130;
              return (
                <g key={a.id} {...comun}>
                  <title>{textoTooltip(a)}</title>
                  <polygon points={estrella(t.xHito, cy)} fill={color} stroke={NAVY} strokeWidth={0.8} />
                  <text x={izq ? t.xHito - 11 : t.xHito + 11} y={cy + 3.5} textAnchor={izq ? 'end' : 'start'} fontSize={9.5} fontStyle="italic" fill={atrasada ? ROJO : GRIS}>{a.actividad}</text>
                </g>
              );
            }
            const color = COLOR_TIPO_ACTIVIDAD[a.tipo as TipoActividad] ?? { fondo: '#9FB3C8' };
            const w = Math.max(4, t.x2 - t.x1);
            const by = yl + 4;
            const etiqueta = `${a.actividad}${av > 0 && av < 100 ? ` · ${av} %` : ''}`;
            const izq = t.x1 + w > W - 140 && t.x1 > 140;
            return (
              <g key={a.id} {...comun}>
                <title>{textoTooltip(a)}</title>
                <rect x={t.x1} y={by} width={w} height={14} rx={3} fill={color.fondo}
                  stroke={atrasada ? ROJO : color.borde ?? 'none'} strokeWidth={atrasada ? 1.6 : 1} />
                {av > 0 && av < 100 && <rect x={t.x1} y={by + 11} width={(w * av) / 100} height={3} fill="#B46B52" />}
                <text x={izq ? t.x1 - 4 : t.x1 + w + 4} y={by + 10.5} textAnchor={izq ? 'end' : 'start'} fontSize={9.5} fill={atrasada ? ROJO : NAVY}
                  fontWeight={atrasada ? 600 : 400}>{etiqueta}</text>
              </g>
            );
          })}

          {/* Hoy */}
          {xHoy > 0 && xHoy < W && (
            <g data-testid="linea-hoy" pointerEvents="none">
              <line x1={xHoy} x2={xHoy} y1={20} y2={H - 18} stroke={ROJO} strokeWidth={2} strokeDasharray="5 3" />
              <rect x={xHoy - 17} y={H - 18} width={34} height={15} rx={3} fill={ROJO} />
              <text x={xHoy} y={H - 7} fontSize={9} fill="#fff" textAnchor="middle" fontWeight={600}>HOY</text>
            </g>
          )}
        </svg>
      </div>
    </div>
  );
}

export function LeyendaGantt() {
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-[11px] text-gris">
      {(Object.entries(COLOR_TIPO_ACTIVIDAD) as [string, { fondo: string; borde?: string }][]).map(([t, c]) => (
        <span key={t} className="flex items-center gap-1.5">
          <i className="inline-block h-2.5 w-4 rounded-sm" style={{ background: c.fondo, border: c.borde ? `1px solid ${c.borde}` : undefined }} />{t}
        </span>
      ))}
      <span className="flex items-center gap-1"><span style={{ color: '#E0B000' }}>★</span> Hito pendiente</span>
      <span className="flex items-center gap-1"><span style={{ color: '#9AA5B1' }}>★</span> Hito cumplido</span>
      <span className="flex items-center gap-1.5"><i className="inline-block h-0.5 w-4 bg-cobre-500" />Avance</span>
      <span className="flex items-center gap-1.5" style={{ color: FLECHA }}>- - ➝ Dependencia</span>
      <span className="flex items-center gap-1.5 text-red-700"><i className="inline-block h-3 w-4 rounded-sm border-[1.5px] border-red-600" />Atrasada</span>
      <span className="flex items-center gap-1.5"><i className="inline-block h-0.5 w-4 bg-red-600" />Hoy</span>
    </div>
  );
}
