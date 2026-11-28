/** Sugestões de códigos a partir dos nomes (a pessoa pode trocar). */
const semAcento = (t) => String(t ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase();

/** Código do item (até 4 letras/números): "X-Burger" → "XBUR", "Água" → "AGUA"; repetido ganha número no fim. */
export function sugerirCodigoItem(nome, usados = []) {
  const base = semAcento(nome).replace(/[^A-Z0-9]/g, '').slice(0, 4) || 'ITEM';
  const ocupados = new Set(usados);
  if (!ocupados.has(base)) return base;
  for (let n = 2; ; n += 1) {
    const c = `${base.slice(0, 4 - String(n).length)}${n}`;
    if (!ocupados.has(c)) return c;
  }
}

/** Prefixo do setor: a primeira letra do nome que ainda não foi usada ("Lanches" → "L"). */
export function sugerirPrefixo(nome, usados = []) {
  const ocupados = new Set(usados);
  const letras = [...semAcento(nome).replace(/[^A-Z]/g, ''), ...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'];
  return letras.find((l) => !ocupados.has(l)) ?? '';
}

/** Cabe em `max` colunas sem cortar palavra no meio (se a primeira palavra já não cabe, corta ela). */
function caber(texto, max) {
  const palavras = semAcento(texto).replace(/\s+/g, ' ').trim().split(' ').filter(Boolean);
  let saida = '';
  for (const p of palavras) {
    const com = saida ? `${saida} ${p}` : p;
    if (com.length > max) return saida || p.slice(0, max);
    saida = com;
  }
  return saida;
}

/** Nome impresso no topo da ficha (até 24 colunas, sem acento): "Festa de São Benedito 2027" → "FESTA DE SAO BENEDITO". */
export const sugerirNomeCurto = (nome) => caber(nome, 24);

/** Nome do item como sai na ficha (até 20 colunas, sem acento): "Algodão-doce" → "ALGODAO-DOCE". */
export const sugerirNomeImpressao = (nome) => caber(nome, 20);

/**
 * Código do evento, que vai no QR e precisa ser único na plataforma: 3 letras do nome + ano + 2 caracteres aleatórios.
 * "Carnaval 2027" → "CAR27K4".
 */
export function sugerirCodigoEvento(nome, ano, aleatorio = Math.random) {
  const letras = semAcento(nome).replace(/[^A-Z]/g, '').slice(0, 3).padEnd(3, 'X');
  const sufixo = Array.from({ length: 2 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.floor(aleatorio() * 32)]).join('');
  return `${letras}${String(ano).slice(-2)}${sufixo}`;
}
