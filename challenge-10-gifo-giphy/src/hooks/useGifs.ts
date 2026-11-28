import { useCallback, useEffect, useRef, useState } from 'react';
import { ApiError } from '../services/http/ApiError';
import { buscar, Cliente, Gif, Rating, tendencias } from '../services/giphy';

const LIMIT = 24;

// Encapsula estado, paginación, cancelación y errores (como el useFetch de clase).
// Si cambia la búsqueda, la solicitud anterior se CANCELA con AbortController.
export default function useGifs(q: string, cliente: Cliente, rating: Rating, lang: string) {
  const [gifs, setGifs] = useState<Gif[]>([]);
  const [total, setTotal] = useState(0);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ms, setMs] = useState<number | null>(null);
  const [usado, setUsado] = useState<Cliente>(cliente);
  const offsetRef = useRef(0);
  const ctrlRef = useRef<AbortController | null>(null);
  const idsRef = useRef(new Set<string>());

  const cargar = useCallback(
    async (reiniciar: boolean) => {
      ctrlRef.current?.abort(); // cancela la anterior
      const ctrl = new AbortController();
      ctrlRef.current = ctrl;
      if (reiniciar) {
        offsetRef.current = 0;
        idsRef.current = new Set();
      }
      setCargando(true);
      setError(null);
      try {
        const opts = { limit: LIMIT, rating, lang };
        const pag = q.trim()
          ? await buscar(cliente, q.trim(), offsetRef.current, opts, ctrl.signal)
          : await tendencias(cliente, offsetRef.current, opts, ctrl.signal);
        if (ctrl.signal.aborted) return;
        // GIPHY a veces repite GIFs entre páginas: se filtran
        const nuevos = pag.gifs.filter((g) => !idsRef.current.has(g.id));
        nuevos.forEach((g) => idsRef.current.add(g.id));
        setGifs((prev) => (reiniciar ? nuevos : [...prev, ...nuevos]));
        setTotal(pag.total);
        setMs(pag.ms);
        setUsado(pag.cliente);
        offsetRef.current += LIMIT;
      } catch (e) {
        const err = e as ApiError;
        if (err?.cancelado || ctrl.signal.aborted) return;
        setError(err?.message ?? 'Error desconocido');
        if (reiniciar) setGifs([]);
      } finally {
        if (!ctrl.signal.aborted) setCargando(false);
      }
    },
    [q, cliente, rating, lang]
  );

  // Nueva búsqueda (o cambio de cliente/filtros) → empezar de cero
  useEffect(() => {
    cargar(true);
    return () => ctrlRef.current?.abort(); // al salir de la pantalla se cancela
  }, [cargar]);

  const hayMas = gifs.length > 0 && offsetRef.current < Math.min(total, 4999);

  return { gifs, total, cargando, error, ms, usado, hayMas, cargarMas: () => cargar(false), reintentar: () => cargar(gifs.length === 0) };
}
