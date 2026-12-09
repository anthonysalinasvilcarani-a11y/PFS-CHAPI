import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../../auth/AuthContext';
import { Aviso } from '../../components/ui';

export default function LoginPage() {
  const { modo, esEditor, login } = useAuth();
  const nav = useNavigate();
  const [correo, setCorreo] = useState('');
  const [clave, setClave] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);
  if (esEditor) return <Navigate to="/" replace />;

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    setOcupado(true);
    setError(null);
    try {
      await login(correo, clave);
      nav('/');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setOcupado(false);
    }
  };

  return (
    <div className="mx-auto mt-8 max-w-sm">
      <form onSubmit={enviar} className="tarjeta space-y-4 p-6">
        <div>
          <h1 className="text-lg font-semibold text-slate-900">Acceso del editor</h1>
          <p className="text-sm text-slate-500">Solo el editor puede modificar datos. Los demás usuarios pueden consultar sin iniciar sesión.</p>
        </div>
        {modo === 'supabase' ? (
          <>
            <div><label className="etiqueta" htmlFor="correo">Correo</label>
              <input id="correo" type="email" autoComplete="username" className="input" value={correo} onChange={(e) => setCorreo(e.target.value)} required /></div>
            <div><label className="etiqueta" htmlFor="clave">Contraseña</label>
              <input id="clave" type="password" autoComplete="current-password" className="input" value={clave} onChange={(e) => setClave(e.target.value)} required /></div>
          </>
        ) : (
          <>
            <Aviso tipo="info">Modo local de prueba: ingresa el PIN configurado en <code>VITE_LOCAL_EDITOR_PIN</code> (por defecto 1234).</Aviso>
            <div><label className="etiqueta" htmlFor="clave">PIN</label>
              <input id="clave" type="password" inputMode="numeric" className="input" value={clave} onChange={(e) => setClave(e.target.value)} required /></div>
          </>
        )}
        {error && <Aviso tipo="error">{error}</Aviso>}
        <button className="btn-primario w-full" disabled={ocupado}>{ocupado ? 'Ingresando…' : 'Ingresar'}</button>
      </form>
    </div>
  );
}
