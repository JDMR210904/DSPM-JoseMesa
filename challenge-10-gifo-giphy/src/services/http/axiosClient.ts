import axios, { AxiosError } from 'axios';
import { ApiError, mensajePorStatus } from './ApiError';

export const GIPHY_KEY: string = import.meta.env.VITE_GIPHY_API_KEY || '';

// Una instancia de Axios por backend: base URL, timeout y parámetros comunes en un solo lugar
export const giphyAxios = axios.create({
  baseURL: 'https://api.giphy.com/v1',
  timeout: 10000,
  headers: { Accept: 'application/json' },
});

// Interceptor de REQUEST: agrega la API key y marca la hora de inicio
giphyAxios.interceptors.request.use((config) => {
  config.params = { api_key: GIPHY_KEY, ...config.params };
  (config as any).meta = { inicio: performance.now() };
  return config;
});

// Interceptor de RESPONSE: mide el tiempo y unifica los errores
giphyAxios.interceptors.response.use(
  (res) => {
    const inicio = (res.config as any).meta?.inicio ?? performance.now();
    (res as any).ms = Math.round(performance.now() - inicio);
    return res;
  },
  (err: AxiosError) => {
    if (axios.isCancel(err) || err.code === 'ERR_CANCELED') return Promise.reject(new ApiError('Solicitud cancelada', null, true));
    if (err.code === 'ECONNABORTED') return Promise.reject(new ApiError('La solicitud tardó demasiado (timeout de 10 s).'));
    const status = err.response?.status ?? null;
    return Promise.reject(new ApiError(mensajePorStatus(status), status));
  }
);

export async function axiosGet<T>(ruta: string, params: Record<string, string | number>, signal?: AbortSignal) {
  const res = await giphyAxios.get<T>(ruta, { params, signal });
  return { data: res.data, ms: (res as any).ms as number };
}
