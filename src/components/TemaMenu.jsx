import { useTema } from '../context/ThemeContext.jsx';
import { cx } from './ui.jsx';

const OPCOES = [['claro', 'Claro'], ['escuro', 'Escuro'], ['sistema', 'Sistema']];

/** Escolha do tema em três botões. `escuroFixo` para usar sobre fundo escuro (barra lateral). */
export default function TemaMenu({ escuroFixo = false, className }) {
  const { tema, setTema } = useTema();
  return (
    <div role="radiogroup" aria-label="Tema" className={cx('inline-flex rounded-md p-0.5 text-xs font-semibold', escuroFixo ? 'bg-white/10' : 'border-2 border-tinta bg-papel', className)}>
      {OPCOES.map(([valor, rotulo]) => {
        const ativo = tema === valor;
        return (
          <button
            key={valor}
            type="button"
            role="radio"
            aria-checked={ativo}
            onClick={() => setTema(valor)}
            className={cx(
              'rounded px-2.5 py-1',
              ativo ? (escuroFixo ? 'bg-menu-texto text-menu' : 'bg-tinta text-papel') : (escuroFixo ? 'text-menu-suave hover:text-menu-texto' : 'text-tinta-2 hover:text-tinta'),
            )}
          >
            {rotulo}
          </button>
        );
      })}
    </div>
  );
}
