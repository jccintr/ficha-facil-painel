import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Compras } from '../api/index.js';
import { mensagemDeErro } from '../api/client.js';
import { calcularCompra, STATUS_COMPRA, TIPO_CHAVE_PIX } from '../lib/compras.js';
import { reais } from '../lib/dinheiro.js';
import { Aviso, Botao, Campo, Entrada, cx } from './ui.jsx';

const dataHora = (iso) => new Date(iso).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });

function Contador({ valor, min, onChange }) {
  return (
    <div className="flex items-center gap-2">
      <button type="button" aria-label="Menos um caixa" disabled={valor <= min} onClick={() => onChange(valor - 1)}
        className="size-11 rounded-md border-2 border-tinta text-xl font-bold hover:bg-papel-2 disabled:opacity-40">−</button>
      <input aria-label="Caixas" type="number" min={min} max={99} value={valor}
        onChange={(e) => onChange(Math.max(min, Math.min(99, Number(e.target.value) || min)))}
        className="titulo h-11 w-16 rounded-md border-2 border-tinta bg-papel text-center text-2xl" />
      <button type="button" aria-label="Mais um caixa" disabled={valor >= 99} onClick={() => onChange(valor + 1)}
        className="size-11 rounded-md border-2 border-tinta text-xl font-bold hover:bg-papel-2 disabled:opacity-40">+</button>
    </div>
  );
}

function Copiar({ texto, rotulo }) {
  const [copiado, setCopiado] = useState(false);
  const copiar = async () => {
    try { await navigator.clipboard.writeText(texto); setCopiado(true); setTimeout(() => setCopiado(false), 2500); } catch { /* sem permissão: a pessoa seleciona o texto */ }
  };
  return <Botao variante="secundario" aria-label={rotulo} onClick={copiar}>{copiado ? 'Copiado' : 'Copiar'}</Botao>;
}

/** Para quem paga digitando a chave: chave, recebedor e o valor exato (o QR já leva tudo isso). */
function DadosPix({ compra }) {
  const { pix } = compra;
  return (
    <div className="mt-1 rounded-md border-2 border-dashed border-fio px-4 py-3">
      <p className="text-sm font-semibold">Ou pague pela chave</p>
      <dl className="mt-2 grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-4 gap-y-2 text-[0.95rem]">
        <dt className="text-tinta-2">{TIPO_CHAVE_PIX[pix.tipo]}</dt>
        <dd className="flex min-w-0 items-center gap-2">
          <span className="min-w-0 break-all font-mono font-semibold">{pix.chave}</span>
          <Copiar texto={pix.chave} rotulo="Copiar a chave Pix" />
        </dd>
        <dt className="text-tinta-2">Recebedor</dt>
        <dd>{pix.recebedor}</dd>
        <dt className="text-tinta-2">Valor</dt>
        <dd className="font-semibold tabular-nums">{reais(compra.total_centavos)} <span className="font-normal text-tinta-2">exatos, para a conferência bater</span></dd>
      </dl>
      {pix.instrucoes && <p className="mt-3 border-t-2 border-fio pt-2 text-[0.95rem]">{pix.instrucoes}</p>}
    </div>
  );
}

/** QR do Pix, o "copia e cola" e a chave da plataforma. */
function Pix({ compra }) {
  const [img, setImg] = useState(null);
  useEffect(() => {
    QRCode.toDataURL(compra.pix_copia_cola, { margin: 1, width: 440, errorCorrectionLevel: 'M' }).then(setImg).catch(() => setImg(null));
  }, [compra.pix_copia_cola]);
  return (
    <div className="grid gap-5 sm:grid-cols-[13rem_minmax(0,1fr)]">
      <div className="rounded-lg bg-white p-2">
        {img ? <img src={img} alt="QR Code do Pix" className="w-full" /> : <div className="aspect-square" />}
      </div>
      <div className="flex min-w-0 flex-col gap-3">
        <p className="titulo text-4xl">{reais(compra.total_centavos)}</p>
        <p className="text-tinta-2">{compra.caixas} {compra.caixas === 1 ? 'caixa' : 'caixas'} em {compra.dias} {compra.dias === 1 ? 'dia' : 'dias'}: {compra.caixas_dia_cobrados} caixas-dia a {reais(compra.valor_caixa_dia_centavos)}.</p>
        <label htmlFor={`pix-${compra.id}`} className="text-sm font-semibold">Pix copia e cola</label>
        <div className="flex gap-2">
          <input id={`pix-${compra.id}`} readOnly value={compra.pix_copia_cola} onFocus={(e) => e.target.select()}
            className="h-11 min-w-0 flex-1 rounded-md border-2 border-tinta bg-papel-2 px-3 font-mono text-sm" />
          <Copiar texto={compra.pix_copia_cola} rotulo="Copiar o Pix copia e cola" />
        </div>
        {compra.pix && <DadosPix compra={compra} />}
      </div>
    </div>
  );
}

/**
 * Caixas pagos do evento: compra por Pix (gera, mostra o QR, "já paguei", cancela) e histórico.
 * `onMudou` recarrega o evento (os contratados mudam quando a plataforma confirma).
 */
export default function PagamentoEvento({ evento, dias, editavel, onMudou }) {
  const [compras, setCompras] = useState(null);
  const [preco, setPreco] = useState(null);
  const [caixas, setCaixas] = useState(evento.caixas_contratados ? evento.caixas_contratados + 1 : 2);
  const [comprovante, setComprovante] = useState('');
  const [msg, setMsg] = useState(null);
  const [ocupado, setOcupado] = useState(null);

  const carregar = async () => {
    const [c, p] = await Promise.all([Compras.listar(evento.id), Compras.precos()]);
    setCompras(c); setPreco(p);
  };
  useEffect(() => { carregar().catch((err) => setMsg({ tom: 'perigo', texto: mensagemDeErro(err) })); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [evento.id]);

  if (!compras || !preco) return null;
  const aberta = compras.find((c) => c.status === 'pendente' || c.status === 'aguardando_confirmacao');
  const historico = compras.filter((c) => c !== aberta);
  const minimo = Math.max(1, evento.caixas_contratados);
  const conta = calcularCompra({ dias, caixas, diasContratados: evento.dias_contratados, caixasContratados: evento.caixas_contratados, preco });
  const tudoPago = evento.caixas_contratados > 0 && evento.dias_contratados >= dias;

  const acao = async (chave, fn, ok) => {
    setOcupado(chave); setMsg(null);
    try { await fn(); await carregar(); await onMudou(); if (ok) setMsg({ tom: 'ok', texto: ok }); } catch (err) { setMsg({ tom: 'perigo', texto: mensagemDeErro(err) }); } finally { setOcupado(null); }
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-lg border-2 border-tinta bg-papel p-4">
          <p className="text-sm text-tinta-2">Caixas pagos</p>
          <p className="titulo text-4xl">{evento.caixas_contratados}</p>
        </div>
        <div className="rounded-lg border-2 border-tinta bg-papel p-4">
          <p className="text-sm text-tinta-2">Dias pagos</p>
          <p className="titulo text-4xl">{evento.dias_contratados}<span className="text-2xl text-tinta-2"> de {dias || '–'}</span></p>
        </div>
        <div className="rounded-lg border-2 border-tinta bg-papel p-4">
          <p className="text-sm text-tinta-2">Caixa-dia</p>
          <p className="titulo text-4xl">{reais(preco.valor_caixa_dia_centavos)}</p>
        </div>
      </div>

      {msg && <Aviso tom={msg.tom}>{msg.texto}</Aviso>}

      {aberta?.status === 'pendente' && (
        <div className="rounded-lg border-2 border-laranja bg-papel p-5">
          <h3 className="titulo text-2xl">Pague com Pix</h3>
          <p className="mb-5 mt-1 text-tinta-2">Pague pelo app do seu banco e avise aqui. Os caixas liberam assim que o pagamento for confirmado.</p>
          <Pix compra={aberta} />
          {editavel && (
            <div className="mt-6 flex flex-col gap-3 border-t-2 border-dashed border-fio pt-5">
              <Campo rotulo="Observação para conferência (opcional)" ajuda="Por exemplo: nome de quem pagou ou o código da transação.">
                {({ id, descricao }) => <Entrada id={id} descricao={descricao} maxLength={500} value={comprovante} onChange={(e) => setComprovante(e.target.value)} />}
              </Campo>
              <div className="flex flex-wrap gap-3">
                <Botao carregando={ocupado === 'pago'} onClick={() => acao('pago', () => Compras.jaPaguei(aberta.id, comprovante.trim()), 'Pagamento informado. Assim que for confirmado, os caixas ficam liberados.')}>Já paguei</Botao>
                <Botao variante="fantasma" carregando={ocupado === 'cancelar'} onClick={() => acao('cancelar', () => Compras.cancelar(aberta.id))}>Cancelar esta cobrança</Botao>
              </div>
            </div>
          )}
        </div>
      )}

      {aberta?.status === 'aguardando_confirmacao' && (
        <div className="flex flex-wrap items-center gap-4 rounded-lg bg-aviso-suave px-5 py-4 text-aviso">
          <p className="min-w-0 flex-1 font-medium">
            Pagamento de {reais(aberta.total_centavos)} informado em {dataHora(aberta.informada_paga_em)}. Estamos conferindo; os caixas liberam na confirmação.
          </p>
          {editavel && <Botao tamanho="sm" variante="secundario" carregando={ocupado === 'cancelar'} onClick={() => acao('cancelar', () => Compras.cancelar(aberta.id))}>Cancelar</Botao>}
        </div>
      )}

      {editavel && !aberta && (
        <div className="rounded-lg border-2 border-tinta bg-papel p-5">
          <h3 className="titulo text-2xl">{tudoPago ? 'Comprar mais caixas' : 'Comprar caixas-dia'}</h3>
          {!dias ? <p className="mt-1 text-tinta-2">Defina o primeiro e o último dia do evento para calcular.</p> : (
            <>
              <p className="mt-1 text-tinta-2">
                Quantos caixas o evento vai ter em todos os {dias} {dias === 1 ? 'dia' : 'dias'}? Balcões não pagam.
                {evento.caixas_contratados > 0 && ` Você paga só o que falta.`}
              </p>
              <div className="mt-5 flex flex-wrap items-end gap-x-8 gap-y-4">
                <div><p className="mb-1.5 text-sm font-semibold">Caixas</p><Contador valor={caixas} min={minimo} onChange={setCaixas} /></div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm text-tinta-2">{conta.cobrados} caixas-dia × {reais(preco.valor_caixa_dia_centavos)}{conta.minimoAplicado && ' (valor mínimo por compra)'}</p>
                  <p className="titulo text-4xl">{reais(conta.total)}</p>
                </div>
                <Botao tamanho="lg" disabled={!conta.cobrados || dias > preco.max_dias} carregando={ocupado === 'criar'}
                  onClick={() => acao('criar', () => Compras.criar(evento.id, caixas))}>Gerar Pix</Botao>
              </div>
              {dias > preco.max_dias && <p className="mt-3 text-sm font-medium text-perigo">O máximo por evento é {preco.max_dias} dias. Fale com o suporte.</p>}
            </>
          )}
        </div>
      )}

      {historico.length > 0 && (
        <details className="rounded-lg border-2 border-fio bg-papel px-5 py-3">
          <summary className="cursor-pointer font-semibold">Histórico de compras</summary>
          <ul className="mt-3 divide-y divide-fio">
            {historico.map((c) => (
              <li key={c.id} className="flex flex-wrap items-center justify-between gap-3 py-2.5 text-[0.95rem]">
                <span>{dataHora(c.criada_em)}</span>
                <span>{c.caixas} caixas, {c.dias} dias</span>
                <span className="font-semibold tabular-nums">{reais(c.total_centavos)}</span>
                <span className={cx('rounded px-2 py-0.5 text-xs font-bold', c.status === 'paga' ? 'bg-ok-suave text-ok' : 'bg-papel-2 text-tinta-2')}>{STATUS_COMPRA[c.status]}</span>
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}
