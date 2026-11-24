import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5002',
});

// Adjunta el token en cada request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('panel_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Si el token expira, limpia sesión y manda al login con aviso.
// Se excluye el propio login para no confundir un error de credenciales
// con una sesión expirada.
api.interceptors.response.use(
  (res) => res,
  (err) => {
    const url = err.config?.url || '';
    const isAuthCall = url.includes('/api/auth/login');
    if (err.response?.status === 401 && !isAuthCall) {
      localStorage.removeItem('panel_token');
      // Solo marcar/redirigir si había una sesión iniciada (token presente).
      try { sessionStorage.setItem('panel_session_expired', '1'); } catch (_) {}
      if (!window.location.pathname.startsWith('/login')) {
        window.location.assign('/login');
      }
    }
    return Promise.reject(err);
  }
);

export default api;
