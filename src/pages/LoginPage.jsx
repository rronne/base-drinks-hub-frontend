import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/auth';
import api from '../lib/api';

// ======================================================
// LOGIN PAGE
// ======================================================

export default function LoginPage() {

  // ======================================================
  // STATE
  // ======================================================

  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const { login, wakeBackend, backendWaking, backendReady, syncMessage, token } = useAuthStore();
  const navigate = useNavigate();

  // ======================================================
  // WAKE BACKEND
  // ======================================================

  useEffect(() => {
    if (!backendReady) wakeBackend();
  }, []);

  // ======================================================
  // AUTO LOGIN
  // ======================================================

  useEffect(() => {
    if (token && backendReady) navigate('/');
  }, [token, backendReady]);

  // ======================================================
  // SUBMIT
  // ======================================================

  async function handleSubmit(e) {
    e.preventDefault();

    if (!backendReady) {
      setError('Servidor ainda está iniciando...');
      return;
    }

    setError('');
    setLoading(true);

    try {
      const { data } = await api.post('/auth/login', { name, password });
      login(data.token, data.user);
      navigate('/');
    } catch (err) {
      if (err?.code === 'ERR_NETWORK') {
        setError('Servidor iniciando, tente novamente em alguns segundos.');
      } else {
        setError('Usuário ou senha inválidos');
      }
    } finally {
      setLoading(false);
    }
  }

  // ======================================================
  // RENDER
  // ======================================================

  return (
    <div className="min-h-screen w-full bg-dark relative flex flex-col items-center justify-center px-6 pt-[env(safe-area-inset-top,24px)] pb-[env(safe-area-inset-bottom,24px)]">

      {/* BACKGROUND */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-125 h-125 bg-gold/10 rounded-full blur-3xl opacity-40" />
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-75 h-75 bg-gold/5 rounded-full blur-3xl opacity-30" />
      </div>

      {/* SYNC MODAL */}
      {backendWaking && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-md flex items-center justify-center p-6">
          <div className="w-full max-w-sm bg-dark-200/95 border border-gold/10 rounded-3xl p-8 shadow-2xl text-center">
            <div className="mx-auto mb-6 w-14 h-14 rounded-full border-4 border-gold/20 border-t-gold animate-spin" />
            <h2 className="text-white text-xl font-semibold mb-3">Base Drinks Hub</h2>
            <p className="text-gold text-sm animate-pulse">{syncMessage}</p>
            <div className="mt-6 w-full bg-white/5 rounded-full h-1.5 overflow-hidden">
              <div className="h-full w-1/2 bg-gold animate-pulse" />
            </div>
          </div>
        </div>
      )}

      {/* LOGIN */}
      <div className="w-full max-w-sm relative z-10 mx-auto">

        {/* LOGO */}
        <div className="relative mb-4 p-4 flex justify-center">
          <div className="absolute inset-0 bg-gold/5 blur-3xl opacity-40" />
          <img
            src="/logo.png"
            alt="Base Drinks Hub"
            className="relative h-28 w-auto object-contain drop-shadow-[0_0_18px_rgba(255,200,60,0.25)]"
          />
        </div>

        {/* CARD */}
        <div className="card space-y-5 border border-gold/10 shadow-2xl">
          <div>
            <h2 className="text-white font-semibold text-xl">Entrar</h2>
            <p className="text-white/35 text-sm mt-1">Acesse o painel Base Drinks</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">

            {/* USER */}
            <div className="space-y-1.5">
              <label className="text-xs text-white/45 uppercase tracking-wider">Usuário</label>
              <input
                type="text"
                value={name}
                onChange={e => setName(e.target.value)}
                placeholder="Digite seu usuário"
                autoComplete="username"
                required
                disabled={!backendReady}
                className="w-full bg-dark-300 border border-gold/15 rounded-xl px-4 py-3 text-sm text-white placeholder-white/20 focus:outline-none focus:border-gold/60 focus:bg-dark-200 transition-all disabled:opacity-50"
              />
            </div>

            {/* PASSWORD */}
            <div className="space-y-1.5">
              <label className="text-xs text-white/45 uppercase tracking-wider">Senha</label>
              <input
                type="password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="••••••••"
                autoComplete="current-password"
                required
                disabled={!backendReady}
                className="w-full bg-dark-300 border border-gold/15 rounded-xl px-4 py-3 text-sm text-white placeholder-white/20 focus:outline-none focus:border-gold/60 focus:bg-dark-200 transition-all disabled:opacity-50"
              />
            </div>

            {/* ERROR */}
            {error && (
              <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-3">
                <p className="text-red-400 text-sm">{error}</p>
              </div>
            )}

            {/* BUTTON */}
            <button
              type="submit"
              disabled={loading || !backendReady}
              className="btn-gold w-full py-3 rounded-xl font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Entrando...' : !backendReady ? 'Inicializando servidor...' : 'Entrar'}
            </button>

          </form>
        </div>
      </div>
    </div>
  );
}