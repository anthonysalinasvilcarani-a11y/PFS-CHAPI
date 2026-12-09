import {
  Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import type { PuntoCurvaS } from '../../lib/calculos';
import { fmtFecha, fmtNum, fmtPct } from '../../lib/formato';

// Paleta validada (slots 1 y 2 de la paleta categórica de referencia)
export const COLOR_REAL = '#257de0';
export const COLOR_PLAN = '#f47230';
const EJE = { fontSize: 11, fill: '#64748b' };
const GRID = '#e2e8f0';
const tooltipEstilo = { borderRadius: 8, border: '1px solid #e2e8f0', fontSize: 12 };

export function GraficoEspecialidad({ datos }: { datos: { especialidad: string; avance: number; planificado: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height={Math.max(260, datos.length * 40)}>
      <BarChart data={datos} layout="vertical" margin={{ left: 8, right: 24 }} barGap={2} barCategoryGap="22%">
        <CartesianGrid horizontal={false} stroke={GRID} />
        <XAxis type="number" domain={[0, 100]} tickFormatter={(v) => `${v}%`} tick={EJE} axisLine={false} tickLine={false} />
        <YAxis type="category" dataKey="especialidad" width={104} tick={EJE} axisLine={false} tickLine={false} />
        <Tooltip formatter={(v) => fmtPct(Number(v))} contentStyle={tooltipEstilo} cursor={{ fill: '#f1f5f9' }} />
        <Legend wrapperStyle={{ fontSize: 12 }} />
        <Bar dataKey="planificado" name="Planificado a hoy" fill={COLOR_PLAN} radius={[0, 4, 4, 0]} maxBarSize={12} />
        <Bar dataKey="avance" name="Real" fill={COLOR_REAL} radius={[0, 4, 4, 0]} maxBarSize={12} />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function GraficoCurvaS({ datos, hoy }: { datos: PuntoCurvaS[]; hoy: string }) {
  const mes = (f: string) => {
    const [a, m] = f.split('-');
    return `${['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'][Number(m) - 1]} ${a.slice(2)}`;
  };
  return (
    <ResponsiveContainer width="100%" height={300}>
      <LineChart data={datos} margin={{ left: -8, right: 16, top: 8 }}>
        <CartesianGrid vertical={false} stroke={GRID} />
        <XAxis dataKey="fecha" tickFormatter={mes} tick={EJE} minTickGap={28} axisLine={{ stroke: GRID }} tickLine={false} />
        <YAxis domain={[0, 100]} tickFormatter={(v) => `${v}%`} tick={EJE} axisLine={false} tickLine={false} />
        <Tooltip labelFormatter={(l) => fmtFecha(String(l))} formatter={(v) => (v == null ? '—' : fmtPct(Number(v)))} contentStyle={tooltipEstilo} />
        <Legend wrapperStyle={{ fontSize: 12 }} />
        <ReferenceLine x={datos.find((d) => d.fecha >= hoy)?.fecha} stroke="#94a3b8" strokeDasharray="3 3" label={{ value: 'Hoy', fontSize: 11, fill: '#64748b', position: 'insideTopRight' }} />
        <Line type="monotone" dataKey="planificado" name="Planificado" stroke={COLOR_PLAN} strokeWidth={2} strokeDasharray="6 4" dot={false} activeDot={{ r: 4 }} />
        <Line type="monotone" dataKey="real" name="Real" stroke={COLOR_REAL} strokeWidth={2} dot={false} activeDot={{ r: 4 }} connectNulls={false} />
      </LineChart>
    </ResponsiveContainer>
  );
}

export function GraficoMetrosZona({ datos }: { datos: { zona: string; plan: number; ejec: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height={280}>
      <BarChart data={datos} margin={{ left: -4, right: 8, top: 8 }} barGap={2} barCategoryGap="28%">
        <CartesianGrid vertical={false} stroke={GRID} />
        <XAxis dataKey="zona" tick={EJE} axisLine={{ stroke: GRID }} tickLine={false} interval={0} />
        <YAxis tickFormatter={(v) => fmtNum(Number(v))} tick={EJE} axisLine={false} tickLine={false} />
        <Tooltip formatter={(v) => `${fmtNum(Number(v))} m`} contentStyle={tooltipEstilo} cursor={{ fill: '#f1f5f9' }} />
        <Legend wrapperStyle={{ fontSize: 12 }} />
        <Bar dataKey="plan" name="Planificados" fill={COLOR_PLAN} radius={[4, 4, 0, 0]} maxBarSize={28} />
        <Bar dataKey="ejec" name="Ejecutados" fill={COLOR_REAL} radius={[4, 4, 0, 0]} maxBarSize={28} />
      </BarChart>
    </ResponsiveContainer>
  );
}
