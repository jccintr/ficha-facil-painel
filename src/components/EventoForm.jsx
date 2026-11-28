import { useState } from 'react';
import { sugerirNomeCurto } from '../lib/codigos.js';
import { contarDias, desmontarPeriodo } from '../lib/periodo.js';
import { Chave } from './campos.jsx';
import { Campo, Entrada } from './ui.jsx';

/** Estado inicial dos dados do evento (novo ou para editar). */
export function dadosIniciais(evento) {
  return {
    nome: evento?.nome ?? '',
    nome_curto: evento?.nome_curto ?? '',
    qr_ativo: evento?.qr_ativo ?? true,
    ...desmontarPeriodo(evento?.inicio, evento?.fim),
  };
}

/** Campos de nome, período e QR. Controlado: `dados` e `onChange(novosDados)`. */
export default function EventoForm({ dados, onChange, erros = {} }) {
  const [curtoManual, setCurtoManual] = useState(Boolean(dados.nome_curto && dados.nome_curto !== sugerirNomeCurto(dados.nome)));
  const set = (k) => (e) => onChange({ ...dados, [k]: e.target.value });
  const dias = contarDias(dados.primeiroDia, dados.ultimoDia);
  const virada = dados.abre && dados.fecha && dados.fecha <= dados.abre;

  return (
    <div className="flex flex-col gap-5">
      <Campo rotulo="Nome do evento" erro={erros.nome}>
        {({ id, invalido }) => <Entrada id={id} invalido={invalido} value={dados.nome} placeholder="Festa de São Benedito 2027"
          onChange={(e) => onChange({ ...dados, nome: e.target.value, nome_curto: curtoManual ? dados.nome_curto : sugerirNomeCurto(e.target.value) })} />}
      </Campo>
      <Campo rotulo="Nome impresso na ficha" erro={erros.nome_curto} ajuda="Primeira linha da ficha, até 24 letras.">
        {({ id, invalido, descricao }) => <Entrada id={id} invalido={invalido} descricao={descricao} maxLength={24} className="font-mono uppercase" value={dados.nome_curto}
          onChange={(e) => { setCurtoManual(true); onChange({ ...dados, nome_curto: e.target.value.toUpperCase() }); }} />}
      </Campo>
      <div className="grid gap-5 sm:grid-cols-2">
        <Campo rotulo="Primeiro dia">{({ id }) => <Entrada id={id} type="date" value={dados.primeiroDia} onChange={(e) => onChange({ ...dados, primeiroDia: e.target.value, ultimoDia: dados.ultimoDia && dados.ultimoDia >= e.target.value ? dados.ultimoDia : e.target.value })} />}</Campo>
        <Campo rotulo="Último dia" erro={dados.primeiroDia && dados.ultimoDia && dias === 0 ? 'O último dia é antes do primeiro.' : null}>
          {({ id, invalido }) => <Entrada id={id} invalido={invalido} type="date" min={dados.primeiroDia || undefined} value={dados.ultimoDia} onChange={set('ultimoDia')} />}
        </Campo>
        <Campo rotulo="Abre às">{({ id }) => <Entrada id={id} type="time" value={dados.abre} onChange={set('abre')} />}</Campo>
        <Campo rotulo="Fecha às" ajuda={virada ? 'Fecha na madrugada do dia seguinte.' : null}>{({ id, descricao }) => <Entrada id={id} descricao={descricao} type="time" value={dados.fecha} onChange={set('fecha')} />}</Campo>
      </div>
      <div className="flex items-start gap-4 rounded-md border-2 border-fio p-4">
        <Chave rotulo="QR Code nas fichas" ligado={dados.qr_ativo} onChange={(qr_ativo) => onChange({ ...dados, qr_ativo })} />
        <div>
          <p className="font-bold">QR Code nas fichas</p>
          <p className="text-sm text-tinta-2">O balcão lê o QR, confere se a ficha é verdadeira e impede usar a mesma ficha duas vezes. Desligado, a ficha sai mais curta.</p>
        </div>
      </div>
    </div>
  );
}
