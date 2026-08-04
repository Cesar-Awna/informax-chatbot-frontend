import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import api from '../api/client.js';
import Tabs from '../components/Tabs.jsx';

const STATUS = ['scheduled', 'confirmed', 'completed', 'cancelled', 'no_show'];
const LABEL = { scheduled: 'Agendada', confirmed: 'Confirmada', completed: 'Completada', cancelled: 'Cancelada', no_show: 'No asistió' };
const DOT = { scheduled: '#b7791f', confirmed: '#3b6ea5', completed: '#2e7d5b', cancelled: '#b23b3b', no_show: '#8a95a1' };
const DAYS_CFG = [['mon', 'Lunes'], ['tue', 'Martes'], ['wed', 'Miércoles'], ['thu', 'Jueves'], ['fri', 'Viernes'], ['sat', 'Sábado'], ['sun', 'Domingo']];

export default function Citas() {
  const [tab, setTab] = useState('calendario');
  return (
    <div style={{ position: 'relative' }}>
      <div className="halo" />
      <div className="eyebrow"><span className="dot" />Agenda</div>
      <h1 className="h1">Lo que viene</h1>
      <Tabs tabs={[{ key: 'calendario', label: 'Calendario' }, { key: 'lista', label: 'Reservas' }, { key: 'horarios', label: 'Horarios disponibles' }]} active={tab} onChange={setTab} />
      {tab === 'calendario' && <Calendario />}
      {tab === 'lista' && <Lista />}
      {tab === 'horarios' && <Horarios />}
    </div>
  );
}

/* ── Vista calendario semanal ── */
function weekDays(ref) {
  const d = new Date(ref); const day = d.getDay(); const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff); d.setHours(0, 0, 0, 0);
  return Array.from({ length: 7 }, (_, i) => { const x = new Date(d); x.setDate(d.getDate() + i); return x; });
}
function Calendario() {
  const qc = useQueryClient();
  const [ref, setRef] = useState(new Date());
  const { data: appts = [] } = useQuery({ queryKey: ['appointments'], queryFn: async () => (await api.get('/api/appointments')).data.appointments });
  const update = useMutation({ mutationFn: ({ id, status }) => api.patch(`/api/appointments/${id}`, { status }), onSuccess: () => qc.invalidateQueries({ queryKey: ['appointments'] }) });
  const days = weekDays(ref);
  const shift = (n) => { const d = new Date(ref); d.setDate(d.getDate() + n * 7); setRef(d); };
  const sameDay = (a, b) => new Date(a).toDateString() === b.toDateString();
  const monthLabel = days[0].toLocaleDateString('es-CL', { month: 'long', year: 'numeric' });

  return (
    <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--sp-3)', padding: 'var(--sp-3) var(--sp-4)', borderBottom: '1px solid var(--border)' }}>
        <button className="btn btn-sm" onClick={() => shift(-1)}><ChevronLeft size={16} /></button>
        <button className="btn btn-sm" onClick={() => setRef(new Date())}>Hoy</button>
        <button className="btn btn-sm" onClick={() => shift(1)}><ChevronRight size={16} /></button>
        <strong style={{ textTransform: 'capitalize', marginLeft: 8 }}>{monthLabel}</strong>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', minHeight: 420 }}>
        {days.map((d, i) => {
          const dayAppts = appts.filter((a) => sameDay(a.scheduledAt, d)).sort((a, b) => new Date(a.scheduledAt) - new Date(b.scheduledAt));
          const isToday = d.toDateString() === new Date().toDateString();
          return (
            <div key={i} style={{ borderRight: i < 6 ? '1px solid var(--border)' : 'none', minHeight: 420 }}>
              <div style={{ textAlign: 'center', padding: '8px 4px', borderBottom: '1px solid var(--border)', background: isToday ? 'var(--accent-soft)' : 'transparent' }}>
                <div className="muted" style={{ fontSize: 'var(--fs-xs)', textTransform: 'uppercase' }}>{d.toLocaleDateString('es-CL', { weekday: 'short' })}</div>
                <div style={{ fontWeight: 'var(--fw-bold)', color: isToday ? 'var(--accent)' : 'inherit' }}>{d.getDate()}</div>
              </div>
              <div style={{ padding: 6, display: 'flex', flexDirection: 'column', gap: 6 }}>
                {dayAppts.map((a) => (
                  <div key={a._id} title={a.reason || ''} style={{ background: 'var(--surface-2)', borderLeft: `3px solid ${DOT[a.status]}`, borderRadius: 6, padding: '6px 8px', fontSize: 'var(--fs-xs)' }}>
                    <div style={{ fontWeight: 'var(--fw-bold)' }}>{new Date(a.scheduledAt).toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit' })}</div>
                    <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{a.customerName || 'Cliente'}</div>
                    <select value={a.status} onChange={(e) => update.mutate({ id: a._id, status: e.target.value })} style={{ marginTop: 3, width: '100%', border: 'none', background: 'transparent', fontSize: 10, color: 'var(--text-soft)', cursor: 'pointer' }}>
                      {STATUS.map((s) => <option key={s} value={s}>{LABEL[s]}</option>)}
                    </select>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ── Lista ── */
function Lista() {
  const qc = useQueryClient();
  const { data: appts = [] } = useQuery({ queryKey: ['appointments'], queryFn: async () => (await api.get('/api/appointments')).data.appointments });
  const update = useMutation({ mutationFn: ({ id, status }) => api.patch(`/api/appointments/${id}`, { status }), onSuccess: () => qc.invalidateQueries({ queryKey: ['appointments'] }) });
  const reschedule = useMutation({
    mutationFn: ({ id, scheduledAt }) => api.patch(`/api/appointments/${id}`, { scheduledAt }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['appointments'] }),
    onError: (e) => alert(e.response?.data?.message || 'No se pudo reprogramar'),
  });
  const fmt = (d) => new Date(d).toLocaleString('es-CL', { dateStyle: 'medium', timeStyle: 'short' });

  const onReschedule = (a) => {
    const cur = new Date(a.scheduledAt);
    const curDate = new Intl.DateTimeFormat('en-CA').format(cur); // YYYY-MM-DD
    const curTime = cur.toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit', hour12: false });
    const date = window.prompt('Nueva fecha (AAAA-MM-DD):', curDate);
    if (!date) return;
    const time = window.prompt('Nueva hora (HH:MM, 24h):', curTime);
    if (!time) return;
    const dt = new Date(`${date}T${time}:00`);
    if (isNaN(dt.getTime())) { alert('Fecha u hora inválida'); return; }
    reschedule.mutate({ id: a._id, scheduledAt: dt.toISOString() });
  };

  return (
    <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
      <table className="table">
        <thead><tr><th>Fecha y hora</th><th>Cliente</th><th>Contacto</th><th>Motivo</th><th>Estado</th><th></th></tr></thead>
        <tbody>
          {appts.map((a) => (
            <tr key={a._id}>
              <td>{fmt(a.scheduledAt)}</td><td>{a.customerName || '—'}</td><td>{a.customerEmail || a.customerPhone || '—'}</td><td className="muted">{a.reason || '—'}</td>
              <td><select className="select" style={{ width: 'auto', padding: '4px 8px' }} value={a.status} onChange={(e) => update.mutate({ id: a._id, status: e.target.value })}>{STATUS.map((s) => <option key={s} value={s}>{LABEL[s]}</option>)}</select></td>
              <td><button className="btn btn-sm" onClick={() => onReschedule(a)} disabled={a.status === 'cancelled'}>Reprogramar</button></td>
            </tr>
          ))}
          {!appts.length && <tr><td colSpan={6} className="muted" style={{ textAlign: 'center', padding: 'var(--sp-6)' }}>Sin citas todavía</td></tr>}
        </tbody>
      </table>
    </div>
  );
}

/* ── Config de horarios ── */
function Horarios() {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ['scheduling'], queryFn: async () => (await api.get('/api/appointments/scheduling')).data.scheduling });
  const [f, setF] = useState(null);
  useEffect(() => {
    if (!q.data) return;
    const sch = {};
    for (const [k] of DAYS_CFG) sch[k] = { enabled: q.data.schedule?.[k]?.enabled || false, slots: q.data.schedule?.[k]?.slots || [] };
    setF({ durationMinutes: q.data.durationMinutes || 60, schedule: sch, blockedDates: q.data.blockedDates || [] });
  }, [q.data]);
  const save = useMutation({ mutationFn: () => api.patch('/api/appointments/scheduling', f), onSuccess: () => qc.invalidateQueries({ queryKey: ['scheduling'] }) });
  if (!f) return <div className="muted">Cargando…</div>;
  const setDay = (k, patch) => setF({ ...f, schedule: { ...f.schedule, [k]: { ...f.schedule[k], ...patch } } });
  const addSlot = (k, t) => { if (!t) return; setDay(k, { slots: [...new Set([...f.schedule[k].slots, t])].sort() }); };
  return (
    <>
      <div className="card" style={{ marginBottom: 'var(--sp-5)' }}>
        <h2 className="h2">Duración de cada cita</h2>
        <div className="field" style={{ maxWidth: 200 }}><label className="label">Minutos por cita</label>
          <input className="input" type="number" min={15} step={15} value={f.durationMinutes} onChange={(e) => setF({ ...f, durationMinutes: parseInt(e.target.value) || 60 })} /></div>
      </div>
      <div className="card" style={{ marginBottom: 'var(--sp-5)' }}>
        <h2 className="h2">Horarios por día</h2>
        <p className="muted" style={{ marginTop: -8, fontSize: 'var(--fs-sm)' }}>Activa un día y agrega las horas reservables. El bot solo ofrecerá estos horarios.</p>
        {DAYS_CFG.map(([k, label]) => (
          <div key={k} style={{ padding: '12px 0', borderBottom: '1px solid var(--border)' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 'var(--fw-medium)', marginBottom: 8 }}>
              <input type="checkbox" checked={f.schedule[k].enabled} onChange={(e) => setDay(k, { enabled: e.target.checked })} /> {label}
            </label>
            {f.schedule[k].enabled && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center', paddingLeft: 24 }}>
                {f.schedule[k].slots.map((s) => (
                  <span key={s} className="badge" style={{ display: 'inline-flex', gap: 6, alignItems: 'center' }}>{s}<button onClick={() => setDay(k, { slots: f.schedule[k].slots.filter((x) => x !== s) })} style={{ border: 'none', background: 'none', cursor: 'pointer', color: 'var(--danger)' }}>×</button></span>
                ))}
                <AddSlot onAdd={(t) => addSlot(k, t)} />
              </div>
            )}
          </div>
        ))}
      </div>
      <div className="card" style={{ marginBottom: 'var(--sp-5)' }}>
        <h2 className="h2">Fechas bloqueadas</h2>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
          {f.blockedDates.map((d) => <span key={d} className="badge" style={{ display: 'inline-flex', gap: 6, alignItems: 'center' }}>{d}<button onClick={() => setF({ ...f, blockedDates: f.blockedDates.filter((x) => x !== d) })} style={{ border: 'none', background: 'none', cursor: 'pointer', color: 'var(--danger)' }}>×</button></span>)}
          <AddDate onAdd={(d) => d && setF({ ...f, blockedDates: [...new Set([...f.blockedDates, d])].sort() })} />
        </div>
      </div>
      <button className="btn btn-primary" onClick={() => save.mutate()} disabled={save.isPending}>{save.isPending ? 'Guardando…' : 'Guardar horarios'}</button>
    </>
  );
}
function AddSlot({ onAdd }) { const [t, setT] = useState(''); return <span style={{ display: 'inline-flex', gap: 4 }}><input className="input" type="time" value={t} onChange={(e) => setT(e.target.value)} style={{ width: 120, padding: '4px 8px' }} /><button className="btn btn-sm" onClick={() => { onAdd(t); setT(''); }}>+ Agregar</button></span>; }
function AddDate({ onAdd }) { const [d, setD] = useState(''); return <span style={{ display: 'inline-flex', gap: 4 }}><input className="input" type="date" value={d} onChange={(e) => setD(e.target.value)} style={{ width: 160, padding: '4px 8px' }} /><button className="btn btn-sm" onClick={() => { onAdd(d); setD(''); }}>+ Bloquear</button></span>; }
