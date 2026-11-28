import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { cx } from '../components/ui.jsx';

/** O caminho até o primeiro evento, na ordem em que as coisas precisam acontecer. */
const PASSOS = [
  { to: '/cardapio', titulo: 'Monte o cardápio', texto: 'Setores (lanches, bebidas, doces) e itens com preço. Serve de base para todos os eventos.' },
  { to: '/eventos/novo', titulo: 'Crie o evento', texto: 'Nome, dias e o que do cardápio entra. Dá para ajustar preço só naquele evento.' },
  { to: '/funcionarios', titulo: 'Cadastre os funcionários', texto: 'Quem vai operar caixa e balcão entra no app só com nome e PIN.' },
  { to: '/eventos', titulo: 'Contrate os caixas-dia', texto: 'Paga por Pix: cada caixa em cada dia de evento. Balcões não pagam.' },
  { to: '/eventos', titulo: 'Pareie os aparelhos', texto: 'Celular e impressora de cada caixa e balcão, com o código que o painel mostra.' },
];

export default function InicioPage() {
  const { organizacao, usuario, ehAdmin } = useAuth();
  return (
    <div className="max-w-4xl">
      <p className="text-tinta-2">Olá, {usuario.nome.split(' ')[0]}.</p>
      <h1 className="titulo mt-1 text-5xl sm:text-6xl">{organizacao.nome}</h1>

      <section aria-labelledby="passos" className="mt-12">
        <h2 id="passos" className="titulo text-3xl">Até o primeiro evento</h2>
        <p className="mt-2 max-w-2xl text-tinta-2">
          {ehAdmin
            ? 'Nesta ordem. A compra dos caixas-dia e o pareamento ficam na página de cada evento.'
            : 'Quem administra a organização segue estes passos. Você acompanha tudo por aqui.'}
        </p>
        <ol className="mt-6 overflow-hidden rounded-lg border-2 border-tinta bg-papel">
          {PASSOS.map((p, i) => (
            <li key={p.titulo} className={cx('grid grid-cols-[3.5rem_minmax(0,1fr)_auto] items-start gap-4 px-5 py-4', i > 0 && 'border-t-2 border-dashed border-fio')}>
              <span className="titulo text-4xl text-laranja-texto">{i + 1}</span>
              <div>
                <p className="text-lg font-bold">{p.titulo}</p>
                <p className="text-tinta-2">{p.texto}</p>
              </div>
              {p.to && ehAdmin
                ? <Link to={p.to} className="mt-1 rounded-md border-2 border-tinta px-3 py-1.5 text-sm font-semibold hover:bg-papel-2">Abrir</Link>
                : <span className="mt-1 text-sm text-tinta-2">{p.to ? '' : 'em breve'}</span>}
            </li>
          ))}
        </ol>
        {ehAdmin && (
          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3 rounded-lg bg-tinta px-5 py-4 text-papel">
            <p className="flex-1 font-medium">Chame quem vai ajudar: conferência para quem fecha o caixa, leitura para quem só acompanha.</p>
            <Link to="/usuarios" className="rounded-md bg-laranja px-4 py-2.5 font-semibold text-sobre-laranja hover:bg-laranja-forte">Convidar pessoas</Link>
          </div>
        )}
      </section>
    </div>
  );
}
