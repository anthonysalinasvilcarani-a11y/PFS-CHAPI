import { ModuloPage } from '../../components/ModuloPage';
import { KpiCard } from '../../components/ui';
import { totalesPerforacion } from '../../lib/calculos';
import { fmtNum, fmtPct } from '../../lib/formato';
import { defPerforaciones } from './definicion';

export default function PerforacionesPage() {
  return (
    <ModuloPage
      def={defPerforaciones}
      resumen={(fs) => {
        const t = totalesPerforacion(fs);
        return (
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <KpiCard titulo="Metros perforados" valor={`${fmtNum(t.ejec)} m`} pct={t.pctMetros} detalle={`de ${fmtNum(t.plan)} m planificados (${fmtPct(t.pctMetros)})`} />
            <KpiCard titulo="Sondajes" valor={fs.length} detalle={`${fs.filter((f) => f.estado === 'Completado').length} completados · ${fs.filter((f) => f.estado === 'En ejecución').length} en ejecución`} />
            <KpiCard titulo="Muestras enviadas" valor={fmtNum(t.enviadas)} detalle={`${fmtNum(t.resultados)} con resultados`} pct={t.pctResultados} />
            <KpiCard titulo="Resultados pendientes" valor={fmtNum(t.pendientes)} detalle="Muestras en laboratorio" />
          </div>
        );
      }}
    />
  );
}
