import { useState } from 'react';
import { Auth } from '../api/index.js';
import { errosDeCampo, mensagemDeErro } from '../api/client.js';
import { Cabecalho } from '../components/campos.jsx';
import { Aviso, Botao, Campo, Entrada, Senha } from '../components/ui.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { PERFIS, nomeDoPerfil } from '../lib/perfis.js';

function Bloco({ titulo, children }) {
  return (
    <section className="rounded-lg border-2 border-tinta bg-papel p-5 sm:p-6">
      <h2 className="titulo mb-4 text-2xl">{titulo}</h2>
      {children}
    </section>
  );
}

/** Um formulário de um campo só, com o próprio aviso de sucesso ou erro. */
function useEnvio() {
  const [msg, setMsg] = useState(null);
  const [ocupado, setOcupado] = useState(false);
  const enviar = async (fn, ok) => {
    setOcupado(true); setMsg(null);
    try { await fn(); setMsg({ tom: 'ok', texto: ok }); return true; } catch (err) { setMsg({ tom: 'perigo', texto: mensagemDeErro(err), err }); return false; } finally { setOcupado(false); }
  };
  return { msg, ocupado, enviar };
}

export default function ContaPage() {
  const { usuario, organizacao, perfil, ehAdmin, atualizarUsuario, atualizarOrganizacao, entrar } = useAuth();
  const [nome, setNome] = useState(usuario.nome);
  const [org, setOrg] = useState(organizacao.nome);
  const [senha, setSenha] = useState({ atual: '', nova: '', repetir: '' });
  const dados = useEnvio();
  const orgEnvio = useEnvio();
  const senhaEnvio = useEnvio();
  const erroAtual = senhaEnvio.msg?.err ? errosDeCampo(senhaEnvio.msg.err).senha_atual : null;
  const diferentes = senha.repetir && senha.nova !== senha.repetir;

  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <Cabecalho titulo="Minha conta" />

      <Bloco titulo="Seus dados">
        <form className="flex flex-col gap-4" noValidate onSubmit={(e) => {
          e.preventDefault();
          dados.enviar(async () => { const u = await Auth.alterarMe(nome.trim()); atualizarUsuario({ nome: u.nome }); }, 'Nome atualizado.');
        }}>
          {dados.msg && <Aviso tom={dados.msg.tom}>{dados.msg.texto}</Aviso>}
          <Campo rotulo="Nome">{({ id }) => <Entrada id={id} maxLength={120} autoComplete="name" value={nome} onChange={(e) => setNome(e.target.value)} />}</Campo>
          <Campo rotulo="E-mail" ajuda="Para usar outro e-mail, peça a um administrador um convite para o novo endereço.">
            {({ id, descricao }) => <Entrada id={id} descricao={descricao} value={usuario.email} disabled readOnly />}
          </Campo>
          <p className="text-[0.95rem]"><span className="font-semibold">Perfil {nomeDoPerfil(perfil).toLowerCase()}.</span> <span className="text-tinta-2">{PERFIS[perfil]?.descricao}</span></p>
          <Botao type="submit" className="self-start" carregando={dados.ocupado} disabled={!nome.trim() || nome.trim() === usuario.nome}>Salvar nome</Botao>
        </form>
      </Bloco>

      <Bloco titulo="Trocar a senha">
        <form className="flex flex-col gap-4" noValidate onSubmit={async (e) => {
          e.preventDefault();
          const ok = await senhaEnvio.enviar(async () => { entrar(await Auth.trocarSenha(senha.atual, senha.nova)); }, 'Senha trocada. Quem estava conectado com a senha antiga em outro aparelho precisa entrar de novo.');
          if (ok) setSenha({ atual: '', nova: '', repetir: '' });
        }}>
          {senhaEnvio.msg && !erroAtual && <Aviso tom={senhaEnvio.msg.tom}>{senhaEnvio.msg.texto}</Aviso>}
          <Campo rotulo="Senha atual" erro={erroAtual}>{({ id, invalido }) => <Senha id={id} invalido={invalido} autoComplete="current-password" value={senha.atual} onChange={(e) => setSenha({ ...senha, atual: e.target.value })} />}</Campo>
          <Campo rotulo="Nova senha" ajuda="Pelo menos 8 caracteres.">{({ id, descricao }) => <Senha id={id} descricao={descricao} autoComplete="new-password" value={senha.nova} onChange={(e) => setSenha({ ...senha, nova: e.target.value })} />}</Campo>
          <Campo rotulo="Repita a nova senha" erro={diferentes ? 'As senhas não são iguais.' : null}>{({ id, invalido }) => <Senha id={id} invalido={invalido} autoComplete="new-password" value={senha.repetir} onChange={(e) => setSenha({ ...senha, repetir: e.target.value })} />}</Campo>
          <Botao type="submit" className="self-start" carregando={senhaEnvio.ocupado} disabled={!senha.atual || senha.nova.length < 8 || senha.nova !== senha.repetir}>Trocar senha</Botao>
        </form>
      </Bloco>

      <Bloco titulo="Organização">
        {ehAdmin ? (
          <form className="flex flex-col gap-4" noValidate onSubmit={(e) => {
            e.preventDefault();
            orgEnvio.enviar(async () => { atualizarOrganizacao(await Auth.alterarOrganizacao(org.trim())); }, 'Nome da organização atualizado.');
          }}>
            {orgEnvio.msg && <Aviso tom={orgEnvio.msg.tom}>{orgEnvio.msg.texto}</Aviso>}
            <Campo rotulo="Nome da organização" ajuda="Aparece no painel e nos convites. O nome impresso na ficha é definido em cada evento.">
              {({ id, descricao }) => <Entrada id={id} descricao={descricao} maxLength={120} value={org} onChange={(e) => setOrg(e.target.value)} />}
            </Campo>
            <Botao type="submit" className="self-start" carregando={orgEnvio.ocupado} disabled={!org.trim() || org.trim() === organizacao.nome}>Salvar organização</Botao>
          </form>
        ) : <p className="text-[0.95rem]"><span className="font-semibold">{organizacao.nome}.</span> <span className="text-tinta-2">Só um administrador muda o nome.</span></p>}
      </Bloco>
    </div>
  );
}
