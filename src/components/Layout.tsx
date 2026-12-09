import { useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { PROYECTO } from '../config/catalogos';

const MENU = [
  { a: '/', t: 'Resumen', corto: 'Resumen', i: '▦' },
  { a: '/entregables', t: 'Entregables', corto: 'Entreg.', i: '☰' },
  { a: '/perforaciones', t: 'Perforaciones y muestras', corto: 'Perfor.', i: '⛏' },
  { a: '/costos', t: 'Costos y presupuesto', corto: 'Costos', i: '$' },
  { a: '/riesgos', t: 'Riesgos, RFIs y minutas', corto: 'Riesgos', i: '⚠' },
];

export function Layout() {
  const { esEditor, usuario, logout, modo } = useAuth();
  const [menuUsuario, setMenuUsuario] = useState(false);
  const loc = useLocation();

  return (
    <div className="min-h-screen pb-16 md:pb-0 md:pl-60">
      {/* Barra lateral (escritorio) */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col bg-slate-900 text-slate-200 md:flex">
        <div className="border-b border-slate-800 px-5 py-4">
          <div className="text-xs font-medium uppercase tracking-wider text-amber-400">{PROYECTO.empresa}</div>
          <div className="text-base font-semibold text-white">PFS Chapi 30 KTPA</div>
          <div className="text-xs text-slate-400">Control del estudio de prefactibilidad</div>
        </div>
        <nav className="flex-1 space-y-0.5 p-3">
          {[...MENU, { a: '/ajustes', t: 'Ajustes', corto: 'Ajustes', i: '⚙' }].map((m) => (
            <NavLink key={m.a} to={m.a} end={m.a === '/'}
              className={({ isActive }) => `flex items-center gap-3 rounded-lg px-3 py-2 text-sm ${isActive ? 'bg-slate-800 font-medium text-white' : 'text-slate-300 hover:bg-slate-800/60'}`}>
              <span className="w-4 text-center text-amber-400">{m.i}</span>{m.t}
            </NavLink>
          ))}
        </nav>
        <div className="border-t border-slate-800 p-3 text-xs">
          {esEditor ? (
            <>
              <div className="truncate text-slate-400">Editor: <span className="text-slate-200">{usuario}</span></div>
              <button className="mt-2 w-full rounded-lg border border-slate-700 px-3 py-1.5 text-slate-200 hover:bg-slate-800" onClick={logout}>Cerrar sesión</button>
            </>
          ) : (
            <>
              <div className="text-slate-400">Modo consulta (solo lectura)</div>
              <Link to="/login" className="mt-2 block rounded-lg border border-slate-700 px-3 py-1.5 text-center text-slate-200 hover:bg-slate-800">Acceso editor</Link>
            </>
          )}
          {modo === 'local' && <div className="mt-2 text-amber-400">● Modo local (navegador)</div>}
        </div>
      </aside>

      {/* Cabecera (móvil) */}
      <header className="sticky top-0 z-30 flex items-center justify-between bg-slate-900 px-4 py-3 text-white md:hidden">
        <div>
          <div className="text-[10px] font-medium uppercase tracking-wider text-amber-400">{PROYECTO.empresa}</div>
          <div className="text-sm font-semibold">PFS Chapi 30 KTPA</div>
        </div>
        <div className="relative">
          <button className="rounded-lg border border-slate-700 px-3 py-1.5 text-xs" onClick={() => setMenuUsuario((v) => !v)} aria-expanded={menuUsuario}>
            {esEditor ? '✎ Editor' : '👁 Consulta'} ▾
          </button>
          {menuUsuario && (
            <div className="absolute right-0 mt-2 w-48 rounded-lg bg-white p-1 text-sm text-slate-700 shadow-lg" onClick={() => setMenuUsuario(false)}>
              <Link to="/ajustes" className="block rounded px-3 py-2 hover:bg-slate-100">⚙ Ajustes</Link>
              {esEditor
                ? <button className="block w-full rounded px-3 py-2 text-left hover:bg-slate-100" onClick={logout}>Cerrar sesión</button>
                : <Link to="/login" className="block rounded px-3 py-2 hover:bg-slate-100">Acceso editor</Link>}
              {modo === 'local' && <div className="px-3 py-1 text-xs text-amber-700">Modo local (navegador)</div>}
            </div>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-screen-2xl p-3 sm:p-6" key={loc.pathname}>
        <Outlet />
      </main>

      {/* Navegación inferior (móvil) */}
      <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-slate-200 bg-white md:hidden">
        {MENU.map((m) => (
          <NavLink key={m.a} to={m.a} end={m.a === '/'}
            className={({ isActive }) => `flex flex-col items-center gap-0.5 py-2 text-[11px] ${isActive ? 'font-semibold text-marca-600' : 'text-slate-500'}`}>
            <span className="text-base leading-none">{m.i}</span>{m.corto}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
