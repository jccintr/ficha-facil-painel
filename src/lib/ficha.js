/** Utilidades da ficha desenhada nas telas de acesso (imita a ficha térmica de 58 mm, 32 colunas). */
export const COLUNAS = 32;

/** Caixa alta sem acento (como a impressora ESC/POS imprime) e cortada nas 32 colunas. */
export function paraImpressora(texto, colunas = COLUNAS) {
  const limpo = String(texto ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().trim();
  return limpo.length > colunas ? `${limpo.slice(0, colunas - 1)}…` : limpo;
}

/** Data e hora como na ficha: dd/mm/aa hh:mm. */
export function dataDaFicha(d = new Date()) {
  const p = (n) => String(n).padStart(2, '0');
  return `${p(d.getDate())}/${p(d.getMonth() + 1)}/${String(d.getFullYear()).slice(-2)} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

/** Desenha um "olho" do QR (7×7: anel, folga e miolo 3×3) com o canto superior esquerdo em (r, c). */
function olho(m, r, c) {
  for (let i = 0; i < 7; i += 1) {
    for (let j = 0; j < 7; j += 1) {
      const anel = i === 0 || i === 6 || j === 0 || j === 6;
      const miolo = i >= 2 && i <= 4 && j >= 2 && j <= 4;
      m[r + i][c + j] = anel || miolo;
    }
  }
}

/**
 * Padrão com cara de QR (decorativo, não é um QR de verdade) gerado a partir de um texto:
 * o mesmo texto desenha sempre o mesmo padrão. Devolve uma matriz n×n de booleanos (n ≥ 15).
 */
export function padraoQr(texto, n = 21) {
  let h = 2166136261;
  for (const ch of String(texto)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  const m = Array.from({ length: n }, () => Array(n).fill(false));
  for (let i = 0; i < n; i += 1) {
    for (let j = 0; j < n; j += 1) {
      h = Math.imul(h ^ (i * 31 + j), 16777619);
      m[i][j] = (h >>> 13) % 2 === 0;
    }
  }
  // folga branca em volta dos olhos
  for (let i = 0; i < 8; i += 1) {
    for (let j = 0; j < 8; j += 1) {
      m[i][j] = false; m[i][n - 1 - j] = false; m[n - 1 - i][j] = false;
    }
  }
  olho(m, 0, 0); olho(m, 0, n - 7); olho(m, n - 7, 0);
  return m;
}
