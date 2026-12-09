import type { CalculadaDef, CampoDef } from '../lib/modulo';
import { fmtFecha, fmtNum, fmtPct, fmtUSD } from '../lib/formato';
import { Badge, Barra } from './ui';

type Tipo = CampoDef<unknown>['tipo'] | CalculadaDef<unknown>['tipo'];

export function Celda({ tipo, valor }: { tipo: Tipo; valor: unknown }) {
  if (valor == null || valor === '') return <span className="text-slate-400">—</span>;
  switch (tipo) {
    case 'opcion':
      return <Badge valor={String(valor)} />;
    case 'fecha':
      return <span className="whitespace-nowrap tabular-nums">{fmtFecha(String(valor))}</span>;
    case 'moneda':
      return <span className={`whitespace-nowrap tabular-nums ${Number(valor) < 0 ? 'text-red-600' : ''}`}>{fmtUSD(Number(valor))}</span>;
    case 'porcentaje':
      return (
        <div className="flex min-w-24 items-center gap-2">
          <Barra pct={Number(valor)} />
          <span className={`w-14 shrink-0 text-right tabular-nums text-xs ${Number(valor) > 100 ? 'font-semibold text-red-600' : ''}`}>{fmtPct(Number(valor))}</span>
        </div>
      );
    case 'numero':
    case 'entero':
      return <span className="tabular-nums">{fmtNum(Number(valor), tipo === 'numero' ? 1 : 0)}</span>;
    default:
      return <span>{String(valor)}</span>;
  }
}

export const esNumerico = (t: Tipo) => ['numero', 'entero', 'moneda'].includes(t);
