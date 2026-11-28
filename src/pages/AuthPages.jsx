import { useEffect, useRef, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Auth } from '../api/index.js';
import { errosDeCampo, mensagemDeErro } from '../api/client.js';
import AuthLayout from '../components/AuthLayout.jsx';
import CodigoInput from '../components/CodigoInput.jsx';
import Ficha from '../components/Ficha.jsx';
import { Aviso, Botao, Campo, Carregando, Entrada, Senha } from '../components/ui.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { PERFIS, nomeDoPerfil } from '../lib/perfis.js';

const link = 'font-semibold text-laranja-texto underline decoration-2 underline-offset-4 hover:decoration-laranja';
const codigoCompleto = (c) => /^\d{6}$/.test(c);
const ESPERA_REENVIO = 60;

/** Contagem regressiva para liberar o "reenviar código". */
function useEspera(inicial = 0) {
  const [s, setS] = useState(inicial);
  useEffect(() => {
    if (s <= 0) return undefined;
    const t = setTimeout(() => setS(s - 1), 1000);
    return () => clearTimeout(t);
  }, [s]);
  return [s, () => setS(ESPERA_REENVIO)];
}

/* ---------------------------------------------------------------- login */

export function LoginPage() {
  const { usuario, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', senha: '' });
  const [erro, setErro] = useState(null);
  const [naoVerificada, setNaoVerificada] = useState(false);
  const [ocupado, setOcupado] = useState(false);

  if (usuario) return <Navigate to={location.state?.de ?? '/'} replace />;

  const enviar = async (e) => {
    e.preventDefault();
    setOcupado(true); setErro(null); setNaoVerificada(false);
    try {
      await login(form.email.trim(), form.senha);
      navigate(location.state?.de ?? '/', { replace: true });
    } catch (err) {
      setNaoVerificada(err.motivo === 'conta_nao_verificada');
      setErro(mensagemDeErro(err));
    } finally { setOcupado(false); }
  };

  const confirmarEmail = async () => {
    const email = form.email.trim();
    await Auth.reenviarCodigo(email).catch(() => {});
    navigate(`/verificar-conta?email=${encodeURIComponent(email)}&reenviado=1`);
  };

  return (
    <AuthLayout
      titulo="Entrar"
      subtitulo="Painel da sua festa: cardápio, eventos, caixas e relatórios."
      ficha={<Ficha evento="Painel Ficha Fácil" itens={['1x Acesso ao painel']} codigo="P1-001" canhoto="Bom evento!" />}
    >
      <form onSubmit={enviar} className="flex flex-col gap-5" noValidate>
        {location.state?.senhaTrocada && !erro && <Aviso tom="ok">Senha alterada. Entre com a nova senha.</Aviso>}
        {erro && <Aviso tom="perigo">{erro}</Aviso>}
        {naoVerificada && <Botao variante="secundario" onClick={confirmarEmail}>Receber novo código e confirmar o e-mail</Botao>}
        <Campo rotulo="E-mail">{({ id }) => <Entrada id={id} type="email" autoComplete="username" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />}</Campo>
        <Campo rotulo="Senha">{({ id }) => <Senha id={id} autoComplete="current-password" value={form.senha} onChange={(e) => setForm({ ...form, senha: e.target.value })} />}</Campo>
        <Botao type="submit" tamanho="lg" carregando={ocupado} disabled={!form.email || !form.senha}>Entrar</Botao>
        <Link to="/esqueci-senha" className={`self-start text-sm ${link}`}>Esqueci a senha</Link>
        <p className="border-t-2 border-tinta pt-5 text-[0.95rem]">
          Primeira vez por aqui? <Link to="/cadastro" className={link}>Cadastre sua organização</Link>
        </p>
      </form>
    </AuthLayout>
  );
}

/* ---------------------------------------------------------------- cadastro */

export function CadastroPage() {
  const { usuario } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ organizacao: '', nome: '', email: '', senha: '' });
  const [erros, setErros] = useState({});
  const [erro, setErro] = useState(null);
  const [ocupado, setOcupado] = useState(false);
  if (usuario) return <Navigate to="/" replace />;

  const campo = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const enviar = async (e) => {
    e.preventDefault();
    setOcupado(true); setErro(null); setErros({});
    try {
      const { email } = await Auth.cadastro({ ...form, organizacao: form.organizacao.trim(), nome: form.nome.trim(), email: form.email.trim() });
      navigate(`/verificar-conta?email=${encodeURIComponent(email)}`);
    } catch (err) {
      const porCampo = errosDeCampo(err);
      setErros(porCampo);
      if (!Object.keys(porCampo).length) setErro(mensagemDeErro(err));
    } finally { setOcupado(false); }
  };
  const pronto = form.organizacao.trim() && form.nome.trim() && form.email.trim() && form.senha.length >= 8;

  return (
    <AuthLayout
      titulo="Cadastre sua organização"
      subtitulo="Paróquia, comissão, associação ou produtora. Quem se cadastra vira o administrador e convida o resto da equipe depois."
      ficha={(
        <Ficha
          evento={form.organizacao || 'Sua organização'}
          itens={['1x Conta nova']}
          codigo="A1-001"
          operador={`Cx 1 - ${form.nome.split(' ')[0] || 'Voce'}`}
          canhoto={form.nome || 'Seu nome'}
        />
      )}
    >
      <form onSubmit={enviar} className="flex flex-col gap-5" noValidate>
        {erro && <Aviso tom="perigo">{erro}</Aviso>}
        <Campo rotulo="Nome da organização" erro={erros.organizacao} ajuda="Aparece no painel. O nome de cada evento você define depois.">
          {({ id, invalido, descricao }) => <Entrada id={id} invalido={invalido} descricao={descricao} autoComplete="organization" value={form.organizacao} onChange={campo('organizacao')} placeholder="Paróquia São Benedito" />}
        </Campo>
        <Campo rotulo="Seu nome" erro={erros.nome}>
          {({ id, invalido }) => <Entrada id={id} invalido={invalido} autoComplete="name" value={form.nome} onChange={campo('nome')} />}
        </Campo>
        <Campo rotulo="E-mail" erro={erros.email} ajuda="Enviamos um código para confirmar.">
          {({ id, invalido, descricao }) => <Entrada id={id} invalido={invalido} descricao={descricao} type="email" autoComplete="email" value={form.email} onChange={campo('email')} />}
        </Campo>
        <Campo rotulo="Senha" erro={erros.senha} ajuda="Pelo menos 8 caracteres.">
          {({ id, invalido, descricao }) => <Senha id={id} invalido={invalido} descricao={descricao} autoComplete="new-password" value={form.senha} onChange={campo('senha')} />}
        </Campo>
        <Botao type="submit" tamanho="lg" carregando={ocupado} disabled={!pronto}>Criar conta</Botao>
        <p className="border-t-2 border-tinta pt-5 text-[0.95rem]">Já tem conta? <Link to="/login" className={link}>Entrar</Link></p>
      </form>
    </AuthLayout>
  );
}

/* ---------------------------------------------------------------- verificação do e-mail */

export function VerificarContaPage() {
  const { usuario, entrar } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [email, setEmail] = useState(params.get('email') ?? '');
  const [codigo, setCodigo] = useState('');
  const [erro, setErro] = useState(null);
  const [aviso, setAviso] = useState(params.get('reenviado') ? 'Enviamos um código novo.' : null);
  const [ocupado, setOcupado] = useState(false);
  const [espera, reiniciarEspera] = useEspera(ESPERA_REENVIO);
  const emailFixo = Boolean(params.get('email'));
  if (usuario) return <Navigate to="/" replace />;

  const enviar = async (e) => {
    e.preventDefault();
    setOcupado(true); setErro(null);
    try {
      entrar(await Auth.verificarConta(email.trim(), codigo));
      navigate('/', { replace: true });
    } catch (err) {
      setErro(err.status === 409 ? 'Esta conta já foi confirmada. Entre com o seu e-mail e senha.' : mensagemDeErro(err));
      setCodigo('');
    } finally { setOcupado(false); }
  };

  const reenviar = async () => {
    setErro(null);
    try { await Auth.reenviarCodigo(email.trim()); setAviso('Enviamos um código novo. O anterior deixou de valer.'); reiniciarEspera(); } catch (err) { setErro(mensagemDeErro(err)); }
  };

  return (
    <AuthLayout
      titulo="Confirme seu e-mail"
      subtitulo={emailFixo ? `Digite o código de 6 dígitos que enviamos para ${email}. Ele vale por 15 minutos.` : 'Digite o e-mail cadastrado e o código de 6 dígitos que enviamos.'}
      ficha={<Ficha evento="Confirmacao de conta" itens={['1x Codigo de acesso']} codigo={codigo.padEnd(6, '_').replace(/ /g, '_')} destaque={codigo.trim().length} qr={false} canhoto="Confira seu e-mail" />}
    >
      <form onSubmit={enviar} className="flex flex-col gap-5" noValidate>
        {erro && <Aviso tom="perigo">{erro}</Aviso>}
        {aviso && !erro && <Aviso tom="ok">{aviso}</Aviso>}
        {!emailFixo && <Campo rotulo="E-mail">{({ id }) => <Entrada id={id} type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />}</Campo>}
        <Campo rotulo="Código" ajuda="Não chegou? Confira a caixa de spam.">
          {({ id, descricao }) => <CodigoInput idPrimeiro={id} descricao={descricao} value={codigo} onChange={setCodigo} invalido={Boolean(erro)} />}
        </Campo>
        <Botao type="submit" tamanho="lg" carregando={ocupado} disabled={!codigoCompleto(codigo) || !email.trim()}>Confirmar e entrar</Botao>
        <Botao variante="fantasma" className="self-start px-0 hover:bg-transparent" disabled={espera > 0 || !email.trim()} onClick={reenviar}>
          {espera > 0 ? `Reenviar código em ${espera} s` : 'Reenviar código'}
        </Botao>
        <p className="border-t-2 border-tinta pt-5 text-[0.95rem]"><Link to="/login" className={link}>Voltar para o login</Link></p>
      </form>
    </AuthLayout>
  );
}

/* ---------------------------------------------------------------- esqueci a senha (pede o código e troca a senha) */

export function EsqueciSenhaPage() {
  const navigate = useNavigate();
  const [etapa, setEtapa] = useState('email'); // email → codigo
  const [email, setEmail] = useState('');
  const [codigo, setCodigo] = useState('');
  const [senha, setSenha] = useState({ nova: '', repetir: '' });
  const [erro, setErro] = useState(null);
  const [ocupado, setOcupado] = useState(false);
  const [espera, reiniciarEspera] = useEspera();
  const diferentes = senha.repetir && senha.nova !== senha.repetir;

  const pedirCodigo = async (e) => {
    e?.preventDefault();
    setOcupado(true); setErro(null);
    try { await Auth.esqueciSenha(email.trim()); setEtapa('codigo'); reiniciarEspera(); } catch (err) { setErro(mensagemDeErro(err)); } finally { setOcupado(false); }
  };

  const trocar = async (e) => {
    e.preventDefault();
    setOcupado(true); setErro(null);
    try {
      await Auth.redefinirSenha(email.trim(), codigo, senha.nova);
      navigate('/login', { replace: true, state: { senhaTrocada: true } });
    } catch (err) { setErro(mensagemDeErro(err)); setCodigo(''); } finally { setOcupado(false); }
  };

  return (
    <AuthLayout
      titulo={etapa === 'email' ? 'Esqueci a senha' : 'Crie a nova senha'}
      subtitulo={etapa === 'email'
        ? 'Informe o e-mail da sua conta. Se ele estiver cadastrado, enviamos um código para criar uma senha nova.'
        : `Se ${email} tiver conta, o código já está a caminho. Ele vale por 15 minutos.`}
      ficha={<Ficha evento="Nova senha" itens={['1x Troca de senha']} codigo={etapa === 'email' ? 'S1-001' : codigo.padEnd(6, '_').replace(/ /g, '_')} destaque={codigo.trim().length} qr={false} canhoto="Guarde bem a senha" />}
    >
      {etapa === 'email' ? (
        <form onSubmit={pedirCodigo} className="flex flex-col gap-5" noValidate>
          {erro && <Aviso tom="perigo">{erro}</Aviso>}
          <Campo rotulo="E-mail">{({ id }) => <Entrada id={id} type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />}</Campo>
          <Botao type="submit" tamanho="lg" carregando={ocupado} disabled={!email.trim()}>Enviar código</Botao>
          <p className="border-t-2 border-tinta pt-5 text-[0.95rem]"><Link to="/login" className={link}>Voltar para o login</Link></p>
        </form>
      ) : (
        <form onSubmit={trocar} className="flex flex-col gap-5" noValidate>
          {erro && <Aviso tom="perigo">{erro}</Aviso>}
          <Campo rotulo="Código">{({ id }) => <CodigoInput idPrimeiro={id} value={codigo} onChange={setCodigo} invalido={Boolean(erro)} />}</Campo>
          <Campo rotulo="Nova senha" ajuda="Pelo menos 8 caracteres.">{({ id, descricao }) => <Senha id={id} descricao={descricao} autoComplete="new-password" value={senha.nova} onChange={(e) => setSenha({ ...senha, nova: e.target.value })} />}</Campo>
          <Campo rotulo="Repita a nova senha" erro={diferentes ? 'As senhas não são iguais.' : null}>{({ id, invalido, descricao }) => <Senha id={id} invalido={invalido} descricao={descricao} autoComplete="new-password" value={senha.repetir} onChange={(e) => setSenha({ ...senha, repetir: e.target.value })} />}</Campo>
          <Botao type="submit" tamanho="lg" carregando={ocupado} disabled={!codigoCompleto(codigo) || senha.nova.length < 8 || senha.nova !== senha.repetir}>Salvar nova senha</Botao>
          <Botao variante="fantasma" className="self-start px-0 hover:bg-transparent" disabled={espera > 0} onClick={() => pedirCodigo()}>
            {espera > 0 ? `Reenviar código em ${espera} s` : 'Reenviar código'}
          </Botao>
          <p className="border-t-2 border-tinta pt-5 text-[0.95rem]"><button type="button" className={link} onClick={() => { setEtapa('email'); setErro(null); setCodigo(''); }}>Usar outro e-mail</button></p>
        </form>
      )}
    </AuthLayout>
  );
}

/* ---------------------------------------------------------------- convite */

export function ConvitePage() {
  const { token } = useParams();
  const { usuario, entrar, sair } = useAuth();
  const navigate = useNavigate();
  const [convite, setConvite] = useState(null);
  const [estado, setEstado] = useState('carregando'); // carregando | ok | invalido
  const [form, setForm] = useState({ nome: '', senha: '', repetir: '' });
  const [erro, setErro] = useState(null);
  const [ocupado, setOcupado] = useState(false);
  const pedido = useRef(false);

  useEffect(() => {
    if (pedido.current) return;
    pedido.current = true;
    Auth.convite(token)
      .then((c) => { setConvite(c); setForm((f) => ({ ...f, nome: c.nome })); setEstado('ok'); })
      .catch(() => setEstado('invalido'));
  }, [token]);

  const aceitar = async (e) => {
    e.preventDefault();
    setOcupado(true); setErro(null);
    try {
      entrar(await Auth.aceitarConvite(token, { nome: form.nome.trim(), senha: form.senha }));
      navigate('/', { replace: true });
    } catch (err) { setErro(mensagemDeErro(err)); } finally { setOcupado(false); }
  };
  const diferentes = form.repetir && form.senha !== form.repetir;

  if (estado === 'carregando') return <AuthLayout titulo="Convite"><Carregando rotulo="Abrindo o convite…" /></AuthLayout>;
  if (estado === 'invalido') {
    return (
      <AuthLayout titulo="Convite indisponível" subtitulo="O link expirou, já foi usado ou foi cancelado. Peça a quem convidou para enviar um convite novo.">
        <Link to="/login" className={link}>Ir para o login</Link>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      titulo={`Entre na equipe de ${convite.organizacao}`}
      subtitulo={`Você foi convidado com o perfil ${nomeDoPerfil(convite.perfil).toLowerCase()}. ${PERFIS[convite.perfil]?.descricao ?? ''}`}
      ficha={<Ficha evento={convite.organizacao} itens={[`1x Perfil ${nomeDoPerfil(convite.perfil)}`]} codigo="C1-001" operador={`Cx 1 - ${form.nome.split(' ')[0] || 'Voce'}`} canhoto={form.nome || convite.nome} />}
    >
      <form onSubmit={aceitar} className="flex flex-col gap-5" noValidate>
        {usuario && (
          <Aviso tom="aviso">
            Você está conectado como {usuario.email}. <button type="button" className="underline" onClick={sair}>Sair</button> para aceitar este convite com {convite.email}.
          </Aviso>
        )}
        {erro && <Aviso tom="perigo">{erro}</Aviso>}
        <Campo rotulo="E-mail">{({ id }) => <Entrada id={id} value={convite.email} disabled readOnly />}</Campo>
        <Campo rotulo="Seu nome">{({ id }) => <Entrada id={id} autoComplete="name" value={form.nome} onChange={(e) => setForm({ ...form, nome: e.target.value })} />}</Campo>
        <Campo rotulo="Crie uma senha" ajuda="Pelo menos 8 caracteres.">{({ id, descricao }) => <Senha id={id} descricao={descricao} autoComplete="new-password" value={form.senha} onChange={(e) => setForm({ ...form, senha: e.target.value })} />}</Campo>
        <Campo rotulo="Repita a senha" erro={diferentes ? 'As senhas não são iguais.' : null}>{({ id, invalido, descricao }) => <Senha id={id} invalido={invalido} descricao={descricao} autoComplete="new-password" value={form.repetir} onChange={(e) => setForm({ ...form, repetir: e.target.value })} />}</Campo>
        <Botao type="submit" tamanho="lg" carregando={ocupado} disabled={Boolean(usuario) || !form.nome.trim() || form.senha.length < 8 || form.senha !== form.repetir}>Aceitar convite e entrar</Botao>
      </form>
    </AuthLayout>
  );
}
