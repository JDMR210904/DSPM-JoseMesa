import { createContext, ReactNode, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Geolocation, Position } from '@capacitor/geolocation';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { CONFIG } from '../config';
import useBattery from '../hooks/useBattery';
import useMotion from '../hooks/useMotion';
import useNetwork from '../hooks/useNetwork';
import useNotify from '../hooks/useNotify';
import { Direccion, direccionDe } from '../services/opencage';
import { guardarRecorrido, Punto, Recorrido } from '../services/tracksStore';
import { distanceM, formatDistance, formatDuration } from '../utils/geo';

export interface Fix {
  lat: number;
  lng: number;
  acc: number;
  kmh: number | null;
  t: number;
}

export type TipoAlerta = 'inicio' | 'fin' | 'quieto' | 'rapido' | 'red' | 'bateria' | 'info';
export interface Alerta {
  id: number;
  t: number;
  tipo: TipoAlerta;
  texto: string;
}

let alertaId = 1;

function useTrackerState() {
  const red = useNetwork();
  const bateria = useBattery();
  const motion = useMotion();
  const { notificar, permiso } = useNotify();

  const [fix, setFix] = useState<Fix | null>(null);
  const [version, setVersion] = useState(0);
  const [localizando, setLocalizando] = useState(false);
  const [errorUbicacion, setErrorUbicacion] = useState<string | null>(null);

  const [direccion, setDireccion] = useState<Direccion | null>(null);
  const [cargandoDireccion, setCargandoDireccion] = useState(false);
  const [errorDireccion, setErrorDireccion] = useState<string | null>(null);

  const [rastreando, setRastreando] = useState(false);
  const [puntos, setPuntos] = useState<Punto[]>([]);
  const [inicio, setInicio] = useState<number | null>(null);
  const [distancia, setDistancia] = useState(0);
  const [velMax, setVelMax] = useState(0);
  const [auto, setAuto] = useState(false);
  const [alertas, setAlertas] = useState<Alerta[]>([]);
  const [ultimoGuardado, setUltimoGuardado] = useState<{ dia: string; recorrido: Recorrido } | null>(null);
  const [ahora, setAhora] = useState(Date.now());

  // Refs para usar el estado más reciente dentro de callbacks del GPS
  const watchId = useRef<string | null>(null);
  const rastreandoRef = useRef(false);
  const puntosRef = useRef<Punto[]>([]);
  const distanciaRef = useRef(0);
  const velMaxRef = useRef(0);
  const inicioRef = useRef<number | null>(null);
  const motivoInicioRef = useRef('');
  const ultimaRapida = useRef(0);
  const alertaQuietoEnviada = useRef(false);
  const movimientoDesde = useRef<number | null>(null);
  const geo = useRef<{ t: number; lat: number; lng: number } | null>(null);
  const redPrevia = useRef(true);
  const abortGeo = useRef<AbortController | null>(null);

  const registrar = useCallback(
    (tipo: TipoAlerta, texto: string, notif?: string) => {
      setAlertas((a) => [{ id: alertaId++, t: Date.now(), tipo, texto }, ...a].slice(0, 40));
      if (notif) notificar(notif, texto);
    },
    [notificar]
  );

  // ── a. Dirección actual (solo si hay conexión) ──
  const buscarDireccion = useCallback(
    async (lat: number, lng: number, forzar = false) => {
      if (!red.connected) {
        setErrorDireccion('Sin conexión: la dirección no está disponible.');
        return;
      }
      const g = geo.current;
      // Ahorra cuota de la API: solo si pasaron 20 s Y te moviste 50 m (o si se fuerza)
      if (!forzar && g && (Date.now() - g.t < 20000 || distanceM(g.lat, g.lng, lat, lng) < 50)) return;
      geo.current = { t: Date.now(), lat, lng };
      abortGeo.current?.abort();
      const ctrl = new AbortController();
      abortGeo.current = ctrl;
      setCargandoDireccion(true);
      setErrorDireccion(null);
      try {
        const d = await direccionDe(lat, lng, ctrl.signal);
        if (!ctrl.signal.aborted) setDireccion(d);
      } catch (e: any) {
        if (!ctrl.signal.aborted) setErrorDireccion(e?.message ?? 'No se pudo obtener la dirección');
      } finally {
        if (!ctrl.signal.aborted) setCargandoDireccion(false);
      }
    },
    [red.connected]
  );

  // ── Procesa cada lectura del GPS ──
  const procesarFix = useCallback(
    (lat: number, lng: number, acc: number, velMs: number | null, t: number) => {
      if (acc > CONFIG.MAX_ACCURACY_M && rastreandoRef.current) return; // lectura imprecisa
      const pts = puntosRef.current;
      const prev = pts[pts.length - 1];
      let kmh = velMs != null && velMs >= 0 ? velMs * 3.6 : null;
      if (kmh == null && prev && t > prev.t) kmh = (distanceM(prev.lat, prev.lng, lat, lng) / ((t - prev.t) / 1000)) * 3.6;

      setFix({ lat, lng, acc, kmh, t });
      buscarDireccion(lat, lng);
      if (!rastreandoRef.current) return;

      const d = prev ? distanceM(prev.lat, prev.lng, lat, lng) : Infinity;
      if (prev && d < CONFIG.MIN_POINT_DIST_M) return;
      const p: Punto = { lat, lng, t, acc: Math.round(acc), kmh: kmh != null ? Math.round(kmh * 10) / 10 : null };
      puntosRef.current = [...pts, p];
      setPuntos(puntosRef.current);
      if (prev) {
        distanciaRef.current += d;
        setDistancia(distanciaRef.current);
      }
      if (kmh != null && kmh > velMaxRef.current) {
        velMaxRef.current = kmh;
        setVelMax(kmh);
      }
      // g. Alerta de movimiento rápido (máx. una por minuto)
      if (kmh != null && kmh >= CONFIG.FAST_KMH && Date.now() - ultimaRapida.current > 60000) {
        ultimaRapida.current = Date.now();
        registrar('rapido', `Te estás moviendo rápido: ${Math.round(kmh)} km/h`, '⚡ Movimiento rápido');
      }
    },
    [buscarDireccion, registrar]
  );
  const procesarRef = useRef(procesarFix);
  procesarRef.current = procesarFix;

  const ubicarme = useCallback(async () => {
    setLocalizando(true);
    setErrorUbicacion(null);
    try {
      try {
        await Geolocation.requestPermissions();
      } catch {
        /* web */
      }
      const pos = await Geolocation.getCurrentPosition({ enableHighAccuracy: true, timeout: 15000, maximumAge: 0 });
      procesarRef.current(pos.coords.latitude, pos.coords.longitude, pos.coords.accuracy, pos.coords.speed, pos.timestamp);
      buscarDireccion(pos.coords.latitude, pos.coords.longitude, true);
      setVersion((v) => v + 1);
    } catch (e: any) {
      const denegado = e?.code === 1 || /denied|permission/i.test(String(e?.message));
      setErrorUbicacion(denegado ? 'Permiso de ubicación denegado. Actívalo y vuelve a intentar.' : 'No se pudo obtener la ubicación. Revisa el GPS.');
    } finally {
      setLocalizando(false);
    }
  }, [buscarDireccion]);

  // ── Iniciar rastreo ──
  const iniciar = useCallback(
    async (motivo: string) => {
      if (rastreandoRef.current) return;
      if (bateria.nivel != null && bateria.nivel <= CONFIG.LOW_BATTERY && !bateria.cargando) {
        registrar('bateria', `Batería baja (${Math.round(bateria.nivel * 100)} %): no se inicia el rastreo.`, '🔋 Batería baja');
        return;
      }
      await motion.pedirPermiso();
      permiso();
      rastreandoRef.current = true;
      puntosRef.current = [];
      distanciaRef.current = 0;
      velMaxRef.current = 0;
      inicioRef.current = Date.now();
      motivoInicioRef.current = motivo;
      alertaQuietoEnviada.current = false;
      setPuntos([]);
      setDistancia(0);
      setVelMax(0);
      setInicio(inicioRef.current);
      setRastreando(true);
      // e. Vibrar al iniciar
      try {
        await Haptics.vibrate({ duration: 400 });
      } catch {
        navigator.vibrate?.(400);
      }
      registrar('inicio', `Rastreo iniciado · ${motivo}`, '▶️ Rastreo iniciado');
      try {
        watchId.current = await Geolocation.watchPosition({ enableHighAccuracy: true, maximumAge: 0, timeout: 20000 }, (pos: Position | null, err) => {
          if (err || !pos) return;
          procesarRef.current(pos.coords.latitude, pos.coords.longitude, pos.coords.accuracy, pos.coords.speed, pos.timestamp);
        });
      } catch (e: any) {
        registrar('info', 'No se pudo acceder al GPS: ' + (e?.message ?? ''));
      }
    },
    [bateria, motion, permiso, registrar]
  );

  // ── Detener rastreo y guardar el recorrido en el archivo JSON del día ──
  const detener = useCallback(
    async (motivo: string) => {
      if (!rastreandoRef.current) return;
      rastreandoRef.current = false;
      setRastreando(false);
      if (watchId.current) {
        await Geolocation.clearWatch({ id: watchId.current }).catch(() => undefined);
        watchId.current = null;
      }
      Haptics.impact({ style: ImpactStyle.Light }).catch(() => undefined);
      const pts = puntosRef.current;
      const ini = inicioRef.current ?? Date.now();
      if (pts.length < 2) {
        registrar('fin', `Rastreo detenido · ${motivo} (sin puntos suficientes para guardar)`);
        return;
      }
      const rec: Recorrido = {
        id: `r${ini}`,
        inicio: ini,
        fin: Date.now(),
        distanciaM: Math.round(distanciaRef.current),
        velMaxKmh: Math.round(velMaxRef.current * 10) / 10,
        motivoInicio: motivoInicioRef.current,
        motivoFin: motivo,
        puntos: pts,
      };
      try {
        const dia = await guardarRecorrido(rec);
        setUltimoGuardado({ dia, recorrido: rec });
        registrar('fin', `Recorrido guardado · ${formatDistance(rec.distanciaM)} en ${formatDuration(rec.fin - rec.inicio)} · ${motivo}`, '💾 Recorrido guardado');
      } catch (e: any) {
        registrar('info', 'No se pudo guardar el recorrido: ' + (e?.message ?? ''));
      }
    },
    [registrar]
  );

  // Reloj de 1 s para las reglas basadas en tiempo
  useEffect(() => {
    const id = window.setInterval(() => setAhora(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  // ── b. Inicio / parada automáticos según el movimiento ──
  useEffect(() => {
    if (motion.moviendo) {
      if (movimientoDesde.current == null) movimientoDesde.current = Date.now();
      alertaQuietoEnviada.current = false;
    } else {
      movimientoDesde.current = null;
    }
  }, [motion.moviendo]);

  useEffect(() => {
    const quieto = ahora - motion.ultimoMovimiento;
    if (auto && !rastreando && movimientoDesde.current != null && ahora - movimientoDesde.current >= CONFIG.MOVING_TO_START_S * 1000) {
      iniciar('Automático: movimiento detectado');
    }
    if (auto && rastreando && !motion.moviendo && quieto >= CONFIG.STILL_TO_STOP_S * 1000) {
      detener(`Automático: ${CONFIG.STILL_TO_STOP_S} s sin movimiento`);
    }
    // g. Mucho tiempo sin moverse mientras rastrea
    if (rastreando && !motion.moviendo && quieto >= CONFIG.LONG_STILL_ALERT_S * 1000 && !alertaQuietoEnviada.current) {
      alertaQuietoEnviada.current = true;
      registrar('quieto', `Llevas ${Math.round(quieto / 60000)} min sin moverte`, '⏸️ Mucho tiempo quieto');
    }
  }, [ahora]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── g. Sin conexión / conexión recuperada ──
  useEffect(() => {
    if (redPrevia.current && !red.connected) {
      registrar('red', 'Sin conexión a internet: mapa y dirección limitados', '📡 Sin conexión');
      setErrorDireccion('Sin conexión: la dirección no está disponible.');
    } else if (!redPrevia.current && red.connected) {
      registrar('red', `Conexión recuperada (${red.connectionType === 'wifi' ? 'Wi-Fi' : red.connectionType === 'cellular' ? 'datos móviles' : 'en línea'})`);
      if (fix) buscarDireccion(fix.lat, fix.lng, true);
    }
    redPrevia.current = red.connected;
  }, [red.connected]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── f. Detener con batería baja ──
  useEffect(() => {
    if (rastreando && bateria.nivel != null && bateria.nivel <= CONFIG.LOW_BATTERY && !bateria.cargando) {
      registrar('bateria', `Batería al ${Math.round(bateria.nivel * 100)} %: rastreo detenido para ahorrar energía`, '🔋 Batería baja');
      detener('Batería baja');
    }
  }, [bateria.nivel, bateria.cargando, rastreando]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => () => {
    if (watchId.current) Geolocation.clearWatch({ id: watchId.current });
  }, []);

  // Modo demo: avanzar la posición simulada (norte) a cierta velocidad
  const simularPaso = useCallback(
    (metros: number, kmh: number) => {
      const base = fix ?? { lat: 3.3536, lng: -76.5225 };
      const lat = base.lat + metros / 111320;
      procesarRef.current(lat, base.lng, 6, kmh / 3.6, Date.now());
      setVersion((v) => v + 1);
    },
    [fix]
  );

  return {
    red, bateria, motion, fix, version, localizando, errorUbicacion, ubicarme,
    direccion, cargandoDireccion, errorDireccion, buscarDireccion,
    rastreando, puntos, inicio, distancia, velMax, auto, setAuto, iniciar, detener,
    alertas, ultimoGuardado, ahora, simularPaso,
  };
}

type TrackerCtx = ReturnType<typeof useTrackerState>;
const TrackerContext = createContext<TrackerCtx | null>(null);

export function TrackerProvider({ children }: { children: ReactNode }) {
  const value = useTrackerState();
  return <TrackerContext.Provider value={value}>{children}</TrackerContext.Provider>;
}

export function useTracker() {
  const ctx = useContext(TrackerContext);
  if (!ctx) throw new Error('useTracker debe usarse dentro de <TrackerProvider>');
  return ctx;
}
