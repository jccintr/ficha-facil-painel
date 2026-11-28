import { useCallback, useEffect, useState } from 'react';
import { Usuarios } from '../api/index.js';
import { errosDeCampo, mensagemDeErro } from '../api/client.js';
import { Aviso, Botao, Campo, Carregando, Entrada, Selecao, Selo, cx } from '../components/ui.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { PERFIS, nomeDoPerfil } from '../lib/perfis.js';

const dataCurta = (iso) => new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
const VAZIO = { nome: '', email: '', perfil: 'conferencia' };

function FormConvite({ onEnviado, onFechar }) {
  const [form, setForm] = useState(VAZIO);
  const [erros, setErros] = useState({});
  const [erro, setErro] = useState(null);
  const [ocupado, setOcupado] = useState(false);

  const enviar = async (e) => {
    e.preventDefault();
    setOcupado(true); setErro(null); setErros({});
    try {
      const c = await Usuarios.convidar({ ...form, nome: form.nome.trim(), email: form.email.trim() });
      onEnviado(c);
      setForm(VAZIO);
    } catch (err) {
      const porCampo = errosDeCampo(err);
      setErros(porCampo);
      if (!Object.keys(porCampo).length) setErro(mensagemDeErro(err));
    } finally { setOcupado(false); }
  };

  return (
    <form onSubmit={enviar} className="rounded-lg border-2 border-tinta bg-papel p-5 sm:p-6" noValidate>
      <h2 className="titulo text-2xl">Convidar pessoa</h2>
      <p className="mt-1 text-tinta-2">Ela recebe um link por e-mail, cria a própria senha e entra. O link vale 7 dias.</p>
      {erro && <Aviso tom="perigo" className="mt-4">{erro}</Aviso>}
      <div className="mt-5 grid gap-5 sm:grid-cols-2">
        <Campo rotulo="Nome" erro={erros.nome}>{({ id, invalido }) => <Entrada id={id} invalido={invalido} value={form.nome} onChange={(e) => setForm({ ...form, nome: e.target.value })} />}</Campo>
        <Campo rotulo="E-mail" erro={erros.email}>{({ id, invalido }) => <Entrada id={id} invalido={invalido} type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />}</Campo>
      </div>
      <fieldset className="mt-5">
        <legend className="text-sm font-semibold">Perfil</legend>
        <div className="mt-2 grid gap-3 sm:grid-cols-3">
          {Object.entries(PERFIS).map(([valor, p]) => (
            <label key={valor} className={cx('flex cursor-pointer flex-col gap-1 rounded-md border-2 p-3', form.perfil === valor ? 'border-laranja bg-laranja-suave' : 'border-fio hover:border-tinta')}>
              <span className="flex items-center gap-2 font-bold">
                <input type="radio" name="perfil" value={valor} checked={form.perfil === valor} onChange={() => setForm({ ...form, perfil: valor })} className="accent-[var(--laranja)]" />
                {p.nome}
              </span>
              <span className="text-sm text-tinta-2">{p.descricao}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <div className="mt-6 flex flex-wrap gap-3">
        <Botao type="submit" carregando={ocupado} disabled={!form.nome.trim() || !form.email.trim()}>Enviar convite</Botao>
        <Botao variante="secundario" onClick={onFechar}>Fechar</Botao>
      </div>
    </form>
  );
}

export default function UsuariosPage() {
  const { usuario: eu } = useAuth();
  const [usuarios, setUsuarios] = useState(null);
  const [convites, setConvites] = useState([]);
  const [convidando, setConvidando] = useState(false);
  const [msg, setMsg] = useState(null); // { tom, texto }
  const [ocupado, setOcupado] = useState(null);

  const carregar = useCallback(async () => {
    try {
      const [u, c] = await Promise.all([Usuarios.listar(), Usuarios.convites()]);
      setUsuarios(u); setConvites(c);
    } catch (err) { setMsg({ tom: 'perigo', texto: mensagemDeErro(err) }); setUsuarios([]); }
  }, []);
  useEffect(() => { carregar(); }, [carregar]);

  const acao = async (chave, fn, sucesso) => {
    setOcupado(chave); setMsg(null);
    try { await fn(); if (sucesso) setMsg({ tom: 'ok', texto: sucesso }); await carregar(); } catch (err) { setMsg({ tom: 'perigo', texto: mensagemDeErro(err) }); } finally { setOcupado(null); }
  };

  if (!usuarios) return <Carregando />;

  return (
    <div className="max-w-5xl">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="titulo text-5xl">Usuários</h1>
          <p className="mt-2 max-w-2xl text-tinta-2">Quem entra neste painel. Quem opera caixa e balcão não precisa de usuário: entra no app com nome e PIN.</p>
        </div>
        {!convidando && <Botao onClick={() => { setConvidando(true); setMsg(null); }}>Convidar pessoa</Botao>}
      </div>

      {msg && <Aviso tom={msg.tom} className="mt-6">{msg.texto}</Aviso>}
      {convidando && (
        <div className="mt-6">
          <FormConvite
            onFechar={() => setConvidando(false)}
            onEnviado={(c) => { setMsg({ tom: 'ok', texto: `Convite enviado para ${c.email}.` }); setConvidando(false); carregar(); }}
          />
        </div>
      )}

      <div className="mt-8 overflow-x-auto rounded-lg border-2 border-tinta bg-papel">
        <table className="w-full min-w-[40rem] text-left">
          <thead>
            <tr className="border-b-2 border-tinta text-sm">
              <th scope="col" className="px-5 py-3 font-bold">Nome</th>
              <th scope="col" className="px-5 py-3 font-bold">Perfil</th>
              <th scope="col" className="px-5 py-3 font-bold">Situação</th>
              <th scope="col" className="px-5 py-3"><span className="sr-only">Ações</span></th>
            </tr>
          </thead>
          <tbody>
            {usuarios.map((u) => {
              const souEu = u.id === eu.id;
              return (
                <tr key={u.id} className={cx('border-t border-fio first:border-t-0', !u.ativo && 'text-tinta-2')}>
                  <td className="px-5 py-3">
                    <p className="font-semibold">{u.nome}{souEu && <span className="ml-2 text-sm font-normal text-tinta-2">(você)</span>}</p>
                    <p className="text-sm text-tinta-2">{u.email}</p>
                  </td>
                  <td className="px-5 py-3">
                    {souEu ? <Selo tom={u.perfil}>{nomeDoPerfil(u.perfil)}</Selo> : (
                      <Selecao
                        aria-label={`Perfil de ${u.nome}`}
                        className="h-10 w-44 text-[0.95rem]"
                        value={u.perfil}
                        disabled={ocupado === u.id}
                        onChange={(e) => acao(u.id, () => Usuarios.alterar(u.id, { perfil: e.target.value }), `${u.nome} agora tem o perfil ${nomeDoPerfil(e.target.value).toLowerCase()}.`)}
                      >
                        {Object.entries(PERFIS).map(([v, p]) => <option key={v} value={v}>{p.nome}</option>)}
                      </Selecao>
                    )}
                  </td>
                  <td className="px-5 py-3">{u.ativo ? 'Ativo' : 'Desativado'}</td>
                  <td className="px-5 py-3 text-right">
                    {!souEu && (
                      <Botao
                        tamanho="sm"
                        variante={u.ativo ? 'perigo' : 'secundario'}
                        carregando={ocupado === `ativo-${u.id}`}
                        onClick={() => acao(`ativo-${u.id}`, () => Usuarios.alterar(u.id, { ativo: !u.ativo }), u.ativo ? `${u.nome} foi desativado e não entra mais no painel.` : `${u.nome} foi reativado.`)}
                      >
                        {u.ativo ? 'Desativar' : 'Reativar'}
                      </Botao>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <section aria-labelledby="pendentes" className="mt-12">
        <h2 id="pendentes" className="titulo text-3xl">Convites pendentes</h2>
        {convites.length === 0 ? (
          <p className="mt-2 text-tinta-2">Nenhum convite aguardando. Quem aceita o convite passa para a lista de usuários.</p>
        ) : (
          <ul className="mt-4 grid gap-3 sm:grid-cols-2">
            {convites.map((c) => (
              <li key={c.id} className="flex flex-col gap-3 rounded-lg border-2 border-dashed border-tinta bg-papel p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-semibold">{c.nome}</p>
                    <p className="truncate text-sm text-tinta-2">{c.email}</p>
                  </div>
                  <Selo tom={c.perfil}>{nomeDoPerfil(c.perfil)}</Selo>
                </div>
                <p className={cx('text-sm font-medium', c.expirado ? 'text-perigo' : 'text-tinta-2')}>
                  {c.expirado ? 'Expirado. Reenvie para gerar um link novo.' : `Vale até ${dataCurta(c.expira_em)}.`}
                </p>
                <div className="flex gap-2">
                  <Botao tamanho="sm" variante="secundario" carregando={ocupado === `re-${c.id}`} onClick={() => acao(`re-${c.id}`, () => Usuarios.convidar({ nome: c.nome, email: c.email, perfil: c.perfil }), `Convite reenviado para ${c.email}. O link anterior deixou de valer.`)}>Reenviar</Botao>
                  <Botao tamanho="sm" variante="fantasma" carregando={ocupado === `x-${c.id}`} onClick={() => acao(`x-${c.id}`, () => Usuarios.cancelarConvite(c.id), `Convite de ${c.email} cancelado.`)}>Cancelar convite</Botao>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
