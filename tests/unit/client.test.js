import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, errosDeCampo, getToken, mensagemDeErro, request, setToken, setUnauthorizedHandler } from '../../src/api/client.js';

const resposta = (status, body) => ({ ok: status < 400, status, json: () => (body === undefined ? Promise.reject(new Error('sem corpo')) : Promise.resolve(body)) });

describe('cliente da API', () => {
  let fetchMock;
  beforeEach(() => { fetchMock = vi.fn(); vi.stubGlobal('fetch', fetchMock); });
  afterEach(() => { vi.unstubAllGlobals(); setUnauthorizedHandler(undefined); });

  it('envia token, corpo e query e devolve o JSON', async () => {
    setToken('abc');
    fetchMock.mockResolvedValue(resposta(200, { ok: 1 }));
    expect(await request('/x', { method: 'POST', body: { a: 1 }, query: { b: 2, vazio: '', nada: null } })).toEqual({ ok: 1 });
    const [url, opts] = fetchMock.mock.calls[0];
    expect(url).toBe('/api/x?b=2');
    expect(opts.headers).toEqual({ 'Content-Type': 'application/json', Authorization: 'Bearer abc' });
    expect(opts.body).toBe('{"a":1}');
  });

  it('sem auth não manda token; 204 devolve null', async () => {
    setToken('abc');
    fetchMock.mockResolvedValue(resposta(204));
    expect(await request('/y', { auth: false })).toBeNull();
    expect(fetchMock.mock.calls[0][1].headers).toEqual({});
    expect(fetchMock.mock.calls[0][0]).toBe('/api/y');
  });

  it('erro da API vira ApiError com detalhes e motivo', async () => {
    fetchMock.mockResolvedValue(resposta(403, { erro: 'Conta não verificada', detalhes: { motivo: 'conta_nao_verificada' } }));
    const err = await request('/z').catch((e) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect(err).toMatchObject({ status: 403, message: 'Conta não verificada', motivo: 'conta_nao_verificada' });

    fetchMock.mockResolvedValue(resposta(400, { erro: 'Dados inválidos', detalhes: [{ campo: 'email', mensagem: 'E-mail inválido' }] }));
    const val = await request('/z').catch((e) => e);
    expect(val.motivo).toBeUndefined();
    expect(mensagemDeErro(val)).toBe('E-mail inválido');
    expect(errosDeCampo(val)).toEqual({ email: 'E-mail inválido' });

    fetchMock.mockResolvedValue(resposta(500));
    expect((await request('/z').catch((e) => e)).message).toBe('Não foi possível concluir a operação.');
  });

  it('429 tem mensagem própria', async () => {
    fetchMock.mockResolvedValue(resposta(429, { erro: 'x' }));
    expect((await request('/z').catch((e) => e)).message).toMatch(/Muitas tentativas/);
  });

  it('401 autenticado derruba a sessão; sem auth, não', async () => {
    const caiu = vi.fn();
    setUnauthorizedHandler(caiu);
    setToken('abc');
    fetchMock.mockResolvedValue(resposta(401, { erro: 'Sessão inválida' }));
    await request('/z', { auth: false }).catch(() => {});
    expect(caiu).not.toHaveBeenCalled();
    expect(getToken()).toBe('abc');
    await request('/z').catch(() => {});
    expect(caiu).toHaveBeenCalled();
    expect(getToken()).toBeNull();
    setUnauthorizedHandler(undefined);
    await request('/z').catch(() => {}); // sem handler não quebra
  });

  it('falha de rede e cancelamento', async () => {
    fetchMock.mockRejectedValue(new TypeError('failed'));
    expect(await request('/z').catch((e) => e)).toMatchObject({ status: 0, message: expect.stringMatching(/Sem conexão/) });
    const abort = Object.assign(new Error('abort'), { name: 'AbortError' });
    fetchMock.mockRejectedValue(abort);
    expect(await request('/z').catch((e) => e)).toBe(abort);
  });

  it('mensagens e armazenamento indisponível', () => {
    expect(mensagemDeErro(new Error('x'))).toBe('x');
    expect(mensagemDeErro(null)).toBe('Algo deu errado.');
    expect(errosDeCampo(null)).toEqual({});
    const get = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('bloqueado'); });
    const set = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('bloqueado'); });
    expect(getToken()).toBeNull();
    expect(() => setToken('a')).not.toThrow();
    get.mockRestore(); set.mockRestore();
  });
});
