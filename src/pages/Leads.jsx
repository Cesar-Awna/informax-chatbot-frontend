import { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../api/client.js';

const STATUS_CONFIG = {
  new: { label: 'Nuevo' }, contacted: { label: 'Contactado' }, qualified: { label: 'Calificado' },
  won: { label: 'Ganado' }, lost: { label: 'Perdido' },
};
const COLORS = ['#2f4a6b', '#3b6ea5', '#5b8c5a', '#8a6d3b', '#7a5c99', '#b23b3b', '#2e7d5b', '#5a6b7a'];
const getInitials = (n) => !n ? '?' : n.split(' ').map((x) => x[0]).join('').toUpperCase().slice(0, 2);
const formatDate = (date) => {
  if (!date) return '—';
  const d = new Date(date), now = new Date();
  const days = Math.ceil(Math.abs(now - d) / 86400000);
  const hm = `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`;
  if (days <= 0) return `Hoy ${hm}`;
  if (days === 1) return `Ayer ${hm}`;
  return `hace ${days} días`;
};

export default function Leads() {
  const qc = useQueryClient();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const { data: leads = [], isLoading } = useQuery({ queryKey: ['leads'], queryFn: async () => (await api.get('/api/leads')).data.leads });
  const update = useMutation({
    mutationFn: ({ id, status }) => api.patch(`/api/leads/${id}`, { status }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['leads'] }),
  });

  const pipeline = useMemo(() => {
    const c = { new: 0, contacted: 0, qualified: 0, won: 0, lost: 0 };
    leads.forEach((l) => { if (c[l.status] != null) c[l.status]++; });
    return [
      { key: 'new', label: 'Nuevos', count: c.new }, { key: 'contacted', label: 'Contactados', count: c.contacted },
      { key: 'qualified', label: 'Calificados', count: c.qualified }, { key: 'won', label: 'Ganados', count: c.won },
      { key: 'lost', label: 'Perdidos', count: c.lost, dim: true },
    ];
  }, [leads]);

  const filtered = useMemo(() => leads.filter((l) => {
    if (statusFilter && l.status !== statusFilter) return false;
    if (search) {
      const s = search.toLowerCase();
      return l.name?.toLowerCase().includes(s) || l.email?.toLowerCase().includes(s) || l.phone?.includes(search);
    }
    return true;
  }), [leads, search, statusFilter]);

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <div className="muted" style={{ fontSize: 'var(--fs-xs)', textTransform: 'uppercase', letterSpacing: '.1em' }}>
            Leads · {leads.length} totales · {pipeline[0].count} nuevos
          </div>
          <h1 className="h1" style={{ marginTop: 4 }}>CRM</h1>
          <p className="muted" style={{ marginTop: -4 }}>Los clientes que mostraron interés. Muévelos por el embudo y exporta cuando quieras.</p>
        </div>
        <a className="btn" href={`${import.meta.env.VITE_API_URL || ''}/api/leads/export`}>Exportar CSV</a>
      </div>

      {/* Pipeline / embudo */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 1, background: 'var(--border)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', overflow: 'hidden', margin: 'var(--sp-5) 0' }}>
        {pipeline.map((p) => (
          <button key={p.key} onClick={() => setStatusFilter(statusFilter === p.key ? '' : p.key)}
            style={{ background: statusFilter === p.key ? 'var(--accent-soft)' : 'var(--surface)', padding: 14, cursor: 'pointer', border: 'none', borderBottom: `3px solid ${p.key === 'won' ? 'var(--success)' : p.key === 'lost' ? 'var(--danger)' : p.key === 'qualified' ? 'var(--accent)' : 'var(--border-strong)'}`, opacity: p.dim ? 0.7 : 1, textAlign: 'left' }}>
            <div className="muted" style={{ fontSize: 'var(--fs-xs)', textTransform: 'uppercase', letterSpacing: '.12em' }}>{p.label}</div>
            <div style={{ fontSize: 'var(--fs-2xl)', fontWeight: 'var(--fw-bold)' }}>{p.count}</div>
          </button>
        ))}
      </div>

      {/* Filtros */}
      <div style={{ display: 'flex', gap: 'var(--sp-3)', marginBottom: 'var(--sp-4)' }}>
        <input className="input" style={{ flex: 1 }} placeholder="Buscar por nombre, email o teléfono…" value={search} onChange={(e) => setSearch(e.target.value)} />
        <select className="select" style={{ width: 'auto' }} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="">Todos los estados</option>
          {Object.entries(STATUS_CONFIG).map(([k, c]) => <option key={k} value={k}>{c.label}</option>)}
        </select>
      </div>

      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <table className="table">
          <thead><tr><th>Lead</th><th>Contacto</th><th>Interés</th><th>Estado</th><th>Capturado</th></tr></thead>
          <tbody>
            {isLoading ? <tr><td colSpan={5} className="muted" style={{ textAlign: 'center', padding: 'var(--sp-6)' }}>Cargando…</td></tr>
              : !filtered.length ? <tr><td colSpan={5} className="muted" style={{ textAlign: 'center', padding: 'var(--sp-6)' }}>No hay leads</td></tr>
              : filtered.map((l, idx) => (
                <tr key={l._id}>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <div style={{ width: 32, height: 32, borderRadius: '50%', background: COLORS[idx % COLORS.length], color: '#fff', display: 'grid', placeItems: 'center', fontWeight: 'var(--fw-bold)', fontSize: 12 }}>{getInitials(l.name)}</div>
                      <div>
                        <div style={{ fontWeight: 'var(--fw-medium)' }}>{l.name || '—'}</div>
                        <div className="muted" style={{ fontSize: 'var(--fs-xs)' }}>{l.company || '—'}</div>
                      </div>
                    </div>
                  </td>
                  <td>{l.email || '—'}<br /><span className="muted">{l.phone || '—'}</span></td>
                  <td className="muted">{l.intent || '—'}</td>
                  <td>
                    <select className="select" style={{ width: 'auto', padding: '4px 8px' }} value={l.status} onChange={(e) => update.mutate({ id: l._id, status: e.target.value })}>
                      {Object.entries(STATUS_CONFIG).map(([k, c]) => <option key={k} value={k}>{c.label}</option>)}
                    </select>
                  </td>
                  <td className="muted">{formatDate(l.createdAt)}</td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
