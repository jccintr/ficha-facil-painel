import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { menuDoPerfil, nomeDoPerfil } from '../lib/perfis.js';
import Marca from './Marca.jsx';
import TemaMenu from './TemaMenu.jsx';
import { cx } from './ui.jsx';

function Menu({ perfil }) {
  return (
    <nav aria-label="Principal" className="flex flex-col gap-0.5">
      {menuDoPerfil(perfil).map((m) => (m.pronto ? (
        <NavLink
          key={m.to}
          to={m.to}
          end={m.to === '/'}
          className={({ isActive }) => cx(
            'relative rounded-md px-4 py-2.5 text-[0.95rem] font-semibold',
            isActive ? 'bg-white/10 text-menu-texto before:absolute before:inset-y-2 before:left-0 before:w-1 before:rounded-full before:bg-laranja' : 'text-menu-suave hover:bg-white/5 hover:text-menu-texto',
          )}
        >
          {m.rotulo}
        </NavLink>
      ) : (
        <span key={m.to} aria-disabled="true" className="flex items-center justify-between rounded-md px-4 py-2.5 text-[0.95rem] text-menu-suave/80">
          {m.rotulo}<span className="text-xs">em breve</span>
        </span>
      )))}
    </nav>
  );
}

/** Layout logado: barra lateral em tinta (vira gaveta no celular) e o conteúdo. */
export default function AppShell() {
  const { usuario, organizacao, perfil, sair } = useAuth();
  const [aberto, setAberto] = useState(false);
  const local = useLocation();
  useEffect(() => { setAberto(false); }, [local.pathname]);

  const lateral = (
    <div className="flex h-full flex-col gap-8 bg-menu px-4 py-6 text-menu-texto">
      <div className="px-2">
        <Marca />
        <p className="mt-4 text-sm text-menu-suave">Organização</p>
        <p className="font-semibold leading-tight">{organizacao.nome}</p>
      </div>
      <Menu perfil={perfil} />
      <div className="mt-auto flex flex-col gap-4 px-2">
        <NavLink to="/conta" className={({ isActive }) => cx('-mx-2 block rounded-md px-2 py-1.5 hover:bg-white/5', isActive && 'bg-white/10')}>
          <p className="font-semibold leading-tight">{usuario.nome}</p>
          <p className="truncate text-sm text-menu-suave">{usuario.email}</p>
          <p className="mt-1 text-sm text-menu-suave">Perfil {nomeDoPerfil(perfil).toLowerCase()}. <span className="underline underline-offset-2">Minha conta</span></p>
        </NavLink>
        <TemaMenu escuroFixo className="self-start" />
        <button type="button" onClick={sair} className="self-start text-sm font-semibold text-menu-suave underline-offset-4 hover:text-menu-texto hover:underline">Sair</button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[17rem_minmax(0,1fr)]">
      <aside className="sticky top-0 hidden h-screen lg:block">{lateral}</aside>

      <header className="flex items-center justify-between bg-menu px-4 py-3 text-menu-texto lg:hidden">
        <Marca />
        <button type="button" onClick={() => setAberto(true)} aria-expanded={aberto} aria-controls="gaveta" className="rounded-md border-2 border-white/30 px-3 py-1.5 text-sm font-semibold">Menu</button>
      </header>
      {aberto && (
        <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <button type="button" aria-label="Fechar menu" className="absolute inset-0 bg-black/50" onClick={() => setAberto(false)} />
          <div id="gaveta" className="absolute inset-y-0 left-0 w-72 max-w-[85vw]">{lateral}</div>
        </div>
      )}

      <main className="min-w-0 px-5 py-8 lg:px-12 lg:py-12">
        <Outlet />
      </main>
    </div>
  );
}
