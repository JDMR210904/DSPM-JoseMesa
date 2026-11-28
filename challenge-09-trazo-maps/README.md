# Trazo · Challenge de mapas + sensores (Clase 10)

App en **Ionic + React + Capacitor + Leaflet** que completa la app de mapas usando varios sensores del teléfono. Se implementaron **las 8 ideas** del enunciado.

![Mapa](docs/capturas-1.png)
![Historial, lugares y foto](docs/capturas-2.png)

## Qué hace cada punto del challenge

| # | Requisito | Cómo funciona | Dónde está |
|---|---|---|---|
| a | Revisar si hay wifi para obtener la dirección y mostrar el mapa | Chip Wi-Fi / Datos / Sin conexión (`@capacitor/network`). Con conexión se pide la dirección; sin conexión aparece un aviso y el GPS sigue registrando | `hooks/useNetwork.ts`, `context/TrackerContext.tsx` (`buscarDireccion`) |
| b | Detectar si el teléfono se mueve para iniciar/detener el rastreo | Interruptor **Auto**: con el acelerómetro (`@capacitor/motion`) inicia tras **3 s** en movimiento y se detiene tras **90 s** quieto | `hooks/useMotion.ts`, `TrackerContext.tsx` |
| c | Guardar el rastreo en un JSON y una página de historial por día | Cada recorrido se guarda en `trazo/recorridos/AAAA-MM-DD.json` (`@capacitor/filesystem`). La pestaña **Historial** agrupa por día, muestra la ruta en el mapa, el JSON y permite descargarlo | `services/tracksStore.ts`, `pages/HistoryPage.tsx` |
| d | Tomar una foto con la ubicación como marca de agua | Pestaña **Foto**: cámara (`@capacitor/camera`) + canvas que dibuja dirección, coordenadas, precisión y fecha | `utils/watermark.ts`, `pages/CameraPage.tsx` |
| e | Vibrar al iniciar el rastreo | `Haptics.vibrate(400 ms)` al iniciar (manual o automático) | `TrackerContext.tsx` → `iniciar()` |
| f | Detener el rastreo con batería baja | Con **≤ 15 %** y sin cargar (`@capacitor/device` + Battery API) se detiene, guarda y avisa; tampoco deja iniciar | `hooks/useBattery.ts`, `TrackerContext.tsx` |
| g | Notificaciones inteligentes | Notificación local + registro en pantalla: **mucho tiempo quieto** (2 min), **sin conexión**, **movimiento rápido** (≥ 25 km/h), inicio, recorrido guardado y batería baja | `hooks/useNotify.ts`, `components/AlertFeed.tsx` |
| h | Lugares cercanos con la API de OpenCage | Pestaña **Lugares**: categorías (restaurantes, farmacias, bancos…) o búsqueda libre, con `proximity` y `bounds` alrededor de tu posición, ordenados por distancia y en el mapa | `services/opencage.ts`, `pages/PlacesPage.tsx` |

La **dirección actual** también usa OpenCage (geocodificación inversa). Sin API key se usa Nominatim (OpenStreetMap) como respaldo para la dirección; los lugares cercanos sí requieren la key.

Los umbrales (3 s, 90 s, 2 min, 25 km/h, 15 %) se cambian en `src/config/index.ts`.

## Configuración

1. Crea una cuenta gratis en **https://opencagedata.com** → *Dashboard* → copia tu **API key** (2.500 consultas/día gratis).
2. Copia `.env.example` como `.env`:
   ```
   VITE_OPENCAGE_KEY=tu_api_key
   VITE_DEMO_MODE=true
   ```
   `VITE_DEMO_MODE=true` muestra botones para simular movimiento y velocidad en el PC (sin GPS ni acelerómetro reales). En el celular déjalo en `false`.
3. ```bash
   npm install
   npm run dev
   ```

## Probar en el celular (Netlify)

`npm run build` → arrastra **`dist`** a https://app.netlify.com/drop → abre el link en **Chrome del celular** y acepta ubicación, movimiento y notificaciones.

## Checklist

- [ ] **Ubicarme** muestra la dirección (OpenCage) y el chip **Wi-Fi/Datos**.
- [ ] **Iniciar**: el celular vibra, se dibuja la ruta y se ven tiempo, distancia, velocidad y puntos.
- [ ] Modo avión → chip **Sin conexión** + notificación; al volver, "Conexión recuperada".
- [ ] Moverse rápido (en carro/bus) → notificación **Movimiento rápido**.
- [ ] Quedarse quieto 2 min rastreando → notificación **Mucho tiempo quieto**.
- [ ] **Auto** activado → caminar inicia el rastreo; 90 s quieto lo detiene y guarda.
- [ ] **Historial** → el día con sus recorridos, la ruta en el mapa y el JSON.
- [ ] **Lugares** → "Restaurantes" muestra resultados numerados con distancia.
- [ ] **Foto** → la imagen sale con la marca de agua; se guarda y aparece en la galería.
- [ ] Batería ≤ 15 % (sin cargador) → el rastreo se detiene solo.
