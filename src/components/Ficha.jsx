import { COLUNAS, dataDaFicha, padraoQr, paraImpressora } from '../lib/ficha.js';
import { cx } from './ui.jsx';

function Qr({ texto }) {
  const m = padraoQr(texto);
  return (
    <svg viewBox={`0 0 ${m.length} ${m.length}`} className="mx-auto size-28" aria-hidden shapeRendering="crispEdges">
      {m.flatMap((linha, i) => linha.map((on, j) => (on ? <rect key={`${i}-${j}`} x={j} y={i} width="1" height="1" fill="currentColor" /> : null)))}
    </svg>
  );
}

/**
 * Desenho da ficha térmica de 58 mm, no mesmo layout que o app imprime (docs/ESPECIFICACAO.md §4).
 * Decorativa: o conteúdo é lido pelos leitores de tela no texto da própria tela, não aqui.
 */
export default function Ficha({ evento, itens = [], codigo, valor, operador = 'Cx 1', qr = true, canhoto, destaque, className }) {
  return (
    <div aria-hidden className={cx('ficha w-[21rem] px-6 pb-7 pt-6 text-[15px] leading-snug shadow-[0_18px_30px_-12px_rgb(0_0_0/.45)]', className)}>
      <p className="text-center font-bold">{paraImpressora(evento) || ' '}</p>
      <div className="mt-3 space-y-0.5">
        {itens.map((item) => <p key={item} className="font-bold">{paraImpressora(item, COLUNAS)}</p>)}
      </div>
      <p key={destaque} className={cx('mt-3 text-center text-[1.9rem] font-bold tracking-wide', destaque && 'tingir')}>{codigo}</p>
      {qr && <div className="mt-2"><Qr texto={`${evento}|${codigo}`} /></div>}
      {valor && <p className="mt-2 text-center font-bold">{valor}</p>}
      <p className="text-center">{dataDaFicha()}</p>
      <p className="text-center">{paraImpressora(operador)}</p>
      {canhoto && (
        <>
          <div className="my-3 flex items-center gap-2 text-[12px]"><div className="picote flex-1" /><span>destaque</span><div className="picote flex-1" /></div>
          <div className="flex justify-between font-bold"><span>CANHOTO</span><span>{codigo}</span></div>
          <p>{paraImpressora(canhoto)}</p>
        </>
      )}
    </div>
  );
}
