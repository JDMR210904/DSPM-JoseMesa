import L from 'leaflet';
import { useCallback, useEffect, useMemo, useRef } from 'react';
import { Circle, MapContainer, Marker, TileLayer, useMap } from 'react-leaflet';
import { CAMPUS_CENTER, getCategoria } from '../config/catalog';
import type { Coords } from '../context/LocationContext';
import type { Reporte } from '../context/ReportsContext';
import { tiempoRestante } from '../utils/sla';

// Ícono de pin por categoría y estado (HTML propio, sin las imágenes por defecto de Leaflet)
const pinCache = new Map<string, L.DivIcon>();
function pinIcon(r: Reporte, selected: boolean) {
  const cat = getCategoria(r.categoria);
  const atrasado = r.estado !== 'resuelto' && tiempoRestante(r).vencido;
  const key = `${cat.id}|${r.estado}|${selected}|${atrasado}`;
  if (!pinCache.has(key)) {
    pinCache.set(
      key,
      L.divIcon({
        className: '',
        html: `<div class="pin ${r.estado === 'resuelto' ? 'resuelto' : ''} ${selected ? 'sel' : ''} ${atrasado ? 'atrasado' : ''}" style="--c:${cat.color}"><img src="${cat.icon}" alt="" /></div>`,
        iconSize: [34, 34],
        iconAnchor: [17, 34],
      })
    );
  }
  return pinCache.get(key)!;
}

const meIcon = L.divIcon({ className: '', html: '<div class="me"></div>', iconSize: [20, 20], iconAnchor: [10, 10] });

// Mueve la cámara cuando cambia la ubicación o el reporte seleccionado.
// Si el mapa está oculto (otra pantalla encima), el movimiento queda pendiente
// hasta que vuelva a ser visible: Leaflet falla si se anima con tamaño 0.
function CameraController({ coords, version, focus, resizeKey }: { coords: Coords | null; version: number; focus: Reporte | null; resizeKey: number }) {
  const map = useMap();
  const pendiente = useRef<[number, number] | null>(null);

  const ir = useCallback(
    (lat: number, lng: number) => {
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;
      const size = map.getSize();
      if (size.x === 0 || size.y === 0) {
        pendiente.current = [lat, lng];
        return;
      }
      try {
        map.flyTo([lat, lng], Math.max(map.getZoom(), 17), { duration: 0.7 });
      } catch {
        map.setView([lat, lng], 17);
      }
    },
    [map]
  );

  useEffect(() => {
    if (coords && version > 0) ir(coords.lat, coords.lng);
  }, [version]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (focus) ir(focus.latitud, focus.longitud);
  }, [focus?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // Ionic muestra la página después de montarla: recalcular tamaño y aplicar movimiento pendiente
  useEffect(() => {
    const t = window.setTimeout(() => {
      map.invalidateSize();
      if (pendiente.current) {
        const [lat, lng] = pendiente.current;
        pendiente.current = null;
        map.setView([lat, lng], Math.max(map.getZoom(), 17));
      }
    }, 150);
    return () => window.clearTimeout(t);
  }, [resizeKey, map]);

  useEffect(() => {
    const el = map.getContainer();
    const ro = new ResizeObserver(() => {
      map.invalidateSize();
      const s = map.getSize();
      if (pendiente.current && s.x > 0 && s.y > 0) {
        const [lat, lng] = pendiente.current;
        pendiente.current = null;
        map.setView([lat, lng], Math.max(map.getZoom(), 17));
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [map]);
  return null;
}

interface Props {
  reportes: Reporte[];
  coords: Coords | null;
  version: number;
  seleccionado: Reporte | null;
  onSelect: (id: number) => void;
  resizeKey: number;
}

const CampusMap: React.FC<Props> = ({ reportes, coords, version, seleccionado, onSelect, resizeKey }) => {
  const markers = useMemo(
    () =>
      reportes.filter((r) => Number.isFinite(r.latitud) && Number.isFinite(r.longitud)).map((r) => (
        <Marker
          key={r.id}
          position={[r.latitud, r.longitud]}
          icon={pinIcon(r, seleccionado?.id === r.id)}
          eventHandlers={{ click: () => onSelect(r.id) }}
          zIndexOffset={seleccionado?.id === r.id ? 1000 : 0}
        />
      )),
    [reportes, seleccionado, onSelect]
  );

  return (
    <div className="map-wrap">
      <MapContainer center={CAMPUS_CENTER} zoom={17} zoomControl={false} attributionControl>
        <TileLayer
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          maxZoom={19}
        />
        <ZoomRight />
        {markers}
        {coords && (
          <>
            <Circle center={[coords.lat, coords.lng]} radius={Math.min(coords.accuracy, 150)} pathOptions={{ color: '#7B5B45', weight: 1, fillColor: '#C29466', fillOpacity: 0.14 }} />
            {/* Marcador temporal de "Ubicarme" */}
            <Marker position={[coords.lat, coords.lng]} icon={meIcon} zIndexOffset={2000} />
          </>
        )}
        <CameraController coords={coords} version={version} focus={seleccionado} resizeKey={resizeKey} />
      </MapContainer>
    </div>
  );
};

function ZoomRight() {
  const map = useMap();
  useEffect(() => {
    const z = L.control.zoom({ position: 'bottomright' });
    z.addTo(map);
    return () => {
      z.remove();
    };
  }, [map]);
  return null;
}

export default CampusMap;