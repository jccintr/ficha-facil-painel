import { useRef } from 'react';
import { cx } from './ui.jsx';

const TAMANHO = 6;

/**
 * Seis casas para o código enviado por e-mail. Aceita digitar, apagar (volta uma casa), setas e colar o código inteiro.
 * `value` é uma string de até 6 posições; casa vazia no meio vira espaço (o código está completo com /^\d{6}$/).
 */
export default function CodigoInput({ value, onChange, invalido = false, disabled = false, idPrimeiro, descricao }) {
  const refs = useRef([]);
  const digitos = Array.from({ length: TAMANHO }, (_, i) => (value[i] ?? '').trim());
  const foco = (i) => refs.current[Math.max(0, Math.min(TAMANHO - 1, i))]?.focus();

  const definir = (i, texto) => {
    const novos = [...digitos];
    novos[i] = texto;
    onChange(novos.map((d) => d || ' ').join('').trimEnd());
  };

  const aoDigitar = (i, e) => {
    const so = e.target.value.replace(/\D/g, '');
    if (!so) return;
    if (so.length > 1) { // colou ou o teclado completou o código
      onChange((value.slice(0, i) + so).slice(0, TAMANHO));
      foco(i + so.length);
      return;
    }
    definir(i, so);
    foco(i + 1);
  };

  const aoTeclar = (i, e) => {
    if (e.key === 'Backspace') {
      e.preventDefault();
      if (digitos[i]) definir(i, '');
      else if (i > 0) { definir(i - 1, ''); foco(i - 1); }
    } else if (e.key === 'ArrowLeft') { e.preventDefault(); foco(i - 1); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); foco(i + 1); }
  };

  const aoColar = (i, e) => {
    e.preventDefault();
    const so = e.clipboardData.getData('text').replace(/\D/g, '');
    if (!so) return;
    onChange((value.slice(0, i) + so).slice(0, TAMANHO));
    foco(i + so.length);
  };

  return (
    <div className="flex gap-2" role="group" aria-label="Código de 6 dígitos" aria-describedby={descricao}>
      {digitos.map((d, i) => (
        <input
          key={i}
          ref={(el) => { refs.current[i] = el; }}
          id={i === 0 ? idPrimeiro : undefined}
          aria-label={`Dígito ${i + 1}`}
          aria-invalid={invalido || undefined}
          inputMode="numeric"
          autoComplete={i === 0 ? 'one-time-code' : 'off'}
          maxLength={TAMANHO}
          disabled={disabled}
          value={d}
          onChange={(e) => aoDigitar(i, e)}
          onKeyDown={(e) => aoTeclar(i, e)}
          onPaste={(e) => aoColar(i, e)}
          onFocus={(e) => e.target.select()}
          className={cx(
            'h-14 w-11 rounded-md border-2 bg-papel text-center font-mono text-2xl font-bold text-tinta outline-none focus:border-laranja sm:w-12',
            invalido ? 'border-perigo' : 'border-tinta',
          )}
        />
      ))}
    </div>
  );
}
