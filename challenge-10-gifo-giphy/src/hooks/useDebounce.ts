import { useEffect, useState } from 'react';

// Espera a que el usuario deje de escribir antes de buscar
export default function useDebounce<T>(valor: T, ms = 450) {
  const [v, setV] = useState(valor);
  useEffect(() => {
    const t = window.setTimeout(() => setV(valor), ms);
    return () => window.clearTimeout(t);
  }, [valor, ms]);
  return v;
}
