import { useState, useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { socket } from '../lib/socket';
import api from '../lib/api';
import { Filter, RefreshCw, CalendarOff } from 'lucide-react';

// ======================================================
// ACTION STYLES
// ======================================================

const ACTION_STYLES = {
  START_DISPENSE:  { label: 'Início dispensa',   color: 'text-gold bg-gold/10' },
  STOP_DISPENSE:   { label: 'Fim dispensa',       color: 'text-emerald-400 bg-emerald-400/10' },
  REFILL:          { label: 'Reabastecido',       color: 'text-blue-400 bg-blue-400/10' },
  LOW_STOCK:       { label: 'Estoque baixo',      color: 'text-yellow-400 bg-yellow-400/10' },
  PUMP_FAILSAFE:   { label: 'Failsafe',           color: 'text-red-500 bg-red-500/10' },
  TOUCH_STUCK:     { label: 'Touch preso',        color: 'text-orange-400 bg-orange-400/10' },
  ERROR_STATE:     { label: 'Erro',               color: 'text-red-400 bg-red-400/10' },
  EVENT_ENDED:     { label: 'Evento encerrado',   color: 'text-red-400 bg-red-400/10' },
};

const ACTIONS = Object.keys(ACTION_STYLES);

// ======================================================
// ACTION BADGE
// ======================================================

function ActionBadge({ action }) {
  const s = ACTION_STYLES[action] || { label: action, color: 'text-white/40 bg-white/5' };
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium ${s.color}`}>
      {action === 'EVENT_ENDED' && <CalendarOff size={11} />}
      {s.label}
    </span>
  );
}

// ======================================================
// LOGS PAGE
// ======================================================

export default function LogsPage() {
  const queryClient = useQueryClient();

  // ======================================================
  // STATE
  // ======================================================

  const [deviceId, setDeviceId] = useState('');
  const [tankId, setTankId] = useState('');
  const [action, setAction] = useState('');
  const [limit, setLimit] = useState(100);
  const [page, setPage] = useState(1);

  const params = {};
  if (deviceId) params.deviceId = deviceId;
  if (tankId !== '') params.tankId = tankId;
  if (action) params.action = action;
  params.limit = limit;
  params.page = page;

  // ======================================================
  // QUERIES
  // ======================================================

  const { data: logs = [], isLoading, refetch } = useQuery({
    queryKey: ['logs', params],
    queryFn: () => api.get('/logs', { params }).then(r => r.data),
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
    function onLog(log) {
      queryClient.setQueryData(['logs', params], prev => {
        if (!prev) return prev;
        if (deviceId && log.deviceId !== deviceId) return prev;
        if (tankId !== '' && log.tankId !== Number(tankId)) return prev;
        if (action && log.action !== action) return prev;
        return [log, ...prev].slice(0, limit);
      });
    }

    socket.on('log:new', onLog);
    return () => socket.off('log:new', onLog);
  }, [deviceId, tankId, action, limit, params, queryClient]);

  // ======================================================
  // HELPERS
  // ======================================================

  function resetFilters() {
    setDeviceId('');
    setTankId('');
    setAction('');
    setPage(1);
  }

  // ======================================================
  // RENDER
  // ======================================================

  return (
    <div className="space-y-5">

      {/* HEADER */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-white">Logs</h1>
          <p className="text-white/40 text-sm mt-0.5">Histórico operacional do sistema</p>
        </div>
        <button onClick={() => refetch()} className="btn-ghost text-sm flex items-center gap-2">
          <RefreshCw size={14} />
          Atualizar
        </button>
      </div>

      {/* FILTERS */}
      <div className="card space-y-3">
        <div className="flex items-center gap-2 text-xs text-white/40 uppercase tracking-wider">
          <Filter size={13} />
          Filtros
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-2 sm:gap-3">

          {/* TOTEM */}
          <select
            value={deviceId}
            onChange={e => { setDeviceId(e.target.value); setPage(1); }}
            className="bg-dark-300 border border-gold/20 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-gold/60"
          >
            <option value="">Todos os totems</option>
            {totems.map(t => (
              <option key={t.deviceId} value={t.deviceId}>{t.name || t.deviceId}</option>
            ))}
          </select>

          {/* EXTRATORA */}
          <select
            value={tankId}
            onChange={e => { setTankId(e.target.value); setPage(1); }}
            className="bg-dark-300 border border-gold/20 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-gold/60"
          >
            <option value="">Todas as Extratoras</option>
            {[0, 1, 2, 3].map(i => (
              <option key={i} value={i}>Extratora {i + 1}</option>
            ))}
          </select>

          {/* AÇÃO */}
          <select
            value={action}
            onChange={e => { setAction(e.target.value); setPage(1); }}
            className="bg-dark-300 border border-gold/20 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-gold/60"
          >
            <option value="">Todas as ações</option>
            {ACTIONS.map(a => (
              <option key={a} value={a}>{ACTION_STYLES[a].label}</option>
            ))}
          </select>

          {/* LIMIT */}
          <select
            value={limit}
            onChange={e => { setLimit(Number(e.target.value)); setPage(1); }}
            className="bg-dark-300 border border-gold/20 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-gold/60"
          >
            {[50, 100, 200].map(n => (
              <option key={n} value={n}>{n} registros</option>
            ))}
          </select>

        </div>

        {(deviceId || tankId !== '' || action) && (
          <button onClick={resetFilters} className="text-xs text-gold/60 hover:text-gold transition-colors">
            Limpar filtros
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
                <th className="text-left px-4 py-3">Ação</th>
                <th className="text-right px-4 py-3">Volume</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr><td colSpan={5} className="text-center py-10 text-white/30">Carregando...</td></tr>
              ) : logs.length === 0 ? (
                <tr><td colSpan={5} className="text-center py-10 text-white/30">Nenhum registro encontrado</td></tr>
              ) : logs.map((log, idx) => (
                <tr key={log._id || idx} className="border-b border-gold/5 hover:bg-dark-300 transition-colors">
                  <td className="px-4 py-3 text-white/40 whitespace-nowrap">
                    {new Date(log.timestamp).toLocaleString('pt-BR', {
                      day: '2-digit', month: '2-digit',
                      hour: '2-digit', minute: '2-digit', second: '2-digit',
                    })}
                  </td>
                  <td className="px-4 py-3 text-white/70">{log.deviceId}</td>
                  <td className="px-4 py-3 text-white/70">
                    {log.action === 'EVENT_ENDED' ? '—' : `Extratora ${log.tankId + 1}`}
                  </td>
                  <td className="px-4 py-3"><ActionBadge action={log.action} /></td>
                  <td className="px-4 py-3 text-right text-white/50">
                    {log.ml > 0 ? `${log.ml} ml` : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* MOBILE */}
        <div className="sm:hidden divide-y divide-gold/5">
          {isLoading ? (
            <p className="text-center py-10 text-white/30 text-sm">Carregando...</p>
          ) : logs.length === 0 ? (
            <p className="text-center py-10 text-white/30 text-sm">Nenhum registro encontrado</p>
          ) : logs.map((log, idx) => (
            <div key={log._id || idx} className="px-4 py-3 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <ActionBadge action={log.action} />
                <span className="text-xs text-white/30">{log.ml > 0 ? `${log.ml} ml` : '—'}</span>
              </div>
              <p className="text-xs text-white/50">
                {log.deviceId} · {log.action === 'EVENT_ENDED' ? '—' : `Extratora ${log.tankId + 1}`}
              </p>
              <p className="text-xs text-white/30">
                {new Date(log.timestamp).toLocaleString('pt-BR', {
                  day: '2-digit', month: '2-digit',
                  hour: '2-digit', minute: '2-digit', second: '2-digit',
                })}
              </p>
            </div>
          ))}
        </div>

        {/* PAGINATION */}
        {logs.length > 0 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-gold/10">
            <span className="text-xs text-white/30">{logs.length} registros</span>
            <div className="flex gap-2">
              <button disabled={page === 1} onClick={() => setPage(p => p - 1)}
                className="text-xs btn-ghost py-1 px-3 disabled:opacity-30">Anterior</button>
              <span className="text-xs text-white/40 self-center">Página {page}</span>
              <button disabled={logs.length < limit} onClick={() => setPage(p => p + 1)}
                className="text-xs btn-ghost py-1 px-3 disabled:opacity-30">Próxima</button>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}