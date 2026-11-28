export const PERFIS = {
  administrador: { nome: 'Administrador', descricao: 'Faz tudo: eventos, cardápio, funcionários, aparelhos, usuários e pagamentos.' },
  conferencia: { nome: 'Conferência', descricao: 'Consulta tudo, confere os caixas, concilia Pix e cartão e resolve alertas.' },
  leitura: { nome: 'Leitura', descricao: 'Acompanha o painel e os relatórios, sem alterar nada.' },
};

export const nomeDoPerfil = (perfil) => PERFIS[perfil]?.nome ?? perfil;

/** Itens do menu e quem vê cada um. `pronto: false` aparece como "em breve". */
export const MENU = [
  { to: '/', rotulo: 'Início', perfis: ['administrador', 'conferencia', 'leitura'], pronto: true },
  { to: '/cardapio', rotulo: 'Cardápio', perfis: ['administrador'], pronto: true },
  { to: '/eventos', rotulo: 'Eventos', perfis: ['administrador', 'conferencia', 'leitura'], pronto: true },
  { to: '/funcionarios', rotulo: 'Funcionários', perfis: ['administrador'], pronto: true },
  { to: '/relatorios', rotulo: 'Relatórios', perfis: ['administrador', 'conferencia', 'leitura'], pronto: true },
  { to: '/usuarios', rotulo: 'Usuários', perfis: ['administrador'], pronto: true },
];

export const menuDoPerfil = (perfil) => MENU.filter((m) => m.perfis.includes(perfil));
