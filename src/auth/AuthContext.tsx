import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { repo, supabase } from '../data';

interface AuthValor {
  modo: 'local' | 'supabase';
  /** true si hay una sesión de editor activa. */
  esEditor: boolean;
  usuario: string | null;
  cargando: boolean;
  /** Supabase: correo + contraseña. Local: solo PIN (en `clave`). */
  login(correo: string, clave: string): Promise<void>;
  logout(): Promise<void>;
}

const Ctx = createContext<AuthValor | null>(null);
const CLAVE_LOCAL = 'chapi-pfs:sesion-editor';
const PIN_LOCAL = (import.meta.env.VITE_LOCAL_EDITOR_PIN as string | undefined) || '1234';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<string | null>(null);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    if (!supabase) {
      setUsuario(sessionStorage.getItem(CLAVE_LOCAL));
      setCargando(false);
      return;
    }
    supabase.auth.getSession().then(({ data }) => {
      setUsuario(data.session?.user.email ?? null);
      setCargando(false);
    });
    const { data } = supabase.auth.onAuthStateChange((_e, sesion) => setUsuario(sesion?.user.email ?? null));
    return () => data.subscription.unsubscribe();
  }, []);

  const valor: AuthValor = {
    modo: repo.modo,
    esEditor: !!usuario,
    usuario,
    cargando,
    async login(correo, clave) {
      if (!supabase) {
        if (clave !== PIN_LOCAL) throw new Error('PIN incorrecto.');
        sessionStorage.setItem(CLAVE_LOCAL, 'Editor (modo local)');
        setUsuario('Editor (modo local)');
        return;
      }
      const { error } = await supabase.auth.signInWithPassword({ email: correo, password: clave });
      if (error) throw new Error('Correo o contraseña incorrectos.');
    },
    async logout() {
      if (!supabase) {
        sessionStorage.removeItem(CLAVE_LOCAL);
        setUsuario(null);
        return;
      }
      await supabase.auth.signOut();
    },
  };
  return <Ctx.Provider value={valor}>{children}</Ctx.Provider>;
}

export function useAuth(): AuthValor {
  const v = useContext(Ctx);
  if (!v) throw new Error('useAuth debe usarse dentro de AuthProvider');
  return v;
}
