import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft } from 'lucide-react';
import api from '../api/client.js';

const STATUS = { draft: 'Borrador', sent: 'Enviada', accepted: 'Aceptada', rejected: 'Rechazada', expired: 'Expirada' };
const money = (n, c) => new Intl.NumberFormat('es-CL', { style: 'currency', currency: c || 'CLP', maximumFractionDigits: 0 }).format(n || 0);
const fmt = (d) => d ? new Date(d).toLocaleString('es-CL', { dateStyle: 'medium', timeStyle: 'short' }) : '—';

export default function CotizacionDetalle() {
  const { id } = useParams();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const apiUrl = import.meta.env.VITE_API_URL || '';
  const { data: q, isLoading } = useQuery({ queryKey: ['quote', id], queryFn: async () => (await api.get(`/api/quotes/${id}`)).data.quote });
  const update = useMutation({
    mutationFn: (status) => api.patch(`/api/quotes/${id}`, { status }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['quote', id] }); qc.invalidateQueries({ queryKey: ['quotes'] }); },
  });

  if (isLoading) return <div className="muted">Cargando…</div>;
  if (!q) return <div className="muted">Cotización no encontrada</div>;

  return (
    <div style={{ maxWidth: 820 }}>
      <button className="btn btn-sm" style={{ marginBottom: 'var(--sp-4)' }} onClick={() => navigate('/cotizaciones')}><ArrowLeft size={16} /> Volver</button>

      <div style={{ display: 'grid', gridTemplateColumns: '1.6fr 1fr', gap: 'var(--sp-4)', alignItems: 'start' }}>
        {/* Documento */}
        <div className="card">
          <div className="eyebrow"><span className="dot" />Cotización</div>
          <h1 className="h1" style={{ fontSize: 'var(--fs-xl)' }}>{q.quoteNumber}</h1>
          <div className="muted" style={{ fontSize: 'var(--fs-sm)', marginBottom: 'var(--sp-4)' }}>
            Para <strong>{q.customer?.name || '—'}</strong> {q.customer?.email ? `· ${q.customer.email}` : ''}
          </div>
          <table className="table">
            <thead><tr><th>Producto</th><th style={{ textAlign: 'center' }}>Cant.</th><th style={{ textAlign: 'right' }}>Unitario</th><th style={{ textAlign: 'right' }}>Total</th></tr></thead>
            <tbody>
              {q.items?.map((it, i) => (
                <tr key={i}><td>{it.name}</td><td style={{ textAlign: 'center' }}>{it.quantity}</td><td style={{ textAlign: 'right' }}>{money(it.unitPrice, q.currency)}</td><td style={{ textAlign: 'right' }}>{money(it.subtotal, q.currency)}</td></tr>
              ))}
            </tbody>
          </table>
          <div style={{ marginLeft: 'auto', width: 260, marginTop: 'var(--sp-3)' }}>
            <Row l="Subtotal" v={money(q.subtotal, q.currency)} />
            {q.taxRate ? <Row l={`IVA (${q.taxRate}%)`} v={money(q.tax, q.currency)} /> : null}
            <div style={{ borderTop: '2px solid var(--accent)', marginTop: 6, paddingTop: 8 }}><Row l="Total" v={money(q.total, q.currency)} bold /></div>
          </div>
        </div>

        {/* Metadatos / acciones */}
        <div className="card">
          <h2 className="h2">Estado</h2>
          <select className="select" value={q.status} onChange={(e) => update.mutate(e.target.value)}>
            {Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
          <div style={{ marginTop: 'var(--sp-4)', fontSize: 'var(--fs-sm)', display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div><span className="muted">Generada:</span> {fmt(q.createdAt)}</div>
            <div><span className="muted">Válida hasta:</span> {fmt(q.expiresAt)}</div>
            <div><span className="muted">Vista por el cliente:</span> {q.viewCount || 0} {q.viewCount === 1 ? 'vez' : 'veces'}</div>
            {q.acceptedAt && <div><span className="muted">Aceptada:</span> {fmt(q.acceptedAt)}</div>}
          </div>
          {q.shareToken && (
            <div style={{ marginTop: 'var(--sp-4)' }}>
              <div className="muted" style={{ fontSize: 'var(--fs-sm)', marginBottom: 6 }}>Link público (el cliente puede aceptar con un clic)</div>
              <a className="btn btn-primary" style={{ width: '100%', justifyContent: 'center' }} href={`${apiUrl}/quote/${q.shareToken}`} target="_blank" rel="noreferrer">Ver / Descargar PDF</a>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function Row({ l, v, bold }) {
  return <div style={{ display: 'flex', justifyContent: 'space-between', padding: '3px 0', fontWeight: bold ? 'var(--fw-bold)' : 'normal', fontSize: bold ? 'var(--fs-lg)' : 'var(--fs-md)' }}><span>{l}</span><span>{v}</span></div>;
}
