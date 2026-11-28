import { createContext, ReactNode, useCallback, useContext, useRef, useState } from 'react';
const Ctx = createContext<(m: string) => void>(() => undefined);
export function ToastProvider({ children }: { children: ReactNode }) {
  const [m, setM] = useState<string | null>(null);
  const t = useRef<number>();
  const show = useCallback((x: string) => {
    setM(x);
    window.clearTimeout(t.current);
    t.current = window.setTimeout(() => setM(null), 2200);
  }, []);
  return <Ctx.Provider value={show}>{children}{m && <div className="toast">{m}</div>}</Ctx.Provider>;
}
export const useToast = () => useContext(Ctx);
