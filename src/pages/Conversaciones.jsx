import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import api from '../api/client.js';

const STATUS = { active: 'Abierta', closed: 'Cerrada', spam: 'Spam' };
const OUTCOME = { lead: 'Lead', appointment: 'Cita', quote: 'Cotización', order: 'Pedido', none: 'Sin resultado' };

function formatPhone(raw) {
  const d = (raw || '').replace(/\D/g, '');
  // Chile: 56 9 XXXX XXXX
  if (d.length === 11 && d.startsWith('569')) return `+56 9 ${d.slice(3, 7)} ${d.slice(7)}`;
  if (d.length >= 8) return `+${d}`;
  return raw;
}

function timeAgo(date) {
  const diff = Date.now() - new Date(date);
  const m = Math.floor(diff / 60000), h = Math.floor(diff / 3600000), d = Math.floor(diff / 86400000);
  if (m < 60) return `${m} min`;
  if (h < 24) return `${h} h`;
  return `${d} d`;
}

export default function Conversaciones() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const { data: convos = [], isLoading } = useQuery({ queryKey: ['conversations'], queryFn: async () => (await api.get('/api/conversations')).data.conversations });

  const activeCount = convos.filter((c) => c.status === 'active').length;
  const filtered = useMemo(() => convos.filter((c) => {
    if (status && c.status !== status) return false;
    if (search) { const s = search.toLowerCase(); return (c.name || '').toLowerCase().includes(s) || (c.preview || '').toLowerCase().includes(s) || (c.phone || '').includes(s); }
    return true;
  }), [convos, search, status]);

  return (
    <div style={{ position: 'relative' }}>
      <div className="halo" />
      <div className="eyebrow"><span className="dot" />Conversaciones · {convos.length} en total · {activeCount} abiertas</div>
      <h1 className="h1">Cada chat que tuvo tu bot</h1>
      <p className="muted" style={{ marginTop: -4 }}>Lee, busca y filtra. Si algo se vuelve un lead o cotización, lo encuentras acá primero.</p>

      <div style={{ display: 'flex', gap: 'var(--sp-3)', margin: 'var(--sp-5) 0 var(--sp-4)' }}>
        <input className="input" style={{ flex: 1 }} placeholder="Buscar por nombre o contenido…" value={search} onChange={(e) => setSearch(e.target.value)} />
        <select className="select" style={{ width: 'auto' }} value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">Todos los estados</option>
          <option value="active">Abiertas</option><option value="closed">Cerradas</option><option value="spam">Spam</option>
        </select>
      </div>

      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <table className="table">
          <thead><tr><th style={{ width: '38%' }}>Cliente / Último mensaje</th><th>Canal</th><th>Resultado</th><th>Estado</th><th>Hace</th></tr></thead>
          <tbody>
            {isLoading ? <tr><td colSpan={5} className="muted" style={{ textAlign: 'center', padding: 'var(--sp-6)' }}>Cargando…</td></tr>
              : !filtered.length ? <tr><td colSpan={5} className="muted" style={{ textAlign: 'center', padding: 'var(--sp-6)' }}>Sin conversaciones</td></tr>
              : filtered.map((c) => (
                <tr key={c._id} style={{ cursor: 'pointer' }} onClick={() => navigate(`/conversaciones/${c._id}`)}>
                  <td>
                    <div style={{ fontWeight: 'var(--fw-medium)' }}>{c.name || 'Visitante'}</div>
                    <div className="muted" style={{ fontSize: 'var(--fs-sm)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: 380 }}>{c.preview || '(Sin mensajes)'}</div>
                  </td>
                  <td>
                    {c.channel === 'whatsapp' ? (
                      <>
                        <span className="badge" style={{ background: 'rgba(37,211,102,0.14)', color: '#1da851' }}>WhatsApp</span>
                        {c.phone && <div className="muted" style={{ fontSize: 'var(--fs-sm)', marginTop: 2 }}>{formatPhone(c.phone)}</div>}
                      </>
                    ) : (
                      <span className="badge">Web</span>
                    )}
                  </td>
                  <td><span className="badge" style={c.outcome && c.outcome !== 'none' ? { background: 'var(--accent-soft)', color: 'var(--accent)' } : {}}>{OUTCOME[c.outcome] || 'Sin resultado'}</span></td>
                  <td><span className="badge">{STATUS[c.status]}</span></td>
                  <td className="muted">{timeAgo(c.lastMessageAt)}</td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
