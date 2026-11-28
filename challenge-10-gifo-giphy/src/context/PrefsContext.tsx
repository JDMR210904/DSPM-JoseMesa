import { createContext, ReactNode, useCallback, useContext, useEffect, useState } from 'react';
import type { Cliente, Gif, Rating } from '../services/giphy';

interface Prefs {
  cliente: Cliente;
  rating: Rating;
  lang: string;
}

const leer = <T,>(k: string, def: T): T => {
  try {
    const v = localStorage.getItem(k);
    return v ? (JSON.parse(v) as T) : def;
  } catch {
    return def;
  }
};
const escribir = (k: string, v: unknown) => {
  try {
    localStorage.setItem(k, JSON.stringify(v));
  } catch {
    /* sin almacenamiento */
  }
};

function usePrefsState() {
  const [prefs, setPrefsState] = useState<Prefs>(() => leer('gifo_prefs', { cliente: 'axios', rating: 'g', lang: 'es' }));
  const [favoritos, setFavoritos] = useState<Gif[]>(() => leer('gifo_favs', []));

  useEffect(() => escribir('gifo_prefs', prefs), [prefs]);
  useEffect(() => escribir('gifo_favs', favoritos), [favoritos]);

  const setPrefs = (p: Partial<Prefs>) => setPrefsState((x) => ({ ...x, ...p }));
  const esFavorito = useCallback((id: string) => favoritos.some((f) => f.id === id), [favoritos]);
  const alternarFavorito = useCallback(
    (g: Gif) => setFavoritos((f) => (f.some((x) => x.id === g.id) ? f.filter((x) => x.id !== g.id) : [g, ...f])),
    []
  );
  return { prefs, setPrefs, favoritos, esFavorito, alternarFavorito };
}

type Ctx = ReturnType<typeof usePrefsState>;
const PrefsContext = createContext<Ctx | null>(null);

export function PrefsProvider({ children }: { children: ReactNode }) {
  const v = usePrefsState();
  return <PrefsContext.Provider value={v}>{children}</PrefsContext.Provider>;
}

export function usePrefs() {
  const c = useContext(PrefsContext);
  if (!c) throw new Error('usePrefs dentro de <PrefsProvider>');
  return c;
}
