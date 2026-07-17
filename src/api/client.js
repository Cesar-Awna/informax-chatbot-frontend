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

// Si el token expira, limpia sesión
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('panel_token');
    }
    return Promise.reject(err);
  }
);

export default api;
