import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [expired, setExpired] = useState(false);
  const [busy, setBusy] = useState(false);

  // Aviso cuando la sesión expiró (lo marca el interceptor de la API).
  useEffect(() => {
    try {
      if (sessionStorage.getItem('panel_session_expired')) {
        setExpired(true);
        sessionStorage.removeItem('panel_session_expired');
      }
    } catch (_) {}
  }, []);

  const submit = async (e) => {
    e.preventDefault();
    setError(''); setBusy(true);
    try {
      await login(email, password);
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.message || 'No se pudo iniciar sesión');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: 'var(--sp-4)', position: 'relative', overflow: 'hidden' }}>
      <div className="halo" />
      <form className="card" onSubmit={submit} style={{ width: 380, maxWidth: '100%', position: 'relative', zIndex: 1, borderRadius: 'var(--radius-lg)' }}>
        <div className="eyebrow" style={{ textAlign: 'center' }}><span className="dot" />Asistente IA · Panel</div>
        <h1 className="h1" style={{ textAlign: 'center' }}>Bienvenido</h1>
        <p className="muted" style={{ textAlign: 'center', marginTop: 0, marginBottom: 'var(--sp-5)' }}>
          Ingresa para administrar tu asistente
        </p>

        {expired && (
          <div style={{ background: 'var(--accent-soft, rgba(37,99,235,0.1))', color: 'var(--accent, #2563eb)', fontSize: 'var(--fs-sm)', padding: 'var(--sp-3)', borderRadius: 'var(--radius, 8px)', marginBottom: 'var(--sp-4)', textAlign: 'center' }}>
            Tu sesión expiró. Por favor inicia sesión nuevamente.
          </div>
        )}

        <div className="field">
          <label className="label">Correo</label>
          <input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoFocus />
        </div>
        <div className="field">
          <label className="label">Contraseña</label>
          <input className="input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        </div>

        {error && <div style={{ color: 'var(--danger)', fontSize: 'var(--fs-sm)', marginBottom: 'var(--sp-3)' }}>{error}</div>}

        <button className="btn btn-primary" style={{ width: '100%', justifyContent: 'center' }} disabled={busy}>
          {busy ? 'Ingresando…' : 'Ingresar'}
        </button>
      </form>
    </div>
  );
}
