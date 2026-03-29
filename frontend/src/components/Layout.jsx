import { useState } from 'react';
import { Outlet, NavLink, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  LayoutDashboard,
  Calculator,
  Receipt,
  Package,
  Scissors,
  Users,
  LogOut,
  X,
  Settings,
  ChevronRight,
} from 'lucide-react';

const navItems = [
  { to: '/', label: 'Accueil', icon: LayoutDashboard, end: true },
  { to: '/caisse', label: 'Caisse', icon: Calculator },
  { to: '/ventes', label: 'Ventes', icon: Receipt },
  { to: '/produits', label: 'Produits', icon: Package, adminOnly: true },
  { to: '/services', label: 'Services', icon: Scissors, adminOnly: true },
  { to: '/utilisateurs', label: 'Equipe', icon: Users, adminOnly: true },
];

const mobileTabItems = [
  { to: '/', label: 'Accueil', icon: LayoutDashboard, end: true },
  { to: '/caisse', label: 'Caisse', icon: Calculator },
  { to: '/ventes', label: 'Ventes', icon: Receipt },
];

const mobileAdminTabItems = [
  { to: '/', label: 'Accueil', icon: LayoutDashboard, end: true },
  { to: '/caisse', label: 'Caisse', icon: Calculator },
  { to: '/ventes', label: 'Ventes', icon: Receipt },
  { to: '/more', label: 'Plus', icon: Settings },
];

export default function Layout() {
  const { user, isAdmin, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);

  function handleLogout() {
    logout();
    navigate('/login');
  }

  const filteredNav = navItems.filter((item) => !item.adminOnly || isAdmin);
  const mobileTabs = isAdmin ? mobileAdminTabItems : mobileTabItems;
  const isOnAdminPage = ['/produits', '/services', '/utilisateurs'].includes(location.pathname);

  const sidebar = (
    <div className="flex flex-col h-full">
      <div className="px-6 py-5 border-b border-indigo-500/30">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 bg-white/20 rounded-lg flex items-center justify-center">
            <Scissors className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-white">SalonCaisse</h1>
            <p className="text-xs text-indigo-200">Gestion de caisse</p>
          </div>
        </div>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {filteredNav.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={() => setSidebarOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors duration-200 ${
                isActive
                  ? 'bg-white/20 text-white'
                  : 'text-indigo-100 hover:bg-white/10 hover:text-white'
              }`
            }
          >
            <item.icon className="w-5 h-5 flex-shrink-0" />
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="px-4 py-4 border-t border-indigo-500/30">
        <div className="flex items-center gap-3 mb-3">
          <div className="w-8 h-8 bg-white/20 rounded-full flex items-center justify-center">
            <span className="text-sm font-medium text-white">
              {user?.fullName?.[0] || user?.username?.[0] || '?'}
            </span>
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-white truncate">
              {user?.fullName || user?.username}
            </p>
            <p className="text-xs text-indigo-200 capitalize">
              {user?.role === 'admin' ? 'Administrateur' : 'Collaborateur'}
            </p>
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="flex items-center gap-2 w-full px-3 py-2 text-sm text-indigo-100 hover:bg-white/10 rounded-lg transition-colors duration-200"
        >
          <LogOut className="w-4 h-4" />
          <span>Deconnexion</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex flex-col lg:flex-row">
      {/* Mobile overlays */}
      {sidebarOpen && (
        <div className="fixed inset-0 bg-black/50 z-40 lg:hidden" onClick={() => setSidebarOpen(false)} />
      )}
      {moreMenuOpen && (
        <div className="fixed inset-0 bg-black/50 z-40 lg:hidden" onClick={() => setMoreMenuOpen(false)} />
      )}

      {/* More menu sheet (mobile admin) */}
      {moreMenuOpen && (
        <div className="fixed bottom-16 left-0 right-0 z-50 lg:hidden">
          <div className="mx-3 mb-2 bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-100">
              <p className="text-sm font-semibold text-slate-800">Administration</p>
            </div>
            <nav className="py-1">
              {[
                { to: '/produits', label: 'Produits', icon: Package },
                { to: '/services', label: 'Services', icon: Scissors },
                { to: '/utilisateurs', label: 'Utilisateurs', icon: Users },
              ].map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={() => setMoreMenuOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-4 py-3.5 text-sm font-medium transition-colors active:bg-slate-50 ${
                      isActive ? 'text-indigo-600 bg-indigo-50/50' : 'text-slate-700'
                    }`
                  }
                >
                  <item.icon className="w-5 h-5" />
                  <span className="flex-1">{item.label}</span>
                  <ChevronRight className="w-4 h-4 text-slate-300" />
                </NavLink>
              ))}
            </nav>
            <div className="border-t border-slate-100 py-1">
              <button
                onClick={() => { setMoreMenuOpen(false); handleLogout(); }}
                className="flex items-center gap-3 px-4 py-3.5 text-sm font-medium text-red-600 w-full active:bg-red-50"
              >
                <LogOut className="w-5 h-5" />
                <span>Deconnexion</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Sidebar - mobile slide */}
      <div
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-indigo-700 transform transition-transform duration-300 ease-in-out lg:hidden ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <button onClick={() => setSidebarOpen(false)} className="absolute top-4 right-4 text-white/80 hover:text-white">
          <X className="w-5 h-5" />
        </button>
        {sidebar}
      </div>

      {/* Sidebar - desktop */}
      <div className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-indigo-700">
        {sidebar}
      </div>

      {/* Main content */}
      <div className="flex-1 lg:pl-64 pb-20 lg:pb-0">
        {/* Top bar - mobile */}
        <div className="sticky top-0 z-30 flex items-center justify-between px-4 py-3 bg-white/95 backdrop-blur-sm border-b border-slate-200 lg:hidden">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center">
              <Scissors className="w-4 h-4 text-white" />
            </div>
            <h1 className="text-lg font-bold text-slate-800">SalonCaisse</h1>
          </div>
          <div className="text-right">
            <p className="text-xs font-medium text-slate-700">{user?.fullName || user?.username}</p>
            <p className="text-[10px] text-slate-400">
              {user?.role === 'admin' ? 'Admin' : 'Collaborateur'}
            </p>
          </div>
        </div>

        {/* Page content */}
        <main className="p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>

      {/* Bottom Tab Bar - mobile only */}
      <div className="fixed bottom-0 left-0 right-0 z-30 bg-white/95 backdrop-blur-sm border-t border-slate-200 lg:hidden">
        <nav className="flex items-stretch" style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}>
          {mobileTabs.map((item) => {
            if (item.to === '/more') {
              return (
                <button
                  key="more"
                  onClick={() => setMoreMenuOpen(!moreMenuOpen)}
                  className={`flex-1 flex flex-col items-center justify-center py-2 pt-2.5 gap-0.5 text-[10px] font-medium transition-colors active:bg-slate-50 ${
                    isOnAdminPage || moreMenuOpen ? 'text-indigo-600' : 'text-slate-400'
                  }`}
                >
                  <item.icon className="w-5 h-5" />
                  <span>{item.label}</span>
                </button>
              );
            }
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `flex-1 flex flex-col items-center justify-center py-2 pt-2.5 gap-0.5 text-[10px] font-medium transition-colors active:bg-slate-50 ${
                    isActive ? 'text-indigo-600' : 'text-slate-400'
                  }`
                }
              >
                <item.icon className="w-5 h-5" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
