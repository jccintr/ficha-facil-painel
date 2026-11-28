import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { getToken, setToken, setUnauthorizedHandler } from '../api/client.js';
import { Auth } from '../api/index.js';

const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }) {
  const [perfil, setPerfil] = useState(null); // { usuario, organizacao }
  const [carregando, setCarregando] = useState(Boolean(getToken()));

  useEffect(() => {
    setUnauthorizedHandler(() => setPerfil(null));
    if (!getToken()) return undefined;
    let vivo = true;
    Auth.me()
      .then(({ organizacao, ...usuario }) => { if (vivo) setPerfil({ usuario, organizacao }); })
      .catch(() => {})
      .finally(() => { if (vivo) setCarregando(false); });
    return () => { vivo = false; };
  }, []);

  /** Guarda a sessão devolvida pela API (login, verificação da conta, aceite de convite). */
  const entrar = useCallback((sessao) => {
    setToken(sessao.token);
    setPerfil({ usuario: sessao.usuario, organizacao: sessao.organizacao });
  }, []);

  const sair = useCallback(() => { setToken(null); setPerfil(null); }, []);

  const value = useMemo(() => ({
    usuario: perfil?.usuario ?? null,
    organizacao: perfil?.organizacao ?? null,
    perfil: perfil?.usuario?.perfil ?? null,
    ehAdmin: perfil?.usuario?.perfil === 'administrador',
    carregando,
    entrar,
    sair,
    async login(email, senha) { entrar(await Auth.login(email, senha)); },
    atualizarUsuario: (usuario) => setPerfil((p) => (p ? { ...p, usuario: { ...p.usuario, ...usuario } } : p)),
    atualizarOrganizacao: (organizacao) => setPerfil((p) => (p ? { ...p, organizacao } : p)),
  }), [perfil, carregando, entrar, sair]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
