import { ApiError, mensajePorStatus } from './ApiError';
import { GIPHY_KEY } from './axiosClient';

const BASE = 'https://api.giphy.com/v1';
const TIMEOUT_MS = 10000;

// Cliente reutilizable con fetch: base URL, parámetros, timeout, cancelación y manejo de errores
export async function fetchGet<T>(ruta: string, params: Record<string, string | number>, signal?: AbortSignal) {
  const qs = new URLSearchParams({ api_key: GIPHY_KEY, ...Object.fromEntries(Object.entries(params).map(([k, v]) => [k, String(v)])) });

  // Combina la cancelación externa (salir de la pantalla / nueva búsqueda) con el timeout
  const ctrl = new AbortController();
  const porTimeout = window.setTimeout(() => ctrl.abort('timeout'), TIMEOUT_MS);
  const reenviar = () => ctrl.abort('cancel');
  signal?.addEventListener('abort', reenviar);

  const inicio = performance.now();
  try {
    const res = await fetch(`${BASE}${ruta}?${qs}`, { headers: { Accept: 'application/json' }, signal: ctrl.signal });
    // fetch NO lanza error con 4xx/5xx: hay que revisar res.ok
    if (!res.ok) throw new ApiError(mensajePorStatus(res.status), res.status);
    const data = (await res.json()) as T;
    return { data, ms: Math.round(performance.now() - inicio) };
  } catch (e: any) {
    if (e instanceof ApiError) throw e;
    if (ctrl.signal.aborted) {
      if (ctrl.signal.reason === 'timeout') throw new ApiError('La solicitud tardó demasiado (timeout de 10 s).');
      throw new ApiError('Solicitud cancelada', null, true);
    }
    throw new ApiError(mensajePorStatus(null)); // fetch solo rechaza por fallas de red
  } finally {
    window.clearTimeout(porTimeout);
    signal?.removeEventListener('abort', reenviar);
  }
}
