import { useQuery } from '@tanstack/react-query';
import api from '../lib/api';
import { MapPin, Wifi, Clock } from 'lucide-react';

// ======================================================
// LOCATOR PAGE
// ======================================================

export default function LocatorPage() {

  // ======================================================
  // QUERY
  // ======================================================

  const { data: totems = [], isLoading } = useQuery({
    queryKey: ['totems'],
    queryFn: () => api.get('/totems').then(r => r.data),
  });

  // ======================================================
  // RENDER
  // ======================================================

  return (
    <div className="space-y-6">

      {/* HEADER */}
      <div>
        <h1 className="text-xl font-bold text-white">Localizador</h1>
        <p className="text-sm text-white/40 mt-1">Localização dos totems registrados</p>
      </div>

      {/* CONTENT */}
      {isLoading ? (
        <div className="text-white/30 text-sm">Carregando...</div>
      ) : totems.length === 0 ? (
        <div className="card text-center py-12 text-white/30">Nenhum totem localizado</div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {totems.map(totem => {
            const hasLocation = totem.location?.latitude && totem.location?.longitude;

            return (
              <div key={totem.deviceId} className="card space-y-4">

                {/* TOTEM HEADER */}
                <div className="flex items-start justify-between">
                  <div>
                    <h2 className="text-white font-semibold">{totem.name || totem.deviceId}</h2>
                    <p className="text-xs text-white/40 mt-1">{totem.deviceId}</p>
                  </div>
                  <div className={`text-xs px-2 py-1 rounded-full ${
                    hasLocation ? 'bg-emerald-500/10 text-emerald-400' : 'bg-red-500/10 text-red-400'
                  }`}>
                    {hasLocation ? 'Localizado' : 'Sem localização'}
                  </div>
                </div>

                {/* LOCATION DATA */}
                {hasLocation ? (
                  <div className="space-y-3">

                    <div className="flex items-center gap-2 text-sm text-white/70">
                      <MapPin size={15} className="text-gold" />
                      <span>
                        {totem.location.latitude}, {totem.location.longitude}
                        {totem.location.city && totem.location.region
                          ? ` — ${totem.location.city}, ${totem.location.region}`
                          : ' — Endereço desconhecido'}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 text-sm text-white/50">
                      <Wifi size={14} />
                      <span>
                        {totem.location.wifiSSID || 'WiFi desconhecido'} {'·'} IP: {totem.location?.publicIp || totem.location?.ip || 'IP desconhecido'}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 text-xs text-white/30">
                      <Clock size={13} />
                      <span>
                        Atualizado em {new Date(totem.location.updatedAt).toLocaleString('pt-BR')}
                      </span>
                    </div>

                    <a
                      href={`https://maps.google.com/?q=${totem.location.latitude},${totem.location.longitude}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-2 text-sm text-gold hover:text-gold-light transition-colors"
                    >
                      <MapPin size={14} />
                      Abrir no Google Maps
                    </a>

                  </div>
                ) : (
                  <div className="text-sm text-white/30">
                    Este totem ainda não enviou localização.
                  </div>
                )}

              </div>
            );
          })}
        </div>
      )}

    </div>
  );
}