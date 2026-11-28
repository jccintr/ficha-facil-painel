import { cx } from './ui.jsx';

/** Ícone do app (a ficha "FF") e o nome. */
export default function Marca({ className, claro = false, tamanho = 'md' }) {
  const lado = tamanho === 'lg' ? 'size-12' : 'size-9';
  return (
    <span className={cx('inline-flex items-center gap-2.5', className)}>
      <img src="/icon.png" alt="" className={cx(lado, 'rounded-lg', claro && 'ring-2 ring-white/80')} />
      <span className={cx('titulo', tamanho === 'lg' ? 'text-3xl' : 'text-2xl')}>Ficha Fácil</span>
    </span>
  );
}
