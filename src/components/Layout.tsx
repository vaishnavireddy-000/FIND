import React, { useState } from 'react';
import {
  BarChart3,
  Bell,
  CheckCircle2,
  Compass,
  HelpCircle,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Moon,
  PlusCircle,
  Search,
  Settings,
  Shield,
  ShieldCheck,
  Sparkles,
  Sun,
  User,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { AppRoute } from '../types';

export function Layout({ children }: { children: React.ReactNode }) {
  const {
    route,
    navigate,
    currentUser,
    isDemoMode,
    isAdmin,
    enterDemoWorkspace,
    logout,
    theme,
    toggleTheme,
    notifications,
    toast,
    clearToast,
  } = useApp();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const unreadCount = notifications.filter((n) => !n.readStatus).length;

  const isPublicPage =
    route === 'landing' || route === 'login' || route === 'register';

  const workspaceNav: Array<{
    route: AppRoute;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }> = [
    { route: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { route: 'report-lost', label: 'Report Lost Item', icon: PlusCircle },
    { route: 'report-found', label: 'Report Found Item', icon: Compass },
    { route: 'browse-lost', label: 'Browse Lost', icon: Search },
    { route: 'browse-found', label: 'Browse Found', icon: Search },
    { route: 'matches', label: 'AI Match Results', icon: Sparkles },
    { route: 'verification', label: 'Verification', icon: ShieldCheck },
    { route: 'messages', label: 'Messages', icon: MessageSquare },
    {
      route: 'notifications',
      label: 'Notifications',
      icon: Bell,
      badge: unreadCount > 0 ? unreadCount : undefined,
    },
    { route: 'recovery', label: 'Recovery Tracking', icon: CheckCircle2 },
    { route: 'analytics', label: 'Analytics', icon: BarChart3 },
    ...(isAdmin ? [{ route: 'admin' as AppRoute, label: 'Admin Console', icon: Shield }] : []),
    { route: 'profile', label: 'Profile', icon: User },
    { route: 'settings', label: 'Settings', icon: Settings },
    { route: 'help', label: 'Help & Support', icon: HelpCircle },
  ];

  return (
    <div className="min-h-screen bg-[#FAF8F5] dark:bg-[#0A0A0C] text-[#111114] dark:text-[#F5F2EB] flex flex-col">
      {/* Strict 3-Zone Top Bar */}
      <header className="sticky top-0 z-30 bg-[#FAF8F5]/95 dark:bg-[#0A0A0C]/95 backdrop-blur border-b border-[#E7E2D8] dark:border-[#272522]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single text element wordmark */}
          <button
            type="button"
            onClick={() => navigate('landing')}
            className="text-lg font-bold tracking-tight text-[#141418] dark:text-[#E5C98B] whitespace-nowrap shrink-0 cursor-pointer"
          >
            FINDIT AI
          </button>

          {/* Zone 2: 4–5 single-line navigation links */}
          <nav
            aria-label="Primary Navigation"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-stone-600 dark:text-stone-300"
          >
            <button
              type="button"
              onClick={() => navigate('browse-lost')}
              className="hover:text-[#111114] dark:hover:text-[#E5C98B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Lost Items
            </button>
            <button
              type="button"
              onClick={() => navigate('browse-found')}
              className="hover:text-[#111114] dark:hover:text-[#E5C98B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Found Items
            </button>
            <button
              type="button"
              onClick={() => navigate(currentUser ? 'matches' : 'landing')}
              className="hover:text-[#111114] dark:hover:text-[#E5C98B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              AI Matching
            </button>
            <button
              type="button"
              onClick={() => navigate('help')}
              className="hover:text-[#111114] dark:hover:text-[#E5C98B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Support
            </button>
          </nav>

          {/* Zone 3: 1 Primary Action (plus mobile menu drawer toggle on small screens) */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() =>
                navigate(currentUser ? 'dashboard' : 'login')
              }
              className="px-4 py-2 text-sm font-semibold bg-[#141418] text-[#E5C98B] hover:bg-[#232329] dark:bg-[#D4AF6A] dark:text-[#0A0A0C] dark:hover:bg-[#E2C282] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {currentUser ? 'Open Workspace' : 'Sign In'}
            </button>
            <button
              type="button"
              aria-label="Toggle navigation menu"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="md:hidden p-2 rounded-lg border border-[#E7E2D8] dark:border-[#272522] text-[#111114] dark:text-[#F5F2EB]"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </header>

      {/* Global Feedback Banner */}
      {toast && (
        <div
          role="status"
          className="border-b border-[#E7E2D8] dark:border-[#272522] bg-white dark:bg-[#121216] px-4 py-2.5"
        >
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-4 text-sm">
            <span
              className={
                toast.tone === 'error'
                  ? 'text-red-600 dark:text-red-400 font-medium'
                  : toast.tone === 'warning'
                    ? 'text-amber-600 dark:text-amber-400 font-medium'
                    : toast.tone === 'success'
                      ? 'text-green-600 dark:text-green-400 font-medium'
                      : 'text-[#8A6623] dark:text-[#E5C98B] font-medium'
              }
            >
              {toast.text}
            </span>
            <button
              type="button"
              onClick={clearToast}
              aria-label="Dismiss notification banner"
              className="text-stone-400 hover:text-stone-700 dark:hover:text-stone-200 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-white dark:bg-[#121216] border-b border-[#E7E2D8] dark:border-[#272522] px-4 py-4 space-y-2">
          {workspaceNav.map((item) => (
            <button
              key={item.route}
              type="button"
              onClick={() => {
                navigate(item.route);
                setMobileMenuOpen(false);
              }}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium ${
                route === item.route
                  ? 'bg-[#141418] text-[#E5C98B] dark:bg-[#D4AF6A] dark:text-[#0A0A0C]'
                  : 'text-stone-700 dark:text-stone-200 hover:bg-[#F4F1EA] dark:hover:bg-[#1C1C22]'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <item.icon className="w-4 h-4" />
                {item.label}
              </span>
              {item.badge !== undefined && (
                <span className="font-mono text-xs tabular-nums">{item.badge}</span>
              )}
            </button>
          ))}
          {isDemoMode && (
            <div className="pt-2 border-t border-[#E7E2D8] dark:border-[#272522] space-y-1.5">
              <div className="text-xs font-medium text-stone-500 dark:text-stone-400 px-1">
                Switch Demo Role
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    enterDemoWorkspace('demo-claimant');
                    setMobileMenuOpen(false);
                  }}
                  className={`px-2 py-1.5 text-xs rounded-md font-medium ${
                    currentUser?.id === 'demo-claimant'
                      ? 'bg-[#141418] text-[#E5C98B] dark:bg-[#D4AF6A] dark:text-[#0A0A0C]'
                      : 'bg-[#F4F1EA] dark:bg-[#1C1C22] text-stone-600 dark:text-stone-300'
                  }`}
                >
                  Owner
                </button>
                <button
                  type="button"
                  onClick={() => {
                    enterDemoWorkspace('demo-finder');
                    setMobileMenuOpen(false);
                  }}
                  className={`px-2 py-1.5 text-xs rounded-md font-medium ${
                    currentUser?.id === 'demo-finder'
                      ? 'bg-[#141418] text-[#E5C98B] dark:bg-[#D4AF6A] dark:text-[#0A0A0C]'
                      : 'bg-[#F4F1EA] dark:bg-[#1C1C22] text-stone-600 dark:text-stone-300'
                  }`}
                >
                  Finder
                </button>
                <button
                  type="button"
                  onClick={() => {
                    enterDemoWorkspace('demo-admin');
                    setMobileMenuOpen(false);
                  }}
                  className={`px-2 py-1.5 text-xs rounded-md font-medium ${
                    currentUser?.id === 'demo-admin'
                      ? 'bg-[#141418] text-[#E5C98B] dark:bg-[#D4AF6A] dark:text-[#0A0A0C]'
                      : 'bg-[#F4F1EA] dark:bg-[#1C1C22] text-stone-600 dark:text-stone-300'
                  }`}
                >
                  Admin
                </button>
              </div>
            </div>
          )}
          <div className="pt-2 border-t border-[#E7E2D8] dark:border-[#272522] flex items-center justify-between">
            <button
              type="button"
              onClick={toggleTheme}
              className="flex items-center gap-2 text-sm text-stone-600 dark:text-stone-300 px-3 py-2"
            >
              {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
              {theme === 'light' ? 'Dark Mode' : 'Light Mode'}
            </button>
            {currentUser && (
              <button
                type="button"
                onClick={logout}
                className="flex items-center gap-2 text-sm text-red-600 dark:text-red-400 px-3 py-2"
              >
                <LogOut className="w-4 h-4" />
                Sign Out
              </button>
            )}
          </div>
        </div>
      )}

      {/* Main Content Area */}
      {isPublicPage ? (
        <main className="flex-1">{children}</main>
      ) : (
        <div className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 flex flex-col lg:flex-row gap-6">
          {/* Desktop Workspace Sidebar */}
          <aside className="hidden lg:flex lg:w-64 shrink-0 flex-col justify-between bg-white dark:bg-[#121216] border border-[#E7E2D8] dark:border-[#272522] rounded-xl p-4 h-fit sticky top-22">
            <div className="space-y-1">
              {currentUser && (
                <div className="pb-3 mb-3 border-b border-[#E7E2D8] dark:border-[#272522]">
                  <div className="text-sm font-semibold text-[#111114] dark:text-[#F5F2EB] truncate">
                    {currentUser.name}
                  </div>
                  <div className="text-xs text-stone-500 dark:text-stone-400 truncate">
                    {isDemoMode ? 'Demo Workspace' : currentUser.email} · {currentUser.role}
                  </div>
                </div>
              )}

              {workspaceNav.map((item) => {
                const active = route === item.route;
                return (
                  <button
                    key={item.route}
                    type="button"
                    onClick={() => navigate(item.route)}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#141418] text-[#E5C98B] dark:bg-[#D4AF6A] dark:text-[#0A0A0C]'
                        : 'text-stone-700 dark:text-stone-300 hover:bg-[#F4F1EA] dark:hover:bg-[#1C1C22]'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 truncate">
                      <item.icon className="w-4 h-4 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {item.badge !== undefined && (
                      <span
                        className={`text-xs font-mono tabular-nums ${
                          active ? 'text-[#E5C98B] dark:text-[#0A0A0C]' : 'text-[#8A6623] dark:text-[#E5C98B]'
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="pt-4 mt-4 border-t border-[#E7E2D8] dark:border-[#272522] space-y-2">
              {isDemoMode && (
                <div className="space-y-1">
                  <div className="text-xs font-medium text-stone-500 dark:text-stone-400 px-1">
                    Switch Demo Role
                  </div>
                  <div className="grid grid-cols-3 gap-1">
                    <button
                      type="button"
                      onClick={() => enterDemoWorkspace('demo-claimant')}
                      className={`px-2 py-1 text-xs rounded-md font-medium cursor-pointer ${
                        currentUser?.id === 'demo-claimant'
                          ? 'bg-[#141418] text-[#E5C98B] dark:bg-[#D4AF6A] dark:text-[#0A0A0C]'
                          : 'bg-[#F4F1EA] dark:bg-[#1C1C22] text-stone-600 dark:text-stone-300'
                      }`}
                    >
                      Owner
                    </button>
                    <button
                      type="button"
                      onClick={() => enterDemoWorkspace('demo-finder')}
                      className={`px-2 py-1 text-xs rounded-md font-medium cursor-pointer ${
                        currentUser?.id === 'demo-finder'
                          ? 'bg-[#141418] text-[#E5C98B] dark:bg-[#D4AF6A] dark:text-[#0A0A0C]'
                          : 'bg-[#F4F1EA] dark:bg-[#1C1C22] text-stone-600 dark:text-stone-300'
                      }`}
                    >
                      Finder
                    </button>
                    <button
                      type="button"
                      onClick={() => enterDemoWorkspace('demo-admin')}
                      className={`px-2 py-1 text-xs rounded-md font-medium cursor-pointer ${
                        currentUser?.id === 'demo-admin'
                          ? 'bg-[#141418] text-[#E5C98B] dark:bg-[#D4AF6A] dark:text-[#0A0A0C]'
                          : 'bg-[#F4F1EA] dark:bg-[#1C1C22] text-stone-600 dark:text-stone-300'
                      }`}
                    >
                      Admin
                    </button>
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={toggleTheme}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium text-stone-600 dark:text-stone-300 hover:bg-[#F4F1EA] dark:hover:bg-[#1C1C22] cursor-pointer"
              >
                {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
                <span>{theme === 'light' ? 'Dark Mode' : 'Light Mode'}</span>
              </button>

              {currentUser ? (
                <button
                  type="button"
                  onClick={logout}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Sign Out</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => navigate('login')}
                  className="w-full flex items-center justify-center px-3 py-2 rounded-lg text-sm font-semibold bg-[#141418] text-[#E5C98B] hover:bg-[#232329] dark:bg-[#D4AF6A] dark:text-[#0A0A0C] dark:hover:bg-[#E2C282] cursor-pointer"
                >
                  Sign In
                </button>
              )}
            </div>
          </aside>

          <main className="flex-1 min-w-0">{children}</main>
        </div>
      )}

      {/* Quiet Footer */}
      <footer className="border-t border-[#E7E2D8] dark:border-[#272522] bg-white dark:bg-[#0A0A0C] py-8 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-sm text-stone-500 dark:text-stone-400">
          <div>
            <span className="font-semibold text-[#111114] dark:text-[#E5C98B]">FINDIT AI</span>
            <span className="mx-2" aria-hidden="true">·</span>
            <span>Lost Something? Let AI Find It.</span>
          </div>
          <div className="flex flex-wrap items-center gap-6">
            <button type="button" onClick={() => navigate('browse-lost')} className="hover:text-[#111114] dark:hover:text-[#E5C98B] cursor-pointer">
              Lost Catalog
            </button>
            <button type="button" onClick={() => navigate('browse-found')} className="hover:text-[#111114] dark:hover:text-[#E5C98B] cursor-pointer">
              Found Catalog
            </button>
            <button type="button" onClick={() => navigate('help')} className="hover:text-[#111114] dark:hover:text-[#E5C98B] cursor-pointer">
              Safety Guidelines
            </button>
            <button type="button" onClick={toggleTheme} className="hover:text-[#111114] dark:hover:text-[#E5C98B] cursor-pointer">
              {theme === 'light' ? 'Switch to Dark' : 'Switch to Light'}
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
