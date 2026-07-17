import { Routes, Route, Navigate } from 'react-router-dom';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import Layout from './components/Layout.jsx';
import { useChatbot } from './api/hooks.js';
import Login from './pages/Login.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Conversaciones from './pages/Conversaciones.jsx';
import ConversacionDetalle from './pages/ConversacionDetalle.jsx';
import Perfil from './pages/Perfil.jsx';
import Configuracion from './pages/Configuracion.jsx';
import Leads from './pages/Leads.jsx';
import Citas from './pages/Citas.jsx';
import Cotizaciones from './pages/Cotizaciones.jsx';
import CotizacionDetalle from './pages/CotizacionDetalle.jsx';
import Pedidos from './pages/Pedidos.jsx';

/** Bloquea una página si su feature está apagada. */
function FeatureRoute({ feature, children }) {
  const { data, isLoading } = useChatbot();
  if (isLoading) return <div className="muted">Cargando…</div>;
  if (!data?.chatbot?.features?.[feature]) return <Navigate to="/" replace />;
  return children;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route
        path="/*"
        element={
          <ProtectedRoute>
            <Layout>
              <Routes>
                <Route index element={<Dashboard />} />
                <Route path="conversaciones" element={<Conversaciones />} />
                <Route path="conversaciones/:id" element={<ConversacionDetalle />} />
                <Route path="configuracion" element={<Configuracion />} />
                <Route path="perfil" element={<Perfil />} />
                <Route path="leads" element={<FeatureRoute feature="leads"><Leads /></FeatureRoute>} />
                <Route path="citas" element={<FeatureRoute feature="appointments"><Citas /></FeatureRoute>} />
                <Route path="cotizaciones" element={<FeatureRoute feature="quotes"><Cotizaciones /></FeatureRoute>} />
                <Route path="cotizaciones/:id" element={<FeatureRoute feature="quotes"><CotizacionDetalle /></FeatureRoute>} />
                <Route path="pedidos" element={<FeatureRoute feature="orders"><Pedidos /></FeatureRoute>} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </Layout>
          </ProtectedRoute>
        }
      />
    </Routes>
  );
}
