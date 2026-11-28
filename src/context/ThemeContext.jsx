import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

const Ctx = createContext(null);
export const useTema = () => useContext(Ctx);
export const TEMA_KEY = 'ff:tema';
export const TEMAS = ['claro', 'escuro', 'sistema'];

const salvo = () => {
  try {
    const t = localStorage.getItem(TEMA_KEY);
    if (TEMAS.includes(t)) return t;
  } catch { /* sem armazenamento */ }
  return 'sistema';
};

const prefereEscuro = () => window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;

/** Tema claro, escuro ou o do sistema (segue o aparelho e muda junto com ele). */
export function ThemeProvider({ children }) {
  const [tema, setTemaState] = useState(salvo);
  const [sistemaEscuro, setSistemaEscuro] = useState(prefereEscuro);

  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-color-scheme: dark)');
    if (!mq) return undefined;
    const ouvir = (e) => setSistemaEscuro(e.matches);
    mq.addEventListener('change', ouvir);
    return () => mq.removeEventListener('change', ouvir);
  }, []);

  const escuro = tema === 'escuro' || (tema === 'sistema' && sistemaEscuro);
  useEffect(() => { document.documentElement.classList.toggle('dark', escuro); }, [escuro]);

  const setTema = useCallback((novo) => {
    setTemaState(novo);
    try { localStorage.setItem(TEMA_KEY, novo); } catch { /* ignora */ }
  }, []);

  const value = useMemo(() => ({ tema, escuro, setTema }), [tema, escuro, setTema]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
