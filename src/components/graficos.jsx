import { useState } from 'react';
import { proporcao } from '../lib/relatorios.js';
import { cx } from './ui.jsx';

/**
 * Barras horizontais de uma série só (sem legenda: o título da seção diz o que é).
 * Cada linha: rótulo, barra (laranja, 4px arredondado na ponta) e o valor em texto ao lado.
 * `linhas`: [{ chave, rotulo, valor, texto, detalhe? }]
 */
export function Barras({ linhas, vazio = 'Sem vendas ainda.' }) {
  if (!linhas.length) return <p className="text-tinta-2">{vazio}</p>;
  const max = Math.max(...linhas.map((l) => l.valor));
  return (
    <ul className="flex flex-col gap-3">
      {linhas.map((l) => (
        <li key={l.chave} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 sm:grid-cols-[minmax(6rem,11rem)_minmax(0,1fr)_auto]" title={`${l.rotulo}: ${l.texto}${l.detalhe ? ` (${l.detalhe})` : ''}`}>
          <span className="truncate font-semibold">{l.rotulo}</span>
          {/* no celular a barra desce para a linha de baixo, ocupando a largura toda */}
          <span className="col-span-2 h-5 rounded-r bg-papel-2 sm:order-2 sm:col-span-1">
            <span className="block h-full rounded-r bg-laranja" style={{ width: `${proporcao(l.valor, max)}%` }} />
          </span>
          <span className="order-first col-start-2 row-start-1 whitespace-nowrap text-right tabular-nums sm:order-3 sm:col-start-auto sm:row-start-auto">
            <span className="font-semibold">{l.texto}</span>{l.detalhe && <span className="ml-2 text-sm text-tinta-2">{l.detalhe}</span>}
          </span>
        </li>
      ))}
    </ul>
  );
}

/**
 * Colunas por hora. Só a hora de pico leva o valor escrito; as outras mostram o valor ao passar o mouse
 * ou focar (tooltip), e a tabela ao lado traz todos.
 * `pontos`: [{ chave, rotulo, valor, texto }]
 */
export function Colunas({ pontos, vazio = 'Sem vendas ainda.' }) {
  const [ativo, setAtivo] = useState(null);
  if (!pontos.length) return <p className="text-tinta-2">{vazio}</p>;
  const max = Math.max(...pontos.map((p) => p.valor));
  const pico = pontos.find((p) => p.valor === max)?.chave;
  return (
    <div className="relative pt-7">
      <div className="flex h-48 items-end gap-0.5 border-b border-fio" role="list">
        {pontos.map((p) => (
          <div
            key={p.chave}
            role="listitem"
            tabIndex={0}
            aria-label={`${p.rotulo}: ${p.texto}`}
            onMouseEnter={() => setAtivo(p.chave)}
            onMouseLeave={() => setAtivo(null)}
            onFocus={() => setAtivo(p.chave)}
            onBlur={() => setAtivo(null)}
            className="group relative flex h-full min-w-0 flex-1 items-end justify-center outline-none"
          >
            {(ativo === p.chave || (ativo === null && p.chave === pico)) && (
              <span className={cx('absolute z-10 whitespace-nowrap rounded px-2 py-1 text-xs font-semibold', ativo === p.chave ? 'bg-tinta text-papel' : 'text-tinta')}
                style={{ bottom: `calc(${proporcao(p.valor, max)}% + 4px)` }}>
                {ativo === p.chave ? `${p.rotulo}: ${p.texto}` : p.texto}
              </span>
            )}
            <span className={cx('block w-full max-w-6 rounded-t', ativo === p.chave ? 'bg-laranja-forte' : 'bg-laranja')} style={{ height: `${Math.max(proporcao(p.valor, max), 1)}%` }} />
          </div>
        ))}
      </div>
      <div className="mt-1 flex gap-0.5 text-center text-xs text-tinta-2">
        {pontos.map((p, i) => <span key={p.chave} className="min-w-0 flex-1">{pontos.length <= 12 || i % 2 === 0 ? p.rotulo : ''}</span>)}
      </div>
    </div>
  );
}
