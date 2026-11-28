import { useCallback, useEffect, useState } from 'react';
import { Cardapio } from '../api/index.js';
import { errosDeCampo, mensagemDeErro } from '../api/client.js';
import { Cabecalho, Chave, DinheiroInput, Prefixo } from '../components/campos.jsx';
import { Aviso, Botao, Campo, Carregando, Entrada, cx } from '../components/ui.jsx';
import { reais } from '../lib/dinheiro.js';
import { sugerirCodigoItem, sugerirNomeImpressao, sugerirPrefixo } from '../lib/codigos.js';

export const TIPOS = {
  preparo: { nome: 'Preparo', texto: 'Feito na hora a partir da ficha. Sai com canhoto para chamar o cliente.' },
  pronta_entrega: { nome: 'Pronta entrega', texto: 'Entregue na troca da ficha, sem canhoto.' },
};
export const MODOS = {
  unica: { nome: 'Ficha única', texto: 'Tudo do setor numa ficha só.' },
  individual: { nome: 'Uma ficha por unidade', texto: '3 cervejas saem em 3 fichas.' },
};
const SUGESTAO = [
  { nome: 'Lanches', prefixo: 'L', tipo: 'preparo' },
  { nome: 'Bebidas', prefixo: 'B', tipo: 'pronta_entrega' },
  { nome: 'Doces', prefixo: 'D', tipo: 'pronta_entrega' },
];

function Opcoes({ legenda, valor, opcoes, onChange }) {
  return (
    <fieldset>
      <legend className="text-sm font-semibold">{legenda}</legend>
      <div className="mt-2 grid gap-2 sm:grid-cols-2">
        {Object.entries(opcoes).map(([v, o]) => (
          <label key={v} className={cx('flex cursor-pointer gap-2 rounded-md border-2 p-3', valor === v ? 'border-laranja bg-laranja-suave' : 'border-fio hover:border-tinta')}>
            <input type="radio" checked={valor === v} onChange={() => onChange(v)} className="mt-1 accent-[var(--laranja)]" />
            <span><span className="block font-bold">{o.nome}</span><span className="text-sm text-tinta-2">{o.texto}</span></span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function FormSetor({ inicial, usados, onSalvar, onCancelar }) {
  const [form, setForm] = useState(inicial ?? { nome: '', prefixo: '', tipo: 'pronta_entrega', modo_padrao: 'individual' });
  const [prefixoManual, setPrefixoManual] = useState(Boolean(inicial));
  const [erros, setErros] = useState({});
  const [erro, setErro] = useState(null);
  const [ocupado, setOcupado] = useState(false);

  const mudarNome = (nome) => setForm((f) => ({ ...f, nome, prefixo: prefixoManual ? f.prefixo : sugerirPrefixo(nome, usados) }));
  const mudarTipo = (tipo) => setForm((f) => ({ ...f, tipo, modo_padrao: inicial ? f.modo_padrao : (tipo === 'preparo' ? 'unica' : 'individual') }));

  const salvar = async (e) => {
    e.preventDefault();
    setOcupado(true); setErro(null); setErros({});
    try { await onSalvar({ ...form, nome: form.nome.trim() }); } catch (err) {
      const c = errosDeCampo(err); setErros(c);
      setErro(err.status === 409 ? `A letra ${form.prefixo} já é de outro setor.` : Object.keys(c).length ? null : mensagemDeErro(err));
    } finally { setOcupado(false); }
  };

  return (
    <form onSubmit={salvar} className="flex flex-col gap-5 rounded-lg border-2 border-tinta bg-papel p-5" noValidate>
      <h2 className="titulo text-2xl">{inicial ? `Editar ${inicial.nome}` : 'Novo setor'}</h2>
      {erro && <Aviso tom="perigo">{erro}</Aviso>}
      <div className="grid gap-5 sm:grid-cols-[minmax(0,1fr)_9rem]">
        <Campo rotulo="Nome" erro={erros.nome}>{({ id, invalido }) => <Entrada id={id} invalido={invalido} value={form.nome} onChange={(e) => mudarNome(e.target.value)} placeholder="Lanches" />}</Campo>
        <Campo rotulo="Letra na ficha" erro={erros.prefixo} ajuda="L2-027">
          {({ id, invalido, descricao }) => (
            <Entrada id={id} invalido={invalido} descricao={descricao} maxLength={1} className="text-center font-mono text-xl font-bold uppercase" value={form.prefixo}
              onChange={(e) => { setPrefixoManual(true); setForm({ ...form, prefixo: e.target.value.toUpperCase().replace(/[^A-Z]/g, '') }); }} />
          )}
        </Campo>
      </div>
      <Opcoes legenda="Como é entregue" valor={form.tipo} opcoes={TIPOS} onChange={mudarTipo} />
      <Opcoes legenda="Como as fichas saem, por padrão" valor={form.modo_padrao} opcoes={MODOS} onChange={(modo_padrao) => setForm({ ...form, modo_padrao })} />
      <div className="flex gap-3">
        <Botao type="submit" carregando={ocupado} disabled={!form.nome.trim() || !form.prefixo}>{inicial ? 'Salvar setor' : 'Criar setor'}</Botao>
        <Botao variante="secundario" onClick={onCancelar}>Cancelar</Botao>
      </div>
    </form>
  );
}

function LinhaItem({ item, onMudou, onErro }) {
  const [editando, setEditando] = useState(false);
  const [form, setForm] = useState(item);
  const [ocupado, setOcupado] = useState(false);

  const salvar = async (dados) => {
    setOcupado(true);
    try { await Cardapio.alterarItem(item.id, dados); setEditando(false); await onMudou(); } catch (err) {
      onErro(err.status === 409 ? `O código ${dados.codigo ?? item.codigo} já é de outro item.` : mensagemDeErro(err));
    } finally { setOcupado(false); }
  };
  const excluir = async () => {
    setOcupado(true);
    try { await Cardapio.excluirItem(item.id); await onMudou(); } catch (err) { onErro(mensagemDeErro(err)); setOcupado(false); }
  };

  if (editando) {
    return (
      <li className="grid gap-3 bg-laranja-suave/50 px-4 py-4 sm:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_6rem_8rem] sm:items-end">
        <Campo rotulo="Nome">{({ id }) => <Entrada id={id} value={form.nome} onChange={(e) => setForm({ ...form, nome: e.target.value })} />}</Campo>
        <Campo rotulo="Como sai na ficha">{({ id }) => <Entrada id={id} className="font-mono uppercase" maxLength={20} value={form.nome_impressao} onChange={(e) => setForm({ ...form, nome_impressao: e.target.value.toUpperCase() })} />}</Campo>
        <Campo rotulo="Código">{({ id }) => <Entrada id={id} className="font-mono uppercase" maxLength={8} value={form.codigo} onChange={(e) => setForm({ ...form, codigo: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '') })} />}</Campo>
        <Campo rotulo="Preço">{({ id }) => <DinheiroInput id={id} value={form.preco_centavos} onChange={(c) => setForm({ ...form, preco_centavos: c })} />}</Campo>
        <div className="flex flex-wrap gap-2 sm:col-span-4">
          <Botao tamanho="sm" carregando={ocupado} disabled={!form.nome.trim() || !form.codigo || !form.nome_impressao.trim() || form.preco_centavos == null}
            onClick={() => salvar({ nome: form.nome.trim(), nome_impressao: form.nome_impressao.trim(), codigo: form.codigo, preco_centavos: form.preco_centavos })}>Salvar</Botao>
          <Botao tamanho="sm" variante="secundario" onClick={() => { setForm(item); setEditando(false); }}>Cancelar</Botao>
          <Botao tamanho="sm" variante="perigo" className="sm:ml-auto" disabled={ocupado} onClick={excluir}>Excluir item</Botao>
        </div>
      </li>
    );
  }

  return (
    <li className={cx('grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 px-4 py-3 sm:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_5rem_7rem_auto_auto]', !item.ativo && 'text-tinta-2')}>
      <span className="font-semibold">{item.nome}{!item.ativo && <span className="ml-2 text-sm font-normal">(fora de uso)</span>}</span>
      <span className="hidden font-mono text-sm sm:block">{item.nome_impressao}</span>
      <span className="hidden font-mono text-sm text-tinta-2 sm:block">{item.codigo}</span>
      <span className="text-right font-semibold tabular-nums">{reais(item.preco_centavos)}</span>
      <span className="hidden sm:block"><Chave rotulo={`${item.nome} em uso`} ligado={item.ativo} disabled={ocupado} onChange={(ativo) => salvar({ ativo })} /></span>
      <Botao tamanho="sm" variante="fantasma" className="col-start-2 sm:col-start-auto" onClick={() => setEditando(true)} aria-label={`Editar ${item.nome}`}>Editar</Botao>
    </li>
  );
}

function NovoItem({ setor, codigos, onCriado }) {
  const vazio = { nome: '', preco_centavos: null, codigo: '' };
  const [form, setForm] = useState(vazio);
  const [codigoManual, setCodigoManual] = useState(false);
  const [erro, setErro] = useState(null);
  const [ocupado, setOcupado] = useState(false);

  const criar = async (e) => {
    e.preventDefault();
    setOcupado(true); setErro(null);
    try {
      await Cardapio.criarItem(setor.id, { nome: form.nome.trim(), nome_impressao: sugerirNomeImpressao(form.nome) || form.codigo, codigo: form.codigo, preco_centavos: form.preco_centavos });
      setForm(vazio); setCodigoManual(false);
      await onCriado();
    } catch (err) { setErro(err.status === 409 ? `O código ${form.codigo} já é de outro item. Troque o código.` : mensagemDeErro(err)); } finally { setOcupado(false); }
  };

  return (
    <form onSubmit={criar} className="border-t-2 border-dashed border-fio px-4 py-4" noValidate>
      {erro && <Aviso tom="perigo" className="mb-3">{erro}</Aviso>}
      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_6rem_8rem_auto] sm:items-end">
        <Campo rotulo={`Novo item em ${setor.nome}`}>
          {({ id }) => <Entrada id={id} value={form.nome} placeholder={setor.tipo === 'preparo' ? 'X-Burger' : 'Refrigerante'}
            onChange={(e) => setForm({ ...form, nome: e.target.value, codigo: codigoManual ? form.codigo : sugerirCodigoItem(e.target.value, codigos) })} />}
        </Campo>
        <Campo rotulo="Código">
          {({ id }) => <Entrada id={id} className="font-mono uppercase" maxLength={8} value={form.codigo}
            onChange={(e) => { setCodigoManual(true); setForm({ ...form, codigo: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '') }); }} />}
        </Campo>
        <Campo rotulo="Preço">{({ id }) => <DinheiroInput id={id} value={form.preco_centavos} onChange={(c) => setForm({ ...form, preco_centavos: c })} />}</Campo>
        <Botao type="submit" carregando={ocupado} disabled={!form.nome.trim() || !form.codigo || form.preco_centavos == null}>Adicionar</Botao>
      </div>
    </form>
  );
}

export default function CardapioPage() {
  const [setores, setSetores] = useState(null);
  const [erro, setErro] = useState(null);
  const [novoSetor, setNovoSetor] = useState(false);
  const [editandoSetor, setEditandoSetor] = useState(null);
  const [ocupado, setOcupado] = useState(false);

  const carregar = useCallback(async () => {
    try { setSetores((await Cardapio.obter()).setores); } catch (err) { setErro(mensagemDeErro(err)); setSetores([]); }
  }, []);
  useEffect(() => { carregar(); }, [carregar]);

  if (!setores) return <Carregando />;
  const usados = setores.map((s) => s.prefixo);
  const codigos = setores.flatMap((s) => s.itens.map((i) => i.codigo));

  const comecar = async () => {
    setOcupado(true); setErro(null);
    try { for (const [ordem, s] of SUGESTAO.entries()) if (!usados.includes(s.prefixo)) await Cardapio.criarSetor({ ...s, ordem }); await carregar(); } catch (err) { setErro(mensagemDeErro(err)); } finally { setOcupado(false); }
  };
  const excluirSetor = async (s) => {
    if (!window.confirm(`Excluir o setor ${s.nome} e os ${s.itens.length} itens dele? Eventos já montados não mudam.`)) return;
    try { await Cardapio.excluirSetor(s.id); await carregar(); } catch (err) { setErro(mensagemDeErro(err)); }
  };

  return (
    <div className="max-w-5xl">
      <Cabecalho titulo="Cardápio" acoes={!novoSetor && setores.length > 0 && <Botao variante="secundario" onClick={() => setNovoSetor(true)}>Novo setor</Botao>}>
        A base de todos os eventos. Ao criar um evento você escolhe o que entra e pode mudar o preço só nele.
        Mudar o cardápio depois não altera eventos já montados.
      </Cabecalho>

      {erro && <Aviso tom="perigo" className="mt-6">{erro}</Aviso>}

      {setores.length === 0 && !novoSetor && (
        <div className="mt-8 rounded-lg border-2 border-tinta bg-papel p-6">
          <h2 className="titulo text-3xl">Comece pelos setores</h2>
          <p className="mt-2 max-w-xl text-tinta-2">
            Setor é cada balcão de retirada. A letra dele abre o código da ficha: L2-027 é a ficha 27 do caixa 2 no setor Lanches.
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <Botao carregando={ocupado} onClick={comecar}>Começar com Lanches, Bebidas e Doces</Botao>
            <Botao variante="secundario" onClick={() => setNovoSetor(true)}>Criar setor do zero</Botao>
          </div>
        </div>
      )}

      {novoSetor && (
        <div className="mt-8">
          <FormSetor usados={usados} onCancelar={() => setNovoSetor(false)} onSalvar={async (d) => { await Cardapio.criarSetor({ ...d, ordem: setores.length }); setNovoSetor(false); await carregar(); }} />
        </div>
      )}

      <div className="mt-8 flex flex-col gap-8">
        {setores.map((s) => (editandoSetor === s.id ? (
          <FormSetor key={s.id} inicial={s} usados={usados.filter((p) => p !== s.prefixo)} onCancelar={() => setEditandoSetor(null)}
            onSalvar={async (d) => { await Cardapio.alterarSetor(s.id, { nome: d.nome, prefixo: d.prefixo, tipo: d.tipo, modo_padrao: d.modo_padrao }); setEditandoSetor(null); await carregar(); }} />
        ) : (
          <section key={s.id} aria-labelledby={`setor-${s.id}`} className="overflow-hidden rounded-lg border-2 border-tinta bg-papel">
            <header className="flex flex-wrap items-center gap-4 border-b-2 border-tinta px-4 py-4">
              <Prefixo letra={s.prefixo} grande />
              <div className="min-w-[12rem] flex-1">
                <h2 id={`setor-${s.id}`} className="titulo text-3xl">{s.nome}</h2>
                <p className="text-sm text-tinta-2">{TIPOS[s.tipo].nome}. {MODOS[s.modo_padrao].nome} por padrão.</p>
              </div>
              <div className="flex w-full gap-2 sm:w-auto">
                <Botao tamanho="sm" variante="secundario" onClick={() => setEditandoSetor(s.id)}>Editar setor</Botao>
                <Botao tamanho="sm" variante="fantasma" onClick={() => excluirSetor(s)}>Excluir</Botao>
              </div>
            </header>
            {s.itens.length > 0 ? (
              <>
                <div aria-hidden className="hidden grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_5rem_7rem_auto_auto] gap-x-4 px-4 pt-3 text-xs font-bold text-tinta-2 sm:grid">
                  <span>Item</span><span>Na ficha</span><span>Código</span><span className="text-right">Preço</span><span>Em uso</span><span className="w-16" />
                </div>
                <ul className="divide-y divide-fio">
                  {s.itens.map((i) => <LinhaItem key={i.id} item={i} onMudou={carregar} onErro={setErro} />)}
                </ul>
              </>
            ) : <p className="px-4 pt-4 text-tinta-2">Nenhum item ainda.</p>}
            <NovoItem setor={s} codigos={codigos} onCriado={carregar} />
          </section>
        )))}
      </div>
    </div>
  );
}
