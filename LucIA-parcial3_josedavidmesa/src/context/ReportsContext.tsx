import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Categoria, Estado, Severidad } from '../config/catalog';
import { supabase } from '../lib/supabase';
import { useAuth } from './AuthContext';

// Fila de la tabla "reportes"
export interface Reporte {
  id: number;
  created_at: string;
  user_id: string;
  categoria: Categoria;
  descripcion: string;
  latitud: number;
  longitud: number;
  accel_x: number;
  accel_y: number;
  accel_z: number;
  temperatura_c: number;
  humedad_pct: number;
  elevacion_m: number | null;
  tipo: string;
  severidad: Severidad;
  horas_estimadas: number;
  fecha_limite: string;
  estado: Estado;
  resuelto_at: string | null;
  autor_nombre: string | null;
}

export type NuevoReporte = Omit<Reporte, 'id' | 'created_at' | 'user_id' | 'estado' | 'resuelto_at'>;

// Supabase devuelve un objeto con .single(); por seguridad se acepta también un arreglo
const unaFila = (data: unknown) => (Array.isArray(data) ? data[0] : data) as Reporte;
const esValido = (r: Partial<Reporte> | null | undefined): r is Reporte =>
  !!r && typeof r.id === 'number' && Number.isFinite(Number(r.latitud)) && Number.isFinite(Number(r.longitud));

function useReportsState() {
  const { user } = useAuth();
  const [reportes, setReportes] = useState<Reporte[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [seleccionado, setSeleccionado] = useState<number | null>(null);

  const upsertLocal = (r: Reporte) => {
    if (!esValido(r)) return;
    setReportes((prev) => {
      const i = prev.findIndex((x) => x.id === r.id);
      if (i === -1) return [r, ...prev];
      const copy = [...prev];
      copy[i] = r;
      return copy;
    });
  };

  // Cargar los reportes guardados desde Supabase
  const cargar = useCallback(async () => {
    setLoading(true);
    setError(null);
    const { data, error } = await supabase.from('reportes').select('*').order('created_at', { ascending: false });
    if (error) setError('No se pudieron cargar los reportes: ' + error.message);
    else setReportes((data as Reporte[]).filter(esValido));
    setLoading(false);
  }, []);

  useEffect(() => {
    if (!user) {
      setReportes([]);
      return;
    }
    cargar();
    // Tiempo real: si otra persona crea o actualiza un reporte, el mapa se actualiza solo
    const channel = supabase
      .channel('reportes-campus')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'reportes' }, (payload) => {
        if (payload.eventType === 'DELETE') {
          const id = (payload.old as { id?: number }).id;
          setReportes((prev) => prev.filter((r) => r.id !== id));
        } else {
          upsertLocal(payload.new as Reporte);
        }
      })
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [user, cargar]);

  // Guardar un reporte nuevo (user_id lo pone la base de datos con auth.uid())
  const crear = useCallback(async (nuevo: NuevoReporte) => {
    const { data, error } = await supabase.from('reportes').insert(nuevo).select().single();
    if (error) throw new Error(error.message);
    const fila = unaFila(data);
    if (!esValido(fila)) throw new Error('Supabase no devolvió el reporte guardado');
    upsertLocal(fila);
    return fila;
  }, []);

  // Solo personal de mantenimiento (lo valida la política RLS)
  const cambiarEstado = useCallback(async (id: number, estado: Estado) => {
    const { data, error } = await supabase
      .from('reportes')
      .update({ estado, resuelto_at: estado === 'resuelto' ? new Date().toISOString() : null })
      .eq('id', id)
      .select()
      .single();
    if (error) throw new Error(error.message);
    const fila = unaFila(data);
    upsertLocal(fila);
    return fila;
  }, []);

  const eliminar = useCallback(async (id: number) => {
    const { error } = await supabase.from('reportes').delete().eq('id', id);
    if (error) throw new Error(error.message);
    setReportes((prev) => prev.filter((r) => r.id !== id));
  }, []);

  const abiertosPorCategoria = useMemo(() => {
    const m: Record<string, number> = {};
    for (const r of reportes) if (r.estado !== 'resuelto') m[r.categoria] = (m[r.categoria] ?? 0) + 1;
    return m;
  }, [reportes]);

  return { reportes, loading, error, cargar, crear, cambiarEstado, eliminar, seleccionado, setSeleccionado, abiertosPorCategoria };
}

type ReportsCtx = ReturnType<typeof useReportsState>;
const ReportsContext = createContext<ReportsCtx | null>(null);

export function ReportsProvider({ children }: { children: ReactNode }) {
  const value = useReportsState();
  return <ReportsContext.Provider value={value}>{children}</ReportsContext.Provider>;
}

export function useReports() {
  const ctx = useContext(ReportsContext);
  if (!ctx) throw new Error('useReports debe usarse dentro de <ReportsProvider>');
  return ctx;
}
