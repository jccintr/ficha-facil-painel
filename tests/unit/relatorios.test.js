import { afterEach, describe, expect, it, vi } from 'vitest';
import { baixar, setToken } from '../../src/api/client.js';
import { montarPeriodo } from '../../src/lib/periodo.js';
import { descreverAuditoria, diasDeVenda, proporcao, rotuloHora, sentidoDiferenca, FORMAS } from '../../src/lib/relatorios.js';

describe('relatórios', () => {
  it('dias de venda do evento', () => {
    const p = montarPeriodo({ primeiroDia: '2027-05-13', ultimoDia: '2027-05-15', abre: '18:00', fecha: '02:00' });
    const dias = diasDeVenda(p.inicio, p.fim);
    expect(dias.map((d) => d.rotulo)).toEqual(['qui 13/05', 'sex 14/05', 'sáb 15/05']);
    expect(new Date(dias[0].ate) - new Date(dias[0].de)).toBe(8 * 3_600_000);
    expect(dias[2].ate).toBe(p.fim);
    expect(diasDeVenda(null, null)).toEqual([]);
  });

  it('diferença, proporção, hora e auditoria', () => {
    expect([sentidoDiferenca(null), sentidoDiferenca(0), sentidoDiferenca(200), sentidoDiferenca(-1)]).toEqual([null, 'confere', 'sobra', 'falta']);
    expect([proporcao(5, 10), proporcao(20, 10), proporcao(-1, 10), proporcao(3, 0)]).toEqual([50, 100, 0, 0]);
    expect(rotuloHora('2027-05-13 09:00')).toBe('9h');
    expect(FORMAS.pix).toBe('Pix');
    expect(descreverAuditoria({ acao: 'criar', entidade: 'operador', dados: { nome: 'Ana' } })).toBe('Criou funcionário Ana');
    expect(descreverAuditoria({ acao: 'alterar', entidade: 'item', dados: { preco_centavos: 1200, preco_anterior_centavos: 1000 } })).toBe('Alterou item (preço de 10,00 para 12,00)');
    expect(descreverAuditoria({ acao: 'ativar', entidade: 'evento', dados: {} })).toBe('Ativou evento');
    expect(descreverAuditoria({ acao: 'outra', entidade: 'coisa' })).toBe('outra coisa');
    expect(descreverAuditoria({ acao: 'confirmar_pagamento', entidade: 'compra', dados: {} })).toBe('Confirmou o pagamento da compra');
  });
});

describe('baixar arquivo', () => {
  afterEach(() => { vi.unstubAllGlobals(); });

  it('baixa com o token e usa o nome do cabeçalho', async () => {
    setToken('tok');
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, headers: new Headers({ 'Content-Disposition': 'attachment; filename="vendas.csv"' }), blob: () => Promise.resolve(new Blob(['a'])) });
    vi.stubGlobal('fetch', fetchMock);
    URL.createObjectURL = vi.fn(() => 'blob:x'); URL.revokeObjectURL = vi.fn();
    const clique = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    expect(await baixar('/r', { query: { formato: 'csv' } })).toBe('vendas.csv');
    expect(fetchMock.mock.calls[0]).toEqual(['/api/r?formato=csv', { headers: { Authorization: 'Bearer tok' } }]);
    expect(clique).toHaveBeenCalled();

    setToken(null);
    fetchMock.mockResolvedValue({ ok: true, headers: new Headers(), blob: () => Promise.resolve(new Blob(['a'])) });
    expect(await baixar('/r', { nomePadrao: 'x.csv' })).toBe('x.csv');
    expect(fetchMock.mock.calls[1][1]).toEqual({ headers: {} });
    expect(await baixar('/r')).toBe('arquivo');
  });

  it('erros', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 404, json: () => Promise.resolve({ erro: 'Evento não encontrado' }) }));
    await expect(baixar('/r')).rejects.toMatchObject({ status: 404, message: 'Evento não encontrado' });
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 500, json: () => Promise.reject(new Error('x')) }));
    await expect(baixar('/r')).rejects.toMatchObject({ message: 'Não foi possível baixar o arquivo.' });
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('rede')));
    await expect(baixar('/r')).rejects.toMatchObject({ status: 0 });
  });
});
