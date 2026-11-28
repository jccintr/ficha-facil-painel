/** Situação do evento como a pessoa entende. */
export const STATUS = {
  rascunho: { nome: 'Em preparação', texto: 'Ainda não vende. Monte o cardápio do evento e ative quando estiver pronto.' },
  ativo: { nome: 'Vendendo', texto: 'Os caixas pareados já podem vender.' },
  encerrado: { nome: 'Encerrado', texto: 'Não aceita mais vendas. Os relatórios continuam disponíveis.' },
};

/** Preço por caixa em cada dia de evento (a cobrança ainda não está no ar; serve de estimativa). */
export const VALOR_CAIXA_DIA_CENTAVOS = 5000;

export const estimativa = (dias, caixas) => dias * caixas * VALOR_CAIXA_DIA_CENTAVOS;
