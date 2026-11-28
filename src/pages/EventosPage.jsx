import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Eventos } from '../api/index.js';
import { mensagemDeErro } from '../api/client.js';
import { Cabecalho } from '../components/campos.jsx';
import { Aviso, Carregando, cx } from '../components/ui.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { STATUS } from '../lib/eventos.js';
import { descreverPeriodo, diasDoEvento } from '../lib/periodo.js';

export const SeloStatus = ({ status, treino = false }) => (
  <span className={cx(
    'inline-flex items-center gap-1.5 rounded px-2 py-0.5 text-xs font-bold',
    treino ? 'bg-tinta text-papel' : status === 'ativo' ? 'bg-ok-suave text-ok' : status === 'rascunho' ? 'bg-aviso-suave text-aviso' : 'bg-papel-2 text-tinta-2',
  )}>
    {status === 'ativo' && <span aria-hidden className="size-2 rounded-full bg-current" />}
    {treino ? 'Em treino' : STATUS[status].nome}
  </span>
);

export default function EventosPage() {
  const { ehAdmin } = useAuth();
  const [eventos, setEventos] = useState(null);
  const [erro, setErro] = useState(null);
  useEffect(() => { Eventos.listar().then(setEventos).catch((err) => { setErro(mensagemDeErro(err)); setEventos([]); }); }, []);
  if (!eventos) return <Carregando />;

  return (
    <div className="max-w-5xl">
      <Cabecalho
        titulo="Eventos"
        acoes={ehAdmin && <Link to="/eventos/novo" className="inline-flex h-11 items-center rounded-md bg-laranja px-4 font-semibold text-sobre-laranja hover:bg-laranja-forte">Criar evento</Link>}
      >
        Cada evento tem o próprio cardápio, os próprios caixas e os próprios relatórios.
      </Cabecalho>
      {erro && <Aviso tom="perigo" className="mt-6">{erro}</Aviso>}
      {eventos.length === 0 ? (
        <div className="mt-8 rounded-lg border-2 border-dashed border-tinta bg-papel p-6">
          <p className="text-lg font-semibold">Nenhum evento ainda.</p>
          <p className="mt-1 text-tinta-2">{ehAdmin ? 'Monte o cardápio e crie o primeiro evento: quermesse, carnaval, festa junina.' : 'Quando o administrador criar um evento, ele aparece aqui.'}</p>
        </div>
      ) : (
        <ul className="mt-8 flex flex-col gap-3">
          {eventos.map((e) => {
            const dias = diasDoEvento(e.inicio, e.fim);
            return (
              <li key={e.id}>
                <Link to={`/eventos/${e.id}`} className="group flex flex-wrap items-center gap-x-6 gap-y-2 rounded-lg border-2 border-tinta bg-papel px-5 py-4 hover:border-laranja">
                  <div className="min-w-0 flex-1">
                    <p className="titulo text-2xl group-hover:text-laranja-texto">{e.nome}</p>
                    <p className="text-tinta-2">{descreverPeriodo(e.inicio, e.fim)}</p>
                  </div>
                  {dias > 0 && <p className="text-sm text-tinta-2">{dias} {dias === 1 ? 'dia' : 'dias'}</p>}
                  <SeloStatus status={e.status} treino={e.treino} />
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
