import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { WifiOff } from 'lucide-react';

export default function OfflineBanner() {
  const [offline, setOffline] = useState(!navigator.onLine);

  useEffect(() => {
    const on = () => setOffline(false);
    const off = () => setOffline(true);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
    };
  }, []);

  if (!offline) return null;

  return createPortal(
    <div className="fixed inset-0 z-9999 bg-dark flex items-center justify-center p-6">
      <div className="w-full max-w-sm bg-dark-200 border border-gold/10 rounded-2xl p-8 text-center space-y-6">

        <div className="flex justify-center">
          <div className="w-16 h-16 rounded-full bg-gold/10 border border-gold/20 flex items-center justify-center">
            <WifiOff size={28} className="text-gold" />
          </div>
        </div>

        <div className="space-y-2">
          <h2 className="text-white font-semibold text-lg">
            Conexão Central Interrompida
          </h2>
          <p className="text-white/40 text-sm leading-relaxed">
            Não conseguimos sincronizar com o servidor em nuvem.
            Se você está no local do evento para configurar o totem,
            siga os passos abaixo:
          </p>
        </div>

        <div className="bg-dark-300 border border-gold/10 rounded-xl p-4 text-left space-y-2">
          <p className="text-xs text-white/40 uppercase tracking-wider font-semibold">Como acessar</p>
          <p className="text-sm text-white/70">
            <span className="text-gold font-semibold">1.</span> Conecte o Wi-Fi do seu celular na rede:
          </p>
          <p className="text-sm font-mono text-gold bg-gold/5 border border-gold/20 rounded-lg px-3 py-2">
            BASEDRINKSHUB-SETUP
          </p>
          <p className="text-sm text-white/70 mt-2">
            <span className="text-gold font-semibold">2.</span> Clique no botão abaixo para acessar o painel físico:
          </p>
        </div>

        <a
          href="http://basedrinkshub.local"
          className="btn-gold w-full py-3 rounded-xl font-semibold flex items-center justify-center gap-2"
        >
          Acessar Painel Local
        </a>

        <p className="text-xs text-white/20">basedrinkshub.local</p>
      </div>
    </div>,
    document.body
  );
}