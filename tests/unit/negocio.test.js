import { describe, expect, it } from 'vitest';
import { lerReais, reais, reaisSemSimbolo } from '../../src/lib/dinheiro.js';
import { contarDias, descreverPeriodo, desmontarPeriodo, diasDoEvento, montarPeriodo } from '../../src/lib/periodo.js';
import { sugerirCodigoEvento, sugerirCodigoItem, sugerirNomeCurto, sugerirNomeImpressao, sugerirPrefixo } from '../../src/lib/codigos.js';

describe('dinheiro', () => {
  it('formata e lê valores', () => {
    expect(reais(123456)).toBe('R$ 1.234,56');
    expect(reaisSemSimbolo(1250)).toBe('12,50');
    expect(lerReais('12')).toBe(1200);
    expect(lerReais('12,5')).toBe(1250);
    expect(lerReais('R$ 1.234,56')).toBe(123456);
    expect(lerReais('12.50')).toBe(1250);
    expect(lerReais('1.234.567')).toBe(123456700);
    expect(lerReais('')).toBeNull();
    expect(lerReais(null)).toBeNull();
    expect(lerReais('abc')).toBeNull();
    expect(lerReais('-3')).toBeNull();
    expect(lerReais('1,234')).toBeNull();
  });
});

describe('período do evento', () => {
  it('conta os dias', () => {
    expect(contarDias('2027-02-13', '2027-02-17')).toBe(5);
    expect(contarDias('2027-02-13', '2027-02-13')).toBe(1);
    expect(contarDias('2027-02-13', '2027-02-12')).toBe(0);
    expect(contarDias('', '2027-02-12')).toBe(0);
  });

  it('monta e desmonta o período, inclusive passando da meia-noite', () => {
    const noite = { primeiroDia: '2027-02-13', ultimoDia: '2027-02-17', abre: '18:00', fecha: '04:00' };
    const p = montarPeriodo(noite);
    expect(new Date(p.fim) - new Date(p.inicio)).toBe((4 * 24 + 10) * 3_600_000);
    expect(desmontarPeriodo(p.inicio, p.fim)).toEqual(noite);
    expect(diasDoEvento(p.inicio, p.fim)).toBe(5);

    const tarde = { primeiroDia: '2027-06-20', ultimoDia: '2027-06-20', abre: '14:00', fecha: '22:30' };
    const t = montarPeriodo(tarde);
    expect(desmontarPeriodo(t.inicio, t.fim)).toEqual(tarde);

    expect(montarPeriodo({ ...noite, fecha: '' })).toBeNull();
    expect(montarPeriodo({ ...noite, ultimoDia: '2027-02-12' })).toBeNull();
    expect(desmontarPeriodo(null, null)).toEqual({ primeiroDia: '', ultimoDia: '', abre: '18:00', fecha: '23:00' });
  });

  it('descreve o período', () => {
    const d = (a) => { const p = montarPeriodo(a); return descreverPeriodo(p.inicio, p.fim); };
    expect(d({ primeiroDia: '2027-02-13', ultimoDia: '2027-02-17', abre: '18:00', fecha: '04:00' })).toBe('13 a 17 de fev. de 2027, das 18:00 às 04:00');
    expect(d({ primeiroDia: '2027-06-20', ultimoDia: '2027-06-20', abre: '14:00', fecha: '22:30' })).toBe('20 de jun. de 2027, das 14:00 às 22:30');
    expect(d({ primeiroDia: '2027-05-30', ultimoDia: '2027-06-02', abre: '10:00', fecha: '20:00' })).toBe('30 de maio a 2 de jun. de 2027, das 10:00 às 20:00');
    expect(d({ primeiroDia: '2027-12-31', ultimoDia: '2028-01-01', abre: '20:00', fecha: '23:00' })).toBe('31 de dez. de 2027 a 1 de jan. de 2028, das 20:00 às 23:00');
    expect(descreverPeriodo(null, null)).toBe('Datas a definir');
  });
});

describe('códigos sugeridos', () => {
  it('item, prefixo, nome curto e evento', () => {
    expect(sugerirCodigoItem('X-Burger')).toBe('XBUR');
    expect(sugerirCodigoItem('Água')).toBe('AGUA');
    expect(sugerirCodigoItem('Água', ['AGUA', 'AGU2'])).toBe('AGU3');
    expect(sugerirCodigoItem('!!!')).toBe('ITEM');
    expect(sugerirCodigoItem('X', ['X'])).toBe('X2');
    expect(sugerirPrefixo('Lanches')).toBe('L');
    expect(sugerirPrefixo('Lanches', ['L'])).toBe('A');
    expect(sugerirPrefixo('', ['A'])).toBe('B');
    expect(sugerirPrefixo('A', [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'])).toBe('');
    expect(sugerirNomeCurto('  Carnaval   de São Benedito 2027 ')).toBe('CARNAVAL DE SAO BENEDITO');
    expect(sugerirNomeCurto('Festa de São Benedito 2027')).toBe('FESTA DE SAO BENEDITO');
    expect(sugerirNomeCurto('Superextraordinariamentegrande')).toBe('SUPEREXTRAORDINARIAMENTE');
    expect(sugerirNomeImpressao('Algodão-doce')).toBe('ALGODAO-DOCE');
    expect(sugerirNomeCurto(undefined)).toBe('');
    expect(sugerirCodigoEvento('Carnaval', 2027, () => 0)).toBe('CAR27AA');
    expect(sugerirCodigoEvento('Ó', 2027, () => 0.99)).toMatch(/^OXX27..$/);
    expect(sugerirCodigoEvento('Festa', 2027)).toMatch(/^FES27[A-Z2-9]{2}$/);
  });
});

describe('eventos', async () => {
  const { STATUS, estimativa } = await import('../../src/lib/eventos.js');
  it('status e estimativa por caixa-dia', () => {
    expect(Object.keys(STATUS)).toEqual(['rascunho', 'ativo', 'encerrado']);
    expect(estimativa(5, 4)).toBe(100000);
  });
});
