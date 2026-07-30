import { create } from 'zustand';
import api from '../lib/api';

// ======================================================
// AUTH STORE
// ======================================================

export const useAuthStore = create((set, get) => ({

  // ======================================================
  // STATE
  // ======================================================

  user: JSON.parse(localStorage.getItem('user') || 'null'),
  token: localStorage.getItem('token') || null,
  backendReady: false,
  backendWaking: false,
  syncMessage: '',

  // ======================================================
  // LOGIN
  // ======================================================

  login(token, user) {
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(user));
    set({ token, user });
  },

  // ======================================================
  // LOGOUT
  // ======================================================

  logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    set({ token: null, user: null, backendReady: false });
  },

  // ======================================================
  // WAKE BACKEND
  // ======================================================

  async wakeBackend() {
    if (get().backendWaking) return false;

    set({ backendWaking: true, syncMessage: 'Conectando servidor…' });

    const start = Date.now();

    while (Date.now() - start < 30000) {
      try {
        const res = await fetch(`${import.meta.env.VITE_API_URL}/health`, {
          method: 'GET',
          cache: 'no-store',
        });

        if (res.ok) {
          set({ syncMessage: 'Sincronizando sistema…' });

          const ready = await fetch(`${import.meta.env.VITE_API_URL}/ready`, {
            method: 'GET',
            cache: 'no-store',
          });

          const readyData = await ready.json();

          if (ready.ok && readyData.ok) {
            set({ backendReady: true, backendWaking: false, syncMessage: 'Inicializando dashboard…' });

            await new Promise(r => setTimeout(r, 1200));

            set({ syncMessage: '' });

            return true;
          }
        }
      } catch (err) {
        console.error('Erro ao acordar backend:', err);
      }

      await new Promise(r => setTimeout(r, 2000));
    }

    set({ backendWaking: false, backendReady: false, syncMessage: '', token: null, user: null });

    localStorage.removeItem('token');
    localStorage.removeItem('user');

    window.location.href = '/login';

    return false;
  },

  // ======================================================
  // REFRESH USER
  // ======================================================

  async refreshUser() {
    try {
      const user = await api.get('/auth/me').then(r => r.data);
      localStorage.setItem('user', JSON.stringify(user));
      set({ user });
      return true;
    } catch (err) {
      console.error('refreshUser error:', err);
      return false;
    }
  },

  // ======================================================
  // INITIALIZE SESSION
  // ======================================================

  async initializeSession() {
    const token = get().token;
    if (!token) return false;

    const backendOk = await get().wakeBackend();
    if (!backendOk) return false;

    return await get().refreshUser();
  },
}));

// ======================================================
// HELPERS
// ======================================================

export function usePerm(key) {
  const user = useAuthStore(s => s.user);
  if (user?.role === 'admin') return true;
  return !!user?.permissions?.[key];
}

export function useTotemAccess(deviceId) {
  const user = useAuthStore(s => s.user);
  if (user?.role === 'admin') return true;
  return user?.permissions?.totems?.includes(deviceId) ?? false;
}