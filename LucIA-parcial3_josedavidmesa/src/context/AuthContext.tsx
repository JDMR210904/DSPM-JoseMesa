import { createContext, ReactNode, useCallback, useContext, useEffect, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';

export type Rol = 'estudiante' | 'trabajador';

export interface Perfil {
  nombre: string;
  rol: Rol;
}

const friendly = (msg: string) => {
  if (/Invalid login credentials/i.test(msg)) return 'Correo o contraseña incorrectos.';
  if (/Email not confirmed/i.test(msg)) return 'Debes confirmar tu correo antes de ingresar (revisa tu bandeja).';
  if (/already registered/i.test(msg)) return 'Ya existe una cuenta con ese correo.';
  if (/Password should be at least/i.test(msg)) return 'La contraseña debe tener al menos 6 caracteres.';
  if (/Failed to fetch|NetworkError/i.test(msg)) return 'Sin conexión con Supabase. Revisa tu internet o el archivo .env.';
  if (/Invalid API key/i.test(msg)) return 'Clave de Supabase inválida: revisa el archivo .env y reinicia "npm run dev".';
  return msg;
};

function useAuthState() {
  const [user, setUser] = useState<User | null>(null);
  const [perfil, setPerfil] = useState<Perfil | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  // Perfil (nombre y rol) desde la tabla "perfiles"
  const cargarPerfil = useCallback(async (u: User | null) => {
    if (!u) {
      setPerfil(null);
      return;
    }
    const fallback: Perfil = { nombre: (u.user_metadata?.nombre as string) || (u.email ?? '').split('@')[0], rol: 'estudiante' };
    const { data } = await supabase.from('perfiles').select('nombre, rol').eq('id', u.id).maybeSingle();
    setPerfil(data ? { nombre: data.nombre, rol: data.rol as Rol } : fallback);
  }, []);

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data }) => {
      const u = data.session?.user ?? null;
      setUser(u);
      await cargarPerfil(u);
      setLoading(false);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => {
      const u = session?.user ?? null;
      setUser(u);
      cargarPerfil(u);
    });
    return () => sub.subscription.unsubscribe();
  }, [cargarPerfil]);

  const login = async (email: string, password: string) => {
    setError(null);
    setInfo(null);
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (error) setError(friendly(error.message));
    return !error;
  };

  const register = async (nombre: string, email: string, password: string, codigoPersonal?: string) => {
    setError(null);
    setInfo(null);
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: { data: { nombre: nombre.trim(), codigo_personal: codigoPersonal?.trim() || null } },
    });
    if (error) {
      setError(friendly(error.message));
      return false;
    }
    if (!data.session) {
      setInfo('Cuenta creada. Revisa tu correo para confirmarla y luego inicia sesión.');
      return false;
    }
    return true;
  };

  const logout = async () => {
    await supabase.auth.signOut();
  };

  return { user, perfil, loading, error, info, setError, setInfo, login, register, logout, recargarPerfil: () => cargarPerfil(user) };
}

type AuthCtx = ReturnType<typeof useAuthState>;
const AuthContext = createContext<AuthCtx | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const value = useAuthState();
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth debe usarse dentro de <AuthProvider>');
  return ctx;
}
