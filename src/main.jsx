import React, { useEffect, useState } from 'react';
import ReactDOM from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import App from './App';
import './index.css';
import { useAuthStore } from './store/auth';

const queryClient =
  new QueryClient({
    defaultOptions: {
      queries: {
        retry: 1,
        staleTime: 30000,
        refetchOnWindowFocus: false,
      },
    },
  });

function AppBoot() {

  const [ready, setReady] = useState(false);
  const {
    initializeSession,
    syncMessage,
    backendWaking,
  } = useAuthStore();

  useEffect(() => {
    async function boot() {
      try {
        await initializeSession();
      } catch (err) {
        console.error('Boot error:', err);
      } finally {
        setReady(true);
      }
    }

    if ('serviceWorker' in navigator) {
      if (document.readyState === 'complete') {
        navigator.serviceWorker.register('/sw.js')
          .catch(err => console.error('SW Register Error:', err));
      } else {
        window.addEventListener('load', () => {
          navigator.serviceWorker.register('/sw.js')
            .catch(err => console.error('SW Register Error:', err));
        });
      }
    }

    boot();
  }, []);


  if (!ready) {
    return (
      <div className="min-h-screen bg-dark flex items-center justify-center relative overflow-hidden">
        <div className="absolute inset-0 bg-gold/5 blur-3xl opacity-30" />
        <div className="relative z-10 w-full max-w-sm p-8 rounded-3xl border border-gold/10 bg-dark-200/90 backdrop-blur-xl shadow-2xl text-center">
          <div className="mx-auto mb-6 w-14 h-14 rounded-full border-4 border-gold/20 border-t-gold animate-spin" />
          <img src="/logo.png" alt="Base Drinks" className="h-20 object-contain mx-auto mb-6" />
          <h2 className="text-white text-xl font-semibold mb-3">Base Drinks Hub</h2>
          <p className="text-gold text-sm animate-pulse">
            {syncMessage || 'Inicializando sistema...'}
          </p>
          <div className="mt-6 w-full h-1.5 rounded-full bg-white/5 overflow-hidden">
            <div className="h-full w-1/2 bg-gold animate-pulse" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <QueryClientProvider client={queryClient}>
      <App />
    </QueryClientProvider>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <AppBoot />
  </React.StrictMode>
);