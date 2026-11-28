import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { Cardapio, Eventos } from '../api/index.js';
import { errosDeCampo, mensagemDeErro } from '../api/client.js';
import { Chave, DinheiroInput, Prefixo } from '../components/campos.jsx';
import EventoForm, { dadosIniciais } from '../components/EventoForm.jsx';
import { Aviso, Botao, Carregando, cx } from '../components/ui.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { reais } from '../lib/dinheiro.js';
import { STATUS } from '../lib/eventos.js';
import { descreverPeriodo, diasDoEvento, montarPeriodo } from '../lib/periodo.js';
import { EscolhaCardapio } from './NovoEventoPage.jsx';
import PagamentoEvento from '../components/PagamentoEvento.jsx';
import AparelhosEvento from '../components/AparelhosEvento.jsx';
import { situacaoDaCompra } from '../lib/compras.js';
import { SeloStatus } from './EventosPage.jsx';
import { MODOS, TIPOS } from './CardapioPage.jsx';

function ItemDoEvento({ item, editavel, podeExcluir, onMudou, onErro }) {
  const [preco, setPreco] = useState(item.preco_centavos);
  const [ocupado, setOcupado] = useState(false);
  const mudou = preco != null && preco !== item.preco_centavos;

  const salvar = async (dados) => {
    setOcupado(true);
    try { await Eventos.alterarItem(item.id, dados); await onMudou(); } catch (err) { onErro(mensagemDeErro(err)); } finally { setOcupado(false); }
  };
  const excluir = async () => {
    setOcupado(true);
    try { await Eventos.excluirItem(item.id); await onMudou(); } catch (err) { onErro(mensagemDeErro(err)); setOcupado(false); }
  };

  return (
    <li className={cx('flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3', !item.ativo && 'text-tinta-2')}>
      <div className="min-w-0 flex-1">
        <p className="font-semibold">{item.nome}{!item.ativo && <span className="ml-2 text-sm font-normal">(fora de venda)</span>}</p>
        <p className="font-mono text-sm text-tinta-2">{item.nome_impressao}<span className="ml-3">{item.codigo}</span></p>
      </div>
      {editavel ? (
        <>
          <DinheiroInput aria-label={`Preço de ${item.nome}`} compacto className="w-36" value={preco} onChange={setPreco} />
          {mudou && <Botao tamanho="sm" carregando={ocupado} onClick={() => salvar({ preco_centavos: preco })}>Salvar preço</Botao>}
          <Chave rotulo={`${item.nome} à venda`} ligado={item.ativo} disabled={ocupado} onChange={(ativo) => salvar({ ativo })} />
          {podeExcluir && <Botao tamanho="sm" variante="fantasma" disabled={ocupado} onClick={excluir} aria-label={`Tirar ${item.nome} do evento`}>Tirar</Botao>}
        </>
      ) : <span className="font-semibold tabular-nums">{reais(item.preco_centavos)}</span>}
    </li>
  );
}

export default function EventoPage() {
  const { id } = useParams();
  const { ehAdmin } = useAuth();
  const navigate = useNavigate();
  const local = useLocation();
  const [evento, setEvento] = useState(null);
  const [setores, setSetores] = useState([]);
  const [itens, setItens] = useState([]);
  const [cardapio, setCardapio] = useState([]);
  const [msg, setMsg] = useState(() => (local.state?.erroImportacao
    ? { tom: 'perigo', texto: `O evento foi criado, mas os itens não entraram: ${local.state.erroImportacao} Adicione abaixo.` }
    : local.state?.criado ? { tom: 'ok', texto: 'Evento criado. Confira o cardápio e ative quando for começar a vender.' } : null));
  const [editando, setEditando] = useState(false);
  const [dados, setDados] = useState(null);
  const [erros, setErros] = useState({});
  const [adicionando, setAdicionando] = useState(false);
  const [escolha, setEscolha] = useState({});
  const [ocupado, setOcupado] = useState(null);
  const [naoEncontrado, setNaoEncontrado] = useState(false);
  const [treino, setTreino] = useState(null); // { disponivel, limites }

  const carregar = useCallback(async () => {
    try {
      const [ev, st, it] = await Promise.all([Eventos.obter(id), Eventos.setores(id), Eventos.itens(id)]);
      setEvento(ev); setSetores(st); setItens(it);
    } catch (err) {
      if (err.status === 404 || err.status === 400) setNaoEncontrado(true);
      else setMsg({ tom: 'perigo', texto: mensagemDeErro(err) });
    }
  }, [id]);
  useEffect(() => { carregar(); }, [carregar]);
  // o aviso de "evento criado" vem no state da navegação; limpa para não voltar ao recarregar a página
  useEffect(() => { if (local.state) navigate(local.pathname, { replace: true, state: null }); }, [local.state, local.pathname, navigate]);
  useEffect(() => { if (ehAdmin) Cardapio.obter().then((c) => setCardapio(c.setores)).catch(() => {}); }, [ehAdmin]);
  useEffect(() => { if (ehAdmin) Eventos.treino().then(setTreino).catch(() => {}); }, [ehAdmin, evento?.treino]);

  if (naoEncontrado) return <div><Aviso tom="perigo">Evento não encontrado.</Aviso><Link to="/eventos" className="mt-4 inline-block font-semibold text-laranja-texto underline">Voltar para eventos</Link></div>;
  if (!evento) return <Carregando />;

  const editavel = ehAdmin && evento.status !== 'encerrado';
  const rascunho = evento.status === 'rascunho';
  const dias = diasDoEvento(evento.inicio, evento.fim);
  const codigosNoEvento = new Set(itens.map((i) => i.codigo));
  const situacao = situacaoDaCompra({ dias, diasContratados: evento.dias_contratados, caixasContratados: evento.caixas_contratados });
  const motivoNaoAtiva = itens.every((i) => !i.ativo) ? 'Coloque ao menos um item à venda.'
    : situacao === 'sem_datas' ? 'Defina os dias do evento.'
      : situacao !== 'ok' ? 'Compre os caixas-dia para ativar.' : null;
  const disponiveis = cardapio.reduce((n, s) => n + s.itens.filter((i) => !codigosNoEvento.has(i.codigo)).length, 0);

  const acao = async (chave, fn, ok) => {
    setOcupado(chave); setMsg(null);
    try { await fn(); if (ok) setMsg({ tom: 'ok', texto: ok }); await carregar(); } catch (err) { setMsg({ tom: 'perigo', texto: mensagemDeErro(err) }); } finally { setOcupado(null); }
  };

  const salvarDados = async (e) => {
    e.preventDefault();
    const periodo = montarPeriodo(dados);
    setOcupado('dados'); setMsg(null); setErros({});
    try {
      await Eventos.alterar(id, { nome: dados.nome.trim(), nome_curto: dados.nome_curto.trim(), qr_ativo: dados.qr_ativo, ...periodo });
      setEditando(false); setMsg({ tom: 'ok', texto: 'Dados do evento salvos.' }); await carregar();
    } catch (err) { setErros(errosDeCampo(err)); setMsg({ tom: 'perigo', texto: mensagemDeErro(err) }); } finally { setOcupado(null); }
  };

  const adicionar = () => acao('adicionar', async () => {
    const r = await Eventos.importarCardapio(id, Object.entries(escolha).map(([cid, preco_centavos]) => ({ id: cid, preco_centavos })));
    setAdicionando(false); setEscolha({});
    setMsg({ tom: 'ok', texto: `${r.itens_criados} ${r.itens_criados === 1 ? 'item adicionado' : 'itens adicionados'} ao evento.` });
  });

  const excluir = () => {
    if (!window.confirm(`Excluir o evento ${evento.nome}? Isso não pode ser desfeito.`)) return;
    acao('excluir', async () => { await Eventos.excluir(id); navigate('/eventos', { replace: true }); });
  };

  return (
    <div className="max-w-5xl">
      <Link to="/eventos" className="text-sm font-semibold text-laranja-texto underline underline-offset-4">Eventos</Link>
      <div className="mt-3 flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="titulo text-5xl">{evento.nome}</h1>
          <p className="mt-2 text-lg text-tinta-2">{descreverPeriodo(evento.inicio, evento.fim)}{dias > 0 && `. ${dias} ${dias === 1 ? 'dia' : 'dias'}.`}</p>
        </div>
        <div className="flex flex-col items-end gap-3">
          <SeloStatus status={evento.status} treino={evento.treino} />
          {evento.status !== 'rascunho' && <Link to={`/eventos/${evento.id}/relatorios`} className="rounded-md bg-tinta px-4 py-2.5 font-semibold text-papel hover:opacity-90">Ver relatórios</Link>}
        </div>
      </div>

      {msg && <Aviso tom={msg.tom} className="mt-6">{msg.texto}</Aviso>}

      {/* treino: liga num evento em preparação, uma vez por organização */}
      {evento.treino && (
        <section aria-label="Treino" className="mt-6 flex flex-wrap items-center gap-4 rounded-lg border-2 border-dashed border-tinta bg-papel px-5 py-4">
          <div className="min-w-0 flex-1">
            <p className="titulo text-2xl">Em treino</p>
            <p className="text-tinta-2">
              O caixa vende até {treino?.limites?.fichas ?? 15} fichas marcadas "TREINO - SEM VALOR", com 1 caixa e 1 balcão.
              Ao encerrar, as vendas de teste e os aparelhos pareados são apagados e o evento volta para preparação.
            </p>
          </div>
          {ehAdmin && (
            <Botao variante="secundario" carregando={ocupado === 'fim-treino'}
              onClick={() => { if (window.confirm('Encerrar o treino? As vendas de teste e os aparelhos pareados serão apagados.')) acao('fim-treino', () => Eventos.encerrarTreino(id), 'Treino encerrado. Compre os caixas-dia e pareie os aparelhos de novo para vender de verdade.'); }}>
              Encerrar treino
            </Botao>
          )}
        </section>
      )}
      {ehAdmin && rascunho && treino?.disponivel && (
        <section aria-label="Testar antes de pagar" className="mt-6 flex flex-wrap items-center gap-4 rounded-lg border-2 border-dashed border-laranja bg-laranja-suave/40 px-5 py-4">
          <div className="min-w-0 flex-1">
            <p className="titulo text-2xl">Teste antes de pagar</p>
            <p className="text-tinta-2">
              Uma vez por organização, sem custo: {treino.limites.caixas} caixa, {treino.limites.balcoes} balcão e {treino.limites.fichas} fichas
              marcadas "TREINO". Bom para ver a impressora funcionando e treinar quem vai trabalhar no caixa.
            </p>
          </div>
          <Botao carregando={ocupado === 'treino'} disabled={itens.every((i) => !i.ativo)}
            onClick={() => acao('treino', () => Eventos.iniciarTreino(id), 'Treino ligado. Cadastre o caixa abaixo, gere o código e pareie o celular.')}>
            Começar o treino
          </Botao>
        </section>
      )}

      {/* situação e ações */}
      {!evento.treino && (
      <section aria-label="Situação" className="mt-6 flex flex-wrap items-center gap-4 rounded-lg bg-tinta px-5 py-4 text-papel">
        <p className="min-w-0 flex-1 font-medium">
          {STATUS[evento.status].texto}
          {ehAdmin && rascunho && motivoNaoAtiva && <span className="mt-1 block text-sm opacity-80">{motivoNaoAtiva}</span>}
        </p>
        {ehAdmin && rascunho && <Botao className="bg-laranja" carregando={ocupado === 'ativar'} disabled={Boolean(motivoNaoAtiva)} onClick={() => acao('ativar', () => Eventos.ativar(id), 'Evento ativado. Os caixas pareados já podem vender.')}>Ativar vendas</Botao>}
        {ehAdmin && evento.status === 'ativo' && (
          <Botao variante="secundario" carregando={ocupado === 'encerrar'}
            onClick={() => { if (window.confirm('Encerrar o evento? Os caixas param de vender.')) acao('encerrar', () => Eventos.encerrar(id), 'Evento encerrado.'); }}>Encerrar evento</Botao>
        )}
        {ehAdmin && rascunho && <Botao variante="fantasma" className="text-papel hover:bg-white/10" carregando={ocupado === 'excluir'} onClick={excluir}>Excluir</Botao>}
      </section>
      )}

      {/* dados */}
      <section aria-labelledby="dados" className="mt-10">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 id="dados" className="titulo text-3xl">Dados do evento</h2>
          {editavel && !editando && <Botao tamanho="sm" variante="secundario" onClick={() => { setDados(dadosIniciais(evento)); setEditando(true); }}>Editar dados</Botao>}
        </div>
        {editando ? (
          <form onSubmit={salvarDados} className="mt-4 rounded-lg border-2 border-tinta bg-papel p-5" noValidate>
            <EventoForm dados={dados} onChange={setDados} erros={erros} />
            <div className="mt-5 flex gap-3">
              <Botao type="submit" carregando={ocupado === 'dados'} disabled={!dados.nome.trim() || !dados.nome_curto.trim() || !montarPeriodo(dados)}>Salvar</Botao>
              <Botao variante="secundario" onClick={() => setEditando(false)}>Cancelar</Botao>
            </div>
          </form>
        ) : (
          <dl className="mt-4 grid gap-x-8 gap-y-3 rounded-lg border-2 border-tinta bg-papel p-5 sm:grid-cols-3">
            <div><dt className="text-sm text-tinta-2">Impresso na ficha</dt><dd className="font-mono font-bold">{evento.nome_curto}</dd></div>
            <div><dt className="text-sm text-tinta-2">QR Code</dt><dd className="font-bold">{evento.qr_ativo ? 'Ligado' : 'Desligado'}</dd></div>
            <div><dt className="text-sm text-tinta-2">Código do evento</dt><dd className="font-mono font-bold">{evento.codigo}</dd></div>
          </dl>
        )}
      </section>

      {/* cardápio do evento */}
      <section aria-labelledby="cardapio" className="mt-10">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="cardapio" className="titulo text-3xl">Cardápio do evento</h2>
            <p className="mt-1 text-tinta-2">{itens.length} {itens.length === 1 ? 'item' : 'itens'}. Preço alterado aqui vale só para este evento.</p>
          </div>
          {editavel && !adicionando && disponiveis > 0 && <Botao tamanho="sm" variante="secundario" onClick={() => setAdicionando(true)}>Adicionar do cardápio</Botao>}
        </div>

        {adicionando && (
          <div className="mt-4 rounded-lg border-2 border-laranja bg-laranja-suave/40 p-4">
            <EscolhaCardapio setores={cardapio} escolha={escolha} onChange={setEscolha} desabilitados={codigosNoEvento} />
            <div className="mt-4 flex gap-3">
              <Botao carregando={ocupado === 'adicionar'} disabled={!Object.keys(escolha).length || Object.values(escolha).some((v) => v == null)} onClick={adicionar}>Adicionar {Object.keys(escolha).length || ''} ao evento</Botao>
              <Botao variante="secundario" onClick={() => { setAdicionando(false); setEscolha({}); }}>Cancelar</Botao>
            </div>
          </div>
        )}

        {itens.length === 0 && !adicionando ? (
          <p className="mt-4 rounded-lg border-2 border-dashed border-tinta bg-papel p-5 text-tinta-2">
            Nenhum item. {ehAdmin ? (cardapio.length ? 'Use "Adicionar do cardápio".' : <>Monte o <Link to="/cardapio" className="underline">cardápio</Link> primeiro.</>) : ''}
          </p>
        ) : (
          <div className="mt-4 flex flex-col gap-5">
            {setores.map((s) => {
              const doSetor = itens.filter((i) => i.setor_id === s.id);
              if (!doSetor.length) return null;
              return (
                <div key={s.id} className="overflow-hidden rounded-lg border-2 border-tinta bg-papel">
                  <div className="flex items-center gap-3 border-b-2 border-tinta px-4 py-3">
                    <Prefixo letra={s.prefixo} />
                    <div><p className="titulo text-2xl">{s.nome}</p><p className="text-sm text-tinta-2">{TIPOS[s.tipo].nome}. {MODOS[s.modo_padrao].nome} por padrão.</p></div>
                  </div>
                  <ul className="divide-y divide-fio">
                    {doSetor.map((i) => <ItemDoEvento key={`${i.id}-${i.preco_centavos}`} item={i} editavel={editavel} podeExcluir={ehAdmin && rascunho} onMudou={carregar} onErro={(t) => setMsg({ tom: 'perigo', texto: t })} />)}
                  </ul>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <section aria-labelledby="pagamento" className="mt-10">
        <h2 id="pagamento" className="titulo mb-4 text-3xl">Caixas pagos</h2>
        <PagamentoEvento evento={evento} dias={dias} editavel={editavel} onMudou={carregar} />
      </section>

      <section aria-labelledby="aparelhos" className="mt-10">
        <h2 id="aparelhos" className="titulo mb-4 text-3xl">Caixas e balcões</h2>
        <AparelhosEvento evento={evento} setores={setores} editavel={editavel} />
      </section>
    </div>
  );
}
