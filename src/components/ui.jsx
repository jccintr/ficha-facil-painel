import { useId, useState } from 'react';

export const cx = (...c) => c.filter(Boolean).join(' ');

const BOTAO = {
  // desabilitado fica neutro (e não laranja desbotado), para o texto continuar legível
  primario: 'bg-laranja text-sobre-laranja hover:bg-laranja-forte border-2 border-transparent disabled:bg-papel-2 disabled:text-tinta-2 disabled:border-fio disabled:opacity-100',
  secundario: 'bg-papel text-tinta border-2 border-tinta hover:bg-papel-2',
  fantasma: 'text-laranja-texto hover:bg-laranja-suave border-2 border-transparent disabled:text-tinta-2 disabled:opacity-100',
  perigo: 'bg-papel text-perigo border-2 border-perigo hover:bg-perigo-suave',
};
const TAMANHO = { md: 'h-11 px-4 text-[0.95rem]', lg: 'h-12 px-5 text-base', sm: 'h-9 px-3 text-sm' };

export function Spinner({ className }) {
  return <span aria-hidden className={cx('inline-block size-4 animate-spin rounded-full border-2 border-current border-r-transparent motion-reduce:animate-none', className)} />;
}

export function Botao({ variante = 'primario', tamanho = 'md', carregando = false, className, children, disabled, type = 'button', ...rest }) {
  return (
    <button
      type={type}
      disabled={disabled || carregando}
      aria-busy={carregando || undefined}
      className={cx(
        'inline-flex select-none items-center justify-center gap-2 rounded-md font-semibold transition-colors active:translate-y-px disabled:cursor-not-allowed disabled:opacity-50',
        BOTAO[variante], TAMANHO[tamanho], className,
      )}
      {...rest}
    >
      {carregando && <Spinner />}
      {children}
    </button>
  );
}

/** Rótulo + campo + erro/ajuda. `children` recebe { id, invalido, descricao }. */
export function Campo({ rotulo, erro, ajuda, children, className }) {
  const id = useId();
  const descId = erro || ajuda ? `${id}-desc` : undefined;
  return (
    <div className={cx('flex flex-col gap-1.5', className)}>
      <label htmlFor={id} className="text-sm font-semibold">{rotulo}</label>
      {children({ id, invalido: Boolean(erro), descricao: descId })}
      {erro ? <p id={descId} className="text-sm font-medium text-perigo">{erro}</p>
        : ajuda ? <p id={descId} className="text-sm text-tinta-2">{ajuda}</p> : null}
    </div>
  );
}

const ENTRADA = 'h-12 w-full rounded-md border-2 bg-papel px-3 text-base text-tinta placeholder:text-tinta-2/70 outline-none focus:border-laranja disabled:bg-papel-2 disabled:text-tinta-2';

export function Entrada({ invalido, descricao, className, ...rest }) {
  return <input aria-invalid={invalido || undefined} aria-describedby={descricao} className={cx(ENTRADA, invalido ? 'border-perigo' : 'border-tinta', className)} {...rest} />;
}

export function Selecao({ invalido, descricao, className, children, ...rest }) {
  return <select aria-invalid={invalido || undefined} aria-describedby={descricao} className={cx(ENTRADA, 'pr-8', invalido ? 'border-perigo' : 'border-tinta', className)} {...rest}>{children}</select>;
}

/** Olho aberto (mostrar) e riscado (ocultar), no traço dos ícones do painel. */
function IconeOlho({ riscado }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" />
      <circle cx="12" cy="12" r="3" />
      {riscado && <path d="M3 3l18 18" />}
    </svg>
  );
}

export function Senha({ invalido, descricao, ...rest }) {
  const [ver, setVer] = useState(false);
  const rotulo = ver ? 'Ocultar senha' : 'Mostrar senha';
  return (
    <div className="relative">
      <Entrada type={ver ? 'text' : 'password'} invalido={invalido} descricao={descricao} className="pr-12" {...rest} />
      <button
        type="button"
        onClick={() => setVer((v) => !v)}
        aria-pressed={ver}
        aria-label={rotulo}
        title={rotulo}
        className="absolute inset-y-1.5 right-1.5 grid w-9 place-items-center rounded text-laranja-texto hover:bg-laranja-suave"
      >
        <IconeOlho riscado={ver} />
      </button>
    </div>
  );
}

const AVISO = {
  perigo: 'border-perigo bg-perigo-suave text-perigo',
  ok: 'border-ok bg-ok-suave text-ok',
  aviso: 'border-aviso bg-aviso-suave text-aviso',
  info: 'border-tinta bg-papel-2 text-tinta',
};

export function Aviso({ tom = 'info', children, className }) {
  return (
    <div role={tom === 'perigo' ? 'alert' : 'status'} className={cx('rounded-md border-l-4 px-4 py-3 text-sm font-medium', AVISO[tom], className)}>
      {children}
    </div>
  );
}

export function Carregando({ rotulo = 'Carregando…' }) {
  return <div className="flex items-center justify-center gap-3 p-10 text-tinta-2" role="status"><Spinner className="size-5" />{rotulo}</div>;
}

const SELO = {
  administrador: 'bg-tinta text-papel',
  conferencia: 'bg-laranja-suave text-laranja-texto',
  leitura: 'bg-papel-2 text-tinta border border-fio',
  neutro: 'bg-papel-2 text-tinta-2 border border-fio',
};

export function Selo({ tom = 'neutro', children }) {
  return <span className={cx('inline-flex items-center rounded px-2 py-0.5 text-xs font-bold', SELO[tom])}>{children}</span>;
}
