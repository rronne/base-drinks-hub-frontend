import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuthStore, usePerm } from '../store/auth';
import { socket, connectSocket, disconnectSocket } from '../lib/socket';
import { useEffect, useState } from 'react';
import {
  LayoutDashboard, ScrollText, Bell,
  Users, MapPinned, LogOut, Menu, X,
} from 'lucide-react';

export default function Layout() {
  const { logout, user, refreshUser } = useAuthStore();
  const canViewLogs = usePerm('canViewLogs');
  const isAdmin = user?.role === 'admin';
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    connectSocket();
    refreshUser();

    async function handleFocus() {
      try { await refreshUser(); } catch { }
    }

    async function handleReconnect() {
      try { await refreshUser(); } catch { }
    }

    window.addEventListener('focus', handleFocus);
    socket.io.on('reconnect', handleReconnect);

    return () => {
      window.removeEventListener('focus', handleFocus);
      socket.io.off('reconnect', handleReconnect);
      disconnectSocket();
    };
  }, []);

  function handleLogout() {
    logout();
    navigate('/login');
  }

  const nav = [
    { to: '/', icon: LayoutDashboard, label: 'Dashboard', end: true, show: true },
    { to: '/logs', icon: ScrollText, label: 'Logs', show: canViewLogs },
    { to: '/alerts', icon: Bell, label: 'Alertas', show: true },
    { to: '/locator', icon: MapPinned, label: 'Localizador', show: isAdmin },
    { to: '/users', icon: Users, label: 'Usuários', show: isAdmin },
  ];

  return (
    <div className="min-h-screen bg-dark flex">

      {mobileOpen && (
        <div
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 bg-black/70 z-40 lg:hidden"
        />
      )}

      {/* SIDEBAR */}
      <aside className={`
        fixed lg:static inset-y-0 left-0 z-50
        w-64 bg-dark-100 border-r border-gold/20
        flex flex-col transition-transform duration-300
        ${mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
      `}>

        <div className="
          relative p-4 border-b border-gold/20
          bg-linear-to-b from-[#151515] to-dark-100
          flex items-center justify-center overflow-hidden
        ">
          <div className="absolute inset-0 bg-gold/5 blur-2xl opacity-40" />
          <img
            src="/logo.png"
            alt="Base Drinks"
            className="relative h-20 w-auto object-contain drop-shadow-[0_0_12px_rgba(255,200,60,0.25)]"
          />
          <button
            onClick={() => setMobileOpen(false)}
            className="lg:hidden text-white/50 absolute right-4 top-1/2 -translate-y-1/2"
          >
            <X size={20} />
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-1">
          {nav.filter(n => n.show).map(({ to, icon: Icon, label, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) => `
                flex items-center gap-3 px-3 py-3 rounded-lg text-sm transition-colors
                ${isActive
                  ? 'bg-gold/15 text-gold font-semibold'
                  : 'text-white/60 hover:text-white hover:bg-dark-300'}
              `}
            >
              <Icon size={18} />
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="p-3 border-t border-gold/20">
          <p className="text-xs text-white/40 px-3 mb-2 truncate">{user?.name}</p>
          <button
            onClick={handleLogout}
            className="flex items-center gap-3 px-3 py-3 rounded-lg text-sm text-white/60 hover:text-red-400 hover:bg-dark-300 w-full transition-colors"
          >
            <LogOut size={18} />
            Sair
          </button>
        </div>
      </aside>

      {/* CONTENT CONTAINER */}
      <div className="flex-1 flex flex-col min-w-0 pt-[env(safe-area-inset-top,16px)] pb-[env(safe-area-inset-bottom,16px)]">

        {/* HEADER MOBILE */}
        <header className="lg:hidden h-14 border border-gold/10 bg-dark-100 flex items-center px-4 rounded-2xl mx-6 mt-2 mb-2 shadow-lg">
          <button onClick={() => setMobileOpen(true)} className="text-white">
            <Menu size={22} />
          </button>
          <img
            src="/logo.png"
            alt="Base Drinks Hub"
            className="ml-3 h-10 w-auto object-contain drop-shadow-[0_0_12px_rgba(255,200,60,0.25)]"
          />
        </header>

        {/* MAIN*/}
        <main className="flex-1 overflow-y-auto px-6 py-2 pl-[max(24px,env(safe-area-inset-left))] pr-[max(24px,env(safe-area-inset-right))]">
            <Outlet />
        </main>
      </div>
    </div>
  );
}