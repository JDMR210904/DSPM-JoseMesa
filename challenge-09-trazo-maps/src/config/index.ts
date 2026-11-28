// ── Parámetros de los sensores y alertas (ajústalos aquí) ──
export const CONFIG = {
  MOVING_TO_START_S: 3,     // b. segundos en movimiento para iniciar el rastreo automático
  STILL_TO_STOP_S: 90,      // b. segundos quieto para detenerlo automáticamente
  LONG_STILL_ALERT_S: 120,  // g. alerta "mucho tiempo sin moverte" mientras rastrea
  FAST_KMH: 25,             // g. alerta "te mueves rápido"
  LOW_BATTERY: 0.15,        // f. 15 % → detener el rastreo
  MOTION_THRESHOLD: 1.1,    // m/s² de cambio del acelerómetro que cuenta como movimiento
  MIN_POINT_DIST_M: 4,      // no guardar puntos más cercanos que esto (ruido del GPS)
  MAX_ACCURACY_M: 60,       // ignorar lecturas del GPS con peor precisión
};

export const OPENCAGE_KEY: string = import.meta.env.VITE_OPENCAGE_KEY || '';
export const DEMO_MODE = import.meta.env.VITE_DEMO_MODE === 'true';
export const DEFAULT_CENTER: [number, number] = [3.3536, -76.5225]; // UAO, Cali
