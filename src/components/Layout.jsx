import { useEffect } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { LayoutDashboard, Settings, Users, CalendarClock, FileText, ShoppingCart, MessageSquare, LogOut } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useChatbot } from '../api/hooks.js';

// Cada ítem se muestra solo si su feature está activa (o siempre, si feature=null).
const NAV = [
  { to: '/', label: 'Inicio', icon: LayoutDashboard, feature: null, end: true },
  { to: '/conversaciones', label: 'Conversaciones', icon: MessageSquare, feature: null },
  { to: '/leads', label: 'Leads', icon: Users, feature: 'leads' },
  { to: '/citas', label: 'Citas', icon: CalendarClock, feature: 'appointments' },
  { to: '/cotizaciones', label: 'Cotizaciones', icon: FileText, feature: 'quotes' },
  { to: '/pedidos', label: 'Pedidos', icon: ShoppingCart, feature: 'orders' },
  { to: '/configuracion', label: 'Configuración', icon: Settings, feature: null },
];

export default function Layout({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { data } = useChatbot();
  const features = data?.chatbot?.features || {};
  const bot = data?.chatbot;

  // El panel adopta el color de la empresa (white-label)
  useEffect(() => {
    const color = bot?.appearance?.color;
    if (color) document.documentElement.style.setProperty('--accent', color);
  }, [bot?.appearance?.color]);

  const items = NAV.filter((n) => !n.feature || features[n.feature]);

  return (
    <div style={{ display: 'flex', minHeight: '100vh' }}>
      <aside style={{
        width: 'var(--sidebar-w)', background: 'var(--surface)', borderRight: '1px solid var(--border)',
        display: 'flex', flexDirection: 'column', position: 'sticky', top: 0, height: '100vh',
      }}>
        <div style={{ padding: 'var(--sp-5)', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: 'var(--sp-3)' }}>
          {bot?.appearance?.logo
            ? <img src={bot.appearance.logo} alt="logo" style={{ width: 32, height: 32, borderRadius: 6, objectFit: 'cover' }} />
            : <div style={{ width: 32, height: 32, borderRadius: 6, background: 'var(--accent)' }} />}
          <strong style={{ fontSize: 'var(--fs-lg)' }}>{bot?.name || 'Panel'}</strong>
        </div>

        <nav style={{ padding: 'var(--sp-3)', flex: 1 }}>
          {items.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end}
              style={({ isActive }) => ({
                display: 'flex', alignItems: 'center', gap: 'var(--sp-3)',
                padding: '10px 12px', borderRadius: 'var(--radius-sm)', marginBottom: 2,
                color: isActive ? 'var(--accent)' : 'var(--text-soft)',
                background: isActive ? 'var(--accent-soft)' : 'transparent',
                fontWeight: isActive ? 'var(--fw-medium)' : 'var(--fw-normal)',
              })}>
              <Icon size={18} /> {label}
            </NavLink>
          ))}
        </nav>

        <div style={{ padding: 'var(--sp-3)', borderTop: '1px solid var(--border)' }}>
          <NavLink to="/perfil" style={({ isActive }) => ({
            display: 'block', padding: '8px 12px', borderRadius: 'var(--radius-sm)', marginBottom: 4,
            fontSize: 'var(--fs-sm)', color: isActive ? 'var(--accent)' : 'var(--text-soft)',
            background: isActive ? 'var(--accent-soft)' : 'transparent',
          })}>
            {user?.name || 'Mi cuenta'}
            <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-faint)' }}>{user?.email}</div>
          </NavLink>
          <button className="btn btn-sm" style={{ width: '100%', justifyContent: 'flex-start' }}
            onClick={() => { logout(); navigate('/login'); }}>
            <LogOut size={16} /> Cerrar sesión
          </button>
        </div>
      </aside>

      <main style={{ flex: 1, padding: 'var(--sp-6)', maxWidth: 1100 }}>
        {children}
      </main>
    </div>
  );
}
