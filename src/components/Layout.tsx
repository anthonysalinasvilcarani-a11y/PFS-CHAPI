import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { IcoAjustes, IcoCostos, IcoCronograma, IcoEntregables, IcoPerforacion, IcoResumen, IcoRiesgos, IcoUsuario } from './iconos';

const MENU = [
  { a: '/', t: 'Resumen', corto: 'Resumen', I: IcoResumen },
  { a: '/cronograma', t: 'Cronograma', corto: 'Cronograma', I: IcoCronograma },
  { a: '/entregables', t: 'Entregables', corto: 'Entregables', I: IcoEntregables },
  { a: '/perforaciones', t: 'Perforaciones', corto: 'Perforación', I: IcoPerforacion },
  { a: '/costos', t: 'Costos', corto: 'Costos', I: IcoCostos },
  { a: '/riesgos', t: 'Riesgos y RFIs', corto: 'Riesgos', I: IcoRiesgos },
];

function MenuUsuario() {
  const { esEditor, usuario, logout, modo } = useAuth();
  const [abierto, setAbierto] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const h = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && setAbierto(false);
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, []);
  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setAbierto((v) => !v)} aria-expanded={abierto}
        className={`flex items-center gap-2 rounded-md border px-3 py-1.5 text-sm transition-colors ${esEditor ? 'border-cobre-500 bg-cobre-500 text-white hover:bg-cobre-600' : 'border-cobre-500 text-cobre-600 hover:bg-cobre-50'}`}>
        <IcoUsuario />
        <span className="hidden sm:inline">{esEditor ? 'Editor' : 'Consulta'}</span>
        <span className="text-[10px]">▾</span>
      </button>
      {abierto && (
        <div className="absolute right-0 z-40 mt-2 w-64 overflow-hidden rounded-lg border border-linea bg-white text-sm shadow-xl" onClick={() => setAbierto(false)}>
          <div className="border-b border-linea bg-arena-2 px-4 py-3">
            <div className="sobretitulo !text-gris">{esEditor ? 'Sesión de editor' : 'Modo consulta'}</div>
            <div className="mt-0.5 truncate text-navy-800">{esEditor ? usuario : 'Solo lectura'}</div>
            {modo === 'local' && <div className="mt-1 text-xs text-amber-700">● Modo local (datos en este navegador)</div>}
          </div>
          <Link to="/ajustes" className="flex items-center gap-2 px-4 py-2.5 text-tinta hover:bg-arena"><IcoAjustes /> Ajustes</Link>
          {esEditor
            ? <button className="flex w-full items-center gap-2 px-4 py-2.5 text-left text-tinta hover:bg-arena" onClick={logout}>↩ Cerrar sesión</button>
            : <Link to="/login" className="flex items-center gap-2 px-4 py-2.5 font-medium text-cobre-600 hover:bg-arena">→ Acceso editor</Link>}
        </div>
      )}
    </div>
  );
}

export function Layout() {
  const loc = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [loc.pathname]);

  return (
    <div className="min-h-screen pb-20 lg:pb-10">
      <header className="sticky top-0 z-30 border-b border-linea bg-[#f8f8f8]/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-screen-2xl items-center gap-6 px-4 sm:px-6">
          <Link to="/" className="flex shrink-0 items-center gap-3" aria-label="Inicio">
            <img src="/marca/quilla-logo.png" alt="Quilla Resources" className="hidden h-7 w-auto sm:block" />
            <img src="/marca/quilla-iso.png" alt="Quilla Resources" className="h-9 w-9 sm:hidden" />
            <span className="border-l border-linea pl-3 leading-tight">
              <span className="block text-sm font-semibold text-navy-800"><span className="hidden sm:inline lg:hidden xl:inline">Project Management Chapi</span><span className="sm:hidden lg:inline xl:hidden">PM Chapi</span></span>
              <span className="block font-mono text-[10px] uppercase tracking-wider text-gris">30 KTPA</span>
            </span>
          </Link>
          <nav className="hidden min-w-0 flex-1 items-center justify-center gap-0.5 lg:flex xl:gap-1">
            {MENU.map((m) => (
              <NavLink key={m.a} to={m.a} end={m.a === '/'}
                className={({ isActive }) => `relative whitespace-nowrap px-2 py-5 text-sm xl:px-4 transition-colors ${isActive ? 'font-medium text-cobre-600 after:absolute after:inset-x-2 xl:after:inset-x-3 after:bottom-0 after:h-0.5 after:bg-cobre-500' : 'text-tinta hover:text-cobre-600'}`}>
                {m.t}
              </NavLink>
            ))}
          </nav>
          <div className="ml-auto lg:ml-0"><MenuUsuario /></div>
        </div>
      </header>

      <main className="mx-auto max-w-screen-2xl px-3 py-4 sm:px-6 sm:py-6">
        <Outlet />
      </main>

      {/* Navegación inferior (celular y tablet) */}
      <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-6 border-t border-linea bg-white pb-[env(safe-area-inset-bottom)] lg:hidden">
        {MENU.map((m) => (
          <NavLink key={m.a} to={m.a} end={m.a === '/'}
            className={({ isActive }) => `relative flex min-w-0 flex-col items-center gap-1 pb-2 pt-2.5 text-[10px] tracking-tight ${isActive ? 'font-semibold text-cobre-600 before:absolute before:inset-x-3 before:top-0 before:h-0.5 before:bg-cobre-500' : 'text-gris'}`}>
            <m.I />{m.corto}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
