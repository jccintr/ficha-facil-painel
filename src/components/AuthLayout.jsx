import Marca from './Marca.jsx';
import TemaMenu from './TemaMenu.jsx';
import { cx } from './ui.jsx';

/**
 * Moldura das telas de acesso: à esquerda, a "impressora" laranja com a fenda de onde sai a ficha
 * (`ficha` é o desenho, que muda conforme o que a pessoa digita); à direita, o formulário.
 */
export default function AuthLayout({ titulo, subtitulo, ficha, children, largo = false }) {
  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <aside className="relative hidden overflow-hidden bg-laranja text-white lg:sticky lg:top-0 lg:flex lg:h-screen lg:flex-col">
        <div className="px-12 pt-10"><Marca claro tamanho="lg" /></div>
        {/* fenda da impressora */}
        <div className="relative mx-auto mt-[min(6vh,3.5rem)] w-[25rem]">
          <div className="h-6 rounded-full bg-[#1f1b16] shadow-[inset_0_3px_6px_rgb(0_0_0/.6)]" />
          <div className="mx-auto -mt-3 flex w-[21rem] justify-center overflow-hidden pt-3 pb-8">
            {ficha && <div className="imprimindo">{ficha}</div>}
          </div>
        </div>
        <p className="titulo mt-auto max-w-md px-12 pb-12 text-[2.6rem] text-white">
          Ficha impressa na hora. Caixa conferido no fim da noite.
        </p>
      </aside>

      <main className="flex min-h-screen flex-col">
        <header className="flex items-center justify-between gap-4 bg-laranja px-5 py-4 text-white lg:bg-transparent lg:px-10 lg:py-6">
          <Marca claro className="lg:invisible" />
          <TemaMenu />
        </header>
        <div className="flex flex-1 items-start justify-center px-5 py-10 lg:items-center lg:px-10">
          <div className={cx('w-full', largo ? 'max-w-lg' : 'max-w-md')}>
            <h1 className="titulo text-5xl">{titulo}</h1>
            {subtitulo && <p className="mt-3 text-[1.05rem] text-tinta-2">{subtitulo}</p>}
            <div className="mt-8">{children}</div>
          </div>
        </div>
      </main>
    </div>
  );
}
