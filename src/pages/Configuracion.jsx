import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../api/client.js';
import { useChatbot } from '../api/hooks.js';
import Tabs from '../components/Tabs.jsx';
import { generateBubbleWidgetHtml, generateFullChatHtml, generateVoiceWidgetHtml } from '../utils/embedGenerators.js';

const TABS = [
  { key: 'funciones', label: 'Funciones' },
  { key: 'empresa', label: 'Empresa' },
  { key: 'conocimiento', label: 'Base de conocimiento' },
  { key: 'instrucciones', label: 'Instrucciones' },
  { key: 'apariencia', label: 'Apariencia' },
  { key: 'modelo', label: 'Modelo IA' },
  { key: 'embed', label: 'Código embed' },
  { key: 'canales', label: 'Canales' },
];

const DAY_NAMES = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
const DAY_LABELS = { monday: 'Lunes', tuesday: 'Martes', wednesday: 'Miércoles', thursday: 'Jueves', friday: 'Viernes', saturday: 'Sábado', sunday: 'Domingo' };

const PAYMENTS = [
  { key: 'creditCard', label: 'Tarjeta de Crédito' }, { key: 'transfer', label: 'Transferencia Bancaria' },
  { key: 'paypal', label: 'PayPal' }, { key: 'cash', label: 'Efectivo contra Entrega' },
  { key: 'webpay', label: 'Webpay' }, { key: 'flow', label: 'Flow' },
  { key: 'mercadopago', label: 'Mercado Pago' }, { key: 'maquinaPos', label: 'Máquina POS' },
];
const SOCIALS = [
  { key: 'instagram', label: 'Instagram', ph: '@usuario' }, { key: 'facebook', label: 'Facebook', ph: 'usuario' },
  { key: 'tiktok', label: 'TikTok', ph: '@usuario' }, { key: 'youtube', label: 'YouTube', ph: '@canal' },
  { key: 'twitter', label: 'Twitter / X', ph: '@usuario' }, { key: 'linkedin', label: 'LinkedIn', ph: 'empresa' },
  { key: 'whatsapp', label: 'WhatsApp', ph: '+56 9 1234 5678' }, { key: 'telegram', label: 'Telegram', ph: '@usuario' },
  { key: 'wechat', label: 'WeChat', ph: 'ID usuario' }, { key: 'viber', label: 'Viber', ph: '+56 9 1234 5678' },
  { key: 'line', label: 'LINE', ph: '@usuario' }, { key: 'messenger', label: 'Messenger', ph: 'usuario' },
];
const TONES = [
  { value: 'amigable', label: 'Amigable', desc: 'Cálido y cercano, genera confianza' },
  { value: 'profesional', label: 'Profesional', desc: 'Formal pero accesible, confiable' },
  { value: 'casual', label: 'Casual', desc: 'Relajado, como un amigo que ayuda' },
  { value: 'formal', label: 'Formal', desc: 'Corporativo, trato de usted' },
];
const LANGUAGES = [
  { value: 'auto', label: 'Automático — responde en el idioma del cliente' },
  { value: 'es', label: 'Español — siempre en español' },
  { value: 'en', label: 'English — always in English' },
];

export default function Configuracion() {
  const [tab, setTab] = useState('funciones');
  return (
    <div>
      <h1 className="h1">Configuración</h1>
      <Tabs tabs={TABS} active={tab} onChange={setTab} />
      {tab === 'funciones' && <Funciones />}
      {tab === 'empresa' && <Empresa />}
      {tab === 'conocimiento' && <Conocimiento />}
      {tab === 'instrucciones' && <Instrucciones />}
      {tab === 'apariencia' && <Apariencia />}
      {tab === 'modelo' && <ModeloIA />}
      {tab === 'embed' && <Embed />}
      {tab === 'canales' && <Canales />}
    </div>
  );
}

/* ─────────── FUNCIONES ─────────── */
function Funciones() {
  const qc = useQueryClient();
  const { data } = useChatbot();
  const chatbot = data?.chatbot;
  const catalog = data?.featureCatalog || {};
  const toggle = useMutation({
    mutationFn: ({ key, enabled }) => api.patch(`/api/chatbot/features/${key}`, { enabled }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['chatbot'] }),
  });
  if (!chatbot) return <Loading />;
  return (
    <Section title="Qué puede hacer tu asistente">
      <p className="muted" style={{ marginTop: -8 }}>Prende o apaga funciones. Al apagar una, desaparece del menú.</p>
      {Object.values(catalog).map((f) => {
        const on = chatbot.features?.[f.key];
        return (
          <Row key={f.key}>
            <div style={{ paddingRight: 16 }}>
              <div style={{ fontWeight: 'var(--fw-medium)' }}>{f.label}</div>
              <div className="muted" style={{ fontSize: 'var(--fs-sm)' }}>{f.description}</div>
            </div>
            <button className={on ? 'btn btn-primary btn-sm' : 'btn btn-sm'} disabled={f.lockedOn || toggle.isPending}
              onClick={() => toggle.mutate({ key: f.key, enabled: !on })}>
              {f.lockedOn ? 'Siempre activa' : on ? 'Activada' : 'Desactivada'}
            </button>
          </Row>
        );
      })}
    </Section>
  );
}

/* ─────────── EMPRESA ─────────── */
function Empresa() {
  const qc = useQueryClient();
  const { data: botData } = useChatbot();
  const q = useQuery({ queryKey: ['company'], queryFn: async () => (await api.get('/api/chatbot/company')).data.companyInfo });
  const [f, setF] = useState(null);

  useEffect(() => {
    if (!q.data) return;
    const oh = q.data.operationHours?.length ? q.data.operationHours
      : DAY_NAMES.map((day) => ({ day, open: '09:00', close: '18:00', isClosed: ['saturday', 'sunday'].includes(day) }));
    setF({
      company: q.data.company || {},
      operationHours: oh,
      dispatches: q.data.dispatches || { available: true, specialCases: '' },
      payments: q.data.payments || {},
      social: q.data.social || {},
      additionalInfo: q.data.additionalInfo || [],
    });
  }, [q.data]);

  const save = useMutation({
    mutationFn: () => api.patch('/api/chatbot/company', {
      company: f.company, operationHours: f.operationHours, dispatches: f.dispatches,
      payments: f.payments, social: f.social,
      additionalInfo: f.additionalInfo.filter((i) => i.question && i.answer),
    }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['company'] }),
  });

  const uploadLogo = async (e) => {
    const file = e.target.files?.[0]; e.target.value = ''; if (!file) return;
    const fd = new FormData(); fd.append('logo', file);
    await api.post('/api/uploads/logo', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
    qc.invalidateQueries({ queryKey: ['company'] });
    qc.invalidateQueries({ queryKey: ['chatbot'] });
  };

  if (!f) return <Loading />;
  const logo = botData?.chatbot?.appearance?.logo || f.company.logo;
  const setC = (k, v) => setF({ ...f, company: { ...f.company, [k]: v } });
  const setDay = (day, k, v) => setF({ ...f, operationHours: f.operationHours.map((h) => h.day === day ? { ...h, [k]: v } : h) });
  const setAI = (i, k, v) => setF({ ...f, additionalInfo: f.additionalInfo.map((it, idx) => idx === i ? { ...it, [k]: v } : it) });

  return (
    <>
      <Section title="Logo del Asistente">
        <p className="muted" style={{ marginTop: -8, fontSize: 'var(--fs-sm)' }}>Imagen cuadrada (se ajusta a 500×500 px). PNG, JPG, WEBP o SVG, máx. 5 MB.</p>
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--sp-4)' }}>
          {logo ? <img src={logo} alt="logo" style={{ width: 96, height: 96, borderRadius: 16, objectFit: 'cover', border: '1px solid var(--border)' }} />
            : <div style={{ width: 96, height: 96, borderRadius: 16, background: 'var(--surface-2)', display: 'grid', placeItems: 'center', fontSize: 30 }}>🖼️</div>}
          <label className="btn">{logo ? 'Cambiar logo' : 'Subir logo'}<input type="file" accept="image/*" hidden onChange={uploadLogo} /></label>
        </div>
      </Section>

      <Section title="Datos Básicos">
        <Grid>
          <Field label="Nombre de la Empresa *"><input className="input" value={f.company.name || ''} onChange={(e) => setC('name', e.target.value)} /></Field>
          <Field label="Teléfono"><input className="input" value={f.company.phone || ''} onChange={(e) => setC('phone', e.target.value)} /></Field>
          <Field label="Dirección"><input className="input" value={f.company.address || ''} onChange={(e) => setC('address', e.target.value)} /></Field>
          <Field label="Email"><input className="input" value={f.company.email || ''} onChange={(e) => setC('email', e.target.value)} /></Field>
          <Field label="Ciudad"><input className="input" value={f.company.city || ''} onChange={(e) => setC('city', e.target.value)} /></Field>
          <Field label="País / Región"><input className="input" value={f.company.country || ''} onChange={(e) => setC('country', e.target.value)} /></Field>
        </Grid>
        <Field label="Sitio Web"><input className="input" value={f.company.website || ''} onChange={(e) => setC('website', e.target.value)} /></Field>
        <Field label="Descripción (el bot la usa para presentarse)">
          <textarea className="textarea" rows={3} value={f.company.description || ''} onChange={(e) => setC('description', e.target.value)} />
        </Field>
      </Section>

      <Section title="Horarios de Operación">
        <p className="muted" style={{ marginTop: -8, fontSize: 'var(--fs-sm)' }}>Cuándo está abierto tu negocio. Los horarios para agendar citas se configuran en Citas.</p>
        {f.operationHours.map((h) => (
          <div key={h.day} style={{ display: 'grid', gridTemplateColumns: '110px 120px 120px auto', gap: 'var(--sp-3)', alignItems: 'center', padding: '8px 0', borderBottom: '1px solid var(--border)' }}>
            <span>{DAY_LABELS[h.day] || h.day}</span>
            <input className="input" type="time" value={h.open} disabled={h.isClosed} onChange={(e) => setDay(h.day, 'open', e.target.value)} />
            <input className="input" type="time" value={h.close} disabled={h.isClosed} onChange={(e) => setDay(h.day, 'close', e.target.value)} />
            <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 'var(--fs-sm)', color: 'var(--text-soft)' }}>
              <input type="checkbox" checked={h.isClosed} onChange={() => setDay(h.day, 'isClosed', !h.isClosed)} /> Cerrado
            </label>
          </div>
        ))}
      </Section>

      <Section title="Despachos y Entregas">
        <Field label="¿Realizas despachos/entregas?">
          <div style={{ display: 'flex', gap: 'var(--sp-4)' }}>
            <label style={{ display: 'flex', gap: 6 }}><input type="radio" checked={f.dispatches.available === true} onChange={() => setF({ ...f, dispatches: { ...f.dispatches, available: true } })} /> Sí</label>
            <label style={{ display: 'flex', gap: 6 }}><input type="radio" checked={f.dispatches.available === false} onChange={() => setF({ ...f, dispatches: { ...f.dispatches, available: false } })} /> No</label>
          </div>
        </Field>
        {f.dispatches.available && (
          <Field label="Casos Especiales o Restricciones">
            <textarea className="textarea" rows={2} value={f.dispatches.specialCases || ''} placeholder="Ej: Solo RM. No entregamos a islas." onChange={(e) => setF({ ...f, dispatches: { ...f.dispatches, specialCases: e.target.value } })} />
          </Field>
        )}
      </Section>

      <Section title="Formas de Pago Disponibles">
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 'var(--sp-2)' }}>
          {PAYMENTS.map((p) => (
            <label key={p.key} style={{ display: 'flex', gap: 8, alignItems: 'center', padding: '6px 0' }}>
              <input type="checkbox" checked={!!f.payments[p.key]} onChange={() => setF({ ...f, payments: { ...f.payments, [p.key]: !f.payments[p.key] } })} /> {p.label}
            </label>
          ))}
        </div>
      </Section>

      <Section title="Redes Sociales y Contacto">
        <Grid>
          {SOCIALS.map((s) => (
            <Field key={s.key} label={s.label}>
              <input className="input" value={f.social[s.key] || ''} placeholder={s.ph} onChange={(e) => setF({ ...f, social: { ...f.social, [s.key]: e.target.value } })} />
            </Field>
          ))}
        </Grid>
      </Section>

      <Section title="Información Adicional para el Chat">
        <p className="muted" style={{ marginTop: -8, fontSize: 'var(--fs-sm)' }}>Pares pregunta-respuesta que el asistente usará para responder mejor.</p>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-3)', marginBottom: 'var(--sp-3)' }}>
          {f.additionalInfo.map((it, i) => (
            <div key={i} style={{ display: 'flex', gap: 'var(--sp-3)', alignItems: 'flex-start', background: 'var(--surface-2)', padding: 'var(--sp-3)', borderRadius: 'var(--radius-sm)' }}>
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
                <input className="input" placeholder="Pregunta (ej: ¿Cómo accedo a la plataforma?)" value={it.question} onChange={(e) => setAI(i, 'question', e.target.value)} />
                <input className="input" placeholder="Respuesta" value={it.answer} onChange={(e) => setAI(i, 'answer', e.target.value)} />
              </div>
              <button className="btn btn-danger btn-sm" onClick={() => setF({ ...f, additionalInfo: f.additionalInfo.filter((_, idx) => idx !== i) })}>Eliminar</button>
            </div>
          ))}
        </div>
        <button className="btn" onClick={() => setF({ ...f, additionalInfo: [...f.additionalInfo, { question: '', answer: '' }] })}>+ Agregar Información</button>
      </Section>

      <SaveBar onClick={() => save.mutate()} busy={save.isPending} label="Guardar Información" />

      <LeadNotifCard />
    </>
  );
}

/* ── Correo de notificación de leads ── */
function LeadNotifCard() {
  const qc = useQueryClient();
  const { data } = useChatbot();
  const [email, setEmail] = useState(null);
  useEffect(() => { if (data?.chatbot) setEmail(data.chatbot.leadNotificationEmail ?? ''); }, [data]);
  const save = useMutation({
    mutationFn: () => api.patch('/api/chatbot', { leadNotificationEmail: email }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['chatbot'] }),
  });
  if (email === null) return null;
  return (
    <div className="card" style={{ marginTop: 'var(--sp-5)' }}>
      <h2 className="h2">Notificación de leads</h2>
      <p className="muted" style={{ marginTop: -8, fontSize: 'var(--fs-sm)' }}>
        Cuando el asistente capte un contacto interesado, se enviará un correo a esta dirección. Si lo dejas vacío, se usa el email de la empresa.
      </p>
      <div className="field">
        <label className="label">Correo para recibir leads</label>
        <input className="input" type="email" value={email} placeholder="ventas@tuempresa.com" onChange={(e) => setEmail(e.target.value)} />
      </div>
      <button className="btn btn-primary" onClick={() => save.mutate()} disabled={save.isPending}>{save.isPending ? 'Guardando…' : 'Guardar correo'}</button>
    </div>
  );
}

/* ─────────── INSTRUCCIONES ─────────── */
function Instrucciones() {
  const qc = useQueryClient();
  const { data } = useChatbot();
  const [f, setF] = useState(null);
  useEffect(() => { if (data?.chatbot) setF({ ...data.chatbot.instructions, customRules: data.chatbot.instructions.customRules || [], restrictions: data.chatbot.instructions.restrictions || [] }); }, [data]);
  const save = useMutation({
    mutationFn: () => api.patch('/api/chatbot', { instructions: f }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['chatbot'] }),
  });
  if (!f) return <Loading />;
  const set = (k, v) => setF({ ...f, [k]: v });
  return (
    <>
      <Section title="Identidad del asistente">
        <Grid>
          <Field label="Nombre del asistente (opcional)"><input className="input" value={f.assistantName || ''} placeholder="Ej: Max, Sofía" onChange={(e) => set('assistantName', e.target.value)} /></Field>
          <Field label="Idioma de respuesta">
            <select className="select" value={f.language || 'auto'} onChange={(e) => set('language', e.target.value)}>
              {LANGUAGES.map((l) => <option key={l.value} value={l.value}>{l.label}</option>)}
            </select>
          </Field>
        </Grid>
      </Section>

      <Section title="Tono de voz">
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 'var(--sp-3)' }}>
          {TONES.map((t) => (
            <label key={t.value} style={{
              display: 'flex', gap: 12, padding: '12px 14px', borderRadius: 'var(--radius)', cursor: 'pointer',
              border: `1.5px solid ${f.tone === t.value ? 'var(--accent)' : 'var(--border-strong)'}`,
              background: f.tone === t.value ? 'var(--accent-soft)' : 'var(--surface)',
            }}>
              <input type="radio" name="tone" checked={f.tone === t.value} onChange={() => set('tone', t.value)} style={{ marginTop: 2 }} />
              <div>
                <div style={{ fontWeight: 'var(--fw-bold)' }}>{t.label}</div>
                <div className="muted" style={{ fontSize: 'var(--fs-sm)' }}>{t.desc}</div>
              </div>
            </label>
          ))}
        </div>
      </Section>

      <Section title="Mensajes">
        <Field label="Mensaje de bienvenida"><textarea className="textarea" rows={2} value={f.welcomeMessage || ''} onChange={(e) => set('welcomeMessage', e.target.value)} /></Field>
        <Field label="Mensaje cuando no sabe responder"><textarea className="textarea" rows={2} value={f.fallbackMessage || ''} onChange={(e) => set('fallbackMessage', e.target.value)} /></Field>
        <Field label="Pregunta de cierre"><input className="input" value={f.closingQuestion || ''} onChange={(e) => set('closingQuestion', e.target.value)} /></Field>
      </Section>

      <Section title="Reglas de comportamiento">
        <RulesList label="✅ El bot SIEMPRE debe:" hint="Ej: Derivar al equipo comercial cuando pidan precios." items={f.customRules} onChange={(v) => set('customRules', v)} placeholder="Agregar una regla…" />
        <div style={{ height: 'var(--sp-5)' }} />
        <RulesList label="❌ El bot NUNCA debe:" hint="Ej: Mostrar precios, hablar de la competencia." items={f.restrictions} onChange={(v) => set('restrictions', v)} placeholder="Agregar una restricción…" />
      </Section>

      <SaveBar onClick={() => save.mutate()} busy={save.isPending} label="Guardar instrucciones" />
    </>
  );
}

function RulesList({ label, hint, items, onChange, placeholder }) {
  const [nw, setNw] = useState('');
  const add = () => { if (!nw.trim()) return; onChange([...items, nw.trim()]); setNw(''); };
  return (
    <div>
      <div style={{ fontWeight: 'var(--fw-medium)', marginBottom: 4 }}>{label}</div>
      {hint && <div className="muted" style={{ fontSize: 'var(--fs-sm)', marginBottom: 8 }}>{hint}</div>}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 8 }}>
        {items.map((it, i) => (
          <div key={i} style={{ display: 'flex', gap: 6 }}>
            <input className="input" value={it} onChange={(e) => onChange(items.map((x, idx) => idx === i ? e.target.value : x))} />
            <button className="btn btn-danger btn-sm" onClick={() => onChange(items.filter((_, idx) => idx !== i))}>×</button>
          </div>
        ))}
      </div>
      <div style={{ display: 'flex', gap: 8 }}>
        <input className="input" value={nw} placeholder={placeholder} onChange={(e) => setNw(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && add()} />
        <button className="btn" onClick={add}>+ Agregar</button>
      </div>
    </div>
  );
}

/* ─────────── APARIENCIA ─────────── */
function Apariencia() {
  const qc = useQueryClient();
  const { data } = useChatbot();
  const chatbot = data?.chatbot;
  const [f, setF] = useState(null);
  useEffect(() => { if (chatbot) setF({ ...chatbot.appearance }); }, [chatbot]);
  const save = useMutation({ mutationFn: () => api.patch('/api/chatbot', { appearance: f }), onSuccess: () => qc.invalidateQueries({ queryKey: ['chatbot'] }) });
  if (!f) return <Loading />;
  const set = (k, v) => setF({ ...f, [k]: v });
  return (
    <>
      <Section title="Colores y posición">
        <Field label="Color principal">
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <input type="color" value={f.color || '#2f4a6b'} onChange={(e) => set('color', e.target.value)} style={{ width: 48, height: 40, border: 'none', borderRadius: 8 }} />
            <input className="input" value={f.color || ''} onChange={(e) => set('color', e.target.value)} />
          </div>
        </Field>
        <Field label="Posición en pantalla">
          <select className="select" value={f.position || 'bottom-right'} onChange={(e) => set('position', e.target.value)}>
            <option value="bottom-right">Abajo a la derecha</option><option value="bottom-left">Abajo a la izquierda</option>
            <option value="top-right">Arriba a la derecha</option><option value="top-left">Arriba a la izquierda</option>
          </select>
        </Field>
      </Section>
      <Section title="Identidad del bot">
        <Field label="Avatar (emoji)"><input className="input" maxLength={2} value={f.avatar || ''} placeholder="🤖" onChange={(e) => set('avatar', e.target.value)} /></Field>
        <Field label="Mensaje de bienvenida proactivo"><textarea className="textarea" rows={2} value={f.proactiveMessage || ''} onChange={(e) => set('proactiveMessage', e.target.value)} /></Field>
        <Grid>
          <Field label="Patrón de fondo del chat">
            <select className="select" value={f.pattern || 'dots'} onChange={(e) => set('pattern', e.target.value)}>
              <option value="dots">Puntos</option><option value="grid">Cuadrícula</option><option value="diagonal">Diagonales</option><option value="none">Sin patrón</option>
            </select>
          </Field>
          <Field label={`Intensidad del patrón — ${Math.round((f.patternOpacity ?? 0.4) * 100)}%`}>
            <input type="range" min="0" max="1" step="0.05" value={f.patternOpacity ?? 0.4} onChange={(e) => set('patternOpacity', parseFloat(e.target.value))} style={{ width: '100%' }} />
          </Field>
        </Grid>
      </Section>
      <SaveBar onClick={() => save.mutate()} busy={save.isPending} label="Guardar cambios" />
    </>
  );
}

/* ─────────── CANALES ─────────── */
function GoogleCalendarCard() {
  const qc = useQueryClient();
  const { data } = useQuery({ queryKey: ['google-status'], queryFn: async () => (await api.get('/api/integrations/google/status')).data.google });
  const connect = useMutation({
    mutationFn: () => api.get('/api/integrations/google/connect'),
    onSuccess: (r) => { if (r.data.url) window.location.href = r.data.url; },
    onError: (e) => alert(e.response?.data?.message || 'No se pudo iniciar la conexión'),
  });
  const disconnect = useMutation({
    mutationFn: () => api.post('/api/integrations/google/disconnect'),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['google-status'] }),
  });

  const configured = data?.configured;
  const connected = data?.connected;
  return (
    <div style={{ display: 'flex', alignItems: 'flex-start', gap: 'var(--sp-3)', padding: '14px 0', borderBottom: '1px solid var(--border)' }}>
      <div style={{ width: 40, height: 40, borderRadius: 10, background: 'var(--surface-2)', display: 'grid', placeItems: 'center', fontSize: 20 }}>📅</div>
      <div style={{ flex: 1 }}>
        <div style={{ fontWeight: 'var(--fw-medium)' }}>
          Google Calendar
          <span className="badge" style={{ color: connected ? 'var(--success)' : configured ? 'var(--warning)' : 'var(--text-faint)', marginLeft: 6 }}>
            {connected ? `Conectado (${data.email})` : configured ? 'Sin conectar' : 'No configurado en el servidor'}
          </span>
        </div>
        <div className="muted" style={{ fontSize: 'var(--fs-sm)' }}>
          Cada cita agendada por el asistente se crea como evento en tu calendario, con el cliente como invitado.
        </div>
      </div>
      {configured && (connected
        ? <button className="btn btn-danger btn-sm" onClick={() => disconnect.mutate()}>Desconectar</button>
        : <button className="btn btn-primary btn-sm" onClick={() => connect.mutate()}>Conectar</button>)}
    </div>
  );
}

function Canales() {
  const CHANNELS = [
    { icon: '🌐', name: 'Sitio web', status: 'active', desc: 'Widget de chat, chat de pantalla completa y voz. Ya disponible en la pestaña Código embed.' },
    { icon: '💬', name: 'WhatsApp Business', status: 'setup', desc: 'Requiere número verificado y aprobación de Meta (WhatsApp Business API). Es un proceso aparte con Meta.' },
    { icon: '📸', name: 'Instagram / Messenger', status: 'soon', desc: 'Próximamente — conexión con las páginas de Meta.' },
    { icon: '🔗', name: 'API / Webhooks', status: 'soon', desc: 'Próximamente — integra el asistente a tus propios sistemas.' },
  ];
  const BADGE = { active: { t: 'Activo', c: 'var(--success)' }, setup: { t: 'Requiere configuración', c: 'var(--warning)' }, soon: { t: 'Próximamente', c: 'var(--text-faint)' } };
  return (
    <Section title="Canales e integraciones">
      <p className="muted" style={{ marginTop: -8, fontSize: 'var(--fs-sm)' }}>Dónde conversa tu asistente y con qué se conecta.</p>
      <GoogleCalendarCard />
      {CHANNELS.map((ch) => (
        <div key={ch.name} style={{ display: 'flex', alignItems: 'flex-start', gap: 'var(--sp-3)', padding: '14px 0', borderBottom: '1px solid var(--border)' }}>
          <div style={{ width: 40, height: 40, borderRadius: 10, background: 'var(--surface-2)', display: 'grid', placeItems: 'center', fontSize: 20 }}>{ch.icon}</div>
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 'var(--fw-medium)' }}>{ch.name} <span className="badge" style={{ color: BADGE[ch.status].c, marginLeft: 6 }}>{BADGE[ch.status].t}</span></div>
            <div className="muted" style={{ fontSize: 'var(--fs-sm)' }}>{ch.desc}</div>
          </div>
        </div>
      ))}
    </Section>
  );
}

/* ─────────── MODELO IA ─────────── */
function ModeloIA() {
  const qc = useQueryClient();
  const { data } = useChatbot();
  const [f, setF] = useState(null);
  useEffect(() => { if (data?.chatbot) setF({ model: 'gpt-4o-mini', temperature: 0.4, maxTokens: 600, ...data.chatbot.aiSettings }); }, [data]);
  const save = useMutation({ mutationFn: () => api.patch('/api/chatbot', { aiSettings: f }), onSuccess: () => qc.invalidateQueries({ queryKey: ['chatbot'] }) });
  if (!f) return <Loading />;
  const set = (k, v) => setF({ ...f, [k]: v });
  return (
    <>
      <Section title="Modelo">
        <Field label="Selecciona el modelo">
          <select className="select" value={f.model} onChange={(e) => set('model', e.target.value)}>
            <option value="gpt-4o-mini">GPT-4o Mini — rápido y económico ⭐</option>
            <option value="gpt-4o">GPT-4o — más inteligente</option>
            <option value="gpt-4-turbo">GPT-4 Turbo</option>
            <option value="gpt-3.5-turbo">GPT-3.5 Turbo — legado</option>
          </select>
        </Field>
      </Section>
      <Section title="Parámetros">
        <Field label={`Temperatura: ${Number(f.temperature).toFixed(1)} — ${f.temperature < 0.4 ? 'preciso' : f.temperature > 0.8 ? 'creativo' : 'equilibrado'}`}>
          <input type="range" min="0" max="1.5" step="0.1" value={f.temperature} onChange={(e) => set('temperature', parseFloat(e.target.value))} style={{ width: '100%' }} />
        </Field>
        <Field label="Máximo de tokens por respuesta">
          <input className="input" type="number" min={100} max={2000} step={50} value={f.maxTokens} onChange={(e) => set('maxTokens', parseInt(e.target.value) || 600)} />
        </Field>
      </Section>
      <div style={{ background: 'var(--surface-2)', borderRadius: 'var(--radius-sm)', padding: '10px 12px', fontSize: 'var(--fs-sm)', marginBottom: 'var(--sp-4)' }}>
        🔒 La API key de OpenAI se configura de forma segura en el servidor (variable de entorno), no aquí.
      </div>
      <SaveBar onClick={() => save.mutate()} busy={save.isPending} label="Guardar modelo" />
    </>
  );
}

/* ─────────── BASE DE CONOCIMIENTO ─────────── */
function Conocimiento() {
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const { data: docs = [] } = useQuery({ queryKey: ['documents'], queryFn: async () => (await api.get('/api/documents')).data.documents });
  const del = useMutation({ mutationFn: (id) => api.delete(`/api/documents/${id}`), onSuccess: () => qc.invalidateQueries({ queryKey: ['documents'] }) });

  const upload = async (e) => {
    const file = e.target.files?.[0]; e.target.value = ''; if (!file) return;
    setErr(''); setBusy(true);
    try {
      const fd = new FormData(); fd.append('file', file);
      await api.post('/api/documents', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      qc.invalidateQueries({ queryKey: ['documents'] });
    } catch (e2) {
      setErr(e2.response?.data?.message || 'No se pudo procesar el documento');
    } finally { setBusy(false); }
  };

  const anyPending = docs.some((d) => !d.embedded);

  return (
    <Section title="Documentos del asistente">
      <p className="muted" style={{ marginTop: -8, fontSize: 'var(--fs-sm)' }}>
        Sube PDF, DOCX o TXT (brochures, fichas, FAQ). El asistente los usará para responder con información precisa.
      </p>
      {err && <div style={{ color: 'var(--danger)', fontSize: 'var(--fs-sm)', marginBottom: 'var(--sp-2)' }}>{err}</div>}
      <label className="btn btn-primary" style={{ cursor: busy ? 'wait' : 'pointer' }}>
        {busy ? 'Procesando…' : '+ Subir documento'}
        <input type="file" accept=".pdf,.docx,.txt,.md,.csv" hidden onChange={upload} disabled={busy} />
      </label>

      <div style={{ marginTop: 'var(--sp-4)' }}>
        {!docs.length ? <div className="muted">Sin documentos todavía.</div> : (
          <table className="table">
            <thead><tr><th>Documento</th><th>Fragmentos</th><th>Búsqueda</th><th></th></tr></thead>
            <tbody>
              {docs.map((d) => (
                <tr key={d._id}>
                  <td>{d.name}<br /><span className="muted" style={{ fontSize: 'var(--fs-xs)' }}>{d.type?.toUpperCase()} · {d.chars} caracteres</span></td>
                  <td>{d.chunkCount}</td>
                  <td><span className="badge">{d.embedded ? 'Semántica' : 'Por palabras'}</span></td>
                  <td><button className="btn btn-sm btn-danger" onClick={() => del.mutate(d._id)}>Eliminar</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {anyPending && (
        <div style={{ background: 'var(--surface-2)', borderRadius: 'var(--radius-sm)', padding: '10px 12px', fontSize: 'var(--fs-sm)', marginTop: 'var(--sp-3)' }}>
          ⚠️ Algunos documentos usan búsqueda por palabras. Cuando configures la OpenAI key, la búsqueda semántica se activará
          {' '}<button className="btn btn-sm" onClick={async () => { await api.post('/api/documents/reindex'); qc.invalidateQueries({ queryKey: ['documents'] }); }}>Reindexar ahora</button>
        </div>
      )}
    </Section>
  );
}

/* ─────────── CÓDIGO EMBED ─────────── */
function Embed() {
  const qc = useQueryClient();
  const { data } = useChatbot();
  const bot = data?.chatbot;
  const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5002';
  const [voice, setVoice] = useState(null);
  useEffect(() => { if (bot) setVoice(bot.voiceSettings?.voice || 'alloy'); }, [bot]);
  const saveVoice = useMutation({
    mutationFn: (v) => api.patch('/api/chatbot', { voiceSettings: { voice: v, enabled: true } }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['chatbot'] }),
  });
  if (!bot) return <Loading />;

  const key = bot.embedKey;
  const color = bot.appearance?.color || '#2f4a6b';
  const avatar = bot.appearance?.avatar || '🤖';
  const name = bot.name || 'Asistente';
  const bubbleHtml = generateBubbleWidgetHtml({ embedKey: key, apiUrl, color, avatar, name });
  const fullChatHtml = generateFullChatHtml({ embedKey: key, apiUrl, color, name });
  const voiceHtml = generateVoiceWidgetHtml({ embedKey: key, apiUrl, color, name });
  const voiceOn = bot.features?.voice;
  const demoUrl = `${apiUrl}/demo/${key}`;

  return (
    <>
      <div className="card" style={{ marginBottom: 'var(--sp-5)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 'var(--sp-4)', flexWrap: 'wrap' }}>
        <div>
          <h2 className="h2" style={{ margin: 0 }}>🔗 Link de demo</h2>
          <p className="muted" style={{ margin: '4px 0', fontSize: 'var(--fs-sm)' }}>Compártelo con tu cliente: prueba texto{voiceOn ? ' y voz' : ''} en un solo enlace.</p>
          <code style={{ fontSize: 'var(--fs-xs)', wordBreak: 'break-all' }}>{demoUrl}</code>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="btn btn-primary btn-sm" onClick={() => { navigator.clipboard.writeText(demoUrl); }}>Copiar link</button>
          <a className="btn btn-sm" href={demoUrl} target="_blank" rel="noreferrer">Abrir ↗</a>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 'var(--sp-5)' }}>
        <h2 className="h2">Widgets · HTML listo para usar</h2>
        <p className="muted" style={{ marginTop: -8 }}>Elige cómo mostrar tu asistente. Copia el código y pégalo en tu sitio — no necesitas saber programar.</p>
        <div className="muted" style={{ fontSize: 'var(--fs-sm)' }}>embedKey: <code>{key}</code></div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 'var(--sp-5)' }}>
        <WidgetCard icon={avatar} title="Widget de burbuja" subtitle="El botón flotante de siempre"
          desc="Aparece como un botón en la esquina de tu sitio. Al hacer clic, se abre el chat encima de tu contenido sin interrumpir la navegación."
          html={bubbleHtml} hint="Pégalo antes de </body>. El botón aparece solo con tu color." />

        <WidgetCard icon={avatar} title="Chat de pantalla completa" subtitle="Tu propio ChatGPT"
          desc="Una interfaz de chat completa, entrenada con la información de tu negocio. Úsala como página independiente o compártela con un enlace."
          html={fullChatHtml} hint="Guárdalo como una página .html o pégalo en un <iframe>." fileMode />

        <WidgetCard icon="🎙️" title="Widget de voz" subtitle="Conversación en tiempo real"
          desc="Un botón de micrófono flotante: tus clientes hablan y el bot responde con voz al instante."
          html={voiceHtml} hint="Pégalo antes de </body>. Requiere HTTPS para el micrófono."
          warning={!voiceOn ? 'Activa la función "Voz" en la pestaña Funciones y configura la OpenAI key para habilitarlo.' : null}
          extra={
            <div className="field">
              <label className="label">Voz del asistente</label>
              <select className="select" value={voice || 'alloy'} onChange={(e) => { setVoice(e.target.value); saveVoice.mutate(e.target.value); }}>
                <option value="alloy">Alloy — neutral, versátil</option>
                <option value="ash">Ash — cálida, cercana</option>
                <option value="ballad">Ballad — suave, expresiva</option>
                <option value="coral">Coral — amable, animada</option>
                <option value="echo">Echo — clara, profesional</option>
                <option value="sage">Sage — serena, madura</option>
                <option value="shimmer">Shimmer — brillante, enérgica</option>
                <option value="verse">Verse — natural, conversacional</option>
              </select>
              <div className="muted" style={{ fontSize: 'var(--fs-xs)', marginTop: 4 }}>Se guarda al instante y aplica en la próxima llamada.</div>
            </div>
          } />
      </div>
    </>
  );
}

function WidgetCard({ icon, title, subtitle, desc, html, hint, warning, extra, fileMode }) {
  const [copied, setCopied] = useState(false);
  const copy = () => { navigator.clipboard.writeText(html); setCopied(true); setTimeout(() => setCopied(false), 1500); };
  return (
    <div className="card">
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 'var(--sp-3)' }}>
        <div style={{ width: 40, height: 40, borderRadius: 10, background: 'var(--accent)', color: '#fff', display: 'grid', placeItems: 'center', fontSize: 20 }}>{icon}</div>
        <div>
          <div style={{ fontWeight: 'var(--fw-bold)' }}>{title}</div>
          <div className="muted" style={{ fontSize: 'var(--fs-sm)' }}>{subtitle}</div>
        </div>
      </div>
      <p className="muted" style={{ fontSize: 'var(--fs-sm)', lineHeight: 1.5 }}>{desc}</p>
      {warning && <div style={{ background: 'var(--surface-2)', border: '1px solid var(--border-strong)', borderRadius: 'var(--radius-sm)', padding: '10px 12px', fontSize: 'var(--fs-sm)', marginBottom: 'var(--sp-3)' }}>⚠️ {warning}</div>}
      {extra}
      <pre style={{ background: '#1c2530', color: '#cbd2d9', padding: 'var(--sp-3)', borderRadius: 'var(--radius-sm)', maxHeight: 180, overflow: 'auto', fontSize: 11, whiteSpace: 'pre-wrap', wordBreak: 'break-all' }}>{html}</pre>
      <button className="btn btn-primary btn-sm" onClick={copy}>{copied ? 'Copiado ✓' : (fileMode ? 'Copiar HTML completo' : 'Copiar código')}</button>
      <div style={{ marginTop: 'var(--sp-3)', fontSize: 'var(--fs-sm)', color: 'var(--text-soft)' }}><strong>Cómo instalarlo:</strong> {hint}</div>
    </div>
  );
}

/* ─────────── helpers ─────────── */
function Section({ title, children }) { return <div className="card" style={{ marginBottom: 'var(--sp-5)' }}><h2 className="h2">{title}</h2>{children}</div>; }
function Field({ label, children }) { return <div className="field"><label className="label">{label}</label>{children}</div>; }
function Grid({ children }) { return <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 'var(--sp-4)' }}>{children}</div>; }
function Row({ children }) { return <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 0', borderBottom: '1px solid var(--border)' }}>{children}</div>; }
function SaveBar({ onClick, busy, label }) { return <button className="btn btn-primary" onClick={onClick} disabled={busy}>{busy ? 'Guardando…' : label}</button>; }
function Loading() { return <div className="muted">Cargando…</div>; }
