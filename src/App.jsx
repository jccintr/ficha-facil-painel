import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import AppShell from './components/AppShell.jsx';
import { Carregando } from './components/ui.jsx';
import { useAuth } from './context/AuthContext.jsx';
import { CadastroPage, ConvitePage, EsqueciSenhaPage, LoginPage, VerificarContaPage } from './pages/AuthPages.jsx';
import InicioPage from './pages/InicioPage.jsx';
import UsuariosPage from './pages/UsuariosPage.jsx';
import CardapioPage from './pages/CardapioPage.jsx';
import EventosPage from './pages/EventosPage.jsx';
import NovoEventoPage from './pages/NovoEventoPage.jsx';
import EventoPage from './pages/EventoPage.jsx';
import FuncionariosPage from './pages/FuncionariosPage.jsx';
import RelatoriosPage, { RelatoriosEventoPage } from './pages/RelatoriosPage.jsx';
import ContaPage from './pages/ContaPage.jsx';

function ExigeLogin() {
  const { usuario, carregando } = useAuth();
  const location = useLocation();
  if (carregando) return <Carregando />;
  if (!usuario) return <Navigate to="/login" replace state={{ de: location.pathname + location.search }} />;
  return <AppShell />;
}

function SoAdmin({ children }) {
  const { ehAdmin } = useAuth();
  return ehAdmin ? children : <Navigate to="/" replace />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/cadastro" element={<CadastroPage />} />
      <Route path="/verificar-conta" element={<VerificarContaPage />} />
      <Route path="/esqueci-senha" element={<EsqueciSenhaPage />} />
      <Route path="/convite/:token" element={<ConvitePage />} />
      <Route element={<ExigeLogin />}>
        <Route index element={<InicioPage />} />
        <Route path="usuarios" element={<SoAdmin><UsuariosPage /></SoAdmin>} />
        <Route path="cardapio" element={<SoAdmin><CardapioPage /></SoAdmin>} />
        <Route path="eventos" element={<EventosPage />} />
        <Route path="eventos/novo" element={<SoAdmin><NovoEventoPage /></SoAdmin>} />
        <Route path="eventos/:id" element={<EventoPage />} />
        <Route path="eventos/:id/relatorios" element={<RelatoriosEventoPage />} />
        <Route path="relatorios" element={<RelatoriosPage />} />
        <Route path="conta" element={<ContaPage />} />
        <Route path="funcionarios" element={<SoAdmin><FuncionariosPage /></SoAdmin>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
