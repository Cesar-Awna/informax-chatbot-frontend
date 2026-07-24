import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft } from 'lucide-react';
import api from '../api/client.js';

const STATUS = { active: 'Abierta', closed: 'Cerrada', spam: 'Spam' };
const OUTCOME = { lead: 'Lead', appointment: 'Cita', quote: 'Cotización', order: 'Pedido', none: '' };

function formatPhone(raw) {
  const d = (raw || '').replace(/\D/g, '');
  if (d.length === 11 && d.startsWith('569')) return `+56 9 ${d.slice(3, 7)} ${d.slice(7)}`;
  if (d.length >= 8) return `+${d}`;
  return raw;
}

export default function ConversacionDetalle() {
  const { id } = useParams();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { data: c, isLoading } = useQuery({ queryKey: ['conversation', id], queryFn: async () => (await api.get(`/api/conversations/${id}`)).data.conversation });
  const update = useMutation({
    mutationFn: (status) => api.patch(`/api/conversations/${id}`, { status }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['conversation', id] }); qc.invalidateQueries({ queryKey: ['conversations'] }); },
  });
  const fmt = (d) => new Date(d).toLocaleString('es-CL', { dateStyle: 'medium', timeStyle: 'short' });

  if (isLoading) return <div className="muted">Cargando…</div>;
  if (!c) return <div className="muted">Conversación no encontrada</div>;

  return (
    <div style={{ maxWidth: 800 }}>
      <button className="btn btn-sm" style={{ marginBottom: 'var(--sp-4)' }} onClick={() => navigate('/conversaciones')}>
        <ArrowLeft size={16} /> Volver a conversaciones
      </button>

      <div className="card" style={{ marginBottom: 'var(--sp-4)', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 'var(--sp-3)' }}>
        <div>
          <div className="eyebrow"><span className="dot" />Conversación</div>
          <h1 className="h1" style={{ fontSize: 'var(--fs-xl)' }}>{c.leadInfo?.name || c.visitorMetadata?.name || 'Visitante anónimo'}</h1>
          <div className="muted" style={{ fontSize: 'var(--fs-sm)' }}>
            {c.leadInfo?.email || c.leadInfo?.phone || c.visitorId} · {c.messageCount} mensajes · iniciada {fmt(c.startedAt)}
          </div>
          <div style={{ marginTop: 6, display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {(c.channel === 'whatsapp' || (c.visitorId || '').startsWith('wa:')) && (
              <span className="badge" style={{ background: 'rgba(37,211,102,0.14)', color: '#1da851' }}>
                WhatsApp{(c.visitorMetadata?.phone || c.leadInfo?.phone) ? ` · ${formatPhone(c.visitorMetadata?.phone || c.leadInfo?.phone)}` : ` · ${formatPhone((c.visitorId || '').replace(/^wa:/, ''))}`}
              </span>
            )}
            <span className="badge">{STATUS[c.status]}</span>
            {c.outcome && c.outcome !== 'none' && <span className="badge" style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}>{OUTCOME[c.outcome]}</span>}
          </div>
        </div>
        <div style={{ display: 'flex', gap: 6 }}>
          {c.status !== 'closed' && <button className="btn btn-sm" onClick={() => update.mutate('closed')}>Cerrar</button>}
          {c.status !== 'spam' && <button className="btn btn-sm btn-danger" onClick={() => update.mutate('spam')}>Spam</button>}
          {c.status !== 'active' && <button className="btn btn-sm" onClick={() => update.mutate('active')}>Reabrir</button>}
        </div>
      </div>

      <div className="card">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-3)' }}>
          {c.messages?.map((m, i) => (
            <div key={i} style={{
              maxWidth: '78%', padding: '10px 14px', borderRadius: 14, fontSize: 'var(--fs-sm)', lineHeight: 1.45,
              alignSelf: m.role === 'user' ? 'flex-end' : 'flex-start',
              background: m.role === 'user' ? 'var(--accent)' : 'var(--surface-2)',
              color: m.role === 'user' ? '#fff' : 'var(--text)',
            }}>
              {m.content}
              <div style={{ fontSize: 10, opacity: 0.6, marginTop: 3 }}>{fmt(m.at)}</div>
            </div>
          ))}
          {!c.messages?.length && <div className="muted" style={{ textAlign: 'center', padding: 'var(--sp-5)' }}>Sin mensajes</div>}
        </div>
      </div>
    </div>
  );
}
