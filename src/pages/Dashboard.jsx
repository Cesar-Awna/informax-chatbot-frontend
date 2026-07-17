import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import api from '../api/client.js';
import { useChatbot } from '../api/hooks.js';

const OUTCOME = { lead: 'Lead', appointment: 'Cita', quote: 'Cotización', order: 'Pedido', none: 'Conversación' };

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Buenos días';
  if (h < 19) return 'Buenas tardes';
  return 'Buenas noches';
}

function Kpi({ label, value, foot, accent }) {
  return (
    <div className="card" style={accent ? { borderColor: 'var(--accent)', borderWidth: 2 } : {}}>
      <div className="muted" style={{ fontSize: 'var(--fs-xs)', textTransform: 'uppercase', letterSpacing: '.1em' }}>{label}</div>
      <div style={{ fontSize: 'var(--fs-2xl)', fontWeight: 'var(--fw-bold)', margin: '2px 0' }}>{value}</div>
      {foot && <div className="muted" style={{ fontSize: 'var(--fs-xs)' }}>{foot}</div>}
    </div>
  );
}

export default function Dashboard() {
  const { data: botData } = useChatbot();
  const features = botData?.chatbot?.features || {};
  const bot = botData?.chatbot;

  const convos = useQuery({ queryKey: ['conversations', ''], queryFn: async () => (await api.get('/api/conversations')).data.conversations });
  const leads = useQuery({ queryKey: ['leads'], queryFn: async () => (await api.get('/api/leads')).data.leads, enabled: !!features.leads });
  const appts = useQuery({ queryKey: ['appointments'], queryFn: async () => (await api.get('/api/appointments')).data.appointments, enabled: !!features.appointments });
  const quotes = useQuery({ queryKey: ['quotes'], queryFn: async () => (await api.get('/api/quotes')).data.quotes, enabled: !!features.quotes });

  const totalConvos = convos.data?.length ?? 0;
  const newLeads = leads.data?.filter((l) => l.status === 'new').length ?? 0;
  const recent = (convos.data || []).slice(0, 6);
  const fmt = (d) => new Date(d).toLocaleString('es-CL', { dateStyle: 'short', timeStyle: 'short' });

  return (
    <div style={{ position: 'relative' }}>
      <div className="halo" />
      <div className="eyebrow"><span className="dot" />Panel · {new Date().toLocaleDateString('es-CL', { weekday: 'long', day: 'numeric', month: 'long' })}</div>
      <h1 className="h1">{greeting()}</h1>
      <p className="muted" style={{ marginTop: -4 }}>
        Tu asistente {bot?.active ? 'está activo' : 'está en pausa'} · {totalConvos} conversación{totalConvos !== 1 ? 'es' : ''} registrada{totalConvos !== 1 ? 's' : ''}.
      </p>

      {/* KPIs */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 'var(--sp-4)', margin: 'var(--sp-5) 0' }}>
        <Kpi label="Conversaciones" value={totalConvos} accent />
        {features.leads && <Kpi label="Leads" value={leads.data?.length ?? '—'} foot={`${newLeads} nuevos`} />}
        {features.appointments && <Kpi label="Citas" value={appts.data?.length ?? '—'} />}
        {features.quotes && <Kpi label="Cotizaciones" value={quotes.data?.length ?? '—'} />}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 1fr', gap: 'var(--sp-4)', alignItems: 'start' }}>
        {/* Actividad reciente */}
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h2 className="h2" style={{ margin: 0 }}>Actividad reciente</h2>
            <Link to="/conversaciones" className="btn btn-sm">Ver todas</Link>
          </div>
          <div style={{ marginTop: 'var(--sp-4)', display: 'flex', flexDirection: 'column', gap: 'var(--sp-2)' }}>
            {recent.length ? recent.map((c) => (
              <Link key={c._id} to="/conversaciones" style={{ display: 'flex', justifyContent: 'space-between', gap: 8, padding: '10px 0', borderBottom: '1px solid var(--border)', color: 'inherit' }}>
                <div style={{ overflow: 'hidden' }}>
                  <div style={{ fontWeight: 'var(--fw-medium)', fontSize: 'var(--fs-sm)' }}>{c.name || 'Visitante anónimo'} <span className="badge" style={{ marginLeft: 6 }}>{OUTCOME[c.outcome] || 'Conversación'}</span></div>
                  <div className="muted" style={{ fontSize: 'var(--fs-sm)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{c.preview}</div>
                </div>
                <span className="muted" style={{ fontSize: 'var(--fs-xs)', whiteSpace: 'nowrap' }}>{fmt(c.lastMessageAt)}</span>
              </Link>
            )) : <div className="muted" style={{ padding: 'var(--sp-5)', textAlign: 'center' }}>Sin actividad todavía</div>}
          </div>
        </div>

        {/* Estado del asistente */}
        <div className="card">
          <h2 className="h2">Tu asistente</h2>
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--sp-3)', marginBottom: 'var(--sp-4)' }}>
            {bot?.appearance?.logo
              ? <img src={bot.appearance.logo} alt="logo" style={{ width: 48, height: 48, borderRadius: 10, objectFit: 'cover' }} />
              : <div style={{ width: 48, height: 48, borderRadius: 10, background: 'var(--accent)' }} />}
            <div>
              <div style={{ fontWeight: 'var(--fw-bold)' }}>{bot?.name}</div>
              <span className="badge" style={{ background: bot?.active ? 'var(--accent-soft)' : 'var(--surface-2)', color: bot?.active ? 'var(--success)' : 'var(--text-soft)' }}>
                {bot?.active ? '● Activo' : '○ En pausa'}
              </span>
            </div>
          </div>
          <div className="muted" style={{ fontSize: 'var(--fs-sm)', marginBottom: 'var(--sp-2)' }}>Funciones activas</div>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {Object.entries(features).filter(([, on]) => on).map(([k]) => (
              <span key={k} className="badge">{botData?.featureCatalog?.[k]?.label || k}</span>
            ))}
          </div>
          <Link to="/configuracion" className="btn" style={{ marginTop: 'var(--sp-4)', width: '100%', justifyContent: 'center' }}>Configurar</Link>
        </div>
      </div>
    </div>
  );
}
