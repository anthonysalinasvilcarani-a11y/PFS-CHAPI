import { ModuloPage } from '../../components/ModuloPage';
import { KpiCard } from '../../components/ui';
import { totalesCostos } from '../../lib/calculos';
import { fmtPct, fmtUSDCompacto } from '../../lib/formato';
import { defCostos } from './definicion';

export default function CostosPage() {
  return (
    <ModuloPage
      def={defCostos}
      resumen={(fs) => {
        const t = totalesCostos(fs);
        const sobre = fs.filter((f) => f.ejecutado_usd > f.presupuesto_usd).length;
        return (
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <KpiCard titulo="Presupuesto" valor={fmtUSDCompacto(t.presupuesto)} detalle={`${fs.length} partidas`} />
            <KpiCard titulo="Comprometido" valor={fmtUSDCompacto(t.comprometido)} pct={t.pctComprometido} detalle={`${fmtPct(t.pctComprometido)} del presupuesto`} />
            <KpiCard titulo="Ejecutado" valor={fmtUSDCompacto(t.ejecutado)} pct={t.pctEjecutado} detalle={`${fmtPct(t.pctEjecutado)} del presupuesto`} />
            <KpiCard titulo="Saldo" valor={fmtUSDCompacto(t.saldo)} alerta={t.saldo < 0 || sobre > 0} detalle={sobre ? `${sobre} partida(s) sobre presupuesto` : 'Presupuesto − ejecutado'} />
          </div>
        );
      }}
    />
  );
}
