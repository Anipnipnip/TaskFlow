import React, { useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  CheckSquare,
  FolderKanban,
  Kanban,
  LayoutDashboard,
  Menu,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Sparkles,
  Sun,
  X,
} from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { useTheme } from '../hooks/useTheme';

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/projects', label: 'Projects', icon: FolderKanban },
  { to: '/tasks', label: 'Tasks', icon: CheckSquare },
  { to: '/kanban', label: 'Kanban Board', icon: Kanban },
];

export const MainLayout: React.FC = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const { isDark, toggleDark, isGlass, toggleGlass } = useTheme();
  const location = useLocation();

  const pageTitle =
    NAV_ITEMS.find((item) =>
      item.to === '/' ? location.pathname === '/' : location.pathname.startsWith(item.to)
    )?.label || 'TaskFlow';

  const surfaceClass = isGlass
    ? 'bg-white/75 dark:bg-zinc-900/70 backdrop-blur-xl border-zinc-200/80 dark:border-zinc-800/80'
    : 'bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800';

  return (
    <div className="relative min-h-screen flex bg-[#F5F4F0] dark:bg-[#0B0C0F] bg-dot-pattern text-zinc-900 dark:text-zinc-100 transition-colors duration-300">
      {/* Subtle ambient glow for glassmorphism */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-32 left-1/4 h-96 w-96 rounded-full bg-teal-500/10 dark:bg-teal-500/10 blur-3xl" />
        <div className="absolute bottom-0 right-1/5 h-96 w-96 rounded-full bg-amber-500/10 dark:bg-amber-500/5 blur-3xl" />
      </div>

      {/* Mobile backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-zinc-950/40 backdrop-blur-sm lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex flex-col border-r transition-all duration-300 lg:static lg:translate-x-0 ${surfaceClass} ${
          collapsed ? 'w-[76px]' : 'w-64'
        } ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}
      >
        <div className="flex items-center justify-between h-16 px-4 border-b border-zinc-200/70 dark:border-zinc-800/70">
          <BrandLogo collapsed={collapsed} />
          <button
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
            aria-label="Close navigation"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 px-3 py-5 space-y-1.5">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              onClick={() => setSidebarOpen(false)}
              title={collapsed ? label : undefined}
              className={({ isActive }) =>
                `group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-200 ${
                  collapsed ? 'justify-center' : ''
                } ${
                  isActive
                    ? 'bg-zinc-900 text-white dark:bg-teal-500/15 dark:text-teal-300 dark:ring-1 dark:ring-teal-500/30 shadow-sm'
                    : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-200/60 dark:hover:bg-zinc-800/70 hover:text-zinc-900 dark:hover:text-zinc-100'
                }`
              }
            >
              <Icon className="h-4 w-4 shrink-0 transition-transform duration-200 group-hover:scale-105" />
              {!collapsed && <span className="truncate">{label}</span>}
            </NavLink>
          ))}
        </nav>

        <div className="p-3 border-t border-zinc-200/70 dark:border-zinc-800/70 space-y-2">
          {!collapsed && (
            <div className="rounded-xl bg-zinc-100/80 dark:bg-zinc-800/50 p-3 text-[11px] text-zinc-500 dark:text-zinc-400">
              <div className="font-semibold text-zinc-700 dark:text-zinc-300">Services Mesh</div>
              <div className="mt-1 font-mono text-[10px] leading-relaxed">
                GW :8080 · Task :8081 · Proj :8082
              </div>
            </div>
          )}

          <button
            onClick={() => setCollapsed((c) => !c)}
            className="hidden lg:flex w-full items-center justify-center gap-2 rounded-xl border border-zinc-200/80 dark:border-zinc-800 px-3 py-2 text-xs font-medium text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? (
              <PanelLeftOpen className="h-4 w-4" />
            ) : (
              <>
                <PanelLeftClose className="h-4 w-4" />
                <span>Collapse</span>
              </>
            )}
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="relative z-10 flex-1 flex flex-col min-w-0">
        <header
          className={`sticky top-0 z-20 h-16 border-b px-4 sm:px-6 flex items-center justify-between transition-colors duration-300 ${surfaceClass}`}
        >
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden rounded-lg p-2 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800"
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </button>
            <h1 className="text-lg font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
              {pageTitle}
            </h1>
          </div>

          <div className="flex items-center gap-2.5">
            {/* Glass / Translucent Surface Toggle */}
            <button
              type="button"
              onClick={toggleGlass}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium border transition-all duration-200 active:scale-95 ${
                isGlass
                  ? 'bg-teal-500/10 text-teal-700 dark:text-teal-300 border-teal-500/30'
                  : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 border-zinc-200 dark:border-zinc-700'
              }`}
              title="Toggle translucent glass surfaces"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{isGlass ? 'Glass On' : 'Solid'}</span>
            </button>

            {/* Dark / Light Theme Toggle */}
            <button
              type="button"
              onClick={toggleDark}
              className="relative inline-flex h-8 w-14 items-center rounded-full border border-zinc-300 dark:border-zinc-700 bg-zinc-200/80 dark:bg-zinc-800 p-1 transition-colors duration-300"
              aria-label="Toggle dark mode"
              title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            >
              <span
                className={`flex h-6 w-6 items-center justify-center rounded-full bg-white dark:bg-zinc-950 text-amber-500 dark:text-teal-400 shadow-sm transition-transform duration-300 ${
                  isDark ? 'translate-x-6' : 'translate-x-0'
                }`}
              >
                {isDark ? <Moon className="h-3.5 w-3.5" /> : <Sun className="h-3.5 w-3.5" />}
              </span>
            </button>

            <span className="hidden md:inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-2.5 py-1 font-mono text-[11px] font-medium text-emerald-700 dark:text-emerald-300 border border-emerald-500/20">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Local
            </span>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
