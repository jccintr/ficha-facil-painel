import { describe, expect, it } from 'vitest';
import { COLUNAS, dataDaFicha, padraoQr, paraImpressora } from '../../src/lib/ficha.js';
import { MENU, menuDoPerfil, nomeDoPerfil } from '../../src/lib/perfis.js';

describe('ficha', () => {
  it('imprime em caixa alta, sem acento e corta nas 32 colunas', () => {
    expect(paraImpressora('  Paróquia São Benedito ')).toBe('PAROQUIA SAO BENEDITO');
    expect(paraImpressora(null)).toBe('');
    const longo = paraImpressora('x'.repeat(40));
    expect(longo).toHaveLength(COLUNAS);
    expect(longo.endsWith('…')).toBe(true);
    expect(paraImpressora('abcdef', 3)).toBe('AB…');
  });

  it('formata a data como na ficha', () => {
    expect(dataDaFicha(new Date(2027, 1, 13, 9, 5))).toBe('13/02/27 09:05');
    expect(dataDaFicha()).toMatch(/^\d{2}\/\d{2}\/\d{2} \d{2}:\d{2}$/);
  });

  it('desenha o mesmo padrão para o mesmo texto, com os três olhos do QR', () => {
    const a = padraoQr('CRN27|L2-027');
    expect(a).toEqual(padraoQr('CRN27|L2-027'));
    expect(a).not.toEqual(padraoQr('outro'));
    expect(a).toHaveLength(21);
    const olho = (r, c) => [0, 6].every((i) => a[r + i].slice(c, c + 7).every(Boolean)) && a[r + 3][c + 1] === false && a[r + 3][c + 3];
    expect(olho(0, 0) && olho(0, 14) && olho(14, 0)).toBe(true);
    expect(a[7][7]).toBe(false); // folga
  });
});

describe('perfis', () => {
  it('nomes e menu por perfil', () => {
    expect(nomeDoPerfil('conferencia')).toBe('Conferência');
    expect(nomeDoPerfil('outro')).toBe('outro');
    expect(menuDoPerfil('administrador')).toHaveLength(MENU.length);
    expect(menuDoPerfil('leitura').map((m) => m.rotulo)).toEqual(['Início', 'Eventos', 'Relatórios']);
  });
});
