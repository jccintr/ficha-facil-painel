import { describe, expect, it } from 'vitest';
import { STATUS_COMPRA, calcularCompra, proximoNumero, situacaoDaCompra } from '../../src/lib/compras.js';

const preco = { valor_caixa_dia_centavos: 5000, minimo_centavos: 0 };

describe('compra de caixas-dia', () => {
  it('cobra só o que falta e aplica o mínimo', () => {
    expect(calcularCompra({ dias: 5, caixas: 2, preco })).toEqual({ cobrados: 10, total: 50000, minimoAplicado: false });
    expect(calcularCompra({ dias: 5, caixas: 3, diasContratados: 5, caixasContratados: 2, preco })).toMatchObject({ cobrados: 5, total: 25000 });
    expect(calcularCompra({ dias: 5, caixas: 2, diasContratados: 5, caixasContratados: 2, preco })).toEqual({ cobrados: 0, total: 0, minimoAplicado: false });
    expect(calcularCompra({ dias: 1, caixas: 1, preco: { ...preco, minimo_centavos: 9900 } })).toEqual({ cobrados: 1, total: 9900, minimoAplicado: true });
  });

  it('situação do evento e números dos aparelhos', () => {
    expect(situacaoDaCompra({ dias: 0, diasContratados: 0, caixasContratados: 0 })).toBe('sem_datas');
    expect(situacaoDaCompra({ dias: 3, diasContratados: 0, caixasContratados: 0 })).toBe('sem_compra');
    expect(situacaoDaCompra({ dias: 3, diasContratados: 2, caixasContratados: 2 })).toBe('faltam_dias');
    expect(situacaoDaCompra({ dias: 3, diasContratados: 3, caixasContratados: 1 })).toBe('ok');
    expect(proximoNumero([1, 2, 11], 'caixa')).toBe(3);
    expect(proximoNumero([1, 2, 11], 'balcao')).toBe(12);
    const quase = Array.from({ length: 89 }, (_, i) => i + 11);
    expect(proximoNumero(quase, 'balcao')).toBe(1);
    expect(proximoNumero(Array.from({ length: 99 }, (_, i) => i + 1), 'caixa')).toBeNull();
    expect(STATUS_COMPRA.paga).toBe('Paga');
  });
});
