import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../api/client.js';

const STATUS_CONFIG = {
  draft: { label: 'Borrador' }, sent: { label: 'Enviada' }, accepted: { label: 'Aceptada' },
  rejected: { label: 'Rechazada' }, expired: { label: 'Expirada' },
};
const money = (n) => new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP', maximumFractionDigits: 0 }).format(n || 0);
const formatDate = (date) => {
  if (!date) return '—';
  const d = new Date(date), days = Math.floor(Math.abs(new Date() - d) / 86400000);
  const hm = `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`;
  if (days <= 0) return `Hoy ${hm}`; if (days === 1) return `Ayer ${hm}`; return `hace ${days} días`;
};

export default function Cotizaciones() {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const { data: quotes = [], isLoading } = useQuery({ queryKey: ['quotes'], queryFn: async () => (await api.get('/api/quotes')).data.quotes });
  const update = useMutation({
    mutationFn: ({ id, status }) => api.patch(`/api/quotes/${id}`, { status }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['quotes'] }),
  });

  const kpis = useMemo(() => {
    let pending = 0, pendingAmount = 0, accepted = 0, acceptedAmount = 0;
    quotes.forEach((q) => {
      if (q.status === 'accepted') { accepted++; acceptedAmount += q.total || 0; }
      else if (['draft', 'sent'].includes(q.status)) { pending++; pendingAmount += q.total || 0; }
    });
    const total = quotes.length;
    return { pending, pendingAmount, accepted, acceptedAmount, closureRate: total ? Math.round((accepted / total) * 100) : 0 };
  }, [quotes]);

  const filtered = useMemo(() => quotes.filter((q) => {
    if (statusFilter && q.status !== statusFilter) return false;
    if (search) { const s = search.toLowerCase(); return String(q.quoteNumber).includes(search) || q.customer?.name?.toLowerCase().includes(s) || q.customer?.email?.toLowerCase().includes(s); }
    return true;
  }), [quotes, search, statusFilter]);

  const pipelineTotal = quotes.reduce((s, q) => s + (q.total || 0), 0);

  return (
    <div>
      <div className="muted" style={{ fontSize: 'var(--fs-xs)', textTransform: 'uppercase', letterSpacing: '.1em' }}>Cotizaciones · {quotes.length} totales · {money(pipelineTotal)} en pipeline</div>
      <h1 className="h1" style={{ marginTop: 4 }}>Lo que tu bot cotizó</h1>
      <p className="muted" style={{ marginTop: -4 }}>Cada cotización tiene un link público para compartir con el cliente.</p>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 'var(--sp-4)', margin: 'var(--sp-5) 0' }}>
        <Kpi label="Pendientes" value={kpis.pending} foot={`${money(kpis.pendingAmount)} en juego`} />
        <Kpi label="Aceptadas" value={kpis.accepted} foot={`${money(kpis.acceptedAmount)} cerrados`} accent />
        <Kpi label="Tasa de cierre" value={`${kpis.closureRate}%`} />
        <Kpi label="Total" value={quotes.length} />
      </div>

      <div style={{ display: 'flex', gap: 'var(--sp-3)', marginBottom: 'var(--sp-4)' }}>
        <input className="input" style={{ flex: 1 }} placeholder="Buscar por número, cliente o email…" value={search} onChange={(e) => setSearch(e.target.value)} />
        <select className="select" style={{ width: 'auto' }} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="">Todos los estados</option>
          {Object.entries(STATUS_CONFIG).map(([k, c]) => <option key={k} value={k}>{c.label}</option>)}
        </select>
      </div>

      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <table className="table">
          <thead><tr><th>N°</th><th>Cliente</th><th>Productos</th><th>Monto</th><th>Estado</th><th>Creada</th></tr></thead>
          <tbody>
            {isLoading ? <tr><td colSpan={7} className="muted" style={{ textAlign: 'center', padding: 'var(--sp-6)' }}>Cargando…</td></tr>
              : !filtered.length ? <tr><td colSpan={7} className="muted" style={{ textAlign: 'center', padding: 'var(--sp-6)' }}>No hay cotizaciones</td></tr>
              : filtered.map((q) => (
                <tr key={q._id} style={{ cursor: 'pointer' }} onClick={() => navigate(`/cotizaciones/${q._id}`)}>
                  <td style={{ fontWeight: 'var(--fw-bold)' }}>{q.quoteNumber}</td>
                  <td>{q.customer?.name || '—'}<br /><span className="muted">{q.customer?.email || '—'}</span></td>
                  <td className="muted">{q.items?.map((i) => `${i.quantity}× ${i.name}`).join(', ') || '—'}</td>
                  <td style={{ fontWeight: 'var(--fw-medium)' }}>{money(q.total)}</td>
                  <td onClick={(e) => e.stopPropagation()}>
                    <select className="select" style={{ width: 'auto', padding: '4px 8px' }} value={q.status} onChange={(e) => update.mutate({ id: q._id, status: e.target.value })}>
                      {Object.entries(STATUS_CONFIG).map(([k, c]) => <option key={k} value={k}>{c.label}</option>)}
                    </select>
                  </td>
                  <td className="muted">{formatDate(q.createdAt)}</td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>
    </div>
  );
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
