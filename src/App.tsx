import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './auth/AuthContext';
import { Layout } from './components/Layout';
import { ErrorBoundary } from './components/ErrorBoundary';

const ResumenPage = lazy(() => import('./modules/resumen/ResumenPage'));
const CronogramaPage = lazy(() => import('./modules/cronograma/CronogramaPage'));
const EntregablesPage = lazy(() => import('./modules/entregables/EntregablesPage'));
const PerforacionesPage = lazy(() => import('./modules/perforaciones/PerforacionesPage'));
const CostosPage = lazy(() => import('./modules/costos/CostosPage'));
const RiesgosPage = lazy(() => import('./modules/riesgos/RiesgosPage'));
const AjustesPage = lazy(() => import('./modules/ajustes/AjustesPage'));
const LoginPage = lazy(() => import('./modules/login/LoginPage'));

export default function App() {
  return (
    <ErrorBoundary>
    <AuthProvider>
      <BrowserRouter>
        <Suspense fallback={<p className="p-6 text-sm text-gris">Cargando…</p>}>
          <Routes>
            <Route element={<Layout />}>
              <Route index element={<ResumenPage />} />
              <Route path="cronograma" element={<CronogramaPage />} />
              <Route path="entregables" element={<EntregablesPage />} />
              <Route path="perforaciones" element={<PerforacionesPage />} />
              <Route path="costos" element={<CostosPage />} />
              <Route path="riesgos" element={<RiesgosPage />} />
              <Route path="ajustes" element={<AjustesPage />} />
              <Route path="login" element={<LoginPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
          </Routes>
        </Suspense>
      </BrowserRouter>
    </AuthProvider>
    </ErrorBoundary>
  );
}
