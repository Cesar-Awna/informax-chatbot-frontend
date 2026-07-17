import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../api/client.js';
import Tabs from '../components/Tabs.jsx';

const STATUS_CONFIG = {
  new: { label: 'Nuevo', dot: '#b7791f' }, preparing: { label: 'En proceso', dot: '#3b6ea5' },
  completed: { label: 'Completado', dot: '#2e7d5b' }, cancelled: { label: 'Cancelado', dot: '#b23b3b' },
};
const NEXT = { new: 'preparing', preparing: 'completed' };
const NEXT_LABEL = { new: 'Iniciar →', preparing: 'Completar →' };
const money = (n, c) => new Intl.NumberFormat('es-CL', { style: 'currency', currency: c || 'CLP', maximumFractionDigits: 0 }).format(n || 0);
const fmt = (d) => new Date(d).toLocaleString('es-CL', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

export default function Pedidos() {
  const [tab, setTab] = useState('pedidos');
  return (
    <div>
      <h1 className="h1">Ventas</h1>
      <Tabs tabs={[{ key: 'pedidos', label: 'Pedidos' }, { key: 'catalogo', label: 'Catálogo' }]} active={tab} onChange={setTab} />
      {tab === 'pedidos' ? <ListaPedidos /> : <Catalogo />}
    </div>
  );
}

function ListaPedidos() {
  const qc = useQueryClient();
  const [filter, setFilter] = useState('');
  const { data: orders = [], isLoading } = useQuery({ queryKey: ['orders'], queryFn: async () => (await api.get('/api/orders')).data.orders });
  const update = useMutation({
    mutationFn: ({ id, status }) => api.patch(`/api/orders/${id}`, { status }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['orders'] }),
  });
  const counts = Object.fromEntries(Object.keys(STATUS_CONFIG).map((s) => [s, orders.filter((o) => o.status === s).length]));
  const filtered = filter ? orders.filter((o) => o.status === filter) : orders;

  return (
    <>
      <div style={{ display: 'flex', gap: 8, marginBottom: 'var(--sp-4)', flexWrap: 'wrap' }}>
        <button className={'btn btn-sm' + (!filter ? ' btn-primary' : '')} onClick={() => setFilter('')}>Todos <span className="badge">{orders.length}</span></button>
        {Object.entries(STATUS_CONFIG).map(([k, s]) => (
          <button key={k} className={'btn btn-sm' + (filter === k ? ' btn-primary' : '')} onClick={() => setFilter(k)}>
            <span style={{ width: 8, height: 8, borderRadius: '50%', background: s.dot, display: 'inline-block' }} /> {s.label} <span className="badge">{counts[k]}</span>
          </button>
        ))}
      </div>
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <table className="table">
          <thead><tr><th>N°</th><th>Cliente</th><th>Ítems</th><th>Total</th><th>Fecha</th><th>Estado</th><th></th></tr></thead>
          <tbody>
            {isLoading ? <tr><td colSpan={7} className="muted" style={{ textAlign: 'center', padding: 'var(--sp-6)' }}>Cargando…</td></tr>
              : !filtered.length ? <tr><td colSpan={7} className="muted" style={{ textAlign: 'center', padding: 'var(--sp-6)' }}>Sin pedidos</td></tr>
              : filtered.map((o) => (
                <tr key={o._id}>
                  <td style={{ fontWeight: 'var(--fw-bold)' }}>#{o.orderNumber}</td>
                  <td>{o.customerName || '—'}<br /><span className="muted">{o.customerPhone || o.customerEmail || ''}</span></td>
                  <td className="muted">{o.items?.map((it) => `${it.quantity}× ${it.name}`).join(', ')}</td>
                  <td style={{ fontWeight: 'var(--fw-medium)' }}>{money(o.total, o.currency)}</td>
                  <td className="muted">{fmt(o.createdAt)}</td>
                  <td><span style={{ display: 'inline-flex', gap: 5, alignItems: 'center' }}><span style={{ width: 8, height: 8, borderRadius: '50%', background: STATUS_CONFIG[o.status]?.dot }} />{STATUS_CONFIG[o.status]?.label}</span></td>
                  <td style={{ display: 'flex', gap: 4 }}>
                    {NEXT[o.status] && <button className="btn btn-sm btn-primary" onClick={() => update.mutate({ id: o._id, status: NEXT[o.status] })}>{NEXT_LABEL[o.status]}</button>}
                    {o.status !== 'cancelled' && o.status !== 'completed' && <button className="btn btn-sm btn-danger" onClick={() => update.mutate({ id: o._id, status: 'cancelled' })}>Cancelar</button>}
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

function Catalogo() {
  const qc = useQueryClient();
  const { data: products = [] } = useQuery({ queryKey: ['products'], queryFn: async () => (await api.get('/api/orders/products')).data.products });
  const [form, setForm] = useState({ name: '', price: '', category: '', description: '' });
  const create = useMutation({
    mutationFn: () => api.post('/api/orders/products', { ...form, price: Number(form.price) || 0 }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['products'] }); setForm({ name: '', price: '', category: '', description: '' }); },
  });
  const del = useMutation({ mutationFn: (id) => api.delete(`/api/orders/products/${id}`), onSuccess: () => qc.invalidateQueries({ queryKey: ['products'] }) });

  return (
    <>
      <div className="card" style={{ marginBottom: 'var(--sp-5)' }}>
        <h2 className="h2">Agregar producto / servicio</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 'var(--sp-3)' }}>
          <input className="input" placeholder="Nombre" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <input className="input" type="number" placeholder="Precio (CLP)" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} />
          <input className="input" placeholder="Categoría" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} />
          <input className="input" placeholder="Descripción" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
        </div>
        <button className="btn btn-primary" style={{ marginTop: 'var(--sp-3)' }} disabled={!form.name || create.isPending} onClick={() => create.mutate()}>+ Agregar</button>
      </div>
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <table className="table">
          <thead><tr><th>Nombre</th><th>Categoría</th><th>Precio</th><th></th></tr></thead>
          <tbody>
            {!products.length ? <tr><td colSpan={4} className="muted" style={{ textAlign: 'center', padding: 'var(--sp-6)' }}>Catálogo vacío</td></tr>
              : products.map((p) => (
                <tr key={p._id}>
                  <td>{p.name}<br /><span className="muted" style={{ fontSize: 'var(--fs-xs)' }}>{p.description}</span></td>
                  <td className="muted">{p.category || '—'}</td>
                  <td>{p.price ? money(p.price, p.currency) : 'Consultar'}</td>
                  <td><button className="btn btn-sm btn-danger" onClick={() => del.mutate(p._id)}>Eliminar</button></td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
