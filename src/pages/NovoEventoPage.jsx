import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Cardapio, Compras, Eventos } from '../api/index.js';
import { errosDeCampo, mensagemDeErro } from '../api/client.js';
import { Cabecalho, DinheiroInput, Prefixo } from '../components/campos.jsx';
import EventoForm, { dadosIniciais } from '../components/EventoForm.jsx';
import { Aviso, Botao, Carregando, cx } from '../components/ui.jsx';
import { sugerirCodigoEvento } from '../lib/codigos.js';
import { reais } from '../lib/dinheiro.js';
import { VALOR_CAIXA_DIA_CENTAVOS } from '../lib/eventos.js';
import { calcularCompra } from '../lib/compras.js';
import { contarDias, montarPeriodo } from '../lib/periodo.js';

/** Escolha dos itens do cardápio que entram no evento, com o preço deste evento. `escolha`: { [itemId]: centavos } */
export function EscolhaCardapio({ setores, escolha, onChange, desabilitados = new Set() }) {
  const alternar = (item) => {
    const nova = { ...escolha };
    if (item.id in nova) delete nova[item.id]; else nova[item.id] = item.preco_centavos;
    onChange(nova);
  };
  const todos = (s, marcar) => {
    const nova = { ...escolha };
    for (const i of s.itens) {
      if (desabilitados.has(i.codigo)) continue;
      if (marcar) nova[i.id] = nova[i.id] ?? i.preco_centavos; else delete nova[i.id];
    }
    onChange(nova);
  };
  return (
    <div className="flex flex-col gap-5">
      {setores.filter((s) => s.itens.length).map((s) => {
        const disponiveis = s.itens.filter((i) => !desabilitados.has(i.codigo));
        const marcados = disponiveis.filter((i) => i.id in escolha).length;
        return (
          <fieldset key={s.id} className="overflow-hidden rounded-lg border-2 border-tinta bg-papel">
            <legend className="sr-only">{s.nome}</legend>
            <div className="flex items-center gap-3 border-b-2 border-tinta px-4 py-3">
              <Prefixo letra={s.prefixo} />
              <p className="titulo flex-1 text-2xl">{s.nome}</p>
              {disponiveis.length > 0 && (
                <button type="button" className="text-sm font-semibold text-laranja-texto underline underline-offset-4" onClick={() => todos(s, marcados < disponiveis.length)}>
                  {marcados < disponiveis.length ? 'Marcar todos' : 'Desmarcar todos'}
                </button>
              )}
            </div>
            <ul className="divide-y divide-fio">
              {s.itens.map((i) => {
                const ja = desabilitados.has(i.codigo);
                const marcado = i.id in escolha;
                return (
                  <li key={i.id} className={cx('flex flex-wrap items-center gap-3 px-4 py-2.5', (ja || !marcado) && 'text-tinta-2')}>
                    <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-3">
                      <input type="checkbox" className="size-5 accent-[var(--laranja)]" checked={marcado} disabled={ja} onChange={() => alternar(i)} />
                      <span className={cx('font-semibold', marcado && 'text-tinta')}>{i.nome}</span>
                      {ja && <span className="text-sm">já está no evento</span>}
                      {!ja && !i.ativo && <span className="text-sm">fora de uso no cardápio</span>}
                    </label>
                    {marcado
                      ? <DinheiroInput aria-label={`Preço de ${i.nome} neste evento`} compacto className="w-36" value={escolha[i.id]} onChange={(c) => onChange({ ...escolha, [i.id]: c })} />
                      : <span className="w-36 text-right tabular-nums">{reais(i.preco_centavos)}</span>}
                  </li>
                );
              })}
            </ul>
          </fieldset>
        );
      })}
    </div>
  );
}

export default function NovoEventoPage() {
  const navigate = useNavigate();
  const [dados, setDados] = useState(dadosIniciais());
  const [setores, setSetores] = useState(null);
  const [escolha, setEscolha] = useState({});
  const [caixas, setCaixas] = useState(2);
  const [preco, setPreco] = useState({ valor_caixa_dia_centavos: VALOR_CAIXA_DIA_CENTAVOS, minimo_centavos: 0 });
  useEffect(() => { Compras.precos().then(setPreco).catch(() => {}); }, []);
  const [erros, setErros] = useState({});
  const [erro, setErro] = useState(null);
  const [ocupado, setOcupado] = useState(false);

  useEffect(() => {
    Cardapio.obter().then(({ setores: s }) => {
      setSetores(s);
      // começa com tudo o que está em uso no cardápio
      setEscolha(Object.fromEntries(s.flatMap((x) => x.itens.filter((i) => i.ativo).map((i) => [i.id, i.preco_centavos]))));
    }).catch((err) => { setErro(mensagemDeErro(err)); setSetores([]); });
  }, []);

  const dias = contarDias(dados.primeiroDia, dados.ultimoDia);
  const periodo = montarPeriodo(dados);
  const escolhidos = Object.keys(escolha).length;
  const semPreco = Object.values(escolha).some((v) => v == null);
  const totalItens = useMemo(() => (setores ?? []).reduce((n, s) => n + s.itens.length, 0), [setores]);
  const pronto = dados.nome.trim() && dados.nome_curto.trim() && periodo && !semPreco;

  const criar = async (e) => {
    e.preventDefault();
    setOcupado(true); setErro(null); setErros({});
    const corpo = { nome: dados.nome.trim(), nome_curto: dados.nome_curto.trim(), qr_ativo: dados.qr_ativo, ...periodo };
    const ano = dados.primeiroDia.slice(0, 4);
    let evento;
    try {
      // o código do QR é único na plataforma: se colidir, tenta outro
      for (let tentativa = 0; !evento; tentativa += 1) {
        try { evento = await Eventos.criar({ ...corpo, codigo: sugerirCodigoEvento(dados.nome, ano) }); } catch (err) { if (err.status !== 409 || tentativa >= 2) throw err; }
      }
    } catch (err) {
      const c = errosDeCampo(err); setErros(c);
      setErro(Object.keys(c).length ? 'Confira os campos marcados.' : mensagemDeErro(err));
      setOcupado(false);
      return;
    }
    try {
      if (escolhidos) await Eventos.importarCardapio(evento.id, Object.entries(escolha).map(([id, preco_centavos]) => ({ id, preco_centavos })));
      navigate(`/eventos/${evento.id}`, { replace: true, state: { criado: true } });
    } catch (err) {
      navigate(`/eventos/${evento.id}`, { replace: true, state: { erroImportacao: mensagemDeErro(err) } });
    }
  };

  if (!setores) return <Carregando />;

  return (
    <form onSubmit={criar} noValidate className="max-w-6xl">
      <Cabecalho titulo="Novo evento">
        O evento nasce em preparação: dá para ajustar tudo antes de começar a vender.
      </Cabecalho>
      {erro && <Aviso tom="perigo" className="mt-6">{erro}</Aviso>}

      <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="flex flex-col gap-10">
          <section aria-labelledby="dados">
            <h2 id="dados" className="titulo mb-4 text-3xl">Dados do evento</h2>
            <div className="rounded-lg border-2 border-tinta bg-papel p-5"><EventoForm dados={dados} onChange={setDados} erros={erros} /></div>
          </section>
          <section aria-labelledby="itens">
            <h2 id="itens" className="titulo text-3xl">O que vai ser vendido</h2>
            <p className="mb-4 mt-1 text-tinta-2">Do cardápio da organização. O preço vale só para este evento.</p>
            {totalItens === 0 ? (
              <Aviso tom="aviso">O cardápio está vazio. <Link to="/cardapio" className="underline">Monte o cardápio</Link> antes, ou crie o evento e adicione os itens depois.</Aviso>
            ) : <EscolhaCardapio setores={setores} escolha={escolha} onChange={setEscolha} />}
          </section>
        </div>

        <aside className="lg:sticky lg:top-8 lg:self-start">
          <div className="rounded-lg bg-tinta p-5 text-papel">
            <p className="titulo text-2xl">{dados.nome.trim() || 'Novo evento'}</p>
            <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-[0.95rem]">
              <dt className="opacity-75">Dias</dt><dd className="text-right font-semibold">{dias || '–'}</dd>
              <dt className="opacity-75">Itens</dt><dd className="text-right font-semibold">{escolhidos}</dd>
              <dt className="opacity-75">QR Code</dt><dd className="text-right font-semibold">{dados.qr_ativo ? 'Sim' : 'Não'}</dd>
            </dl>
            <div className="mt-5 border-t border-dashed border-white/40 pt-4">
              <div className="flex items-center justify-between gap-3">
                <label htmlFor="caixas" className="text-[0.95rem] opacity-75">Caixas</label>
                <div className="flex items-center gap-2">
                  <button type="button" aria-label="Menos um caixa" className="size-8 rounded-md bg-white/15 font-bold hover:bg-white/25" onClick={() => setCaixas(Math.max(1, caixas - 1))}>−</button>
                  <input id="caixas" type="number" min={1} max={99} value={caixas} onChange={(e) => setCaixas(Math.max(1, Math.min(99, Number(e.target.value) || 1)))} className="h-8 w-12 rounded-md bg-white/10 text-center font-semibold" />
                  <button type="button" aria-label="Mais um caixa" className="size-8 rounded-md bg-white/15 font-bold hover:bg-white/25" onClick={() => setCaixas(Math.min(99, caixas + 1))}>+</button>
                </div>
              </div>
              <p className="mt-3 text-sm opacity-75">{reais(preco.valor_caixa_dia_centavos)} por caixa em cada dia. Balcões não pagam.</p>
              <p className="titulo mt-1 text-4xl">{reais(calcularCompra({ dias, caixas, preco }).total)}</p>
              <p className="text-sm opacity-75">Estimativa. A compra é feita por Pix na página do evento, depois de criado.</p>
            </div>
          </div>
          <Botao type="submit" tamanho="lg" className="mt-4 w-full" carregando={ocupado} disabled={!pronto}>Criar evento</Botao>
          {!periodo && <p className="mt-2 text-sm text-tinta-2">Informe os dias e os horários para criar.</p>}
          {semPreco && <p className="mt-2 text-sm font-medium text-perigo">Há item marcado sem preço válido.</p>}
        </aside>
      </div>
    </form>
  );
}
