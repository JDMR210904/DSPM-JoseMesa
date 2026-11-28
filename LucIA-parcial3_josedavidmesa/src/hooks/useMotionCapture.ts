import { useCallback, useEffect, useRef, useState } from 'react';
import { Motion } from '@capacitor/motion';
import { DEMO_MODE } from '../lib/supabase';

export interface Muestra { x: number; y: number; z: number }

const DURACION_MS = 3000;
const valida = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

// iPhone (y algunos Chrome recientes) piden permiso de movimiento dentro del toque del usuario.
// Si el navegador no responde en 1,5 s se continúa igual: solo un "denied" explícito bloquea.
async function pedirPermisoMovimiento(): Promise<boolean> {
  const DME = (window as any).DeviceMotionEvent;
  if (!DME || typeof DME.requestPermission !== 'function') return true;
  try {
    const res = await Promise.race([
      DME.requestPermission() as Promise<string>,
      new Promise<string>((resolve) => window.setTimeout(() => resolve('timeout'), 1500)),
    ]);
    return res !== 'denied';
  } catch {
    return true; // p. ej. "no se llamó desde un gesto": se intenta escuchar de todas formas
  }
}

// "Capturar movimiento": escucha el acelerómetro 3 s, muestra x/y/z en vivo,
// guarda la última muestra válida y deja de escuchar al terminar.
export default function useMotionCapture() {
  const [capturando, setCapturando] = useState(false);
  const [enVivo, setEnVivo] = useState<Muestra | null>(null);
  const [resultado, setResultado] = useState<Muestra | null>(null);
  const [restante, setRestante] = useState(DURACION_MS / 1000);
  const [error, setError] = useState<string | null>(null);
  const [lecturas, setLecturas] = useState(0);
  const ultima = useRef<Muestra | null>(null);
  const limpiar = useRef<() => void>(() => undefined);

  useEffect(() => () => limpiar.current(), []);

  const capturar = useCallback(async () => {
    limpiar.current();
    setError(null);
    setResultado(null);
    setEnVivo(null);
    setLecturas(0);
    ultima.current = null;

    if (!(await pedirPermisoMovimiento()) && !DEMO_MODE) {
      setError('Permiso de movimiento denegado. Actívalo y vuelve a intentar.');
      return;
    }

    setCapturando(true);
    let count = 0;
    const registrar = (m: Muestra) => {
      ultima.current = m;
      count += 1;
      setLecturas(count);
      setEnVivo(m);
    };

    let handle: { remove: () => Promise<void> } | null = null;
    let demoTimer: number | undefined;
    let sensorReal = false;
    try {
      handle = await Motion.addListener('accel', (e) => {
        const g = e.accelerationIncludingGravity;
        if (g && valida(g.x) && valida(g.y) && valida(g.z)) {
          sensorReal = true;
          registrar({ x: g.x, y: g.y, z: g.z });
        }
      });
    } catch {
      /* sin sensor */
    }

    // Modo demo (PC sin acelerómetro): si en 0,5 s no llega nada real, simula lecturas
    if (DEMO_MODE) {
      const start = Date.now();
      demoTimer = window.setInterval(() => {
        if (sensorReal || Date.now() - start < 500) return;
        const t = (Date.now() - start) / 300;
        registrar({ x: Math.sin(t) * 1.8, y: Math.cos(t * 0.7) * 1.2, z: 9.81 + Math.sin(t * 1.3) * 0.6 });
      }, 120);
    }

    const inicio = Date.now();
    const tick = window.setInterval(() => setRestante(Math.max(0, (DURACION_MS - (Date.now() - inicio)) / 1000)), 100);

    const detener = () => {
      window.clearInterval(tick);
      if (demoTimer) window.clearInterval(demoTimer);
      handle?.remove(); // detener la escucha
      handle = null;
    };
    limpiar.current = detener;

    window.setTimeout(() => {
      detener();
      setCapturando(false);
      setRestante(0);
      if (ultima.current) setResultado(ultima.current);
      else setError('No se recibieron lecturas del acelerómetro. Prueba en un teléfono o activa el modo demo.');
    }, DURACION_MS);
  }, []);

  return { capturar, capturando, enVivo, resultado, restante, error, lecturas };
}
