import { request } from './client.js';

const post = (path, body, opts) => request(path, { method: 'POST', body, ...opts });

export const Auth = {
  cadastro: (dados) => post('/auth/cadastro', dados, { auth: false }),
  verificarConta: (email, codigo) => post('/auth/verificar-conta', { email, codigo }, { auth: false }),
  reenviarCodigo: (email) => post('/auth/reenviar-codigo', { email }, { auth: false }),
  login: (email, senha) => post('/auth/login', { email, senha }, { auth: false }),
  esqueciSenha: (email) => post('/auth/esqueci-senha', { email }, { auth: false }),
  redefinirSenha: (email, codigo, senha) => post('/auth/redefinir-senha', { email, codigo, senha }, { auth: false }),
  convite: (token) => request(`/auth/convites/${encodeURIComponent(token)}`, { auth: false }),
  aceitarConvite: (token, dados) => post(`/auth/convites/${encodeURIComponent(token)}/aceitar`, dados, { auth: false }),
  me: () => request('/auth/me'),
  alterarMe: (nome) => request('/auth/me', { method: 'PUT', body: { nome } }),
  trocarSenha: (senhaAtual, senhaNova) => post('/auth/trocar-senha', { senha_atual: senhaAtual, senha_nova: senhaNova }),
  alterarOrganizacao: (nome) => request('/organizacao', { method: 'PUT', body: { nome } }),
};

export const Usuarios = {
  listar: () => request('/usuarios'),
  alterar: (id, dados) => request(`/usuarios/${id}`, { method: 'PUT', body: dados }),
  convites: () => request('/usuarios/convites'),
  convidar: (dados) => post('/usuarios/convites', dados),
  cancelarConvite: (id) => request(`/usuarios/convites/${id}`, { method: 'DELETE' }),
};

export const Cardapio = {
  obter: () => request('/cardapio'),
  criarSetor: (dados) => post('/cardapio/setores', dados),
  alterarSetor: (id, dados) => request(`/cardapio/setores/${id}`, { method: 'PUT', body: dados }),
  excluirSetor: (id) => request(`/cardapio/setores/${id}`, { method: 'DELETE' }),
  criarItem: (setorId, dados) => post(`/cardapio/setores/${setorId}/itens`, dados),
  alterarItem: (id, dados) => request(`/cardapio/itens/${id}`, { method: 'PUT', body: dados }),
  excluirItem: (id) => request(`/cardapio/itens/${id}`, { method: 'DELETE' }),
};

export const Eventos = {
  listar: () => request('/eventos'),
  obter: (id) => request(`/eventos/${id}`),
  criar: (dados) => post('/eventos', dados),
  alterar: (id, dados) => request(`/eventos/${id}`, { method: 'PUT', body: dados }),
  excluir: (id) => request(`/eventos/${id}`, { method: 'DELETE' }),
  ativar: (id) => post(`/eventos/${id}/ativar`),
  encerrar: (id) => post(`/eventos/${id}/encerrar`),
  importarCardapio: (id, itens) => post(`/eventos/${id}/importar-cardapio`, { itens }),
  treino: () => request('/eventos/treino'),
  iniciarTreino: (id) => post(`/eventos/${id}/treino`, {}),
  encerrarTreino: (id) => post(`/eventos/${id}/encerrar-treino`, {}),
  setores: (id) => request(`/eventos/${id}/setores`),
  itens: (id) => request(`/eventos/${id}/itens`),
  alterarItem: (itemId, dados) => request(`/itens/${itemId}`, { method: 'PUT', body: dados }),
  excluirItem: (itemId) => request(`/itens/${itemId}`, { method: 'DELETE' }),
  alterarSetor: (setorId, dados) => request(`/setores/${setorId}`, { method: 'PUT', body: dados }),
};

export const Operadores = {
  listar: () => request('/operadores'),
  criar: (dados) => post('/operadores', dados),
  alterar: (id, dados) => request(`/operadores/${id}`, { method: 'PUT', body: dados }),
  excluir: (id) => request(`/operadores/${id}`, { method: 'DELETE' }),
};

export const Compras = {
  precos: () => request('/precos'),
  listar: (eventoId) => request(`/eventos/${eventoId}/compras`),
  criar: (eventoId, caixas) => post(`/eventos/${eventoId}/compras`, { caixas }),
  jaPaguei: (id, comprovante) => post(`/compras/${id}/ja-paguei`, comprovante ? { comprovante } : {}),
  cancelar: (id) => post(`/compras/${id}/cancelar`, {}),
};

export const Aparelhos = {
  listar: (eventoId) => request(`/eventos/${eventoId}/aparelhos`),
  criar: (eventoId, dados) => post(`/eventos/${eventoId}/aparelhos`, dados),
  alterar: (id, dados) => request(`/aparelhos/${id}`, { method: 'PUT', body: dados }),
  excluir: (id) => request(`/aparelhos/${id}`, { method: 'DELETE' }),
  gerarCodigo: (id) => post(`/aparelhos/${id}/codigo-pareamento`, {}),
  revogar: (id) => post(`/aparelhos/${id}/revogar`, {}),
};

export const Relatorios = {
  painel: (id) => request(`/eventos/${id}/painel`),
  itens: (id, query) => request(`/eventos/${id}/relatorios/itens`, { query }),
  pagamentos: (id, query) => request(`/eventos/${id}/relatorios/pagamentos`, { query }),
  horas: (id, query) => request(`/eventos/${id}/relatorios/horas`, { query }),
  caixas: (id, query) => request(`/eventos/${id}/relatorios/caixas`, { query }),
  fichas: (id, query) => request(`/eventos/${id}/relatorios/fichas`, { query }),
  reimpressoes: (id, query) => request(`/eventos/${id}/relatorios/reimpressoes`, { query }),
  sessoes: (id) => request(`/eventos/${id}/sessoes-caixa`),
  conciliacoes: (id) => request(`/eventos/${id}/conciliacoes`),
  conciliar: (id, dados) => post(`/eventos/${id}/conciliacoes`, dados),
  alertas: (id, resolvido) => request(`/eventos/${id}/alertas`, { query: { resolvido } }),
  resolverAlerta: (alertaId, resolvido) => request(`/alertas/${alertaId}`, { method: 'PATCH', body: { resolvido } }),
  auditoria: (query) => request('/auditoria', { query }),
};
