import L from 'leaflet';
import { ReactNode, useCallback, useEffect, useRef } from 'react';
import { Circle, MapContainer, Marker, Polyline, TileLayer, useMap } from 'react-leaflet';
import { DEFAULT_CENTER } from '../config';

export const meIcon = (rastreando: boolean) =>
  L.divIcon({ className: '', html: `<div class="me ${rastreando ? 'track' : ''}"></div>`, iconSize: [18, 18], iconAnchor: [9, 9] });
export const dotIcon = (cls: 'start-pin' | 'end-pin') => L.divIcon({ className: '', html: `<div class="${cls}"></div>`, iconSize: [14, 14], iconAnchor: [7, 7] });
export const placeIcon = (n: number) =>
  L.divIcon({ className: '', html: `<div class="place-pin"><span>${n}</span></div>`, iconSize: [26, 26], iconAnchor: [13, 26] });

// Mueve la cámara y recalcula el tamaño cuando la página se muestra (Ionic monta las páginas ocultas)
function Camara({ target, zoom, resizeKey, fit }: { target: [number, number] | null; zoom?: number; resizeKey: number; fit?: [number, number][] }) {
  const map = useMap();
  const pendiente = useRef<(() => void) | null>(null);
  const ejecutar = useCallback(
    (fn: () => void) => {
      const s = map.getSize();
      if (s.x === 0 || s.y === 0) pendiente.current = fn;
      else {
        try {
          fn();
        } catch {
          /* tamaño inválido */
        }
      }
    },
    [map]
  );
  useEffect(() => {
    if (target && Number.isFinite(target[0])) ejecutar(() => map.setView(target, zoom ?? Math.max(map.getZoom(), 17), { animate: true }));
  }, [target?.[0], target?.[1]]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (fit && fit.length > 1) ejecutar(() => map.fitBounds(L.latLngBounds(fit), { padding: [30, 30] }));
  }, [fit?.length]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const t = window.setTimeout(() => {
      map.invalidateSize();
      const p = pendiente.current;
      pendiente.current = null;
      if (p) p();
    }, 160);
    return () => window.clearTimeout(t);
  }, [resizeKey, map]);
  useEffect(() => {
    const ro = new ResizeObserver(() => {
      map.invalidateSize();
      const s = map.getSize();
      if (pendiente.current && s.x > 0 && s.y > 0) {
        const p = pendiente.current;
        pendiente.current = null;
        p();
      }
    });
    ro.observe(map.getContainer());
    return () => ro.disconnect();
  }, [map]);
  return null;
}

interface Props {
  centro: [number, number] | null;
  yo?: { lat: number; lng: number; acc: number } | null;
  rastreando?: boolean;
  ruta?: [number, number][];
  marcadoresInicioFin?: boolean;
  ajustar?: boolean;
  resizeKey: number;
  inline?: boolean;
  zoom?: number;
  zoomControl?: boolean;
  children?: ReactNode;
}

const TrackMap: React.FC<Props> = ({ centro, yo, rastreando, ruta, marcadoresInicioFin, ajustar, resizeKey, inline, zoom, zoomControl = true, children }) => (
  <div className={`map-wrap dark-tiles ${inline ? 'inline' : ''}`}>
    <MapContainer center={centro ?? DEFAULT_CENTER} zoom={zoom ?? 16} zoomControl={false}>
      <TileLayer url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" maxZoom={19} attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' />
      {zoomControl && <ZoomControl />}
      {ruta && ruta.length > 1 && (
        <>
          <Polyline positions={ruta} pathOptions={{ color: '#0B1220', weight: 9, opacity: 0.8 }} />
          <Polyline positions={ruta} pathOptions={{ color: rastreando ? '#FBBF24' : '#2DD4BF', weight: 5 }} />
        </>
      )}
      {marcadoresInicioFin && ruta && ruta.length > 0 && (
        <>
          <Marker position={ruta[0]} icon={dotIcon('start-pin')} />
          <Marker position={ruta[ruta.length - 1]} icon={dotIcon('end-pin')} />
        </>
      )}
      {yo && (
        <>
          <Circle center={[yo.lat, yo.lng]} radius={Math.min(yo.acc, 200)} pathOptions={{ color: '#2DD4BF', weight: 1, fillOpacity: 0.1 }} />
          <Marker position={[yo.lat, yo.lng]} icon={meIcon(!!rastreando)} zIndexOffset={1000} />
        </>
      )}
      {children}
      <Camara target={centro} zoom={zoom} resizeKey={resizeKey} fit={ajustar ? ruta : undefined} />
    </MapContainer>
  </div>
);

function ZoomControl() {
  const map = useMap();
  useEffect(() => {
    const z = L.control.zoom({ position: 'bottomright' }).addTo(map);
    return () => {
      z.remove();
    };
  }, [map]);
  return null;
}

export default TrackMap;
