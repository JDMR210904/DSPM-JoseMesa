import { useEffect, useState } from 'react';
import { ConnectionStatus, Network } from '@capacitor/network';

// a. Estado de la red: wifi, datos móviles o sin conexión
export default function useNetwork() {
  const [status, setStatus] = useState<ConnectionStatus>({ connected: true, connectionType: 'unknown' });

  useEffect(() => {
    let quitar: (() => void) | undefined;
    let cancelado = false;
    Network.getStatus().then((s) => !cancelado && setStatus(s)).catch(() => undefined);
    Network.addListener('networkStatusChange', (s) => setStatus(s)).then((h) => {
      if (cancelado) h.remove();
      else quitar = () => h.remove();
    });
    return () => {
      cancelado = true;
      quitar?.();
    };
  }, []);

  return status;
}
