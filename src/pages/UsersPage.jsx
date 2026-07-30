import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../lib/api';
import { UserPlus, Pencil, Trash2, Loader2, X, ShieldCheck, User, Settings2 } from 'lucide-react';

// ======================================================
// CONSTANTS
// ======================================================

const ROLES = {
  admin:    { label: 'Admin',    icon: ShieldCheck, color: 'text-gold' },
  operator: { label: 'Operador', icon: User,        color: 'text-white/50' },
};

const PERM_LABELS = {
  canViewLogs: 'Ver Logs',
  canReboot:   'Reboot',
  canEndEvent: 'Encerrar Evento',
  canConfig:   'Config de Extratora',
};

// ======================================================
// ROLE BADGE
// ======================================================

function RoleBadge({ role }) {
  const r = ROLES[role] || ROLES.operator;
  return (
    <span className={`flex items-center gap-1 text-xs ${r.color}`}>
      <r.icon size={12} />
      {r.label}
    </span>
  );
}

// ======================================================
// PERMISSIONS MODAL
// ======================================================

function PermissionsModal({ user, totems, onClose }) {
  const queryClient = useQueryClient();

  const [perms, setPerms] = useState({
    totems:      user.permissions?.totems      || [],
    canViewLogs: user.permissions?.canViewLogs ?? false,
    canReboot:   user.permissions?.canReboot   ?? false,
    canEndEvent: user.permissions?.canEndEvent ?? false,
    canConfig:   user.permissions?.canConfig   ?? false,
  });

  const { mutate, isPending } = useMutation({
    mutationFn: () => api.patch(`/users/${user._id}`, { permissions: perms }),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['users'] }); onClose(); },
  });

  function toggleTotem(deviceId) {
    setPerms(p => ({
      ...p,
      totems: p.totems.includes(deviceId)
        ? p.totems.filter(id => id !== deviceId)
        : [...p.totems, deviceId],
    }));
  }

  function togglePerm(key) {
    setPerms(p => ({ ...p, [key]: !p[key] }));
  }

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
      <div className="card w-full max-w-sm space-y-4 max-h-[90vh] overflow-y-auto">

        {/* HEADER */}
        <div className="flex items-start justify-between gap-4">
          <div>
            <h3 className="text-white font-semibold">Permissões</h3>
            <p className="text-white/40 text-xs mt-0.5">{user.name}</p>
          </div>
          <button onClick={onClose} className="text-white/30 hover:text-white"><X size={16} /></button>
        </div>

        {/* TOTENS */}
        <div className="space-y-2">
          <p className="text-xs text-white/40 uppercase tracking-wider">Totens liberados</p>
          {totems.length === 0 ? (
            <p className="text-xs text-white/30">Nenhum totem cadastrado</p>
          ) : totems.map(t => (
            <label key={t.deviceId} className="flex items-center justify-between bg-dark-300 rounded-lg px-3 py-2 cursor-pointer hover:bg-dark-400 transition-colors">
              <div>
                <p className="text-sm text-white">{t.name || t.deviceId}</p>
                <p className="text-xs text-white/30">{t.deviceId}</p>
              </div>
              <input type="checkbox"
                checked={perms.totems.includes(t.deviceId)}
                onChange={() => toggleTotem(t.deviceId)}
                className="accent-yellow-500 w-4 h-4"
              />
            </label>
          ))}
        </div>

        {/* PERMISSÕES */}
        <div className="space-y-2">
          <p className="text-xs text-white/40 uppercase tracking-wider">Ações permitidas</p>
          {Object.entries(PERM_LABELS).map(([key, label]) => (
            <label key={key} className="flex items-center justify-between bg-dark-300 rounded-lg px-3 py-2.5 cursor-pointer hover:bg-dark-400 transition-colors">
              <span className="text-sm text-white">{label}</span>
              <input type="checkbox"
                checked={perms[key]}
                onChange={() => togglePerm(key)}
                className="accent-yellow-500 w-4 h-4"
              />
            </label>
          ))}
        </div>

        {/* ACTIONS */}
        <div className="flex gap-2 pt-1">
          <button onClick={onClose} className="btn-ghost flex-1 text-sm">Cancelar</button>
          <button onClick={() => mutate()} disabled={isPending} className="btn-gold flex-1 text-sm disabled:opacity-50">
            {isPending ? <Loader2 size={14} className="animate-spin mx-auto" /> : 'Salvar'}
          </button>
        </div>

      </div>
    </div>
  );
}

// ======================================================
// USER MODAL
// ======================================================

function UserModal({ user, onClose }) {
  const queryClient = useQueryClient();
  const isEdit = !!user;

  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState(user?.role || 'operator');
  const [error, setError] = useState('');

  const { mutate, isPending } = useMutation({
    mutationFn: (data) => isEdit
      ? api.patch(`/users/${user._id}`, data)
      : api.post('/auth/register', data),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['users'] }); onClose(); },
    onError: (err) => setError(err.response?.data?.error || 'Erro ao salvar'),
  });

  function handleSubmit() {
    setError('');
    if (!name.trim()) return setError('Nome obrigatório');
    if (!isEdit && !email.trim()) return setError('E-mail obrigatório');
    if (!isEdit && !password.trim()) return setError('Senha obrigatória');
    const payload = { name, role };
    if (!isEdit) { payload.email = email; payload.password = password; }
    if (isEdit && password.trim()) payload.password = password;
    mutate(payload);
  }

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
      <div className="card w-full max-w-sm space-y-4">

        {/* HEADER */}
        <div className="flex items-start justify-between gap-4">
          <h3 className="text-white font-semibold">{isEdit ? 'Editar usuário' : 'Novo usuário'}</h3>
          <button onClick={onClose} className="text-white/30 hover:text-white"><X size={16} /></button>
        </div>

        {/* FIELDS */}
        <div className="space-y-3">
          <div className="space-y-1">
            <label className="text-xs text-white/40 uppercase tracking-wider">Nome</label>
            <input value={name} onChange={e => setName(e.target.value)}
              className="w-full bg-dark-300 border border-gold/20 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-gold/60"
              placeholder="Nome Operador" />
          </div>

          {isEdit && (
            <div className="space-y-1">
              <label className="text-xs text-white/40 uppercase tracking-wider">Nova senha (opcional)</label>
              <input type="password" value={password} onChange={e => setPassword(e.target.value)}
                className="w-full bg-dark-300 border border-gold/20 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-gold/60"
                placeholder="Deixe em branco para não alterar" />
            </div>
          )}

          {!isEdit && (
            <>
              <div className="space-y-1">
                <label className="text-xs text-white/40 uppercase tracking-wider">E-mail</label>
                <input type="email" value={email} onChange={e => setEmail(e.target.value)}
                  className="w-full bg-dark-300 border border-gold/20 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-gold/60"
                  placeholder="email@exemplo.com" />
              </div>
              <div className="space-y-1">
                <label className="text-xs text-white/40 uppercase tracking-wider">Senha</label>
                <input type="password" value={password} onChange={e => setPassword(e.target.value)}
                  className="w-full bg-dark-300 border border-gold/20 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-gold/60"
                  placeholder="••••••••" />
              </div>
            </>
          )}

          <div className="space-y-1">
            <label className="text-xs text-white/40 uppercase tracking-wider">Perfil</label>
            <div className="flex gap-2">
              {Object.entries(ROLES).map(([key, { label, icon: Icon }]) => (
                <button key={key} onClick={() => setRole(key)}
                  className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-sm border transition-colors ${
                    role === key ? 'border-gold bg-gold/10 text-gold font-semibold' : 'border-gold/20 text-white/40 hover:text-white'
                  }`}>
                  <Icon size={13} />
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {error && <p className="text-red-400 text-xs">{error}</p>}

        {/* ACTIONS */}
        <div className="flex gap-2 pt-1">
          <button onClick={onClose} className="btn-ghost flex-1 text-sm">Cancelar</button>
          <button onClick={handleSubmit} disabled={isPending} className="btn-gold flex-1 text-sm disabled:opacity-50">
            {isPending ? <Loader2 size={14} className="animate-spin mx-auto" /> : isEdit ? 'Salvar' : 'Criar'}
          </button>
        </div>

      </div>
    </div>
  );
}

// ======================================================
// DELETE CONFIRM
// ======================================================

function DeleteConfirm({ user, onClose }) {
  const queryClient = useQueryClient();

  const { mutate, isPending } = useMutation({
    mutationFn: () => api.delete(`/users/${user._id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['users'] }); onClose(); },
  });

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
      <div className="card w-full max-w-xs space-y-4">
        <h3 className="text-white font-semibold">Remover usuário</h3>
        <p className="text-white/50 text-sm">
          Remover <span className="text-white">{user.name}</span>? Esta ação não pode ser desfeita.
        </p>
        <div className="flex gap-2">
          <button onClick={onClose} className="btn-ghost flex-1 text-sm">Cancelar</button>
          <button onClick={() => mutate()} disabled={isPending}
            className="flex-1 bg-red-500/20 text-red-400 hover:bg-red-500/30 text-sm font-semibold py-2 rounded-lg transition-colors disabled:opacity-50">
            {isPending ? <Loader2 size={14} className="animate-spin mx-auto" /> : 'Remover'}
          </button>
        </div>
      </div>
    </div>
  );
}

// ======================================================
// USERS PAGE
// ======================================================

export default function UsersPage() {
  const [modal, setModal] = useState(null);

  // ======================================================
  // QUERIES
  // ======================================================

  const { data: users = [], isLoading } = useQuery({
    queryKey: ['users'],
    queryFn: () => api.get('/users').then(r => r.data),
  });

  const { data: totems = [] } = useQuery({
    queryKey: ['totems'],
    queryFn: () => api.get('/totems').then(r => r.data),
    staleTime: 60000,
  });

  // ======================================================
  // RENDER
  // ======================================================

  return (
    <div className="space-y-5">

      {/* HEADER */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-white">Usuários</h1>
          <p className="text-white/40 text-sm mt-0.5">Gestão de acesso</p>
        </div>
        <button onClick={() => setModal({ type: 'create' })} className="btn-gold text-sm flex items-center gap-2">
          <UserPlus size={15} />
          Novo usuário
        </button>
      </div>

      {/* TABLE */}
      <div className="card p-0 overflow-hidden">

        {/* DESKTOP */}
        <div className="hidden sm:block overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gold/10 text-xs text-white/40 uppercase tracking-wider">
                <th className="text-left px-4 py-3">Nome</th>
                <th className="text-left px-4 py-3">E-mail</th>
                <th className="text-left px-4 py-3">Perfil</th>
                <th className="text-left px-4 py-3">Totens</th>
                <th className="text-left px-4 py-3">Criado em</th>
                <th className="text-right px-4 py-3">Ações</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr><td colSpan={6} className="text-center py-10 text-white/30">Carregando...</td></tr>
              ) : users.length === 0 ? (
                <tr><td colSpan={6} className="text-center py-10 text-white/30">Nenhum usuário</td></tr>
              ) : users.map(user => (
                <tr key={user._id} className="border-b border-gold/5 hover:bg-dark-300 transition-colors">
                  <td className="px-4 py-3 text-white font-medium">{user.name}</td>
                  <td className="px-4 py-3 text-white/50">{user.email}</td>
                  <td className="px-4 py-3"><RoleBadge role={user.role} /></td>
                  <td className="px-4 py-3 text-white/40 text-xs">
                    {user.role === 'admin'
                      ? <span className="text-gold/60">Todos</span>
                      : user.permissions?.totems?.length > 0
                        ? `${user.permissions.totems.length} totem(s)`
                        : <span className="text-white/20">Nenhum</span>
                    }
                  </td>
                  <td className="px-4 py-3 text-white/30 text-xs">
                    {new Date(user.createdAt).toLocaleDateString('pt-BR')}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-2">
                      {user.role === 'operator' && (
                        <button onClick={() => setModal({ type: 'perms', user })}
                          className="p-1.5 rounded-lg text-white/30 hover:text-emerald-400 hover:bg-emerald-400/10 transition-colors" title="Permissões">
                          <Settings2 size={14} />
                        </button>
                      )}
                      <button onClick={() => setModal({ type: 'edit', user })}
                        className="p-1.5 rounded-lg text-white/30 hover:text-gold hover:bg-gold/10 transition-colors">
                        <Pencil size={14} />
                      </button>
                      <button onClick={() => setModal({ type: 'delete', user })}
                        className="p-1.5 rounded-lg text-white/30 hover:text-red-400 hover:bg-red-400/10 transition-colors">
                        <Trash2 size={14} />
                      </button>
                    </div>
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
          ) : users.length === 0 ? (
            <p className="text-center py-10 text-white/30 text-sm">Nenhum usuário</p>
          ) : users.map(user => (
            <div key={user._id} className="px-4 py-3 flex items-center justify-between gap-3">
              <div className="min-w-0 space-y-0.5">
                <p className="text-sm text-white font-medium truncate">{user.name}</p>
                <p className="text-xs text-white/40 truncate">{user.email}</p>
                <div className="flex items-center gap-2 flex-wrap">
                  <RoleBadge role={user.role} />
                  <span className="text-xs text-white/30">
                    {user.role === 'admin'
                      ? 'Todos os totens'
                      : user.permissions?.totems?.length > 0
                        ? `${user.permissions.totems.length} totem(s)`
                        : 'Sem totens'}
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                {user.role === 'operator' && (
                  <button onClick={() => setModal({ type: 'perms', user })}
                    className="p-2 rounded-lg text-white/30 hover:text-emerald-400 hover:bg-emerald-400/10 transition-colors">
                    <Settings2 size={15} />
                  </button>
                )}
                <button onClick={() => setModal({ type: 'edit', user })}
                  className="p-2 rounded-lg text-white/30 hover:text-gold hover:bg-gold/10 transition-colors">
                  <Pencil size={15} />
                </button>
                <button onClick={() => setModal({ type: 'delete', user })}
                  className="p-2 rounded-lg text-white/30 hover:text-red-400 hover:bg-red-400/10 transition-colors">
                  <Trash2 size={15} />
                </button>
              </div>
            </div>
          ))}
        </div>

        {users.length > 0 && (
          <div className="px-4 py-3 border-t border-gold/10">
            <span className="text-xs text-white/30">{users.length} usuário{users.length > 1 ? 's' : ''}</span>
          </div>
        )}

      </div>

      {/* MODALS */}
      {modal?.type === 'create' && <UserModal onClose={() => setModal(null)} />}
      {modal?.type === 'edit'   && <UserModal user={modal.user} onClose={() => setModal(null)} />}
      {modal?.type === 'delete' && <DeleteConfirm user={modal.user} onClose={() => setModal(null)} />}
      {modal?.type === 'perms'  && <PermissionsModal user={modal.user} totems={totems} onClose={() => setModal(null)} />}

    </div>
  );
}