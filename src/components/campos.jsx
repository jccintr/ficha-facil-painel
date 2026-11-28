import { useEffect, useState } from 'react';
import { reaisSemSimbolo, lerReais } from '../lib/dinheiro.js';
import { Entrada, cx } from './ui.jsx';

/**
 * Campo de preço. Mostra "12,50" com "R$" na frente; `onChange` recebe centavos (ou null enquanto o texto não for um valor).
 */
export function DinheiroInput({ value, onChange, className, invalido, compacto = false, ...rest }) {
  const [texto, setTexto] = useState(value == null ? '' : reaisSemSimbolo(value));
  useEffect(() => {
    // valor trocado por fora (ex.: formulário limpo) atualiza o texto
    if (value == null) setTexto('');
    else if (lerReais(texto) !== value) setTexto(reaisSemSimbolo(value));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);
  return (
    <div className={cx('relative', className)}>
      <span aria-hidden className="pointer-events-none absolute inset-y-0 left-3 flex items-center font-semibold text-tinta-2">R$</span>
      <Entrada
        inputMode="decimal"
        invalido={invalido}
        className={cx('pl-10 text-right tabular-nums', compacto && 'h-10')}
        value={texto}
        onChange={(e) => { setTexto(e.target.value); onChange(lerReais(e.target.value)); }}
        onBlur={() => { const c = lerReais(texto); if (c != null) setTexto(reaisSemSimbolo(c)); }}
        {...rest}
      />
    </div>
  );
}

/** A letra do setor, como sai no código da ficha (L2-027). */
export function Prefixo({ letra, grande = false, apagado = false }) {
  return (
    <span
      aria-hidden
      className={cx(
        'titulo inline-flex shrink-0 items-center justify-center rounded-md',
        grande ? 'size-14 text-4xl' : 'size-9 text-2xl',
        apagado ? 'bg-papel-2 text-tinta-2' : 'bg-laranja text-sobre-laranja',
      )}
    >
      {letra}
    </span>
  );
}

/** Cabeçalho de página: título grande, texto de apoio e ações à direita. */
export function Cabecalho({ titulo, children, acoes }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <h1 className="titulo text-5xl">{titulo}</h1>
        {children && <div className="mt-2 max-w-2xl text-tinta-2">{children}</div>}
      </div>
      {acoes && <div className="flex flex-wrap gap-3">{acoes}</div>}
    </div>
  );
}

/** Chave liga/desliga acessível. */
export function Chave({ ligado, onChange, rotulo, disabled }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={ligado}
      aria-label={rotulo}
      disabled={disabled}
      onClick={() => onChange(!ligado)}
      className={cx(
        'relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border-2 transition-colors disabled:opacity-50',
        ligado ? 'border-laranja bg-laranja' : 'border-tinta bg-papel-2',
      )}
    >
      <span className={cx('inline-block size-5 rounded-full transition-transform', ligado ? 'translate-x-5 bg-white' : 'translate-x-0.5 bg-tinta')} />
    </button>
  );
}
