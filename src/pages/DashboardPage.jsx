import { useEffect, useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { socket } from '../lib/socket';
import api from '../lib/api';
import { Wifi, WifiOff, Droplets, AlertTriangle, ChevronRight } from 'lucide-react';

// ======================================================
// PUMP STATES
// ======================================================

const PUMP_STATE_LABEL = {
  0: { label: 'Idle', color: 'text-white/40' },
  1: { label: 'Aguardando', color: 'text-yellow-400' },
  2: { label: 'Dispensando', color: 'text-gold' },
  3: { label: 'Liberando', color: 'text-blue-400' },
  4: { label: 'Vazio', color: 'text-red-400' },
  5: { label: 'Desativado', color: 'text-white/30' },
  6: { label: 'Erro', color: 'text-red-500' },
};

// ======================================================
// STOCK BAR
// ======================================================

function StockBar({ remaining, capacity = 10000 }) {
  const pct = Math.max(0, Math.min(100, (remaining / capacity) * 100));
  const color = pct > 30 ? 'bg-gold' : pct > 10 ? 'bg-yellow-500' : 'bg-red-500';

  return (
    <div className="w-full bg-dark-400 rounded-full h-1.5">
      <div className={`${color} h-1.5 rounded-full transition-all duration-500`} style={{ width: `${pct}%` }} />
    </div>
  );
}

// ======================================================
// TOTEM CARD
// ======================================================

function TotemCard({ totem }) {
  const navigate = useNavigate();
  const isOnline = totem.online;
  const lowStock = totem.pumps?.some(p => p.remainingMl <= 1000);

  return (
    <div
      onClick={() => navigate(`/totems/${totem.deviceId}`)}
      className="card cursor-pointer hover:border-gold/60 transition-all hover:bg-dark-300 group"
    >
      <div className="flex items-start justify-between mb-4">
        <div>
          <p className="text-white font-semibold">{totem.deviceId}</p>
          <p className="text-white/40 text-xs mt-0.5">FW {totem.fw || '—'}</p>
        </div>

        <div className="flex items-center gap-2">
          {lowStock && <AlertTriangle size={14} className="text-yellow-400" />}
          <span className={`flex items-center gap-1.5 text-xs font-medium ${isOnline ? 'text-emerald-400' : 'text-white/30'}`}>
            {isOnline ? <Wifi size={13} /> : <WifiOff size={13} />}
            {isOnline ? 'Online' : 'Offline'}
          </span>
        </div>
      </div>

      {isOnline && (
        <div className="flex gap-4 mb-4 text-xs text-white/40">
          <span>RSSI {totem.rssi} dBm</span>
          <span>Heap {(totem.heap / 1024).toFixed(0)}KB</span>
        </div>
      )}

      <div className="space-y-3">
        {(totem.pumps || []).map(pump => {
          const st = PUMP_STATE_LABEL[pump.state] || PUMP_STATE_LABEL[0];
          const pct = Math.round((pump.remainingMl / (pump.tankCapacityMl || 10000)) * 100);

          return (
            <div key={pump.id}>
              <div className="flex justify-between items-center mb-1">
                <div className="flex items-center gap-2">
                  <Droplets size={13} className="text-gold/60" />
                  <span className="text-xs text-white/70">Extratora {pump.id + 1}</span>
                  <span className={`text-xs ${st.color}`}>{st.label}</span>
                </div>
                <span className="text-xs text-white/40">
                  {pump.remainingMl}ml <span className="text-white/20">({pct}%)</span>
                </span>
              </div>
              <StockBar remaining={pump.remainingMl} capacity={pump.tankCapacityMl} />
            </div>
          );
        })}
      </div>

      <div className="flex items-center justify-between mt-4 pt-3 border-t border-gold/10">
        <span className="text-xs text-white/30">
          {totem.lastSeen
            ? `Visto ${new Date(totem.lastSeen).toLocaleTimeString('pt-BR')}`
            : 'Nunca visto'}
        </span>
        <ChevronRight size={14} className="text-gold/40 group-hover:text-gold transition-colors" />
      </div>
    </div>
  );
}

// ======================================================
// STAT CARD
// ======================================================

function StatCard({ label, value, sub, accent }) {
  return (
    <div className="card">
      <p className="text-xs text-white/40 uppercase tracking-wider mb-1">{label}</p>
      <p className={`text-xl sm:text-2xl font-bold ${accent || 'text-white'}`}>{value}</p>
      {sub && <p className="text-xs text-white/30 mt-0.5">{sub}</p>}
    </div>
  );
}

// ======================================================
// PAGE
// ======================================================

export default function DashboardPage() {
  const queryClient = useQueryClient();
  const [lastUpdate, setLastUpdate] = useState(null);

  // ======================================================
  // FETCH
  // ======================================================

  const { data: totems = [], isLoading, refetch } = useQuery({
    queryKey: ['totems'],
    queryFn: () => api.get('/totems').then(r => r.data),
    staleTime: 60000,
    retry: 3,
    retryDelay: 2000,
    refetchOnWindowFocus: false,
    refetchOnReconnect: true,
  });

  // ======================================================
  // SOCKET HEARTBEAT
  // ======================================================

  useEffect(() => {
    function onHeartbeat(data) {
      setLastUpdate(new Date());

      queryClient.setQueryData(['totems'], prev => {
        if (!prev) return prev;

        return prev.map(t => {
          if (t.deviceId !== data.deviceId) return t;

          return {
            ...t,
            online: data.online !== undefined ? data.online : true,
            lastSeen: new Date().toISOString(),
            rssi: data.rssi ?? t.rssi,
            heap: data.heap ?? t.heap,
            pumps: data.pumps
              ? t.pumps.map(p => {
                const updated = data.pumps?.find(x => x.id === p.id);
                return updated ? { ...p, ...updated } : p;
              })
              : t.pumps,
          };
        });
      });
    }

    function onPumpState(data) {
      queryClient.setQueryData(['totems'], prev => {
        if (!prev) return prev;
        return prev.map(t => {
          if (t.deviceId !== data.deviceId) return t;
          return {
            ...t,
            pumps: t.pumps.map(p =>
              p.id === data.tankId ? { ...p, state: data.state } : p
            ),
          };
        });
      });
    }

    socket.on('totem:update', onHeartbeat);
    socket.on('dashboard:update', onHeartbeat);
    socket.on('pump:state', onPumpState);

    return () => {
      socket.off('totem:update', onHeartbeat);
      socket.off('dashboard:update', onHeartbeat);
      socket.off('pump:state', onPumpState);
    };
  }, [queryClient]);

  // ======================================================
  // SOCKET RECOVERY
  // ======================================================

  useEffect(() => {
    async function handleReconnect() {
      try { await refetch(); } catch { }
    }

    socket.io.on('reconnect', handleReconnect);
    return () => socket.io.off('reconnect', handleReconnect);
  }, [refetch]);

  // ======================================================
  // STATS
  // ======================================================

  const stats = useMemo(() => {
    const online = totems.filter(t => t.online).length;
    const totalDoses = totems.reduce(
      (acc, t) => acc + (t.pumps?.reduce((a, p) => a + (p.totalDoses || 0), 0) || 0), 0
    );
    const lowStock = totems.filter(t => t.pumps?.some(p => p.remainingMl <= 1000)).length;

    return { online, offline: totems.length - online, totalDoses, lowStock };
  }, [totems]);

  // ======================================================
  // RENDER
  // ======================================================

  return (
    <div className="space-y-6">

      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-white">Dashboard</h1>
          <p className="text-white/40 text-sm mt-0.5">Visão geral dos totems</p>
        </div>
        {lastUpdate && (
          <span className="text-xs text-white/30">
            Atualizado {lastUpdate.toLocaleTimeString('pt-BR')}
          </span>
        )}
      </div>

      <div className="grid grid-cols-2 min-[400px]:grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard label="Totems" value={totems.length} sub="registrados" />
        <StatCard label="Online" value={stats.online} accent="text-emerald-400" />
        <StatCard label="Offline" value={stats.offline} accent={stats.offline > 0 ? 'text-red-400' : 'text-white'} />
        <StatCard label="Estoque baixo" value={stats.lowStock} accent={stats.lowStock > 0 ? 'text-yellow-400' : 'text-white'} sub="tanques com ≤1L" />
      </div>

      <div>
        <h2 className="text-sm font-semibold text-white/50 uppercase tracking-wider mb-3">Totems</h2>
        {isLoading ? (
          <div className="text-white/30 text-sm">Carregando...</div>
        ) : totems.length === 0 ? (
          <div className="card text-center py-12 text-white/30">Nenhum totem registrado</div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {totems.map(t => <TotemCard key={t.deviceId} totem={t} />)}
          </div>
        )}
      </div>
    </div>
  );
}