import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { Eventos, Relatorios } from '../api/index.js';
import { baixar, mensagemDeErro } from '../api/client.js';
import { Cabecalho, DinheiroInput } from '../components/campos.jsx';
import { Barras, Colunas } from '../components/graficos.jsx';
import { Aviso, Botao, Carregando, cx } from '../components/ui.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { reais } from '../lib/dinheiro.js';
import { dataDaFicha } from '../lib/ficha.js';
import { FORMAS, descreverAuditoria, diasDeVenda, rotuloHora, sentidoDiferenca } from '../lib/relatorios.js';
import { descreverPeriodo } from '../lib/periodo.js';
import { SeloStatus } from './EventosPage.jsx';

const dataHora = (iso) => (iso ? new Date(iso).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '–');
const n = (x) => Number(x ?? 0).toLocaleString('pt-BR');

function Secao({ titulo, acoes, children, className }) {
  return (
    <section className={cx('rounded-lg border-2 border-tinta bg-papel p-5', className)}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="titulo text-2xl">{titulo}</h2>
        {acoes}
      </div>
      {children}
    </section>
  );
}

function BotaoCsv({ eventoId, rota, filtros, nome }) {
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState(null);
  return (
    <span className="flex items-center gap-2">
      {erro && <span className="text-sm text-perigo">{erro}</span>}
      <Botao tamanho="sm" variante="secundario" carregando={ocupado}
        onClick={async () => { setOcupado(true); setErro(null); try { await baixar(`/eventos/${eventoId}/relatorios/${rota}`, { query: { ...filtros, formato: 'csv' }, nomePadrao: `${nome}.csv` }); } catch (err) { setErro(mensagemDeErro(err)); } finally { setOcupado(false); } }}>
        Baixar CSV
      </Botao>
    </span>
  );
}

/* ------------------------------------------------------------------ ao vivo */

/** Parcial no formato da fita do caixa (a mesma impressora das fichas). */
function Fita({ evento, painel, pagamentos }) {
  const linha = (rotulo, valor, forte) => (
    <div className={cx('flex justify-between gap-4', forte && 'font-bold')}><span>{rotulo}</span><span>{valor}</span></div>
  );
  const porForma = Object.fromEntries(pagamentos.map((p) => [p.forma, p.total_centavos]));
  return (
    <div className="ficha mx-auto w-full max-w-[21rem] px-6 pb-8 pt-6 text-[14px] leading-relaxed shadow-[0_18px_30px_-14px_rgb(0_0_0/.35)]" aria-label="Resumo parcial do evento">
      <p className="text-center font-bold">{evento.nome_curto}</p>
      <p className="text-center">PARCIAL {dataDaFicha()}</p>
      <div className="picote my-3 text-[#1f1b16]" />
      {Object.entries(FORMAS).map(([f, nome]) => linha(nome.toUpperCase().normalize('NFD').replace(/[̀-ͯ]/g, ''), reais(porForma[f] ?? 0)))}
      <div className="picote my-3" />
      {linha('TOTAL', reais(painel.total_centavos), true)}
      {linha('VENDAS', n(painel.vendas))}
      {linha('CANCELADAS', n(painel.canceladas))}
      <div className="picote my-3" />
      {linha('FICHAS EMITIDAS', n(painel.fichas.emitidas))}
      {linha('BAIXADAS NO BALCAO', n(painel.fichas.baixadas))}
      {linha('CANCELADAS', n(painel.fichas.canceladas))}
    </div>
  );
}

function AoVivo({ evento }) {
  const [dados, setDados] = useState(null);
  const [erro, setErro] = useState(null);
  const [atualizado, setAtualizado] = useState(null);
  const carregar = useCallback(async () => {
    try {
      const [painel, pagamentos] = await Promise.all([Relatorios.painel(evento.id), Relatorios.pagamentos(evento.id)]);
      setDados({ painel, pagamentos }); setAtualizado(new Date()); setErro(null);
    } catch (err) { setErro(mensagemDeErro(err)); }
  }, [evento.id]);
  useEffect(() => {
    carregar();
    if (evento.status !== 'ativo') return undefined;
    const t = setInterval(carregar, 30_000);
    return () => clearInterval(t);
  }, [carregar, evento.status]);
  if (!dados) return erro ? <Aviso tom="perigo">{erro}</Aviso> : <Carregando />;
  const { painel, pagamentos } = dados;
  const pendentes = painel.fichas.emitidas - painel.fichas.baixadas - painel.fichas.canceladas;
  const online = painel.aparelhos.filter((a) => a.online && !a.revogado).length;

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
      <div className="flex min-w-0 flex-col gap-6">
        {erro && <Aviso tom="perigo">{erro}</Aviso>}
        <div className="rounded-lg bg-tinta px-6 py-6 text-papel">
          <p className="opacity-80">Total vendido{evento.status === 'ativo' ? ' até agora' : ''}</p>
          <p className="titulo text-6xl sm:text-7xl">{reais(painel.total_centavos)}</p>
          <p className="mt-2 opacity-80">
            {n(painel.vendas)} {painel.vendas === 1 ? 'venda' : 'vendas'}, {n(painel.canceladas)} {painel.canceladas === 1 ? 'cancelada' : 'canceladas'}. {pendentes > 0 && `${n(pendentes)} fichas ainda não retiradas no balcão. `}
            {atualizado && `Atualizado às ${atualizado.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}${evento.status === 'ativo' ? ', a cada 30 s' : ''}.`}
          </p>
        </div>
        {painel.alertas_abertos > 0 && (
          <Aviso tom="aviso">
            {painel.alertas_abertos} {painel.alertas_abertos === 1 ? 'alerta aberto' : 'alertas abertos'}, como ficha baixada duas vezes.{' '}
            <Link to="?aba=alertas" className="underline">Ver alertas</Link>
          </Aviso>
        )}
        <Secao titulo="Por setor">
          <Barras linhas={painel.por_setor.map((s) => ({ chave: s.id, rotulo: s.nome, valor: s.total_centavos, texto: reais(s.total_centavos) }))} />
        </Secao>
        <Secao titulo="Mais vendidos">
          <Barras linhas={painel.top_itens.map((i) => ({ chave: i.id, rotulo: i.nome, valor: i.quantidade, texto: `${n(i.quantidade)} un.`, detalhe: reais(i.total_centavos) }))} />
        </Secao>
        <Secao titulo={`Aparelhos: ${online} de ${painel.aparelhos.filter((a) => !a.revogado).length} sincronizando`}>
          {painel.aparelhos.length === 0 ? <p className="text-tinta-2">Nenhum aparelho cadastrado.</p> : (
            <ul className="grid gap-2 sm:grid-cols-2">
              {painel.aparelhos.filter((a) => !a.revogado).map((a) => (
                <li key={a.id} className="flex items-center gap-3 rounded-md border-2 border-fio px-3 py-2">
                  <span aria-hidden className={cx('size-3 shrink-0 rounded-full', a.online ? 'bg-ok' : 'bg-fio')} />
                  <span className="min-w-0 flex-1 truncate font-semibold">{a.numero}. {a.nome}</span>
                  <span className="text-sm text-tinta-2">{a.online ? 'online' : a.ultimo_contato ? `visto ${dataHora(a.ultimo_contato)}` : 'nunca conectou'}</span>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-3 text-sm text-tinta-2">Online = falou com o servidor nos últimos 2 minutos. Offline o caixa continua vendendo e envia tudo quando voltar a internet.</p>
        </Secao>
      </div>
      <div className="xl:sticky xl:top-8 xl:self-start">
        <Fita evento={evento} painel={painel} pagamentos={pagamentos} />
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ vendas */

function FiltroDias({ dias, valor, onChange }) {
  if (dias.length < 2) return null;
  const opcoes = [{ chave: '', rotulo: 'Evento todo' }, ...dias];
  return (
    <div role="radiogroup" aria-label="Período" className="flex flex-wrap gap-2">
      {opcoes.map((d) => (
        <button key={d.chave} type="button" role="radio" aria-checked={valor === d.chave} onClick={() => onChange(d.chave)}
          className={cx('rounded-md border-2 px-3 py-1.5 text-sm font-semibold', valor === d.chave ? 'border-tinta bg-tinta text-papel' : 'border-fio bg-papel hover:border-tinta')}>
          {d.rotulo}
        </button>
      ))}
    </div>
  );
}

function Tabela({ colunas, linhas, vazio = 'Nada aqui ainda.' }) {
  if (!linhas.length) return <p className="text-tinta-2">{vazio}</p>;
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[32rem] text-left text-[0.95rem]">
        <thead><tr className="border-b-2 border-tinta">{colunas.map((c) => <th key={c.k} scope="col" className={cx('px-2 py-2 font-bold', c.num && 'text-right')}>{c.t}</th>)}</tr></thead>
        <tbody>
          {linhas.map((l, i) => (
            <tr key={l.id ?? i} className="border-t border-fio first:border-t-0">
              {colunas.map((c) => <td key={c.k} className={cx('px-2 py-2', c.num && 'text-right tabular-nums')}>{c.f ? c.f(l) : l[c.k]}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Vendas({ evento, dias }) {
  const [dia, setDia] = useState('');
  const filtros = useMemo(() => { const d = dias.find((x) => x.chave === dia); return d ? { de: d.de, ate: d.ate } : {}; }, [dia, dias]);
  const [dados, setDados] = useState(null);
  const [erro, setErro] = useState(null);
  useEffect(() => {
    setDados(null);
    Promise.all([Relatorios.itens(evento.id, filtros), Relatorios.pagamentos(evento.id, filtros), Relatorios.horas(evento.id, filtros), Relatorios.caixas(evento.id, filtros)])
      .then(([itens, pagamentos, horas, caixas]) => setDados({ itens, pagamentos, horas, caixas }))
      .catch((err) => setErro(mensagemDeErro(err)));
  }, [evento.id, filtros]);

  return (
    <div className="flex flex-col gap-6">
      <FiltroDias dias={dias} valor={dia} onChange={setDia} />
      {erro && <Aviso tom="perigo">{erro}</Aviso>}
      {!dados ? <Carregando /> : (
        <>
          <div className="grid gap-6 lg:grid-cols-2">
            <Secao titulo="Formas de pagamento" acoes={<BotaoCsv eventoId={evento.id} rota="pagamentos" filtros={filtros} nome="vendas-por-pagamento" />}>
              <Barras linhas={[...dados.pagamentos].sort((a, b) => b.total_centavos - a.total_centavos).map((p) => ({ chave: p.forma, rotulo: FORMAS[p.forma], valor: p.total_centavos, texto: reais(p.total_centavos), detalhe: `${n(p.vendas)} vendas` }))} />
            </Secao>
            <Secao titulo="Vendas por hora" acoes={<BotaoCsv eventoId={evento.id} rota="horas" filtros={filtros} nome="vendas-por-hora" />}>
              <Colunas pontos={dados.horas.map((h) => ({ chave: h.hora, rotulo: rotuloHora(h.hora), valor: h.total_centavos, texto: reais(h.total_centavos) }))} />
            </Secao>
          </div>
          <Secao titulo="Por item" acoes={<BotaoCsv eventoId={evento.id} rota="itens" filtros={filtros} nome="vendas-por-item" />}>
            <Tabela linhas={dados.itens} vazio="Sem vendas no período." colunas={[
              { k: 'setor', t: 'Setor' }, { k: 'item', t: 'Item' },
              { k: 'codigo', t: 'Código', f: (l) => <span className="font-mono text-sm">{l.codigo}</span> },
              { k: 'quantidade', t: 'Quantidade', num: true, f: (l) => n(l.quantidade) },
              { k: 'total_centavos', t: 'Total', num: true, f: (l) => reais(l.total_centavos) },
            ]} />
          </Secao>
          <Secao titulo="Por caixa e operador" acoes={<BotaoCsv eventoId={evento.id} rota="caixas" filtros={filtros} nome="vendas-por-caixa" />}>
            <Tabela linhas={dados.caixas} vazio="Sem vendas no período." colunas={[
              { k: 'numero', t: 'Caixa', f: (l) => `${l.numero}. ${l.aparelho}` }, { k: 'operador', t: 'Operador' },
              { k: 'vendas', t: 'Vendas', num: true, f: (l) => n(l.vendas) },
              { k: 'total_centavos', t: 'Total', num: true, f: (l) => reais(l.total_centavos) },
            ]} />
          </Secao>
        </>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ fichas */

function Fichas({ evento, dias }) {
  const [dia, setDia] = useState('');
  const filtros = useMemo(() => { const d = dias.find((x) => x.chave === dia); return d ? { de: d.de, ate: d.ate } : {}; }, [dia, dias]);
  const [dados, setDados] = useState(null);
  const [erro, setErro] = useState(null);
  useEffect(() => {
    setDados(null);
    Promise.all([Relatorios.fichas(evento.id, filtros), Relatorios.reimpressoes(evento.id, filtros)])
      .then(([fichas, reimpressoes]) => setDados({ fichas, reimpressoes })).catch((err) => setErro(mensagemDeErro(err)));
  }, [evento.id, filtros]);

  return (
    <div className="flex flex-col gap-6">
      <FiltroDias dias={dias} valor={dia} onChange={setDia} />
      {erro && <Aviso tom="perigo">{erro}</Aviso>}
      {!dados ? <Carregando /> : (
        <>
          <Secao titulo="Fichas por setor" acoes={<BotaoCsv eventoId={evento.id} rota="fichas" filtros={filtros} nome="fichas-por-setor" />}>
            <p className="-mt-2 mb-4 text-tinta-2">Retirada = ficha lida no balcão. Pendente = vendida e ainda não lida (ou balcão sem QR).</p>
            <Tabela linhas={dados.fichas} vazio="Nenhuma ficha emitida no período." colunas={[
              { k: 'setor', t: 'Setor' },
              { k: 'emitidas', t: 'Emitidas', num: true, f: (l) => n(l.emitidas) },
              { k: 'baixadas', t: 'Retiradas', num: true, f: (l) => n(l.baixadas) },
              { k: 'pendentes', t: 'Pendentes', num: true, f: (l) => n(l.pendentes) },
              { k: 'canceladas', t: 'Canceladas', num: true, f: (l) => n(l.canceladas) },
            ]} />
          </Secao>
          <Secao titulo="Segundas vias" acoes={<BotaoCsv eventoId={evento.id} rota="reimpressoes" filtros={filtros} nome="reimpressoes" />}>
            <p className="-mt-2 mb-4 text-tinta-2">Cada 2ª via precisa do PIN de um supervisor. Muitas no mesmo caixa merecem conversa.</p>
            <Tabela linhas={dados.reimpressoes} vazio="Nenhuma 2ª via no período." colunas={[
              { k: 'criada_em', t: 'Quando', f: (l) => dataHora(l.criada_em) },
              { k: 'codigo', t: 'Ficha', f: (l) => <span className="font-mono">{l.codigo}</span> },
              { k: 'caixa', t: 'Caixa' }, { k: 'operador', t: 'Operador' },
            ]} />
          </Secao>
        </>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ caixas (fechamento) */

function Diferenca({ centavos }) {
  const s = sentidoDiferenca(centavos);
  if (!s) return <span className="text-tinta-2">aberto</span>;
  if (s === 'confere') return <span className="font-semibold text-ok">confere</span>;
  return <span className={cx('font-semibold', s === 'falta' ? 'text-perigo' : 'text-aviso')}>{s} {reais(Math.abs(centavos))}</span>;
}

function Caixas({ evento }) {
  const [sessoes, setSessoes] = useState(null);
  const [erro, setErro] = useState(null);
  useEffect(() => { Relatorios.sessoes(evento.id).then(setSessoes).catch((err) => { setErro(mensagemDeErro(err)); setSessoes([]); }); }, [evento.id]);
  if (!sessoes) return <Carregando />;
  const fechadas = sessoes.filter((s) => s.fechada_em);
  const soma = (k) => fechadas.reduce((t, s) => t + Number(s[k] ?? 0), 0);
  return (
    <div className="flex flex-col gap-6">
      {erro && <Aviso tom="perigo">{erro}</Aviso>}
      {fechadas.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-lg border-2 border-tinta bg-papel p-4"><p className="text-sm text-tinta-2">Dinheiro esperado nas gavetas</p><p className="titulo text-3xl">{reais(soma('esperado_centavos'))}</p></div>
          <div className="rounded-lg border-2 border-tinta bg-papel p-4"><p className="text-sm text-tinta-2">Contado no fechamento</p><p className="titulo text-3xl">{reais(soma('informado_centavos'))}</p></div>
          <div className="rounded-lg border-2 border-tinta bg-papel p-4"><p className="text-sm text-tinta-2">Diferença</p><p className="titulo text-3xl"><Diferenca centavos={soma('diferenca_centavos')} /></p></div>
        </div>
      )}
      <Secao titulo="Turnos de caixa">
        <p className="-mt-2 mb-4 text-tinta-2">
          Esperado = troco inicial + vendas em dinheiro + reforços − sangrias. O operador conta a gaveta sem ver o esperado.
        </p>
        <Tabela linhas={sessoes} vazio="Nenhum caixa abriu ainda." colunas={[
          { k: 'caixa', t: 'Caixa' }, { k: 'operador', t: 'Operador' },
          { k: 'aberta_em', t: 'Abriu', f: (l) => dataHora(l.aberta_em) }, { k: 'fechada_em', t: 'Fechou', f: (l) => dataHora(l.fechada_em) },
          { k: 'abertura_centavos', t: 'Troco inicial', num: true, f: (l) => reais(l.abertura_centavos) },
          { k: 'dinheiro_centavos', t: 'Dinheiro', num: true, f: (l) => reais(l.dinheiro_centavos) },
          { k: 'mov', t: 'Reforço / sangria', num: true, f: (l) => `${reais(l.suprimentos_centavos)} / ${reais(l.sangrias_centavos)}` },
          { k: 'esperado_centavos', t: 'Esperado', num: true, f: (l) => reais(l.esperado_centavos) },
          { k: 'informado_centavos', t: 'Contado', num: true, f: (l) => (l.informado_centavos == null ? '–' : reais(l.informado_centavos)) },
          { k: 'diferenca_centavos', t: 'Diferença', num: true, f: (l) => <Diferenca centavos={l.fechada_em ? l.diferenca_centavos : null} /> },
        ]} />
      </Secao>
    </div>
  );
}

/* ------------------------------------------------------------------ conciliação */

/** Dinheiro é conferido na gaveta de cada caixa (aba Fechamento); aqui só o resumo, para a conferência ficar num lugar só. */
function CartaoDinheiro({ sessoes, onVerFechamento }) {
  const soma = (lista, k) => lista.reduce((t, s) => t + Number(s[k] ?? 0), 0);
  const fechadas = sessoes.filter((s) => s.fechada_em);
  const abertas = sessoes.length - fechadas.length;
  return (
    <div className="flex flex-col gap-3 rounded-lg border-2 border-tinta bg-papel p-5">
      <h2 className="titulo text-3xl">Dinheiro</h2>
      <dl className="grid grid-cols-[1fr_auto] gap-y-1">
        <dt className="text-tinta-2">Vendas em dinheiro</dt><dd className="text-right font-semibold tabular-nums">{reais(soma(sessoes, 'dinheiro_centavos'))}</dd>
        <dt className="text-tinta-2">Sangrias recolhidas</dt><dd className="text-right font-semibold tabular-nums">{reais(soma(sessoes, 'sangrias_centavos'))}</dd>
        <dt className="text-tinta-2">Diferença nas gavetas</dt>
        <dd className="text-right">{fechadas.length ? <Diferenca centavos={soma(fechadas, 'diferenca_centavos')} /> : <span className="text-tinta-2">nenhum caixa fechado</span>}</dd>
      </dl>
      <p className="mt-auto border-t-2 border-dashed border-fio pt-3 text-sm text-tinta-2">
        Conferido por caixa, na contagem da gaveta.{abertas > 0 && ` ${abertas} ${abertas === 1 ? 'caixa ainda aberto' : 'caixas ainda abertos'}.`}{' '}
        <button type="button" className="font-semibold text-laranja-texto underline underline-offset-4" onClick={onVerFechamento}>Ver fechamento dos caixas</button>
      </p>
    </div>
  );
}

function Conciliacao({ evento, podeConferir, onVerFechamento }) {
  const [sessoes, setSessoes] = useState([]);
  useEffect(() => { Relatorios.sessoes(evento.id).then(setSessoes).catch(() => {}); }, [evento.id]);
  const [dados, setDados] = useState(null);
  const [valores, setValores] = useState({});
  const [obs, setObs] = useState({});
  const [msg, setMsg] = useState(null);
  const [ocupado, setOcupado] = useState(null);
  const carregar = useCallback(async () => setDados(await Relatorios.conciliacoes(evento.id)), [evento.id]);
  useEffect(() => { carregar().catch((err) => setMsg({ tom: 'perigo', texto: mensagemDeErro(err) })); }, [carregar]);
  if (!dados) return <Carregando />;

  const salvar = async (forma) => {
    setOcupado(forma); setMsg(null);
    try {
      await Relatorios.conciliar(evento.id, { forma, conferido_centavos: valores[forma], ...(obs[forma]?.trim() ? { observacao: obs[forma].trim() } : {}) });
      setValores((v) => ({ ...v, [forma]: undefined })); setObs((o) => ({ ...o, [forma]: '' }));
      await carregar(); setMsg({ tom: 'ok', texto: `${FORMAS[forma]} conferido.` });
    } catch (err) { setMsg({ tom: 'perigo', texto: mensagemDeErro(err) }); } finally { setOcupado(null); }
  };

  return (
    <div className="flex flex-col gap-6">
      <p className="max-w-3xl text-tinta-2">
        O dinheiro é conferido na gaveta de cada caixa. Pix e cartão caem na conta: confira o extrato e a maquininha
        e lance aqui o valor que realmente entrou.
      </p>
      {msg && <Aviso tom={msg.tom}>{msg.texto}</Aviso>}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <CartaoDinheiro sessoes={sessoes} onVerFechamento={onVerFechamento} />
        {dados.formas.map((f) => (
          <div key={f.forma} className="flex flex-col gap-3 rounded-lg border-2 border-tinta bg-papel p-5">
            <h2 className="titulo text-3xl">{FORMAS[f.forma]}</h2>
            <dl className="grid grid-cols-[1fr_auto] gap-y-1">
              <dt className="text-tinta-2">Registrado nos caixas</dt><dd className="text-right font-semibold tabular-nums">{reais(f.registrado_centavos)}</dd>
              <dt className="text-tinta-2">Conferido</dt><dd className="text-right font-semibold tabular-nums">{f.conferido_centavos == null ? '–' : reais(f.conferido_centavos)}</dd>
              <dt className="text-tinta-2">Diferença</dt><dd className="text-right">{f.diferenca_centavos == null ? <span className="text-tinta-2">não conferido</span> : <Diferenca centavos={f.diferenca_centavos} />}</dd>
            </dl>
            {podeConferir && (
              <div className="mt-auto flex flex-col gap-2 border-t-2 border-dashed border-fio pt-3">
                <label htmlFor={`conf-${f.forma}`} className="text-sm font-semibold">Valor que entrou</label>
                <DinheiroInput id={`conf-${f.forma}`} value={valores[f.forma] ?? null} onChange={(c) => setValores((v) => ({ ...v, [f.forma]: c }))} />
                <input aria-label={`Observação sobre ${FORMAS[f.forma]}`} placeholder="Observação (opcional)" maxLength={500} value={obs[f.forma] ?? ''}
                  onChange={(e) => setObs((o) => ({ ...o, [f.forma]: e.target.value }))} className="h-10 rounded-md border-2 border-fio bg-papel px-3 text-sm" />
                <Botao tamanho="sm" carregando={ocupado === f.forma} disabled={valores[f.forma] == null} onClick={() => salvar(f.forma)}>Salvar conferência</Botao>
              </div>
            )}
          </div>
        ))}
      </div>
      {dados.lancamentos.length > 0 && (
        <Secao titulo="Histórico de conferências">
          <Tabela linhas={dados.lancamentos} colunas={[
            { k: 'criado_em', t: 'Quando', f: (l) => dataHora(l.criado_em) }, { k: 'forma', t: 'Forma', f: (l) => FORMAS[l.forma] },
            { k: 'registrado_centavos', t: 'Registrado', num: true, f: (l) => reais(l.registrado_centavos) },
            { k: 'conferido_centavos', t: 'Conferido', num: true, f: (l) => reais(l.conferido_centavos) },
            { k: 'usuario', t: 'Por' }, { k: 'observacao', t: 'Observação', f: (l) => l.observacao ?? '' },
          ]} />
        </Secao>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ alertas */

const TIPO_ALERTA = {
  baixa_duplicada: { titulo: 'Ficha retirada duas vezes', texto: 'Dois balcões sem internet deram baixa na mesma ficha. Vale a primeira; confira se alguém levou o produto em dobro.' },
  cancelamento_apos_baixa: { titulo: 'Venda cancelada depois da retirada', texto: 'O cliente já tinha retirado o produto quando a venda foi cancelada no caixa.' },
};

function Alertas({ evento, podeResolver }) {
  const [lista, setLista] = useState(null);
  const [verResolvidos, setVerResolvidos] = useState(false);
  const [erro, setErro] = useState(null);
  const carregar = useCallback(async () => setLista(await Relatorios.alertas(evento.id, verResolvidos ? undefined : 'false')), [evento.id, verResolvidos]);
  useEffect(() => { carregar().catch((err) => setErro(mensagemDeErro(err))); }, [carregar]);
  if (!lista) return <Carregando />;
  const alternar = async (a) => { try { await Relatorios.resolverAlerta(a.id, !a.resolvido); await carregar(); } catch (err) { setErro(mensagemDeErro(err)); } };

  return (
    <div className="flex flex-col gap-4">
      <label className="flex items-center gap-2 self-start font-semibold">
        <input type="checkbox" className="size-5 accent-[var(--laranja)]" checked={verResolvidos} onChange={(e) => setVerResolvidos(e.target.checked)} />
        Mostrar também os resolvidos
      </label>
      {erro && <Aviso tom="perigo">{erro}</Aviso>}
      {lista.length === 0 ? <p className="rounded-lg border-2 border-dashed border-tinta bg-papel p-5 text-tinta-2">Nenhum alerta {verResolvidos ? '' : 'aberto'}. Tudo conferindo.</p> : (
        <ul className="flex flex-col gap-3">
          {lista.map((a) => (
            <li key={a.id} className={cx('flex flex-wrap items-start gap-4 rounded-lg border-2 bg-papel p-4', a.resolvido ? 'border-fio text-tinta-2' : 'border-aviso')}>
              <div className="min-w-0 flex-1">
                <p className="font-bold">{TIPO_ALERTA[a.tipo]?.titulo ?? a.tipo}{a.codigo && <span className="ml-2 font-mono">{a.codigo}</span>}</p>
                <p className="text-[0.95rem]">{TIPO_ALERTA[a.tipo]?.texto}</p>
                <p className="mt-1 text-sm text-tinta-2">{dataHora(a.criado_em)}{a.resolvido && `, resolvido em ${dataHora(a.resolvido_em)}`}</p>
              </div>
              {podeResolver && <Botao tamanho="sm" variante="secundario" onClick={() => alternar(a)}>{a.resolvido ? 'Reabrir' : 'Marcar como resolvido'}</Botao>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ auditoria */

function Auditoria({ evento }) {
  const [linhas, setLinhas] = useState(null);
  const [fim, setFim] = useState(false);
  const [erro, setErro] = useState(null);
  const LIMITE = 50;
  const carregar = useCallback(async (antes) => {
    const novas = await Relatorios.auditoria({ evento_id: evento.id, limite: LIMITE, antes });
    setLinhas((l) => (antes ? [...l, ...novas] : novas)); setFim(novas.length < LIMITE);
  }, [evento.id]);
  useEffect(() => { carregar().catch((err) => setErro(mensagemDeErro(err))); }, [carregar]);
  if (!linhas) return erro ? <Aviso tom="perigo">{erro}</Aviso> : <Carregando />;
  return (
    <Secao titulo="Quem fez o quê">
      <p className="-mt-2 mb-4 text-tinta-2">Mudanças de preço, cadastros, cancelamentos, 2ª vias e pagamentos deste evento, da mais recente para a mais antiga.</p>
      {linhas.length === 0 ? <p className="text-tinta-2">Nada registrado.</p> : (
        <ol className="divide-y divide-fio">
          {linhas.map((a) => (
            <li key={a.id} className="grid gap-1 py-2.5 sm:grid-cols-[9rem_minmax(0,1fr)_auto] sm:gap-4">
              <span className="text-sm tabular-nums text-tinta-2">{dataHora(a.criado_em)}</span>
              <span>{descreverAuditoria(a)}</span>
              <span className="text-sm text-tinta-2">{a.ator_tipo === 'operador' ? 'no app' : a.ator_tipo === 'plataforma' ? 'pela Ficha Fácil' : 'no painel'}</span>
            </li>
          ))}
        </ol>
      )}
      {!fim && <Botao tamanho="sm" variante="secundario" className="mt-4" onClick={() => carregar(linhas.at(-1).criado_em).catch((err) => setErro(mensagemDeErro(err)))}>Ver mais antigos</Botao>}
    </Secao>
  );
}

/* ------------------------------------------------------------------ página */

const ABAS = [
  ['ao-vivo', 'Ao vivo'], ['vendas', 'Vendas'], ['fichas', 'Fichas'], ['caixas', 'Fechamento dos caixas'],
  ['conciliacao', 'Conferência'], ['alertas', 'Alertas'], ['auditoria', 'Auditoria'],
];

export function RelatoriosEventoPage() {
  const { id } = useParams();
  const { perfil } = useAuth();
  const [params, setParams] = useSearchParams();
  const [evento, setEvento] = useState(null);
  const [erro, setErro] = useState(null);
  useEffect(() => { Eventos.obter(id).then(setEvento).catch((err) => setErro(err.status === 404 || err.status === 400 ? 'Evento não encontrado.' : mensagemDeErro(err))); }, [id]);
  const dias = useMemo(() => (evento ? diasDeVenda(evento.inicio, evento.fim) : []), [evento]);
  if (erro) return <Aviso tom="perigo">{erro}</Aviso>;
  if (!evento) return <Carregando />;

  const abas = ABAS.filter(([chave]) => chave !== 'auditoria' || perfil !== 'leitura');
  const aba = abas.some(([c]) => c === params.get('aba')) ? params.get('aba') : 'ao-vivo';
  const confere = perfil === 'administrador' || perfil === 'conferencia';

  return (
    <div className="max-w-6xl">
      <Link to={`/eventos/${evento.id}`} className="text-sm font-semibold text-laranja-texto underline underline-offset-4">{evento.nome}</Link>
      <div className="mt-3 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="titulo text-5xl">Relatórios</h1>
          <p className="mt-2 text-tinta-2">{descreverPeriodo(evento.inicio, evento.fim)}</p>
        </div>
        <SeloStatus status={evento.status} treino={evento.treino} />
      </div>
      <nav aria-label="Relatórios" className="mt-6 flex gap-1 overflow-x-auto border-b-2 border-tinta">
        {abas.map(([chave, rotulo]) => (
          <button key={chave} type="button" onClick={() => setParams({ aba: chave }, { replace: true })} aria-current={aba === chave ? 'page' : undefined}
            className={cx('-mb-0.5 whitespace-nowrap rounded-t-md border-2 border-b-0 px-4 py-2.5 font-semibold', aba === chave ? 'border-tinta bg-papel' : 'border-transparent text-tinta-2 hover:text-tinta')}>
            {rotulo}
          </button>
        ))}
      </nav>
      <div className="mt-6">
        {aba === 'ao-vivo' && <AoVivo evento={evento} />}
        {aba === 'vendas' && <Vendas evento={evento} dias={dias} />}
        {aba === 'fichas' && <Fichas evento={evento} dias={dias} />}
        {aba === 'caixas' && <Caixas evento={evento} />}
        {aba === 'conciliacao' && <Conciliacao evento={evento} podeConferir={confere} onVerFechamento={() => setParams({ aba: 'caixas' }, { replace: true })} />}
        {aba === 'alertas' && <Alertas evento={evento} podeResolver={confere} />}
        {aba === 'auditoria' && <Auditoria evento={evento} />}
      </div>
    </div>
  );
}

/** Escolha do evento (menu "Relatórios"). Com um evento vendendo, vai direto para ele. */
export default function RelatoriosPage() {
  const [eventos, setEventos] = useState(null);
  const [erro, setErro] = useState(null);
  useEffect(() => { Eventos.listar().then(setEventos).catch((err) => { setErro(mensagemDeErro(err)); setEventos([]); }); }, []);
  if (!eventos) return <Carregando />;
  const comVendas = eventos.filter((e) => e.status !== 'rascunho');
  return (
    <div className="max-w-4xl">
      <Cabecalho titulo="Relatórios">Escolha o evento.</Cabecalho>
      {erro && <Aviso tom="perigo" className="mt-6">{erro}</Aviso>}
      {comVendas.length === 0 ? (
        <p className="mt-8 rounded-lg border-2 border-dashed border-tinta bg-papel p-5 text-tinta-2">Os relatórios aparecem quando um evento começa a vender.</p>
      ) : (
        <ul className="mt-8 flex flex-col gap-3">
          {comVendas.map((e) => (
            <li key={e.id}>
              <Link to={`/eventos/${e.id}/relatorios`} className="group flex flex-wrap items-center gap-x-6 gap-y-2 rounded-lg border-2 border-tinta bg-papel px-5 py-4 hover:border-laranja">
                <div className="min-w-0 flex-1">
                  <p className="titulo text-2xl group-hover:text-laranja-texto">{e.nome}</p>
                  <p className="text-tinta-2">{descreverPeriodo(e.inicio, e.fim)}</p>
                </div>
                <SeloStatus status={e.status} treino={e.treino} />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
