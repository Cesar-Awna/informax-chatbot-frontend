import { useState, useEffect } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useChatbot } from '../api/hooks.js';

function Section({ title, children }) {
  return <div className="card" style={{ marginBottom: 'var(--sp-5)' }}><h2 className="h2">{title}</h2>{children}</div>;
}
function Field({ label, children }) {
  return <div className="field"><label className="label">{label}</label>{children}</div>;
}
function Msg({ m }) {
  if (!m) return null;
  return <div style={{ fontSize: 'var(--fs-sm)', color: m.ok ? 'var(--success)' : 'var(--danger)', marginBottom: 'var(--sp-2)' }}>{m.text}</div>;
}

export default function Perfil() {
  const qc = useQueryClient();
  const { user } = useAuth();
  const { data: botData } = useChatbot();
  const bot = botData?.chatbot;

  const [profile, setProfile] = useState({ name: '', email: '' });
  const [pmsg, setPmsg] = useState(null);
  const [pass, setPass] = useState({ currentPassword: '', newPassword: '' });
  const [pwmsg, setPwmsg] = useState(null);
  useEffect(() => { if (user) setProfile({ name: user.name || '', email: user.email || '' }); }, [user]);

  const saveProfile = useMutation({
    mutationFn: () => api.patch('/api/auth/profile', profile),
    onSuccess: () => setPmsg({ ok: true, text: 'Perfil actualizado' }),
    onError: (e) => setPmsg({ ok: false, text: e.response?.data?.message || 'Error' }),
  });
  const changePass = useMutation({
    mutationFn: () => api.post('/api/auth/change-password', pass),
    onSuccess: () => { setPwmsg({ ok: true, text: 'Contraseña actualizada' }); setPass({ currentPassword: '', newPassword: '' }); },
    onError: (e) => setPwmsg({ ok: false, text: e.response?.data?.message || 'Error' }),
  });
  const toggleActive = useMutation({
    mutationFn: (active) => api.patch('/api/chatbot', { active }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['chatbot'] }),
  });

  return (
    <div>
      <h1 className="h1">Mi cuenta</h1>

      <Section title="Datos de la cuenta">
        <Msg m={pmsg} />
        <Field label="Nombre"><input className="input" value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} /></Field>
        <Field label="Correo"><input className="input" type="email" value={profile.email} onChange={(e) => setProfile({ ...profile, email: e.target.value })} /></Field>
        <button className="btn btn-primary" onClick={() => { setPmsg(null); saveProfile.mutate(); }} disabled={saveProfile.isPending}>{saveProfile.isPending ? 'Guardando…' : 'Guardar cambios'}</button>
      </Section>

      <Section title="Cambiar contraseña">
        <Msg m={pwmsg} />
        <Field label="Contraseña actual"><input className="input" type="password" value={pass.currentPassword} onChange={(e) => setPass({ ...pass, currentPassword: e.target.value })} /></Field>
        <Field label="Nueva contraseña (mín. 6 caracteres)"><input className="input" type="password" value={pass.newPassword} onChange={(e) => setPass({ ...pass, newPassword: e.target.value })} /></Field>
        <button className="btn btn-primary" onClick={() => { setPwmsg(null); changePass.mutate(); }} disabled={changePass.isPending}>{changePass.isPending ? 'Actualizando…' : 'Actualizar contraseña'}</button>
      </Section>

      <Section title="Estado del asistente">
        <p className="muted" style={{ marginTop: -8, fontSize: 'var(--fs-sm)' }}>
          Si lo pausas, el widget deja de responder y muestra que está temporalmente fuera de servicio.
        </p>
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--sp-3)' }}>
          <span className="badge" style={{ background: bot?.active ? 'var(--accent-soft)' : 'var(--surface-2)', color: bot?.active ? 'var(--success)' : 'var(--text-soft)' }}>
            {bot?.active ? '● Activo' : '○ En pausa'}
          </span>
          <button className={bot?.active ? 'btn btn-danger' : 'btn btn-primary'} disabled={toggleActive.isPending}
            onClick={() => toggleActive.mutate(!bot?.active)}>
            {bot?.active ? 'Pausar asistente' : 'Reactivar asistente'}
          </button>
        </div>
      </Section>
    </div>
  );
}
