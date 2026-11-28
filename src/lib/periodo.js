/**
 * Período do evento. No painel a pessoa informa o primeiro e o último dia e os horários de abrir e fechar;
 * na API o evento guarda `inicio` e `fim`. Fechar à meia-noite ou depois (ex.: 18:00 às 04:00) termina no dia seguinte.
 */
const p2 = (n) => String(n).padStart(2, '0');
const dataLocal = (d) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
const horaLocal = (d) => `${p2(d.getHours())}:${p2(d.getMinutes())}`;
const somarDias = (yyyyMmDd, dias) => {
  const [a, m, d] = yyyyMmDd.split('-').map(Number);
  return dataLocal(new Date(a, m - 1, d + dias));
};
const emData = (yyyyMmDd, hhmm) => {
  const [a, m, d] = yyyyMmDd.split('-').map(Number);
  const [h, min] = hhmm.split(':').map(Number);
  return new Date(a, m - 1, d, h, min);
};

/** Quantos dias de evento entre o primeiro e o último dia (inclusive). */
export function contarDias(primeiroDia, ultimoDia) {
  if (!primeiroDia || !ultimoDia) return 0;
  const [a1, m1, d1] = primeiroDia.split('-').map(Number);
  const [a2, m2, d2] = ultimoDia.split('-').map(Number);
  const dias = Math.round((Date.UTC(a2, m2 - 1, d2) - Date.UTC(a1, m1 - 1, d1)) / 86_400_000) + 1;
  return dias > 0 ? dias : 0;
}

/** { primeiroDia, ultimoDia, abre, fecha } → { inicio, fim } em ISO. Devolve null se faltar algo ou o último dia for antes do primeiro. */
export function montarPeriodo({ primeiroDia, ultimoDia, abre, fecha }) {
  if (!primeiroDia || !ultimoDia || !abre || !fecha || contarDias(primeiroDia, ultimoDia) === 0) return null;
  const diaDoFim = fecha <= abre ? somarDias(ultimoDia, 1) : ultimoDia;
  return { inicio: emData(primeiroDia, abre).toISOString(), fim: emData(diaDoFim, fecha).toISOString() };
}

/** Caminho inverso, para editar um evento: { inicio, fim } → campos do formulário. */
export function desmontarPeriodo(inicio, fim) {
  if (!inicio || !fim) return { primeiroDia: '', ultimoDia: '', abre: '18:00', fecha: '23:00' };
  const i = new Date(inicio);
  const f = new Date(fim);
  const abre = horaLocal(i);
  const fecha = horaLocal(f);
  const ultimoDia = fecha <= abre ? somarDias(dataLocal(f), -1) : dataLocal(f);
  return { primeiroDia: dataLocal(i), ultimoDia, abre, fecha };
}

/** Dias de um evento já salvo. */
export function diasDoEvento(inicio, fim) {
  const c = desmontarPeriodo(inicio, fim);
  return contarDias(c.primeiroDia, c.ultimoDia);
}

const MESES = ['jan.', 'fev.', 'mar.', 'abr.', 'maio', 'jun.', 'jul.', 'ago.', 'set.', 'out.', 'nov.', 'dez.'];

/** "13 a 17 de fev. de 2027, das 18:00 às 04:00" (ou "13 de fev. de 2027, …" num dia só). */
export function descreverPeriodo(inicio, fim) {
  if (!inicio || !fim) return 'Datas a definir';
  const c = desmontarPeriodo(inicio, fim);
  const [a1, m1, d1] = c.primeiroDia.split('-').map(Number);
  const [a2, m2, d2] = c.ultimoDia.split('-').map(Number);
  let dias;
  if (c.primeiroDia === c.ultimoDia) dias = `${d1} de ${MESES[m1 - 1]} de ${a1}`;
  else if (a1 === a2 && m1 === m2) dias = `${d1} a ${d2} de ${MESES[m2 - 1]} de ${a2}`;
  else if (a1 === a2) dias = `${d1} de ${MESES[m1 - 1]} a ${d2} de ${MESES[m2 - 1]} de ${a2}`;
  else dias = `${d1} de ${MESES[m1 - 1]} de ${a1} a ${d2} de ${MESES[m2 - 1]} de ${a2}`;
  return `${dias}, das ${c.abre} às ${c.fecha}`;
}
