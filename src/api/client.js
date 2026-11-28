// Em desenvolvimento VITE_API_URL fica vazio e o Vite encaminha /api para a API. Em produção, aponte para a API.
const BASE = (import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '');
const TOKEN_KEY = 'ff:token';

export class ApiError extends Error {
  constructor(status, message, detalhes) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.detalhes = detalhes;
    // a API manda { motivo } nos 403 de conta não verificada e de organização bloqueada
    this.motivo = detalhes && !Array.isArray(detalhes) ? detalhes.motivo : undefined;
  }
}

export const getToken = () => { try { return localStorage.getItem(TOKEN_KEY); } catch { return null; } };
export const setToken = (token) => {
  try { if (token) localStorage.setItem(TOKEN_KEY, token); else localStorage.removeItem(TOKEN_KEY); } catch { /* sem armazenamento */ }
};

let onUnauthorized;
/** Chamado quando a sessão cai (401 numa chamada autenticada). */
export const setUnauthorizedHandler = (fn) => { onUnauthorized = fn; };

const queryString = (q) => {
  const pares = Object.entries(q ?? {}).filter(([, v]) => v !== undefined && v !== null && v !== '');
  return pares.length ? `?${new URLSearchParams(pares.map(([k, v]) => [k, String(v)]))}` : '';
};

/** Chamada à API. Com `auth` (padrão) envia o token; um 401 encerra a sessão. */
export async function request(path, { method = 'GET', body, query, auth = true, signal } = {}) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const token = auth ? getToken() : null;
  if (token) headers.Authorization = `Bearer ${token}`;
  let res;
  try {
    res = await fetch(`${BASE}${path}${queryString(query)}`, { method, headers, signal, body: body !== undefined ? JSON.stringify(body) : undefined });
  } catch (err) {
    if (err.name === 'AbortError') throw err;
    throw new ApiError(0, 'Sem conexão com o servidor. Confira a internet e tente de novo.');
  }
  const data = res.status === 204 ? null : await res.json().catch(() => null);
  if (!res.ok) {
    if (res.status === 401 && auth) { setToken(null); onUnauthorized?.(); }
    if (res.status === 429) throw new ApiError(429, 'Muitas tentativas seguidas. Aguarde um minuto e tente de novo.');
    throw new ApiError(res.status, data?.erro ?? 'Não foi possível concluir a operação.', data?.detalhes);
  }
  return data;
}

/**
 * Baixa um arquivo da API (ex.: relatório em CSV) e entrega ao navegador.
 * Usa fetch com o token (um link comum não levaria o cabeçalho de autorização).
 */
export async function baixar(path, { query, nomePadrao = 'arquivo' } = {}) {
  const token = getToken();
  let res;
  try {
    res = await fetch(`${BASE}${path}${queryString(query)}`, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
  } catch {
    throw new ApiError(0, 'Sem conexão com o servidor. Confira a internet e tente de novo.');
  }
  if (!res.ok) {
    const data = await res.json().catch(() => null);
    throw new ApiError(res.status, data?.erro ?? 'Não foi possível baixar o arquivo.');
  }
  const nome = /filename="?([^";]+)"?/.exec(res.headers.get('Content-Disposition') ?? '')?.[1] ?? nomePadrao;
  const url = URL.createObjectURL(await res.blob());
  const a = Object.assign(document.createElement('a'), { href: url, download: nome });
  document.body.append(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  return nome;
}

/** Mensagem para mostrar: erros de validação viram uma frase com as mensagens dos campos. */
export function mensagemDeErro(err) {
  if (Array.isArray(err?.detalhes) && err.detalhes.length) return err.detalhes.map((d) => d.mensagem).join(' ');
  return err?.message ?? 'Algo deu errado.';
}

/** Erros de campo ({ detalhes: [{ campo, mensagem }] }) → { campo: mensagem }. */
export function errosDeCampo(err) {
  return Object.fromEntries((Array.isArray(err?.detalhes) ? err.detalhes : []).map((d) => [d.campo, d.mensagem]));
}
