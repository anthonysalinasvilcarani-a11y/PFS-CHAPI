import { ModuloPage } from '../../components/ModuloPage';
import { KpiCard } from '../../components/ui';
import { avancePonderado, entregableVencido } from '../../lib/calculos';
import { fmtPct, hoyISO } from '../../lib/formato';
import { defEntregables } from './definicion';

export default function EntregablesPage() {
  return (
    <ModuloPage
      def={defEntregables}
      resumen={(fs) => {
        const hoy = hoyISO();
        const av = avancePonderado(fs);
        const vencidos = fs.filter((f) => entregableVencido(f, hoy)).length;
        return (
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <KpiCard titulo="Avance ponderado" valor={fmtPct(av)} pct={av} detalle="Según filtros aplicados" />
            <KpiCard titulo="Entregables" valor={fs.length} detalle={`${fs.filter((f) => f.estado === 'Aprobado').length} aprobados`} />
            <KpiCard titulo="En curso / revisión" valor={fs.filter((f) => f.estado === 'En curso' || f.estado === 'En revisión').length} />
            <KpiCard titulo="Vencidos" valor={vencidos} alerta={vencidos > 0} detalle="Fin planificado pasado y sin terminar (filas en rojo)" />
          </div>
        );
      }}
    />
  );
}
