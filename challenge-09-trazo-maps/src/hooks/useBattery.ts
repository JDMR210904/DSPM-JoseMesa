import { useEffect, useState } from 'react';
import { Device } from '@capacitor/device';

export interface Bateria {
  nivel: number | null; // 0..1
  cargando: boolean;
}

// f. Nivel de batería: se consulta cada 30 s (y en la web también por eventos)
export default function useBattery() {
  const [bat, setBat] = useState<Bateria>({ nivel: null, cargando: false });

  useEffect(() => {
    let vivo = true;
    const leer = async () => {
      try {
        const b = await Device.getBatteryInfo();
        if (vivo && typeof b.batteryLevel === 'number') setBat({ nivel: b.batteryLevel, cargando: !!b.isCharging });
      } catch {
        /* sin información de batería */
      }
    };
    leer();
    const id = window.setInterval(leer, 30000);

    // En Chrome: eventos del Battery API para enterarse al instante
    let limpiar: (() => void) | undefined;
    const nav = navigator as any;
    if (typeof nav.getBattery === 'function') {
      nav.getBattery().then((b: any) => {
        const upd = () => vivo && setBat({ nivel: b.level, cargando: b.charging });
        b.addEventListener('levelchange', upd);
        b.addEventListener('chargingchange', upd);
        limpiar = () => {
          b.removeEventListener('levelchange', upd);
          b.removeEventListener('chargingchange', upd);
        };
      }).catch(() => undefined);
    }
    return () => {
      vivo = false;
      window.clearInterval(id);
      limpiar?.();
    };
  }, []);

  return bat;
}
