/** Centavos → "R$ 12,50". */
export function reais(centavos) {
  return (Number(centavos) / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }).replace(/ /g, ' ');
}

/** Centavos → "12,50" (para o campo de edição). */
export const reaisSemSimbolo = (centavos) => (Number(centavos) / 100).toFixed(2).replace('.', ',');

/**
 * Texto digitado → centavos. Aceita "12", "12,5", "12,50", "R$ 1.234,56" e "12.50".
 * Devolve null se não for um valor válido (ou negativo).
 */
export function lerReais(texto) {
  let t = String(texto ?? '').replace(/R\$|\s/g, '');
  if (!t) return null;
  if (t.includes(',')) t = t.replace(/\./g, '').replace(',', '.');
  else if ((t.match(/\./g) ?? []).length > 1) t = t.replace(/\./g, '');
  if (!/^\d+(\.\d{1,2})?$/.test(t)) return null;
  return Math.round(Number(t) * 100);
}
