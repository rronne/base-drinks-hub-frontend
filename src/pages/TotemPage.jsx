import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient, useMutation } from '@tanstack/react-query';
import { socket } from '../lib/socket';
import api from '../lib/api';
import { usePerm, useAuthStore } from '../store/auth';
import {
  ArrowLeft, Droplets, Power, PowerOff, RefreshCw,
  Settings, Loader2, Pencil, CalendarOff, AlertTriangle,
  Wifi, Trash2,
} from 'lucide-react';

// ======================================================
// PUMP STATES
// ======================================================

const PUMP_STATES = {
  0: { label: 'Idle',        color: 'text-white/40' },
  1: { label: 'Aguardando',  color: 'text-yellow-400' },
  2: { label: 'Dispensando', color: 'text-gold animate-pulse' },
  3: { label: 'Liberando',   color: 'text-blue-400' },
  4: { label: 'Vazio',       color: 'text-red-400' },
  5: { label: 'Desativado',  color: 'text-white/30' },
  6: { label: 'Erro',        color: 'text-red-500' },
};

// ======================================================
// STOCK BAR
// ======================================================

function StockBar({ remaining, capacity = 10000 }) {
  const pct = Math.max(0, Math.min(100, (remaining / capacity) * 100));
  const color = pct > 30 ? 'bg-gold' : pct > 10 ? 'bg-yellow-500' : 'bg-red-500';

  return (
    <div className="w-full bg-dark-400 rounded-full h-2">
      <div className={`${color} h-2 rounded-full transition-all duration-700`} style={{ width: `${pct}%` }} />
    </div>
  );
}

// ======================================================
// CONFIG MODAL
// ======================================================

function ConfigModal({ pump, deviceId, onClose }) {
  const queryClient = useQueryClient();

  const freshPump = () => {
    const totem = queryClient.getQueryData(['totem', deviceId]);
    return totem?.pumps?.find(p => p.id === pump.id) || pump;
  };

  const p = freshPump();
  const [flowRate, setFlowRate] = useState(p.flowRateMlPerSecond || 42);
  const [doseMl, setDoseMl] = useState(p.doseMl || 300);
  const [tankCapacityMl, setTankCapacityMl] = useState(p.tankCapacityMl || 10000);
  const [sensitivity, setSensitivity] = useState(p.touchSensitivity || 1.0);
  const [loading, setLoading] = useState(false);

  async function handleSave() {
    setLoading(true);
    try {
      await api.post(`/totems/${deviceId}/command`, {
        action: 'UPDATE_CONFIG',
        tankId: pump.id,
        flowRate: Number(flowRate),
        doseMl: Number(doseMl),
        tankCapacityMl: Number(tankCapacityMl),
        touchSensitivity: Number(sensitivity),
      });
      await new Promise(r => setTimeout(r, 2000));
      onClose();
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
      <div className="card w-full max-w-sm space-y-4 max-h-[90dvh] overflow-y-auto">

        <h3 className="text-white font-semibold">Config — Extratora {pump.id + 1}</h3>

        <div className="space-y-1">
          <label className="text-xs text-white/40 uppercase tracking-wider">Vazão (ml/s)</label>
          <input type="number" value={flowRate} onChange={e => setFlowRate(e.target.value)}
            className="w-full bg-dark-300 border border-gold/20 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-gold/60" />
        </div>

        <div className="space-y-1">
          <label className="text-xs text-white/40 uppercase tracking-wider">Dose (ml)</label>
          <input type="number" value={doseMl} onChange={e => setDoseMl(e.target.value)}
            className="w-full bg-dark-300 border border-gold/20 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-gold/60" />
        </div>

        <div className="space-y-1">
          <label className="text-xs text-white/40 uppercase tracking-wider">Capacidade do tanque (ml)</label>
          <input type="number" value={tankCapacityMl} onChange={e => setTankCapacityMl(e.target.value)}
            className="w-full bg-dark-300 border border-gold/20 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-gold/60" />
        </div>

        <div className="space-y-1">
          <label className="text-xs text-white/40 uppercase tracking-wider">Sensibilidade touch (0.5 – 2.0)</label>
          <input type="number" step="0.1" min="0.5" max="2.0" value={sensitivity} onChange={e => setSensitivity(e.target.value)}
            className="w-full bg-dark-300 border border-gold/20 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-gold/60" />
        </div>

        <div className="flex gap-2 pt-1">
          <button onClick={onClose} className="btn-ghost flex-1 text-sm text-white bg-dark-300 hover:bg-dark-400">Cancelar</button>
          <button onClick={handleSave} disabled={loading} className="btn-gold flex-1 text-sm disabled:opacity-50">
            {loading ? <Loader2 size={14} className="animate-spin mx-auto" /> : 'Salvar'}
          </button>
        </div>

      </div>
    </div>
  );
}

// ======================================================
// REFILL MODAL
// ======================================================

function RefillModal({ pump, deviceId, onClose }) {
  const [ml, setMl] = useState(pump.tankCapacityMl);
  const [loading, setLoading] = useState(false);

  const isAboveCapacity = ml > pump.tankCapacityMl;
  const isBelowCapacity = ml < pump.tankCapacityMl && ml > 0;

  async function handleRefill() {
    if (isAboveCapacity) return;
    setLoading(true);
    try {
      await api.post(`/totems/${deviceId}/command`, {
        action: 'REFILL_TANK',
        tankId: pump.id,
        ml: Number(ml),
      });
      onClose();
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
      <div className="card w-full max-w-sm space-y-4 max-h-[90dvh] overflow-y-auto">

        <h3 className="text-white font-semibold">Reabastecer — Extratora {pump.id + 1}</h3>

        <div className="space-y-1">
          <label className="text-xs text-white/40 uppercase tracking-wider">Volume (ml)</label>
          <input
            type="number"
            value={ml}
            min={1}
            max={pump.tankCapacityMl}
            onChange={e => setMl(Number(e.target.value))}
            className="w-full bg-dark-300 border border-gold/20 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-gold/60"
          />
        </div>

        {isAboveCapacity && (
          <p className="text-red-400 text-xs">Volume acima da capacidade máxima do tanque ({pump.tankCapacityMl}ml).</p>
        )}

        {isBelowCapacity && (
          <p className="text-yellow-400 text-xs">Volume abaixo da capacidade máxima ({pump.tankCapacityMl}ml).</p>
        )}

        <div className="flex gap-2 pt-1">
          <button onClick={onClose} className="btn-ghost flex-1 text-sm text-white bg-dark-300 hover:bg-dark-400">Cancelar</button>
          <button onClick={handleRefill} disabled={loading || isAboveCapacity} className="btn-gold flex-1 text-sm disabled:opacity-50">
            {loading ? <Loader2 size={14} className="animate-spin mx-auto" /> : 'Reabastecer'}
          </button>
        </div>

      </div>
    </div>
  );
}

// ======================================================
// WIFI MODAL
// ======================================================

function WifiModal({ deviceId, currentSSID, onClose }) {
  const [ssid, setSsid] = useState('');
  const [pass, setPass] = useState('');
  const [loading, setLoading] = useState(false);
  const [clearing, setClearing] = useState(false);

  async function handleSave() {
    if (!ssid.trim()) return;
    setLoading(true);
    try {
      await api.post(`/totems/${deviceId}/command`, {
        action: 'UPDATE_WIFI',
        ssid: ssid.trim(),
        pass: pass.trim(),
      });
      onClose();
    } finally {
      setLoading(false);
    }
  }

  async function handleClear() {
    setClearing(true);
    try {
      await api.post(`/totems/${deviceId}/command`, { action: 'CLEAR_WIFI' });
      onClose();
    } finally {
      setClearing(false);
    }
  }

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
      <div className="card w-full max-w-sm space-y-4 max-h-[90dvh] overflow-y-auto">

        <h3 className="text-white font-semibold">Gerenciar WiFi</h3>

        {currentSSID && (
          <div className="flex items-center justify-between bg-dark-300 rounded-lg px-3 py-2">
            <div className="flex items-center gap-2">
              <Wifi size={14} className="text-gold" />
              <span className="text-sm text-white">{currentSSID}</span>
            </div>
            <button onClick={handleClear} disabled={clearing}
              className="text-red-400 hover:text-red-300 transition-colors disabled:opacity-40" title="Remover rede">
              {clearing ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
            </button>
          </div>
        )}

        <div className="space-y-1">
          <label className="text-xs text-white/40 uppercase tracking-wider">Nova rede (SSID)</label>
          <input type="text" value={ssid} onChange={e => setSsid(e.target.value)} placeholder="Nome da rede"
            className="w-full bg-dark-300 border border-gold/20 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-gold/60" />
        </div>

        <div className="space-y-1">
          <label className="text-xs text-white/40 uppercase tracking-wider">Senha</label>
          <input type="password" value={pass} onChange={e => setPass(e.target.value)} placeholder="••••••••"
            className="w-full bg-dark-300 border border-gold/20 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-gold/60" />
        </div>

        <p className="text-xs text-yellow-400/70">O totem será reiniciado após salvar ou remover.</p>

        <div className="flex gap-2 pt-1">
          <button onClick={onClose} className="btn-ghost flex-1 text-sm text-white bg-dark-300 hover:bg-dark-400">Cancelar</button>
          <button onClick={handleSave} disabled={loading || !ssid.trim()} className="btn-gold flex-1 text-sm disabled:opacity-50">
            {loading ? <Loader2 size={14} className="animate-spin mx-auto" /> : 'Salvar'}
          </button>
        </div>

      </div>
    </div>
  );
}

// ======================================================
// END EVENT MODAL
// ======================================================

function EndEventModal({ deviceId, onClose, onSuccess }) {
  const { mutate, isPending } = useMutation({
    mutationFn: () => api.post(`/totems/${deviceId}/end-event`),
    onSuccess: () => { onSuccess(); onClose(); },
  });

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
      <div className="card w-full max-w-sm space-y-4 max-h-[90dvh] overflow-y-auto">

        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-red-500/15 flex items-center justify-center shrink-0">
            <AlertTriangle size={18} className="text-red-400" />
          </div>
          <div>
            <h3 className="text-white font-semibold">Encerrar Evento</h3>
            <p className="text-white/40 text-xs mt-0.5">Esta ação não pode ser desfeita</p>
          </div>
        </div>

        <div className="bg-dark-300 rounded-lg p-3 space-y-1 text-xs text-white/50">
          <p>✓ Snapshot Salvo no histórico</p>
          <p>✓ Estoque e Doses zerados no Módulo</p>
          <p>✓ WiFi Preservado — totem reconectará automaticamente</p>
          <p>✓ Configurações de Extratora Preservadas</p>
        </div>

        <div className="flex gap-2">
          <button onClick={onClose} className="btn-ghost flex-1 text-sm text-white bg-dark-300 hover:bg-dark-400">Cancelar</button>
          <button onClick={() => mutate()} disabled={isPending}
            className="flex-1 bg-red-500/20 text-red-400 hover:bg-red-500/30 font-semibold text-sm py-2 rounded-lg transition-colors disabled:opacity-50">
            {isPending ? <Loader2 size={14} className="animate-spin mx-auto" /> : 'Encerrar'}
          </button>
        </div>

      </div>
    </div>
  );
}

// ======================================================
// PUMP CARD
// ======================================================

function PumpCard({ pump, deviceId, canConfig }) {
  const [showConfig, setShowConfig] = useState(false);
  const [showRefill, setShowRefill] = useState(false);

  const st = PUMP_STATES[pump.state] || PUMP_STATES[0];
  const pct = Math.round((pump.remainingMl / (pump.tankCapacityMl || 10000)) * 100);
  const isEnabled = pump.enabled !== false && pump.state !== 5;

  const { mutate: sendCommand, isPending } = useMutation({
    mutationFn: (payload) => api.post(`/totems/${deviceId}/command`, payload),
  });

  function toggleEnable() {
    sendCommand({ action: isEnabled ? 'DISABLE_PUMP' : 'ENABLE_PUMP', tankId: pump.id });
  }

  return (
    <>
      <div className="card space-y-4">

        {/* HEADER */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Droplets size={16} className="text-gold" />
            <span className="text-white font-semibold">Extratora {pump.id + 1}</span>
            <span className={`text-xs px-2 py-0.5 rounded-full bg-dark-300 font-medium ${st.color}`}>{st.label}</span>
          </div>
        </div>

        {/* STOCK */}
        <div>
          <div className="flex justify-between text-xs text-white/40 mb-1.5">
            <span>Estoque</span>
            <span>{pump.remainingMl}ml / {pump.tankCapacityMl}ml ({pct}%)</span>
          </div>
          <StockBar remaining={pump.remainingMl} capacity={pump.tankCapacityMl} />
        </div>

        {/* ACTIONS */}
        <div className="flex flex-wrap sm:flex-nowrap gap-2 pt-1 w-full">
          <button
            onClick={toggleEnable}
            disabled={isPending}
            className={`flex-1 sm:flex-none flex items-center justify-center gap-1.5 text-xs font-semibold px-3 py-2 rounded-xl transition-all ${
              isEnabled
                ? 'bg-red-500/10 text-red-400 hover:bg-red-500/20 border border-red-500/10'
                : 'bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20 border border-emerald-500/10'
            } disabled:opacity-40`}
          >
            {isPending ? <Loader2 size={12} className="animate-spin" /> : isEnabled ? <PowerOff size={12} /> : <Power size={12} />}
            {isEnabled ? 'Desativar' : 'Ativar'}
          </button>

          <button
            onClick={() => setShowRefill(true)}
            className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 text-xs font-semibold px-3 py-2 rounded-xl bg-gold/10 text-gold hover:bg-gold/20 border border-gold/10 transition-all"
          >
            <RefreshCw size={12} />
            Reabastecer
          </button>

          {canConfig && (
            <button
              onClick={() => setShowConfig(true)}
              className="w-full sm:w-auto sm:ml-auto flex items-center justify-center gap-1.5 text-xs font-semibold px-3 py-2 rounded-xl bg-dark-300 text-white/60 hover:text-white border border-white/5 hover:bg-dark-400 transition-all"
            >
              <Settings size={12} />
              Config
            </button>
          )}
        </div>

      </div>

      {showConfig && canConfig && (
        <ConfigModal pump={pump} deviceId={deviceId} onClose={() => setShowConfig(false)} />
      )}

      {showRefill && (
        <RefillModal pump={pump} deviceId={deviceId} onClose={() => setShowRefill(false)} />
      )}
    </>
  );
}

// ======================================================
// TOTEM PAGE
// ======================================================

export default function TotemPage() {
  const { deviceId } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  // ======================================================
  // STATE
  // ======================================================

  const [editingName, setEditingName] = useState(false);
  const [nameInput, setNameInput] = useState('');
  const [showEndEvent, setShowEndEvent] = useState(false);
  const [showWifi, setShowWifi] = useState(false);

  const canReboot = usePerm('canReboot');
  const canEndEvent = usePerm('canEndEvent');
  const canConfig = usePerm('canConfig');
  const isAdmin = useAuthStore(s => s.user?.role) === 'admin';

  // ======================================================
  // QUERY
  // ======================================================

  const { data: totem, isLoading } = useQuery({
    queryKey: ['totem', deviceId],
    queryFn: () => api.get(`/totems/${deviceId}`).then(r => r.data),
  });

  // ======================================================
  // MUTATIONS
  // ======================================================

  const { mutate: saveName, isPending: savingName } = useMutation({
    mutationFn: (name) => api.post(`/totems/${deviceId}/command`, { deviceName: name }),
    onSuccess: (_, name) => {
      queryClient.setQueryData(['totem', deviceId], prev => prev ? { ...prev, name } : prev);
      setEditingName(false);
    },
  });

  const { mutate: reboot, isPending: rebooting } = useMutation({
    mutationFn: () => api.post(`/totems/${deviceId}/command`, { action: 'REBOOT', tankId: 0 }),
  });

  // ======================================================
  // SOCKET
  // ======================================================

  useEffect(() => {
    function onHeartbeat(data) {
      if (data.deviceId !== deviceId) return;
      queryClient.setQueryData(['totem', deviceId], prev => {
        if (!prev) return prev;
        return {
          ...prev,
          online: true,
          lastSeen: new Date().toISOString(),
          rssi: data.rssi,
          heap: data.heap,
          pumps: prev.pumps.map(p => {
            const u = data.pumps?.find(x => x.id === p.id);
            return u ? { ...p, ...u } : p;
          }),
        };
      });
    }

    function onPumpState(data) {
      if (data.deviceId !== deviceId) return;
      queryClient.setQueryData(['totem', deviceId], prev => {
        if (!prev) return prev;
        return {
          ...prev,
          pumps: prev.pumps.map(p => p.id === data.tankId ? { ...p, state: data.state } : p),
        };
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
  }, [deviceId, queryClient]);

  // ======================================================
  // LOADING / NOT FOUND
  // ======================================================

  if (isLoading) {
    return (
      <div className="text-white/30 text-sm flex items-center gap-2 p-4">
        <Loader2 size={16} className="animate-spin text-gold" />
        Carregando dados do totem...
      </div>
    );
  }

  if (!totem) {
    return <div className="text-white/30 text-sm p-4">Totem não encontrado ou indisponível.</div>;
  }

  // ======================================================
  // RENDER
  // ======================================================

  return (
    <div className="space-y-6 pt-[env(safe-area-inset-top,0px)]">

      {/* HEADER */}
      <div className="flex flex-col gap-3 border-b border-gold/5 pb-4">

        {/* LINHA 1: seta + título */}
        <div className="flex items-center gap-3">
          <button onClick={() => navigate(-1)}
            className="text-white/40 hover:text-white transition-colors p-1 bg-dark-300 rounded-lg shrink-0">
            <ArrowLeft size={20} />
          </button>

          <div className="min-w-0">
            {isAdmin ? (
              editingName ? (
                <div className="flex items-center gap-2 flex-wrap">
                  <input
                    autoFocus
                    value={nameInput}
                    onChange={e => setNameInput(e.target.value)}
                    onKeyDown={e => {
                      if (e.key === 'Enter') saveName(nameInput);
                      if (e.key === 'Escape') setEditingName(false);
                    }}
                    className="bg-dark-300 border border-gold/40 rounded-xl px-3 py-1.5 text-sm text-white focus:outline-none focus:border-gold"
                  />
                  <button onClick={() => saveName(nameInput)} disabled={savingName}
                    className="text-xs text-gold font-semibold hover:text-gold-light disabled:opacity-40">
                    {savingName ? '...' : 'Salvar'}
                  </button>
                  <button onClick={() => setEditingName(false)} className="text-xs text-white/30 hover:text-white">
                    Cancelar
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-2 min-w-0">
                  <h1 className="text-xl font-bold text-white tracking-tight truncate">
                    {totem.name || totem.deviceId}
                  </h1>
                  <button onClick={() => { setNameInput(totem.name || ''); setEditingName(true); }}
                    className="text-white/20 hover:text-gold transition-colors p-1 shrink-0">
                    <Pencil size={13} />
                  </button>
                </div>
              )
            ) : (
              <h1 className="text-xl font-bold text-white tracking-tight truncate">
                {totem.name || totem.deviceId}
              </h1>
            )}

            <p className="text-white/40 text-xs mt-0.5 flex items-center gap-1.5 flex-wrap">
              <span className="font-mono bg-dark-300 px-1.5 py-0.5 rounded text-white/50 truncate max-w-40">
                {totem.deviceId}
              </span>
              <span>• FW {totem.fw} •</span>
              {totem.online
                ? <span className="text-emerald-400 font-medium">Online</span>
                : <span className="text-white/30 font-medium">Offline</span>
              }
            </p>
          </div>
        </div>

        {/* LINHA 2: botões de ação */}
        <div className="flex items-center gap-2 flex-wrap">
          {isAdmin && (
            <button onClick={() => setShowWifi(true)}
              className="flex items-center gap-2 text-xs font-semibold px-3 py-2 rounded-xl bg-dark-300 text-white/80 border border-white/5 hover:bg-dark-400 transition-all">
              <Wifi size={14} className="text-gold" />
              WiFi
            </button>
          )}

          {canReboot && (
            <button onClick={() => reboot()} disabled={rebooting}
              className="flex items-center gap-2 text-xs font-semibold px-3 py-2 rounded-xl bg-dark-300 text-white/80 border border-white/5 hover:bg-dark-400 transition-all disabled:opacity-40">
              {rebooting ? <Loader2 size={14} className="animate-spin text-gold" /> : <RefreshCw size={14} />}
              Reboot
            </button>
          )}

          {canEndEvent && (
            <button onClick={() => setShowEndEvent(true)}
              className="flex items-center gap-2 text-xs font-bold bg-red-500/10 text-red-400 hover:bg-red-500/20 border border-red-500/20 px-4 py-2 rounded-xl transition-all">
              <CalendarOff size={14} />
              Encerrar Evento
            </button>
          )}
        </div>

      </div>

      {/* PUMPS */}
      <div className="space-y-3">
        <h2 className="text-xs font-bold text-white/40 uppercase tracking-widest">Extratoras / Tanques</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {(totem.pumps || []).map(pump => (
            <PumpCard key={pump.id} pump={pump} deviceId={totem.deviceId} canConfig={canConfig} />
          ))}
        </div>
      </div>

      {/* MODALS */}
      {showWifi && (
        <WifiModal deviceId={totem.deviceId} currentSSID={totem.location?.wifiSSID || ''} onClose={() => setShowWifi(false)} />
      )}

      {showEndEvent && (
        <EndEventModal
          deviceId={totem.deviceId}
          onClose={() => setShowEndEvent(false)}
          onSuccess={() => {
            queryClient.invalidateQueries({ queryKey: ['events', totem.deviceId] });
            queryClient.invalidateQueries({ queryKey: ['totem', deviceId] });
          }}
        />
      )}

    </div>
  );
}