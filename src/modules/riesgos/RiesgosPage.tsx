import { ModuloPage } from '../../components/ModuloPage';
import { KpiCard } from '../../components/ui';
import { resumenRegistros } from '../../lib/calculos';
import { hoyISO } from '../../lib/formato';
import { defRiesgos } from './definicion';

export default function RiesgosPage() {
  return (
    <ModuloPage
      def={defRiesgos}
      resumen={(fs) => {
        const r = resumenRegistros(fs, hoyISO());
        return (
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <KpiCard titulo="Riesgos abiertos" valor={r.riesgosAbiertos} alerta={r.riesgosPorNivel.Alto > 0}
              detalle={`${r.riesgosPorNivel.Alto} altos · ${r.riesgosPorNivel.Medio} medios · ${r.riesgosPorNivel.Bajo} bajos`} />
            <KpiCard titulo="RFIs abiertos" valor={r.rfisAbiertos} />
            <KpiCard titulo="Acuerdos pendientes" valor={r.acuerdosAbiertos} />
            <KpiCard titulo="Vencidos" valor={r.vencidos} alerta={r.vencidos > 0} detalle="Fecha límite pasada y no cerrados" />
          </div>
        );
      }}
    />
  );
}
