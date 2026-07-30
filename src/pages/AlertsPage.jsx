import { useState, useEffect } from 'react';
import { useQuery, useQueryClient, useMutation } from '@tanstack/react-query';
import { socket } from '../lib/socket';
import api from '../lib/api';
import { Bell, BellOff, CheckCheck, RefreshCw } from 'lucide-react';

// ======================================================
// ALERT STYLES
// ======================================================

const ALERT_STYLES = {
  LOW_STOCK:     { label: 'Estoque Baixo', color: 'text-yellow-400 bg-yellow-400/10', border: 'border-yellow-400/20' },
  PUMP_FAILSAFE: { label: 'Failsafe',      color: 'text-red-500 bg-red-500/10',       border: 'border-red-500/20' },
  ERROR_STATE:   { label: 'Erro',          color: 'text-red-400 bg-red-400/10',       border: 'border-red-400/20' },
  OFFLINE:       { label: 'Offline',       color: 'text-white/40 bg-white/5',         border: 'border-white/10' },
};

// ======================================================
// ALERT BADGE
// ======================================================

function AlertBadge({ type }) {
  const s = ALERT_STYLES[type] || { label: type, color: 'text-white/40 bg-white/5' };
  return <span className={`badge ${s.color}`}>{s.label}</span>;
}

// ======================================================
// ALERT ROW
// ======================================================

function AlertRow({ alert, onResolve, resolving }) {
  return (
    <tr className={`border-b border-gold/5 hover:bg-dark-300 transition-colors ${alert.resolved ? 'opacity-40' : ''}`}>
      <td className="px-4 py-3 text-white/40 whitespace-nowrap text-sm">
        {new Date(alert.timestamp).toLocaleString('pt-BR', {
          day: '2-digit', month: '2-digit',
          hour: '2-digit', minute: '2-digit', second: '2-digit',
        })}
      </td>
      <td className="px-4 py-3 text-white/70 text-sm">{alert.deviceId}</td>
      <td className="px-4 py-3 text-white/70 text-sm">
        {alert.tankId !== undefined ? `Extratora ${alert.tankId + 1}` : '—'}
      </td>
      <td className="px-4 py-3"><AlertBadge type={alert.type} /></td>
      <td className="px-4 py-3 text-center">
        {alert.resolved ? (
          <span className="text-xs text-white/30 flex items-center justify-center gap-1">
            <CheckCheck size={13} /> Resolvido
          </span>
        ) : (
          <button
            onClick={() => onResolve(alert._id)}
            disabled={resolving === alert._id}
            className="text-xs flex items-center gap-1.5 mx-auto text-emerald-400 hover:text-emerald-300 disabled:opacity-40 transition-colors"
          >
            <CheckCheck size={13} />
            {resolving === alert._id ? 'Salvando...' : 'Resolver'}
          </button>
        )}
      </td>
    </tr>
  );
}

// ======================================================
// ALERTS PAGE
// ======================================================

export default function AlertsPage() {
  const queryClient = useQueryClient();

  // ======================================================
  // STATE
  // ======================================================

  const [filter, setFilter] = useState('pending');
  const [deviceId, setDeviceId] = useState('');
  const [resolving, setResolving] = useState(null);

  const params = {};
  if (filter === 'pending') params.resolved = false;
  if (deviceId) params.deviceId = deviceId;

  // ======================================================
  // QUERIES
  // ======================================================

  const { data: alerts = [], isLoading, refetch } = useQuery({
    queryKey: ['alerts', params],
    queryFn: () => api.get('/alerts', { params }).then(r => r.data),
  });

  const { data: totems = [] } = useQuery({
    queryKey: ['totems'],
    queryFn: () => api.get('/totems').then(r => r.data),
    staleTime: 60000,
  });

  // ======================================================
  // REALTIME
  // ======================================================

  useEffect(() => {
    function onAlert(alert) {
      queryClient.setQueryData(['alerts', params], prev => {
        if (!prev) return prev;
        if (deviceId && alert.deviceId !== deviceId) return prev;
        return [alert, ...prev];
      });
    }

    socket.on('alert:new', onAlert);
    return () => socket.off('alert:new', onAlert);
  }, [deviceId, params, queryClient]);

  // ======================================================
  // MUTATIONS
  // ======================================================

  const { mutate: resolveAlert } = useMutation({
    mutationFn: (id) => api.patch(`/alerts/${id}/resolve`),
    onMutate: (id) => setResolving(id),
    onSuccess: (_, id) => {
      queryClient.setQueryData(['alerts', params], prev =>
        prev?.map(a => a._id === id ? { ...a, resolved: true } : a)
      );
      setResolving(null);
    },
    onError: () => setResolving(null),
  });

  const pending = alerts.filter(a => !a.resolved).length;

  // ======================================================
  // RENDER
  // ======================================================

  return (
    <div className="space-y-5">

      {/* HEADER */}
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <div>
            <h1 className="text-xl font-bold text-white">Alertas</h1>
            <p className="text-white/40 text-sm mt-0.5">Eventos que requerem atenção</p>
          </div>
          {pending > 0 && (
            <span className="badge bg-red-500/20 text-red-400 text-xs px-2 py-1">
              {pending} pendente{pending > 1 ? 's' : ''}
            </span>
          )}
        </div>
        <button onClick={() => refetch()} className="btn-ghost text-sm flex items-center gap-2">
          <RefreshCw size={14} />
          Atualizar
        </button>
      </div>

      {/* FILTERS */}
      <div className="flex flex-wrap gap-3">

        {/* STATUS TOGGLE */}
        <div className="flex bg-dark-200 border border-gold/20 rounded-lg p-1 gap-1">
          {[
            { value: 'pending', icon: Bell,    label: 'Pendentes' },
            { value: 'all',     icon: BellOff, label: 'Todos' },
          ].map(({ value, icon: Icon, label }) => (
            <button
              key={value}
              onClick={() => setFilter(value)}
              className={`flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-md transition-colors ${
                filter === value ? 'bg-gold text-black font-semibold' : 'text-white/50 hover:text-white'
              }`}
            >
              <Icon size={12} />
              {label}
            </button>
          ))}
        </div>

        {/* TOTEM FILTER */}
        <select
          value={deviceId}
          onChange={e => setDeviceId(e.target.value)}
          className="bg-dark-300 border border-gold/20 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-gold/60"
        >
          <option value="">Todos os totems</option>
          {totems.map(t => (
            <option key={t.deviceId} value={t.deviceId}>{t.deviceId}</option>
          ))}
        </select>

        {/* RESOLVE ALL */}
        {pending > 0 && (
          <button
            onClick={() => alerts.filter(a => !a.resolved).forEach(a => resolveAlert(a._id))}
            className="btn-ghost text-sm flex items-center gap-2 ml-auto"
          >
            <CheckCheck size={14} />
            Resolver todos
          </button>
        )}

      </div>

      {/* TABLE */}
      <div className="card p-0 overflow-hidden">

        {/* DESKTOP */}
        <div className="hidden sm:block overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gold/10 text-xs text-white/40 uppercase tracking-wider">
                <th className="text-left px-4 py-3">Hora</th>
                <th className="text-left px-4 py-3">Totem</th>
                <th className="text-left px-4 py-3">Extratora</th>
                <th className="text-left px-4 py-3">Tipo</th>
                <th className="text-center px-4 py-3">Ação</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr><td colSpan={5} className="text-center py-10 text-white/30">Carregando...</td></tr>
              ) : alerts.length === 0 ? (
                <tr>
                  <td colSpan={5} className="text-center py-10 text-white/30">
                    {filter === 'pending' ? 'Nenhum alerta pendente' : 'Nenhum alerta registrado'}
                  </td>
                </tr>
              ) : alerts.map((alert, idx) => (
                <AlertRow key={alert._id || idx} alert={alert} onResolve={resolveAlert} resolving={resolving} />
              ))}
            </tbody>
          </table>
        </div>

        {/* MOBILE */}
        <div className="sm:hidden divide-y divide-gold/5">
          {isLoading ? (
            <p className="text-center py-10 text-white/30 text-sm">Carregando...</p>
          ) : alerts.length === 0 ? (
            <p className="text-center py-10 text-white/30 text-sm">
              {filter === 'pending' ? 'Nenhum alerta pendente' : 'Nenhum alerta registrado'}
            </p>
          ) : alerts.map((alert, idx) => (
            <div key={alert._id || idx} className={`px-4 py-3 space-y-1.5 ${alert.resolved ? 'opacity-40' : ''}`}>
              <div className="flex items-center justify-between gap-2">
                <AlertBadge type={alert.type} />
                {alert.resolved ? (
                  <span className="text-xs text-white/30 flex items-center gap-1">
                    <CheckCheck size={12} /> Resolvido
                  </span>
                ) : (
                  <button
                    onClick={() => resolveAlert(alert._id)}
                    disabled={resolving === alert._id}
                    className="text-xs flex items-center gap-1 text-emerald-400 hover:text-emerald-300 disabled:opacity-40 transition-colors"
                  >
                    <CheckCheck size={12} />
                    {resolving === alert._id ? 'Salvando...' : 'Resolver'}
                  </button>
                )}
              </div>
              <p className="text-xs text-white/50">
                {alert.deviceId} · {alert.tankId !== undefined ? `Extratora ${alert.tankId + 1}` : '—'}
              </p>
              <p className="text-xs text-white/30">
                {new Date(alert.timestamp).toLocaleString('pt-BR', {
                  day: '2-digit', month: '2-digit',
                  hour: '2-digit', minute: '2-digit', second: '2-digit',
                })}
              </p>
            </div>
          ))}
        </div>

        {alerts.length > 0 && (
          <div className="px-4 py-3 border-t border-gold/10">
            <span className="text-xs text-white/30">{alerts.length} alerta{alerts.length > 1 ? 's' : ''}</span>
          </div>
        )}

      </div>
    </div>
  );
}