// ── API externa: Open-Meteo (gratis, sin clave) ──
export interface Clima {
  temperatura: number; // °C  → current.temperature_2m
  humedad: number;     // %   → current.relative_humidity_2m
}

const BASE = 'https://api.open-meteo.com/v1';

export async function fetchClima(lat: number, lng: number, signal?: AbortSignal): Promise<Clima> {
  const url = `${BASE}/forecast?latitude=${lat.toFixed(5)}&longitude=${lng.toFixed(5)}&current=temperature_2m,relative_humidity_2m`;
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error(`Open-Meteo respondió ${res.status}`);
  const json = await res.json();
  const t = json?.current?.temperature_2m;
  const h = json?.current?.relative_humidity_2m;
  if (typeof t !== 'number' || typeof h !== 'number') throw new Error('Respuesta del clima incompleta');
  return { temperatura: t, humedad: h };
}

export async function fetchElevacion(lat: number, lng: number, signal?: AbortSignal): Promise<number> {
  const url = `${BASE}/elevation?latitude=${lat.toFixed(5)}&longitude=${lng.toFixed(5)}`;
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error(`Elevación: Open-Meteo respondió ${res.status}`);
  const json = await res.json();
  const e = json?.elevation?.[0];
  if (typeof e !== 'number') throw new Error('Respuesta de elevación incompleta');
  return e;
}
