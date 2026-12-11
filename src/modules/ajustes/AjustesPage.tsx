import { useEffect, useState } from 'react';
import { useAuth } from '../../auth/AuthContext';
import { useConfig } from '../../hooks/useConfig';
import { notificarCambio, repo } from '../../data';
import { DATOS_EJEMPLO } from '../../data/ejemplo';
import { TABLAS_CON_EJEMPLO } from '../../types/models';
import { Aviso, Confirmar, Encabezado } from '../../components/ui';

export default function AjustesPage() {
  const { esEditor, modo } = useAuth();
  const { cfg, guardar } = useConfig();
  const [ini, setIni] = useState(cfg.fecha_inicio_pfs);
  const [fin, setFin] = useState(cfg.fecha_fin_pfs);
  const [msg, setMsg] = useState<{ t: 'ok' | 'error'; m: string } | null>(null);
  const [confirmar, setConfirmar] = useState<'borrar' | null>(null);
  const [ocupado, setOcupado] = useState(false);
  useEffect(() => { setIni(cfg.fecha_inicio_pfs); setFin(cfg.fecha_fin_pfs); }, [cfg]);

  const ejecutar = async (fn: () => Promise<void>, ok: string) => {
    if (ocupado) return;
    setOcupado(true);
    setMsg(null);
    try {
      await fn();
      notificarCambio('*');
      setMsg({ t: 'ok', m: ok });
    } catch (e) {
      setMsg({ t: 'error', m: (e as Error).message });
    } finally {
      setOcupado(false);
    }
  };

  return (
    <div className="space-y-4">
      <Encabezado sobretitulo="PFS Chapi 30 KTPA" titulo="Ajustes" descripcion="Periodo del estudio, conexión de datos y datos de ejemplo." />
      <div className="max-w-3xl space-y-4">
      {msg && <Aviso tipo={msg.t}>{msg.m}</Aviso>}

      <section className="tarjeta space-y-2 p-4 text-sm">
        <h2 className="text-base font-semibold text-navy-800">Base de datos</h2>
        {modo === 'supabase' ? (
          <p className="text-tinta">Conectado a <strong>Supabase</strong>. Los datos se comparten con todos los usuarios (lectura pública; edición solo para el editor).</p>
        ) : (
          <Aviso tipo="info">
            <strong>Modo local (pruebas):</strong> los datos se guardan solo en este navegador y nadie más los ve.
            Para compartir con gerencia y áreas, configura Supabase (ver README).
          </Aviso>
        )}
      </section>

      <section className="tarjeta p-4">
        <h2 className="mb-3 text-base font-semibold text-navy-800">Periodo de la PFS (para la curva S)</h2>
        <form className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end"
          onSubmit={(e) => { e.preventDefault(); if (fin <= ini) return setMsg({ t: 'error', m: 'La fecha de fin debe ser posterior al inicio.' }); ejecutar(() => guardar({ fecha_inicio_pfs: ini, fecha_fin_pfs: fin }), 'Periodo actualizado.'); }}>
          <div><label className="etiqueta" htmlFor="ini">Inicio PFS</label><input id="ini" type="date" className="input" value={ini} disabled={!esEditor} onChange={(e) => setIni(e.target.value)} required /></div>
          <div><label className="etiqueta" htmlFor="fin">Fin PFS</label><input id="fin" type="date" className="input" value={fin} disabled={!esEditor} onChange={(e) => setFin(e.target.value)} required /></div>
          {esEditor && <button className="btn-primario">Guardar</button>}
        </form>
      </section>

      <section className="tarjeta space-y-3 p-4 text-sm">
        <h2 className="text-base font-semibold text-navy-800">Datos de ejemplo</h2>
        <p className="text-tinta">
          Los datos de ejemplo llevan la marca <strong className="text-violet-700">EJEMPLO</strong> y no corresponden al proyecto real.
          Bórralos antes de empezar a cargar información real.
        </p>
        {esEditor ? (
          <div className="flex flex-wrap gap-2">
            <button className="btn-sec" disabled={ocupado} onClick={() => ejecutar(async () => {
              for (const t of TABLAS_CON_EJEMPLO) { await repo.removeEjemplo(t); await repo.bulkInsert(t, DATOS_EJEMPLO[t] as never); }
            }, 'Datos de ejemplo cargados.')}>{ocupado ? 'Procesando…' : 'Cargar datos de ejemplo'}</button>
            <button className="btn-peligro" disabled={ocupado} onClick={() => setConfirmar('borrar')}>Borrar datos de ejemplo</button>
          </div>
        ) : <p className="text-xs text-gris">Inicia sesión como editor para gestionarlos.</p>}
      </section>

      </div>
      {confirmar && (
        <Confirmar titulo="Borrar datos de ejemplo" textoOk="Borrar"
          mensaje="Se eliminarán todas las filas marcadas como ejemplo en todos los módulos. Los datos reales no se tocan."
          onCancelar={() => setConfirmar(null)}
          onOk={() => { setConfirmar(null); ejecutar(async () => { for (const t of [...TABLAS_CON_EJEMPLO, 'costos', 'perforaciones'] as const) await repo.removeEjemplo(t); }, 'Datos de ejemplo eliminados.'); }} />
      )}
    </div>
  );
}
