import { useMemo, useState } from 'react';
import { ModuloPage } from '../../components/ModuloPage';
import { KpiCard } from '../../components/ui';
import { useTabla } from '../../hooks/useTabla';
import { avancePonderado, entregableVencido } from '../../lib/calculos';
import { fmtPct, hoyISO } from '../../lib/formato';
import { LISTADO_CONCEPTUAL } from '../../data/entregablesConceptual';
import type { EtapaEntregable } from '../../config/catalogos';
import type { Entregable } from '../../types/models';
import { defEntregables } from './definicion';

const etapaDe = (f: Entregable): EtapaEntregable => f.etapa ?? 'PFS';

const VISTAS: { etapa: EtapaEntregable; titulo: string; detalle: string }[] = [
  { etapa: 'PFS', titulo: 'PFS', detalle: 'Estudio de prefactibilidad en curso' },
  { etapa: 'Conceptual', titulo: 'Estudio Conceptual', detalle: 'HLC Chile · cerrado en Rev. 0' },
];

/** Indicadores de la PFS: avance ponderado, aprobados, en curso y vencidos. */
function ResumenPFS({ fs }: { fs: Entregable[] }) {
  const hoy = hoyISO();
  const av = avancePonderado(fs);
  const vencidos = fs.filter((f) => entregableVencido(f, hoy)).length;
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <KpiCard titulo="Avance ponderado PFS" valor={fmtPct(av)} pct={av} detalle="Según filtros aplicados" />
      <KpiCard titulo="Entregables" valor={fs.length} detalle={`${fs.filter((f) => f.estado === 'Aprobado').length} aprobados`} />
      <KpiCard titulo="En curso / revisión" valor={fs.filter((f) => f.estado === 'En curso' || f.estado === 'En revisión').length} />
      <KpiCard titulo="Vencidos" valor={vencidos} alerta={vencidos > 0} detalle="Fin planificado pasado y sin terminar (filas en rojo)" />
    </div>
  );
}

/** Indicadores de un estudio cerrado: documentos y planos por disciplina, revisión y emisión. */
function ResumenCerrado({ fs }: { fs: Entregable[] }) {
  const docs = fs.filter((f) => f.tipo_doc !== 'Plano').length;
  const planos = fs.length - docs;
  const rev0 = fs.filter((f) => f.revision === '0').length;
  const av = avancePonderado(fs);
  const emision = fs.map((f) => f.fecha_fin_real).filter(Boolean).sort().at(-1);
  const porDisciplina = useMemo(() => {
    const m = new Map<string, { docs: number; planos: number }>();
    for (const f of fs) {
      const k = f.disciplina || f.especialidad;
      const x = m.get(k) ?? { docs: 0, planos: 0 };
      if (f.tipo_doc === 'Plano') x.planos++; else x.docs++;
      m.set(k, x);
    }
    return [...m.entries()];
  }, [fs]);
  return (
    <div className="grid gap-3 lg:grid-cols-[1.4fr_1fr]">
      <div className="grid grid-cols-2 gap-3">
        <KpiCard titulo="Avance" valor={fmtPct(av)} pct={av} detalle={`${fs.filter((f) => f.estado === 'Aprobado').length} de ${fs.length} aprobados`} />
        <KpiCard titulo="Entregables" valor={fs.length} detalle={`${docs} documentos · ${planos} planos`} />
        <KpiCard titulo="En Rev. 0" valor={`${rev0} de ${fs.length}`} detalle="Emisión final" />
        <KpiCard titulo="Emisión final" valor={emision ? emision.split('-').reverse().join('-') : '—'} detalle={`Listado ${LISTADO_CONCEPTUAL.split(' (')[0]}`} />
      </div>
      <div className="tarjeta p-4">
        <div className="sobretitulo">Por disciplina (HLC)</div>
        <table className="mt-2 w-full text-sm">
          <thead>
            <tr className="border-b border-linea text-left font-mono text-[10px] uppercase tracking-wider text-gris">
              <th className="py-1.5 font-normal">Disciplina</th>
              <th className="py-1.5 text-right font-normal">Documentos</th>
              <th className="py-1.5 text-right font-normal">Planos</th>
            </tr>
          </thead>
          <tbody>
            {porDisciplina.map(([d, x]) => (
              <tr key={d} className="border-b border-linea/60">
                <td className="py-1.5 text-navy-800">{d}</td>
                <td className="py-1.5 text-right tabular-nums">{x.docs || '–'}</td>
                <td className="py-1.5 text-right tabular-nums">{x.planos || '–'}</td>
              </tr>
            ))}
            <tr className="font-semibold text-navy-800">
              <td className="py-1.5">Total</td>
              <td className="py-1.5 text-right tabular-nums">{docs}</td>
              <td className="py-1.5 text-right tabular-nums">{planos}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default function EntregablesPage() {
  const { filas } = useTabla('entregables');
  const cuenta = (e: EtapaEntregable) => filas.filter((f) => etapaDe(f) === e).length;
  const [elegida, setElegida] = useState<EtapaEntregable | null>(null);
  // Mientras la PFS no tenga entregables, se abre el Estudio Conceptual.
  const etapa: EtapaEntregable = elegida ?? (filas.length && !cuenta('PFS') && cuenta('Conceptual') ? 'Conceptual' : 'PFS');

  const def = useMemo(() => etapa === 'PFS' ? defEntregables : {
    ...defEntregables,
    titulo: 'Entregables · Estudio Conceptual',
    descripcion: `Ampliación de 10,000 a 30,000 t/año de cátodos – Planta SX-EW (HLC Chile). Listado ${LISTADO_CONCEPTUAL}. Usan el código del emisor: el código Quilla se implementó en la PFS.`,
    archivo: 'entregables_conceptual_chapi',
    porDefecto: () => ({ ...defEntregables.porDefecto(), etapa, responsable: 'HLC Chile' }),
    filtros: ['tipo_doc', 'especialidad', 'estado'] as typeof defEntregables.filtros,
  }, [etapa]);
  const alcance = useMemo(() => (f: Entregable) => etapaDe(f) === etapa, [etapa]);

  const barra = (
    <div role="tablist" aria-label="Etapa" className="flex flex-wrap gap-2">
      {VISTAS.map((v) => {
        const activa = v.etapa === etapa;
        return (
          <button key={v.etapa} role="tab" aria-selected={activa} onClick={() => setElegida(v.etapa)}
            className={`rounded-lg border px-4 py-2 text-left text-sm transition ${activa ? 'border-cobre-500 bg-cobre-50 text-navy-800' : 'border-linea bg-white text-gris hover:border-cobre-300'}`}>
            <span className="font-semibold text-navy-800">{v.titulo}</span> <span className="tabular-nums">({cuenta(v.etapa)})</span>
            <span className="block text-xs">{v.detalle}</span>
          </button>
        );
      })}
    </div>
  );

  return (
    <ModuloPage key={etapa} def={def} alcance={alcance} barra={barra}
      resumen={(fs) => (etapa === 'PFS' ? <ResumenPFS fs={fs} /> : <ResumenCerrado fs={fs} />)} />
  );
}
