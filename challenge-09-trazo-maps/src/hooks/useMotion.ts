import { useCallback, useEffect, useRef, useState } from 'react';
import { Motion } from '@capacitor/motion';
import { CONFIG } from '../config';

// b. ¿El teléfono se está moviendo? (acelerómetro con filtro de paso bajo)
export default function useMotion() {
  const [moviendo, setMoviendo] = useState(false);
  const [disponible, setDisponible] = useState(false);
  const [ultimoMovimiento, setUltimoMovimiento] = useState<number>(Date.now());
  const base = useRef<{ x: number; y: number; z: number } | null>(null);
  const ultimo = useRef(Date.now());
  const simulado = useRef<boolean | null>(null);

  useEffect(() => {
    let handle: { remove: () => Promise<void> } | null = null;
    let cancelado = false;
    Motion.addListener('accel', (e) => {
      const g = e.accelerationIncludingGravity;
      if (!g || g.x == null || g.y == null || g.z == null || simulado.current !== null) return;
      setDisponible(true);
      const b = base.current;
      if (!b) {
        base.current = { x: g.x, y: g.y, z: g.z };
        return;
      }
      const delta = Math.sqrt((g.x - b.x) ** 2 + (g.y - b.y) ** 2 + (g.z - b.z) ** 2);
      base.current = { x: b.x * 0.9 + g.x * 0.1, y: b.y * 0.9 + g.y * 0.1, z: b.z * 0.9 + g.z * 0.1 };
      if (delta > CONFIG.MOTION_THRESHOLD) ultimo.current = Date.now();
    })
      .then((h) => {
        if (cancelado) h.remove();
        else handle = h;
      })
      .catch(() => undefined);

    // Se evalúa 4 veces por segundo para no renderizar en cada lectura
    const id = window.setInterval(() => {
      if (simulado.current !== null) {
        if (simulado.current) ultimo.current = Date.now();
      }
      const mov = Date.now() - ultimo.current < 1500;
      setMoviendo(mov);
      setUltimoMovimiento(ultimo.current);
    }, 250);

    return () => {
      cancelado = true;
      handle?.remove();
      window.clearInterval(id);
    };
  }, []);

  // iPhone: el permiso se pide desde un toque del usuario
  const pedirPermiso = useCallback(async () => {
    const DME = (window as any).DeviceMotionEvent;
    if (DME && typeof DME.requestPermission === 'function') {
      try {
        await Promise.race([DME.requestPermission(), new Promise((r) => setTimeout(r, 1500))]);
      } catch {
        /* se intenta igual */
      }
    }
  }, []);

  // Modo demo: forzar "moviéndose" / "quieto" (null = usar el sensor real)
  const simular = useCallback((v: boolean | null) => {
    simulado.current = v;
    if (v === false) ultimo.current = Date.now() - 1600;
  }, []);

  return { moviendo, disponible, ultimoMovimiento, pedirPermiso, simular };
}
