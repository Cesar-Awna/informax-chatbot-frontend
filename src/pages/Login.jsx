import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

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
