import axios from 'axios';

// ======================================================
// AXIOS INSTANCE
// ======================================================

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:3001',
  timeout: 15000,
});

// ======================================================
// REQUEST INTERCEPTOR
// ======================================================

api.interceptors.request.use(cfg => {
  const token = localStorage.getItem('token');
  if (token) cfg.headers.Authorization = `Bearer ${token}`;
  return cfg;
});

// ======================================================
// RESPONSE INTERCEPTOR
// ======================================================

api.interceptors.response.use(
  response => response,

  async error => {
    const originalRequest = error.config;

    // ======================================================
    // NETWORK / RENDER SLEEP
    // ======================================================

    const networkError =
      error.code === 'ERR_NETWORK' ||
      error.code === 'ECONNABORTED';

    if (networkError && !originalRequest._retry) {
      originalRequest._retry = true;

      console.warn('Backend acordando... retry automático');

      await new Promise(r => setTimeout(r, 3000));

      try {
        await fetch(`${import.meta.env.VITE_API_URL}/health`, { cache: 'no-store' });
      } catch {}

      return api(originalRequest);
    }

    // ======================================================
    // UNAUTHORIZED
    // ======================================================

    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');

      if (window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    }

    return Promise.reject(error);
  }
);

export default api;