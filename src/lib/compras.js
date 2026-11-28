/**
 * Conta da compra de caixas-dia, igual à da API: cobra só os caixas-dia que faltam em relação ao que já está pago,
 * respeitando o valor mínimo por compra.
 */
export function calcularCompra({ dias, caixas, diasContratados = 0, caixasContratados = 0, preco }) {
  const cobrados = Math.max(0, dias * caixas - diasContratados * caixasContratados);
  const total = cobrados ? Math.max(cobrados * preco.valor_caixa_dia_centavos, preco.minimo_centavos) : 0;
  return { cobrados, total, minimoAplicado: cobrados > 0 && total > cobrados * preco.valor_caixa_dia_centavos };
}

/** O evento já pode vender? Precisa de datas e de caixas-dia pagos para todos os dias. */
export function situacaoDaCompra({ dias, diasContratados, caixasContratados }) {
  if (!dias) return 'sem_datas';
  if (caixasContratados < 1 || diasContratados < dias) return caixasContratados ? 'faltam_dias' : 'sem_compra';
  return 'ok';
}

/** Próximo número livre para um aparelho: caixas de 1 em diante, balcões de 11 em diante. */
export function proximoNumero(usados, modo) {
  const ocupados = new Set(usados);
  for (let n = modo === 'caixa' ? 1 : 11; n <= 99; n += 1) if (!ocupados.has(n)) return n;
  for (let n = 1; n <= 99; n += 1) if (!ocupados.has(n)) return n;
  return null;
}

export const STATUS_COMPRA = {
  pendente: 'Aguardando pagamento',
  aguardando_confirmacao: 'Pagamento informado',
  paga: 'Paga',
  cancelada: 'Cancelada',
};

/** Tipo da chave Pix da plataforma (BILLING_PIX_KEY_TYPE na API), como aparece para o cliente. */
export const TIPO_CHAVE_PIX = { CPF: 'CPF', CNPJ: 'CNPJ', PHONE: 'Telefone', EMAIL: 'E-mail', RANDOM: 'Chave aleatória' };
