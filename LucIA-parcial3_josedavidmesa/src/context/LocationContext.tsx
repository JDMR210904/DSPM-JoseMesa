import { createContext, ReactNode, useCallback, useContext, useRef, useState } from 'react';
import { Geolocation } from '@capacitor/geolocation';
import { Clima, fetchClima, fetchElevacion } from '../services/openMeteo';

export interface Coords {
  lat: number;
  lng: number;
  accuracy: number;
  at: number;
}

export type ErrorUbicacion = { tipo: 'permiso' | 'gps'; mensaje: string } | null;

// "Ubicarme": GPS del dispositivo + clima + elevación de ese punto (Open-Meteo)
function useLocationState() {
  const [coords, setCoords] = useState<Coords | null>(null);
  const [locating, setLocating] = useState(false);
  const [errorUbicacion, setErrorUbicacion] = useState<ErrorUbicacion>(null);

  const [clima, setClima] = useState<Clima | null>(null);
  const [elevacion, setElevacion] = useState<number | null>(null);
  const [cargandoClima, setCargandoClima] = useState(false);
  const [errorClima, setErrorClima] = useState<string | null>(null);

  const [version, setVersion] = useState(0); // cambia en cada "Ubicarme" para recentrar el mapa
  const abortRef = useRef<AbortController | null>(null);

  const cargarClima = useCallback(async (c: { lat: number; lng: number }) => {
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setCargandoClima(true);
    setErrorClima(null);
    setClima(null);
    setElevacion(null);
    try {
      const [cl, el] = await Promise.allSettled([fetchClima(c.lat, c.lng, ctrl.signal), fetchElevacion(c.lat, c.lng, ctrl.signal)]);
      if (ctrl.signal.aborted) return;
      if (cl.status === 'fulfilled') setClima(cl.value);
      else setErrorClima('No se pudo consultar el clima de este punto.');
      if (el.status === 'fulfilled') setElevacion(el.value);
    } finally {
      if (!ctrl.signal.aborted) setCargandoClima(false);
    }
  }, []);

  const ubicarme = useCallback(async () => {
    setLocating(true);
    setErrorUbicacion(null);
    try {
      try {
        const perm = await Geolocation.requestPermissions();
        if (perm.location === 'denied') throw Object.assign(new Error('denied'), { code: 1 });
      } catch (e: any) {
        if (e?.code === 1) throw e; // permiso negado en Android/iOS
        /* en la web requestPermissions no existe: el navegador pregunta solo */
      }
      const pos = await Geolocation.getCurrentPosition({ enableHighAccuracy: true, timeout: 15000, maximumAge: 0 });
      const c: Coords = { lat: pos.coords.latitude, lng: pos.coords.longitude, accuracy: pos.coords.accuracy, at: Date.now() };
      setCoords(c);
      setVersion((v) => v + 1);
      cargarClima(c); // cada vez que se ubica, se vuelve a consultar el clima
      return c;
    } catch (e: any) {
      const msg = String(e?.message ?? '');
      const denegado = e?.code === 1 || /denied|permission|permiso/i.test(msg);
      setErrorUbicacion(
        denegado
          ? { tipo: 'permiso', mensaje: 'Permiso de ubicación denegado. Actívalo en la configuración del navegador o del teléfono y vuelve a intentar.' }
          : { tipo: 'gps', mensaje: 'No se pudo obtener tu ubicación. Verifica que el GPS esté encendido e inténtalo de nuevo.' }
      );
      return null;
    } finally {
      setLocating(false);
    }
  }, [cargarClima]);

  const reintentarClima = useCallback(() => {
    if (coords) cargarClima(coords);
  }, [coords, cargarClima]);

  return {
    coords, locating, errorUbicacion, ubicarme, version,
    clima, elevacion, cargandoClima, errorClima, reintentarClima,
  };
}

type LocationCtx = ReturnType<typeof useLocationState>;
const LocationContext = createContext<LocationCtx | null>(null);

export function LocationProvider({ children }: { children: ReactNode }) {
  const value = useLocationState();
  return <LocationContext.Provider value={value}>{children}</LocationContext.Provider>;
}

export function useLocation() {
  const ctx = useContext(LocationContext);
  if (!ctx) throw new Error('useLocation debe usarse dentro de <LocationProvider>');
  return ctx;
}
