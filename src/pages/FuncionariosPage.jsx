import { useCallback, useEffect, useState } from 'react';
import { Operadores } from '../api/index.js';
import { errosDeCampo, mensagemDeErro } from '../api/client.js';
import { Cabecalho, Chave } from '../components/campos.jsx';
import { Aviso, Botao, Campo, Carregando, Entrada, cx } from '../components/ui.jsx';

const PAPEIS = {
  operador: { nome: 'Operador', texto: 'Vende no caixa e dá baixa no balcão.' },
  supervisor: { nome: 'Supervisor', texto: 'Também autoriza cancelamento e 2ª via com o PIN dele.' },
};
const soDigitos = (t) => t.replace(/\D/g, '').slice(0, 6);

function FormFuncionario({ inicial, onSalvar, onCancelar }) {
  const [form, setForm] = useState({ nome: inicial?.nome ?? '', papel: inicial?.papel ?? 'operador', pin: '' });
  const [erros, setErros] = useState({});
  const [erro, setErro] = useState(null);
  const [ocupado, setOcupado] = useState(false);
  const pinOk = inicial ? form.pin === '' || form.pin.length >= 4 : form.pin.length >= 4;

  const salvar = async (e) => {
    e.preventDefault();
    setOcupado(true); setErro(null); setErros({});
    try {
      await onSalvar({ nome: form.nome.trim(), papel: form.papel, ...(form.pin ? { pin: form.pin } : {}) });
    } catch (err) {
      const c = errosDeCampo(err); setErros(c);
      if (!Object.keys(c).length) setErro(mensagemDeErro(err));
    } finally { setOcupado(false); }
  };

  return (
    <form onSubmit={salvar} className="flex flex-col gap-5 rounded-lg border-2 border-tinta bg-papel p-5" noValidate>
      <h2 className="titulo text-2xl">{inicial ? `Editar ${inicial.nome}` : 'Novo funcionário'}</h2>
      {erro && <Aviso tom="perigo">{erro}</Aviso>}
      <div className="grid gap-5 sm:grid-cols-[minmax(0,1fr)_11rem]">
        <Campo rotulo="Nome" erro={erros.nome} ajuda="Sai na ficha ao lado do número do caixa.">
          {({ id, invalido, descricao }) => <Entrada id={id} invalido={invalido} descricao={descricao} maxLength={60} value={form.nome} onChange={(e) => setForm({ ...form, nome: e.target.value })} />}
        </Campo>
        <Campo rotulo={inicial ? 'Novo PIN' : 'PIN'} erro={erros.pin} ajuda={inicial ? 'Deixe vazio para manter.' : 'De 4 a 6 números.'}>
          {({ id, invalido, descricao }) => <Entrada id={id} invalido={invalido} descricao={descricao} inputMode="numeric" autoComplete="off" className="text-center font-mono text-xl tracking-[0.4em]" value={form.pin} onChange={(e) => setForm({ ...form, pin: soDigitos(e.target.value) })} />}
        </Campo>
      </div>
      <fieldset>
        <legend className="text-sm font-semibold">Função</legend>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          {Object.entries(PAPEIS).map(([v, p]) => (
            <label key={v} className={cx('flex cursor-pointer gap-2 rounded-md border-2 p-3', form.papel === v ? 'border-laranja bg-laranja-suave' : 'border-fio hover:border-tinta')}>
              <input type="radio" checked={form.papel === v} onChange={() => setForm({ ...form, papel: v })} className="mt-1 accent-[var(--laranja)]" />
              <span><span className="block font-bold">{p.nome}</span><span className="text-sm text-tinta-2">{p.texto}</span></span>
            </label>
          ))}
        </div>
      </fieldset>
      <div className="flex gap-3">
        <Botao type="submit" carregando={ocupado} disabled={!form.nome.trim() || !pinOk}>{inicial ? 'Salvar' : 'Cadastrar'}</Botao>
        <Botao variante="secundario" onClick={onCancelar}>Cancelar</Botao>
      </div>
    </form>
  );
}

export default function FuncionariosPage() {
  const [lista, setLista] = useState(null);
  const [novo, setNovo] = useState(false);
  const [editando, setEditando] = useState(null);
  const [msg, setMsg] = useState(null);

  const carregar = useCallback(async () => {
    try { setLista(await Operadores.listar()); } catch (err) { setMsg({ tom: 'perigo', texto: mensagemDeErro(err) }); setLista([]); }
  }, []);
  useEffect(() => { carregar(); }, [carregar]);
  if (!lista) return <Carregando />;

  const excluir = async (o) => {
    setMsg(null);
    try { await Operadores.excluir(o.id); setMsg({ tom: 'ok', texto: `${o.nome} foi excluído.` }); await carregar(); } catch (err) {
      setMsg({ tom: 'perigo', texto: err.status === 409 ? `${o.nome} já registrou vendas ou baixas e não pode ser excluído. Desative em vez de excluir.` : mensagemDeErro(err) });
    }
  };
  const ativar = async (o, ativo) => {
    setMsg(null);
    try { await Operadores.alterar(o.id, { ativo }); await carregar(); } catch (err) { setMsg({ tom: 'perigo', texto: mensagemDeErro(err) }); }
  };

  return (
    <div className="max-w-4xl">
      <Cabecalho titulo="Funcionários" acoes={!novo && <Botao onClick={() => { setNovo(true); setEditando(null); }}>Cadastrar funcionário</Botao>}>
        Quem opera caixa e balcão. Entra no app escolhendo o nome e digitando o PIN, mesmo sem internet.
        Vale para todos os eventos da organização.
      </Cabecalho>
      {msg && <Aviso tom={msg.tom} className="mt-6">{msg.texto}</Aviso>}
      {novo && (
        <div className="mt-6">
          <FormFuncionario onCancelar={() => setNovo(false)} onSalvar={async (d) => { await Operadores.criar(d); setNovo(false); setMsg({ tom: 'ok', texto: `${d.nome} cadastrado.` }); await carregar(); }} />
        </div>
      )}

      {lista.length === 0 && !novo ? (
        <p className="mt-8 rounded-lg border-2 border-dashed border-tinta bg-papel p-5 text-tinta-2">Ninguém cadastrado. Cadastre ao menos um operador para vender e um supervisor para autorizar cancelamentos.</p>
      ) : (
        <ul className="mt-8 flex flex-col gap-3">
          {lista.map((o) => (editando === o.id ? (
            <li key={o.id}>
              <FormFuncionario inicial={o} onCancelar={() => setEditando(null)}
                onSalvar={async (d) => { await Operadores.alterar(o.id, d); setEditando(null); setMsg({ tom: 'ok', texto: `${d.nome} atualizado.` }); await carregar(); }} />
            </li>
          ) : (
            <li key={o.id} className={cx('flex flex-wrap items-center gap-4 rounded-lg border-2 border-tinta bg-papel px-4 py-3', !o.ativo && 'border-fio text-tinta-2')}>
              <span aria-hidden className={cx('titulo flex size-11 items-center justify-center rounded-full text-xl', o.papel === 'supervisor' ? 'bg-tinta text-papel' : 'bg-papel-2 text-tinta')}>
                {o.nome.trim()[0]?.toUpperCase()}
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{o.nome}</p>
                <p className="text-sm text-tinta-2">{PAPEIS[o.papel].nome}{!o.ativo && ', desativado'}</p>
              </div>
              <Chave rotulo={`${o.nome} ativo`} ligado={o.ativo} onChange={(v) => ativar(o, v)} />
              <Botao tamanho="sm" variante="secundario" onClick={() => { setEditando(o.id); setNovo(false); }}>Editar</Botao>
              <Botao tamanho="sm" variante="fantasma" onClick={() => excluir(o)}>Excluir</Botao>
            </li>
          )))}
        </ul>
      )}
    </div>
  );
}
