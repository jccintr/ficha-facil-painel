import { desmontarPeriodo, montarPeriodo } from './periodo.js';

export const FORMAS = { dinheiro: 'Dinheiro', pix: 'Pix', debito: 'Débito', credito: 'Crédito' };

const SEMANA = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
const p2 = (n) => String(n).padStart(2, '0');

/**
 * Os dias de venda do evento, para filtrar os relatórios: cada dia vai do horário de abrir até o de fechar
 * (passando da meia-noite, se for o caso). [{ chave, rotulo, de, ate }]
 */
export function diasDeVenda(inicio, fim) {
  const c = desmontarPeriodo(inicio, fim);
  if (!c.primeiroDia) return [];
  const dias = [];
  const [a, m, d] = c.primeiroDia.split('-').map(Number);
  for (let i = 0; ; i += 1) {
    const dia = new Date(a, m - 1, d + i);
    const chave = `${dia.getFullYear()}-${p2(dia.getMonth() + 1)}-${p2(dia.getDate())}`;
    if (chave > c.ultimoDia) break;
    const { inicio: de, fim: ate } = montarPeriodo({ primeiroDia: chave, ultimoDia: chave, abre: c.abre, fecha: c.fecha });
    dias.push({ chave, rotulo: `${SEMANA[dia.getDay()]} ${p2(dia.getDate())}/${p2(dia.getMonth() + 1)}`, de, ate });
  }
  return dias;
}

/** "Sobra R$ 2,00" / "Falta R$ 5,00" / "Confere": o sinal da diferença dito em palavras. */
export function sentidoDiferenca(centavos) {
  if (centavos == null) return null;
  if (centavos === 0) return 'confere';
  return centavos > 0 ? 'sobra' : 'falta';
}

/** Proporção 0–100 para as barras (o maior valor ocupa a barra toda). */
export const proporcao = (valor, maximo) => (maximo > 0 ? Math.max(0, Math.min(100, (valor / maximo) * 100)) : 0);

/** Hora "2027-05-13 19:00" → "19h". */
export const rotuloHora = (hora) => `${Number(hora.slice(11, 13))}h`;

const ENTIDADES = {
  evento: 'evento', setor: 'setor', item: 'item', operador: 'funcionário', aparelho: 'aparelho', usuario: 'usuário',
  convite: 'convite', compra: 'compra', alerta: 'alerta', conciliacao: 'conciliação', cardapio_setor: 'setor do cardápio',
  cardapio_item: 'item do cardápio', venda: 'venda', ficha: 'ficha', organizacao: 'organização',
};
const ACOES = {
  criar: 'Criou', alterar: 'Alterou', excluir: 'Excluiu', ativar: 'Ativou', encerrar: 'Encerrou', cancelar: 'Cancelou',
  revogar: 'Revogou', convidar: 'Convidou', resolver: 'Resolveu', reabrir: 'Reabriu', conciliar: 'Conferiu',
  nova_chave: 'Gerou nova chave do QR do', copiar_catalogo: 'Copiou o catálogo para o', importar_cardapio: 'Trouxe itens do cardápio para o',
  gerar_codigo_pareamento: 'Gerou código de pareamento do', informar_pagamento: 'Informou o pagamento da', reimprimir: 'Reimprimiu',
  confirmar_pagamento: 'Confirmou o pagamento da', bloquear: 'Bloqueou a', desbloquear: 'Desbloqueou a', liberar_treino: 'Liberou o treino da',
  iniciar_treino: 'Começou o treino do', encerrar_treino: 'Encerrou o treino do',
};

/** Frase curta para uma linha da auditoria. */
export function descreverAuditoria(a) {
  const acao = ACOES[a.acao] ?? a.acao;
  const entidade = ENTIDADES[a.entidade] ?? a.entidade;
  const nome = a.dados?.nome ? ` ${a.dados.nome}` : '';
  let extra = '';
  if (a.entidade === 'item' && a.dados?.preco_anterior_centavos !== undefined) {
    extra = ` (preço de ${(a.dados.preco_anterior_centavos / 100).toFixed(2).replace('.', ',')} para ${(a.dados.preco_centavos / 100).toFixed(2).replace('.', ',')})`;
  }
  return `${acao} ${entidade}${nome}${extra}`;
}
