import { useCallback } from 'react';
import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';

let nextId = Math.floor(Date.now() % 100000);
const nativo = Capacitor.isNativePlatform();

// g. Notificaciones locales (nativas en la app, Notification API + service worker en la web)
export default function useNotify() {
  const permiso = useCallback(async () => {
    try {
      if (nativo) {
        const c = await LocalNotifications.checkPermissions();
        if (c.display === 'granted') return true;
        return (await LocalNotifications.requestPermissions()).display === 'granted';
      }
      if (!('Notification' in window)) return false;
      if (Notification.permission === 'granted') return true;
      if (Notification.permission === 'denied') return false;
      return (await Notification.requestPermission()) === 'granted';
    } catch {
      return false;
    }
  }, []);

  const notificar = useCallback(
    async (titulo: string, cuerpo: string) => {
      try {
        if (!(await permiso())) return;
        if (nativo) {
          await LocalNotifications.schedule({ notifications: [{ id: nextId++, title: titulo, body: cuerpo }] });
          return;
        }
        const reg = await navigator.serviceWorker?.getRegistration();
        if (reg) await reg.showNotification(titulo, { body: cuerpo, icon: '/icon.svg', tag: String(nextId++) });
        else new Notification(titulo, { body: cuerpo });
      } catch (e) {
        console.warn('No se pudo notificar', e);
      }
    },
    [permiso]
  );

  return { permiso, notificar };
}
