import { useEffect, useState } from 'react';
import { Aparelhos } from '../api/index.js';
import { mensagemDeErro } from '../api/client.js';
import { proximoNumero } from '../lib/compras.js';
import { Aviso, Botao, Campo, Entrada, cx } from './ui.jsx';

const hora = (iso) => new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
const quando = (iso) => new Date(iso).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });

/** Código de pareamento em destaque, com o tempo que falta. */
function CodigoPareamento({ codigo, expiraEm, onExpirou }) {
  const [agora, setAgora] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setAgora(Date.now()), 1000); return () => clearInterval(t); }, []);
  const resta = Math.max(0, Math.round((new Date(expiraEm) - agora) / 1000));
  useEffect(() => { if (resta === 0) onExpirou(); }, [resta, onExpirou]);
  return (
    <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-2 rounded-md bg-tinta px-4 py-3 text-papel">
      <p className="font-mono text-4xl font-bold tracking-[0.3em]" aria-label={`Código ${codigo.split('').join(' ')}`}>{codigo}</p>
      <p className="text-sm opacity-80">No app, toque em Parear e digite o código. Vale até {hora(expiraEm)} ({Math.floor(resta / 60)}:{String(resta % 60).padStart(2, '0')}).</p>
    </div>
  );
}

function FormAparelho({ setores, usados, onCriar, onCancelar }) {
  const [modo, setModo] = useState('caixa');
  const [numero, setNumero] = useState(proximoNumero(usados, 'caixa'));
  const [nome, setNome] = useState(`Caixa ${proximoNumero(usados, 'caixa')}`);
  const [nomeManual, setNomeManual] = useState(false);
  const [doSetor, setDoSetor] = useState([]);
  const [ocupado, setOcupado] = useState(false);

  const nomeBalcao = (ids) => `Balcão ${setores.filter((s) => ids.includes(s.id)).map((s) => s.nome).join(' e ')}`.trim();
  const trocarModo = (m) => {
    const n = proximoNumero(usados, m);
    setModo(m); setNumero(n);
    if (!nomeManual) setNome(m === 'caixa' ? `Caixa ${n}` : (doSetor.length ? nomeBalcao(doSetor) : `Balcão ${n}`));
  };
  const alternarSetor = (id) => {
    const novos = doSetor.includes(id) ? doSetor.filter((x) => x !== id) : [...doSetor, id];
    setDoSetor(novos);
    if (!nomeManual) setNome(novos.length ? nomeBalcao(novos) : `Balcão ${numero}`);
  };
  const salvar = async (e) => {
    e.preventDefault();
    setOcupado(true);
    try { await onCriar({ numero: Number(numero), nome: nome.trim(), modo, ...(modo === 'balcao' ? { setores: doSetor } : {}) }); } finally { setOcupado(false); }
  };

  return (
    <form onSubmit={salvar} className="flex flex-col gap-5 rounded-lg border-2 border-tinta bg-papel p-5" noValidate>
      <div role="radiogroup" aria-label="Tipo de aparelho" className="grid gap-2 sm:grid-cols-2">
        {[['caixa', 'Caixa', 'Vende e imprime as fichas. Conta nos caixas pagos.'], ['balcao', 'Balcão', 'Lê o QR e dá baixa na ficha entregue. Não paga.']].map(([v, t, d]) => (
          <label key={v} className={cx('flex cursor-pointer gap-2 rounded-md border-2 p-3', modo === v ? 'border-laranja bg-laranja-suave' : 'border-fio hover:border-tinta')}>
            <input type="radio" checked={modo === v} onChange={() => trocarModo(v)} className="mt-1 accent-[var(--laranja)]" />
            <span><span className="block font-bold">{t}</span><span className="text-sm text-tinta-2">{d}</span></span>
          </label>
        ))}
      </div>
      <div className="grid gap-5 sm:grid-cols-[7rem_minmax(0,1fr)]">
        <Campo rotulo="Número" ajuda={modo === 'caixa' ? `Vai na ficha: L${numero || ''}-027` : null}>
          {({ id, descricao }) => <Entrada id={id} descricao={descricao} type="number" min={1} max={99} className="text-center font-mono text-xl font-bold" value={numero ?? ''} onChange={(e) => setNumero(e.target.value)} />}
        </Campo>
        <Campo rotulo="Nome">{({ id }) => <Entrada id={id} maxLength={60} value={nome} onChange={(e) => { setNomeManual(true); setNome(e.target.value); }} />}</Campo>
      </div>
      {modo === 'balcao' && setores.length > 0 && (
        <fieldset>
          <legend className="text-sm font-semibold">Setores que este balcão entrega</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {setores.map((s) => (
              <label key={s.id} className={cx('flex cursor-pointer items-center gap-2 rounded-md border-2 px-3 py-2', doSetor.includes(s.id) ? 'border-laranja bg-laranja-suave' : 'border-fio')}>
                <input type="checkbox" checked={doSetor.includes(s.id)} onChange={() => alternarSetor(s.id)} className="accent-[var(--laranja)]" />
                <span className="font-mono font-bold">{s.prefixo}</span> {s.nome}
              </label>
            ))}
          </div>
        </fieldset>
      )}
      <div className="flex gap-3">
        <Botao type="submit" carregando={ocupado} disabled={!nome.trim() || !(Number(numero) >= 1 && Number(numero) <= 99)}>Cadastrar {modo === 'caixa' ? 'caixa' : 'balcão'}</Botao>
        <Botao variante="secundario" onClick={onCancelar}>Cancelar</Botao>
      </div>
    </form>
  );
}

/** Caixas e balcões do evento: cadastro, código de pareamento, revogação. */
export default function AparelhosEvento({ evento, setores, editavel }) {
  const [lista, setLista] = useState(null);
  const [novo, setNovo] = useState(false);
  const [codigos, setCodigos] = useState({}); // { aparelhoId: { codigo, expira_em } }
  const [msg, setMsg] = useState(null);
  const [ocupado, setOcupado] = useState(null);

  const carregar = async () => setLista(await Aparelhos.listar(evento.id));
  useEffect(() => { carregar().catch((err) => setMsg({ tom: 'perigo', texto: mensagemDeErro(err) })); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [evento.id]);
  // com código na tela, confere a cada 5 s se o celular já pareou
  const esperando = Object.keys(codigos).length > 0;
  useEffect(() => {
    if (!esperando) return undefined;
    const t = setInterval(() => { carregar().catch(() => {}); }, 5000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [esperando]);
  if (!lista) return null;

  const caixasAtivos = lista.filter((a) => a.modo === 'caixa' && !a.revogado).length;
  const nomeSetores = (ids) => setores.filter((s) => ids.includes(s.id)).map((s) => s.nome).join(', ');
  const acao = async (chave, fn, ok) => {
    setOcupado(chave); setMsg(null);
    try { await fn(); await carregar(); if (ok) setMsg({ tom: 'ok', texto: ok }); } catch (err) { setMsg({ tom: 'perigo', texto: mensagemDeErro(err) }); } finally { setOcupado(null); }
  };
  const gerar = (a) => acao(`cod-${a.id}`, async () => { const c = await Aparelhos.gerarCodigo(a.id); setCodigos((x) => ({ ...x, [a.id]: c })); });
  const expirou = (id) => setCodigos((x) => { const { [id]: _, ...resto } = x; return resto; });

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-tinta-2">
          {evento.treino
            ? <span className="font-semibold text-tinta">Treino: 1 caixa e 1 balcão.</span>
            : <><span className="font-semibold text-tinta">{caixasAtivos} de {evento.caixas_contratados}</span> caixas pagos em uso.</>}{' '}
          Cada aparelho é um celular com o app; o caixa também precisa da impressora.
        </p>
        {editavel && !novo && <Botao variante="secundario" onClick={() => { setNovo(true); setMsg(null); }}>Cadastrar aparelho</Botao>}
      </div>
      {msg && <Aviso tom={msg.tom}>{msg.texto}</Aviso>}
      {novo && (
        <FormAparelho setores={setores} usados={lista.map((a) => a.numero)} onCancelar={() => setNovo(false)}
          onCriar={async (d) => {
            setMsg(null);
            try { await Aparelhos.criar(evento.id, d); setNovo(false); await carregar(); setMsg({ tom: 'ok', texto: `${d.nome} cadastrado. Gere o código para parear o celular.` }); } catch (err) { setMsg({ tom: 'perigo', texto: mensagemDeErro(err) }); }
          }} />
      )}
      {lista.length === 0 && !novo ? (
        <p className="rounded-lg border-2 border-dashed border-tinta bg-papel p-5 text-tinta-2">Nenhum aparelho cadastrado.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {lista.map((a) => (
            <li key={a.id} className={cx('rounded-lg border-2 bg-papel px-4 py-3', a.revogado ? 'border-fio text-tinta-2' : 'border-tinta')}>
              <div className="flex flex-wrap items-center gap-4">
                <span aria-hidden className={cx('titulo flex size-12 shrink-0 items-center justify-center rounded-md text-2xl', a.modo === 'caixa' ? 'bg-tinta text-papel' : 'border-2 border-tinta')}>{a.numero}</span>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{a.nome}</p>
                  <p className="text-sm text-tinta-2">
                    {a.modo === 'caixa' ? 'Caixa' : `Balcão${a.setores.length ? ` de ${nomeSetores(a.setores)}` : ', todos os setores'}`}.{' '}
                    {a.revogado ? 'Acesso revogado.' : a.pareado ? `Pareado${a.ultimo_contato ? `, visto em ${quando(a.ultimo_contato)}` : ''}.` : 'Ainda não pareado.'}
                  </p>
                </div>
                {editavel && (
                  <div className="flex flex-wrap gap-2">
                    {(!a.pareado || a.revogado) && <Botao tamanho="sm" carregando={ocupado === `cod-${a.id}`} onClick={() => gerar(a)}>{codigos[a.id] ? 'Novo código' : 'Gerar código'}</Botao>}
                    {a.pareado && !a.revogado && <Botao tamanho="sm" variante="perigo" carregando={ocupado === `rev-${a.id}`}
                      onClick={() => { if (window.confirm(`Revogar ${a.nome}? O celular deixa de sincronizar na hora.`)) acao(`rev-${a.id}`, () => Aparelhos.revogar(a.id), `${a.nome} revogado.`); }}>Revogar</Botao>}
                    {!a.pareado_em && <Botao tamanho="sm" variante="fantasma" carregando={ocupado === `x-${a.id}`} onClick={() => acao(`x-${a.id}`, () => Aparelhos.excluir(a.id))}>Excluir</Botao>}
                  </div>
                )}
              </div>
              {codigos[a.id] && (!a.pareado || a.revogado) && <CodigoPareamento codigo={codigos[a.id].codigo} expiraEm={codigos[a.id].expira_em} onExpirou={() => expirou(a.id)} />}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
