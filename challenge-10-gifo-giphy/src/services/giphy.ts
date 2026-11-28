import { axiosGet } from './http/axiosClient';
import { fetchGet } from './http/fetchClient';

export type Cliente = 'axios' | 'fetch';
export type Rating = 'g' | 'pg' | 'pg-13' | 'r';

export interface Gif {
  id: string;
  titulo: string;
  url: string;       // página en giphy.com
  usuario: string | null;
  rating: string;
  miniatura: string; // fixed_width (200 px) para la cuadrícula
  ancho: number;
  alto: number;
  original: string;
  mp4: string | null;
  peso: number | null;
}

export interface Pagina {
  gifs: Gif[];
  total: number;
  offset: number;
  ms: number;
  cliente: Cliente;
}

// Forma (parcial) de la respuesta de la API de GIPHY
interface GiphyResp {
  data: any[];
  pagination: { total_count: number; count: number; offset: number };
  meta: { status: number; msg: string };
}

const aGif = (g: any): Gif => {
  const fw = g.images?.fixed_width ?? {};
  const og = g.images?.original ?? {};
  return {
    id: g.id,
    titulo: (g.title || 'GIF sin título').replace(/\s+GIF(\s+by.*)?$/i, ''),
    url: g.url,
    usuario: g.user?.display_name || g.username || null,
    rating: g.rating,
    miniatura: fw.webp || fw.url,
    ancho: Number(fw.width) || 200,
    alto: Number(fw.height) || 200,
    original: og.url || fw.url,
    mp4: og.mp4 || null,
    peso: og.size ? Number(og.size) : null,
  };
};

async function pedir(cliente: Cliente, ruta: string, params: Record<string, string | number>, signal?: AbortSignal): Promise<Pagina> {
  const get = cliente === 'axios' ? axiosGet<GiphyResp> : fetchGet<GiphyResp>;
  const { data, ms } = await get(ruta, params, signal);
  return {
    gifs: (data.data ?? []).map(aGif),
    total: data.pagination?.total_count ?? 0,
    offset: data.pagination?.offset ?? 0,
    ms,
    cliente,
  };
}

// Search endpoint: GET /v1/gifs/search
export const buscar = (cliente: Cliente, q: string, offset: number, opts: { limit: number; rating: Rating; lang: string }, signal?: AbortSignal) =>
  pedir(cliente, '/gifs/search', { q, limit: opts.limit, offset, rating: opts.rating, lang: opts.lang }, signal);

// Trending endpoint: GET /v1/gifs/trending (cuando no hay búsqueda)
export const tendencias = (cliente: Cliente, offset: number, opts: { limit: number; rating: Rating }, signal?: AbortSignal) =>
  pedir(cliente, '/gifs/trending', { limit: opts.limit, offset, rating: opts.rating }, signal);
