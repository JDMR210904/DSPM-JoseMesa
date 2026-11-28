import { OPENCAGE_KEY } from '../config';
import { distanceM } from '../utils/geo';

// ── h. API de OpenCage (geocodificación) ──
// Docs: https://opencagedata.com/api
const BASE = 'https://api.opencagedata.com/geocode/v1/json';

export interface Direccion {
  texto: string;
  calle?: string;
  barrio?: string;
  ciudad?: string;
  pais?: string;
  codigoPais?: string;
  fuente: 'OpenCage' | 'OpenStreetMap';
}

export interface Lugar {
  id: string;
  nombre: string;
  direccion: string;
  tipo: string;
  lat: number;
  lng: number;
  distancia: number;
}

// Convierte los códigos de error de la API en mensajes claros
async function pedir(url: string, signal?: AbortSignal) {
  const res = await fetch(url, { signal });
  if (!res.ok) {
    const map: Record<number, string> = {
      400: 'Consulta inválida.',
      401: 'La API key de OpenCage no es válida (revisa VITE_OPENCAGE_KEY en .env).',
      402: 'Se agotó la cuota diaria gratuita de OpenCage.',
      403: 'La API key de OpenCage está deshabilitada.',
      429: 'Demasiadas consultas seguidas. Espera un momento.',
    };
    throw new Error(map[res.status] ?? `OpenCage respondió ${res.status}`);
  }
  return res.json();
}

// Dirección del punto (geocodificación inversa)
export async function direccionDe(lat: number, lng: number, signal?: AbortSignal): Promise<Direccion> {
  if (!OPENCAGE_KEY) {
    // Sin clave: respaldo gratuito con Nominatim (OpenStreetMap)
    const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&accept-language=es`, { signal });
    if (!res.ok) throw new Error(`Nominatim respondió ${res.status}`);
    const j = await res.json();
    const a = j.address ?? {};
    return {
      texto: j.display_name ?? 'Dirección no disponible',
      calle: a.road,
      barrio: a.suburb || a.neighbourhood,
      ciudad: a.city || a.town || a.village,
      pais: a.country,
      codigoPais: a.country_code,
      fuente: 'OpenStreetMap',
    };
  }
  const params = new URLSearchParams({ q: `${lat},${lng}`, key: OPENCAGE_KEY, language: 'es', no_annotations: '1', limit: '1' });
  const j = await pedir(`${BASE}?${params}`, signal);
  const r = j.results?.[0];
  if (!r) throw new Error('OpenCage no encontró una dirección para este punto');
  const c = r.components ?? {};
  return {
    texto: r.formatted,
    calle: [c.road, c.house_number].filter(Boolean).join(' ') || undefined,
    barrio: c.suburb || c.neighbourhood || c.quarter,
    ciudad: c.city || c.town || c.village || c.county,
    pais: c.country,
    codigoPais: c.country_code,
    fuente: 'OpenCage',
  };
}

// Lugares cercanos: búsqueda directa con "proximity" y "bounds" alrededor de la posición
export async function lugaresCercanos(
  consulta: string,
  lat: number,
  lng: number,
  codigoPais?: string,
  signal?: AbortSignal
): Promise<Lugar[]> {
  if (!OPENCAGE_KEY) throw new Error('Falta la API key de OpenCage (VITE_OPENCAGE_KEY en el archivo .env).');
  const d = 0.03; // ~3 km alrededor
  const params = new URLSearchParams({
    q: consulta,
    key: OPENCAGE_KEY,
    language: 'es',
    no_annotations: '1',
    limit: '20',
    proximity: `${lat},${lng}`,
    bounds: `${lng - d},${lat - d},${lng + d},${lat + d}`,
  });
  if (codigoPais) params.set('countrycode', codigoPais);
  const j = await pedir(`${BASE}?${params}`, signal);
  const vistos = new Set<string>();
  return (j.results ?? [])
    .map((r: any, i: number) => {
      const c = r.components ?? {};
      const tipo: string = c._type ?? 'lugar';
      const nombre: string = c[tipo] || c.name || String(r.formatted).split(',')[0];
      return {
        id: `${i}-${r.geometry.lat}-${r.geometry.lng}`,
        nombre,
        direccion: r.formatted,
        tipo,
        lat: r.geometry.lat,
        lng: r.geometry.lng,
        distancia: distanceM(lat, lng, r.geometry.lat, r.geometry.lng),
      } as Lugar;
    })
    .filter((l: Lugar) => {
      const k = `${l.nombre}|${Math.round(l.lat * 1e4)}|${Math.round(l.lng * 1e4)}`;
      if (vistos.has(k)) return false;
      vistos.add(k);
      return l.distancia <= 5000;
    })
    .sort((a: Lugar, b: Lugar) => a.distancia - b.distancia);
}
