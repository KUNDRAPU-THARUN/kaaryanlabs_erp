import React, { useRef, useState } from 'react';
import {
  Bell,
  BookOpen,
  Building2,
  Check,
  ChevronDown,
  Dumbbell,
  Eye,
  EyeOff,
  LayoutGrid,
  LogOut,
  Moon,
  RefreshCw,
  RotateCcw,
  Search,
  Sun,
  UtensilsCrossed,
} from 'lucide-react';
import { useERP } from '@/context/ERPContext';
import { UserRole, WorkspaceId } from '@/types/erp';
import { getTabsForView } from './workspaceTabs';
import { useDismissable } from '@/utils/useDismissable';

const WORKSPACES: { id: WorkspaceId; label: string; short: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'library', label: 'Library Workspace', short: 'Library', icon: BookOpen },
  { id: 'sports', label: 'Sports & Fitness Workspace', short: 'Sports', icon: Dumbbell },
  { id: 'hostel', label: 'Hostel Warden Workspace', short: 'Hostel', icon: Building2 },
  { id: 'mess', label: 'Mess & Dining Workspace', short: 'Mess', icon: UtensilsCrossed },
  { id: 'central', label: 'Central 360° & No-Dues', short: 'Central 360°', icon: LayoutGrid },
];

const ROLES: UserRole[] = [
  'Chief Librarian',
  'Sports Director',
  'Hostel Warden',
  'Mess Manager',
  'University Dean / Admin',
  'Student Portal',
];

export function TopHeader() {
  const {
    activeWorkspace,
    setActiveWorkspace,
    activeTab,
    setActiveTab,
    viewMode,
    loginUser,
    switchRole,
    logout,
    theme,
    toggleTheme,
    privacyMode,
    togglePrivacyMode,
    lastSyncedAt,
    triggerSync,
    notifications,
    markNotificationRead,
    markAllNotificationsRead,
    setSearchOpen,
    resetDemoData,
    activeScenario,
    applyDemoScenario,
  } = useERP();

  const [wsOpen, setWsOpen] = useState(false);
  const [themeOpen, setThemeOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const wsMenuRef = useRef<HTMLDivElement>(null);
  const themeMenuRef = useRef<HTMLDivElement>(null);
  const notifMenuRef = useRef<HTMLDivElement>(null);
  const profileMenuRef = useRef<HTMLDivElement>(null);

  const currentWs = WORKSPACES.find((w) => w.id === activeWorkspace) ?? WORKSPACES[0];
  const WsIcon = currentWs.icon;
  const navTabs = getTabsForView(activeWorkspace, viewMode);
  const unreadCount = notifications.filter((n) => !n.read).length;

  const closeAllMenus = () => {
    setWsOpen(false);
    setThemeOpen(false);
    setNotifOpen(false);
    setProfileOpen(false);
  };

  useDismissable(wsOpen, () => setWsOpen(false), wsMenuRef);
  useDismissable(themeOpen, () => setThemeOpen(false), themeMenuRef);
  useDismissable(notifOpen, () => setNotifOpen(false), notifMenuRef);
  useDismissable(profileOpen, () => setProfileOpen(false), profileMenuRef);

  return (
    <>
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-[#1E293B] bg-[#0F172A] px-3 text-[#F8FAFC] dark:border-[#444444] dark:bg-[#1C1C1C] dark:text-[#E0E0E0] sm:px-5 xl:grid xl:h-[68px] xl:grid-cols-[1fr_auto_1fr] xl:px-6">
        {/* LEFT: Brand Icon + Workspace Title + Switcher */}
        <div ref={wsMenuRef} className="relative flex items-center gap-2.5">
          <button
            type="button"
            aria-label={`Switch ERP workspace (current: ${currentWs.label})`}
            aria-expanded={wsOpen}
            onClick={() => {
              const next = !wsOpen;
              closeAllMenus();
              setWsOpen(next);
            }}
            className="flex items-center gap-2.5 rounded-lg px-1.5 py-1 transition hover:bg-white/10"
            title="Switch ERP Workspace"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#2563EB] text-white shadow-sm">
              <WsIcon className="h-4 w-4" />
            </span>
            <span className="hidden text-left sm:block">
              <span className="flex items-center gap-1.5 text-sm font-semibold tracking-tight text-white">
                {currentWs.label}
                <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
              </span>
              <span className="block text-[10px] font-medium text-slate-400">
                Kaaryan Labs University ERP
              </span>
            </span>
          </button>

          {wsOpen && (
            <div className="absolute left-0 top-12 z-50 w-72 rounded-xl border border-edge bg-card p-1.5 text-ink-primary shadow-elevated">
              <div className="px-2.5 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
                Switch Campus Workspace
              </div>
              {WORKSPACES.map((ws) => {
                const Icon = ws.icon;
                const selected = ws.id === activeWorkspace;
                return (
                  <button
                    key={ws.id}
                    type="button"
                    onClick={() => {
                      setActiveWorkspace(ws.id);
                      setWsOpen(false);
                    }}
                    className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-xs font-medium transition ${
                      selected
                        ? 'bg-accent-tint text-accent-primary'
                        : 'text-ink-primary hover:bg-subtle'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon className="h-4 w-4" />
                      {ws.label}
                    </span>
                    {selected && <Check className="h-3.5 w-3.5" />}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* CENTER (Desktop xl): Floating Pill Nav (.u-navfab) */}
        <nav
          aria-label="Workspace navigation"
          className="u-navfab hidden xl:flex items-center gap-1 rounded-full bg-white p-1 text-slate-700 shadow-elevated dark:bg-[#2A2A2A] dark:text-[#E0E0E0]"
        >
          {navTabs.map((tab) => {
            const Icon = tab.icon;
            const active = tab.id === activeTab;
            return (
              <button
                key={tab.id}
                type="button"
                aria-label={tab.label}
                aria-current={active ? 'page' : undefined}
                onClick={() => setActiveTab(tab.id)}
                title={tab.label}
                className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs transition-all ${
                  active
                    ? 'bg-slate-100 font-semibold text-slate-900 shadow-subtle dark:bg-[#3A3A3A] dark:text-white'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-[#363636] dark:hover:text-white'
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                {active && <span className="whitespace-nowrap">{tab.label}</span>}
              </button>
            );
          })}
        </nav>

        {/* RIGHT: Utility Controls */}
        <div className="flex items-center justify-end gap-1.5 sm:gap-2">
          {/* Quick Search shortcut */}
          <button
            type="button"
            aria-label="Quick Search (Ctrl+K)"
            onClick={() => setSearchOpen(true)}
            className="hidden shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-slate-700 bg-slate-800/70 px-2.5 py-1.5 text-[11px] font-medium text-slate-300 transition hover:bg-slate-800 hover:text-white md:inline-flex"
            title="Quick Search (Ctrl+K)"
          >
            <Search className="h-3.5 w-3.5 shrink-0" />
            <span className="hidden lg:inline">Search</span>
            <kbd className="whitespace-nowrap rounded bg-slate-700 px-1.5 py-0.5 text-[10px] text-slate-200">
              Ctrl K
            </kbd>
          </button>

          {/* Privacy Shield Toggle */}
          <button
            type="button"
            aria-label={privacyMode ? 'Disable privacy mask' : 'Enable privacy mask'}
            aria-pressed={privacyMode}
            onClick={togglePrivacyMode}
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-[11px] font-medium transition ${
              privacyMode
                ? 'border-blue-400/50 bg-[#2563EB]/25 text-blue-200'
                : 'border-slate-700 bg-slate-800/60 text-slate-300 hover:bg-slate-800 hover:text-white'
            }`}
            title="Mask student PII & financial amounts"
          >
            {privacyMode ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            <span className="hidden sm:inline">Privacy</span>
          </button>

          {/* Sync Button */}
          <button
            type="button"
            aria-label={`Sync ERP records (${lastSyncedAt})`}
            onClick={triggerSync}
            className="hidden h-8 w-8 items-center justify-center rounded-full border border-slate-700 bg-slate-800/60 text-slate-300 transition hover:bg-slate-800 hover:text-white sm:inline-flex"
            title={lastSyncedAt}
          >
            <RefreshCw className="h-3.5 w-3.5" />
          </button>

          {/* Theme Switcher */}
          <div ref={themeMenuRef} className="relative">
            <button
              type="button"
              aria-label={`Theme mode (current: ${theme})`}
              aria-expanded={themeOpen}
              onClick={() => {
                const next = !themeOpen;
                closeAllMenus();
                setThemeOpen(next);
              }}
              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-slate-700 bg-slate-800/60 text-slate-300 transition hover:bg-slate-800 hover:text-white"
              title="Theme mode"
            >
              {theme === 'dark' ? <Moon className="h-3.5 w-3.5" /> : <Sun className="h-3.5 w-3.5" />}
            </button>
            {themeOpen && (
              <div className="absolute right-0 top-10 z-50 w-36 rounded-xl border border-edge bg-card p-1 text-ink-primary shadow-elevated">
                <button
                  type="button"
                  onClick={() => {
                    if (theme !== 'light') toggleTheme();
                    setThemeOpen(false);
                  }}
                  className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-medium hover:bg-subtle"
                >
                  <span className="flex items-center gap-2">
                    <Sun className="h-3.5 w-3.5" /> Light
                  </span>
                  {theme === 'light' && <Check className="h-3.5 w-3.5 text-accent-primary" />}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (theme !== 'dark') toggleTheme();
                    setThemeOpen(false);
                  }}
                  className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-medium hover:bg-subtle"
                >
                  <span className="flex items-center gap-2">
                    <Moon className="h-3.5 w-3.5" /> Dark
                  </span>
                  {theme === 'dark' && <Check className="h-3.5 w-3.5 text-accent-primary" />}
                </button>
              </div>
            )}
          </div>

          {/* Notifications Bell */}
          <div ref={notifMenuRef} className="relative">
            <button
              type="button"
              aria-label={`Notifications (${unreadCount} unread)`}
              aria-expanded={notifOpen}
              onClick={() => {
                const next = !notifOpen;
                closeAllMenus();
                setNotifOpen(next);
              }}
              className="relative inline-flex h-8 w-8 items-center justify-center rounded-full border border-slate-700 bg-slate-800/60 text-slate-300 transition hover:bg-slate-800 hover:text-white"
              title="Notifications"
            >
              <Bell className="h-3.5 w-3.5" />
              {unreadCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#2563EB] px-1 text-[10px] font-bold text-white">
                  {unreadCount}
                </span>
              )}
            </button>
            {notifOpen && (
              <div className="absolute -right-11 top-10 z-50 w-[min(22rem,calc(100vw-24px))] rounded-xl border border-edge bg-card p-3 text-ink-primary shadow-elevated sm:right-0 sm:w-96">
                <div className="mb-2 flex items-center justify-between border-b border-edge pb-2">
                  <span className="text-xs font-semibold">Unified ERP Notifications</span>
                  <button
                    type="button"
                    onClick={markAllNotificationsRead}
                    className="text-[11px] font-medium text-accent-primary hover:underline"
                  >
                    Mark all read
                  </button>
                </div>
                <div className="max-h-72 space-y-2 overflow-y-auto">
                  {notifications.map((n) => (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() => {
                        markNotificationRead(n.id);
                        if (n.targetModule) setActiveWorkspace(n.targetModule);
                        setNotifOpen(false);
                      }}
                      className={`block w-full rounded-lg border p-2.5 text-left transition ${
                        n.read ? 'border-edge bg-card opacity-75' : 'border-accent-border bg-accent-tint'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-accent-primary">
                          {n.sourceModule}
                        </span>
                        <span className="text-[10px] text-ink-muted">{n.timestamp}</span>
                      </div>
                      <div className="mt-0.5 text-xs font-semibold text-ink-primary">{n.title}</div>
                      <div className="mt-0.5 text-[11px] text-ink-secondary">{n.message}</div>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* User Profile & Role Switcher Pill */}
          <div ref={profileMenuRef} className="relative">
            <button
              type="button"
              aria-label={`Profile and role switcher (${loginUser.name} · ${loginUser.role})`}
              aria-expanded={profileOpen}
              onClick={() => {
                const next = !profileOpen;
                closeAllMenus();
                setProfileOpen(next);
              }}
              className="flex shrink-0 items-center gap-2.5 rounded-full border border-slate-700 bg-slate-800/70 p-1 pr-2.5 transition hover:bg-slate-800 md:pr-3"
            >
              <span className="relative flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#2563EB] text-[11px] font-bold text-white">
                {loginUser.initials}
                <span className="absolute bottom-0 right-0 h-2 w-2 rounded-full border border-[#0F172A] bg-emerald-400" />
              </span>
              <span className="hidden whitespace-nowrap text-left md:block">
                <span className="block text-[11px] font-semibold leading-tight text-white">
                  {loginUser.name}
                </span>
                <span className="block text-[10px] leading-tight text-slate-400">
                  {loginUser.role}
                </span>
              </span>
              <ChevronDown className="hidden h-3 w-3 shrink-0 text-slate-400 md:block" />
            </button>

            {profileOpen && (
              <div className="absolute right-0 top-11 z-50 w-64 rounded-xl border border-edge bg-card p-2 text-ink-primary shadow-elevated">
                <div className="border-b border-edge px-2.5 pb-2 pt-1">
                  <div className="text-xs font-semibold text-ink-primary">{loginUser.name}</div>
                  <div className="text-[11px] text-ink-secondary">
                    ID: {loginUser.id} · {lastSyncedAt}
                  </div>
                </div>
                <div className="py-1.5">
                  <div className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
                    Pitch Role Switcher (RBAC)
                  </div>
                  {ROLES.map((role) => (
                    <button
                      key={role}
                      type="button"
                      onClick={() => {
                        switchRole(role);
                        setProfileOpen(false);
                      }}
                      className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-xs ${
                        loginUser.role === role
                          ? 'bg-accent-tint font-semibold text-accent-primary'
                          : 'hover:bg-subtle'
                      }`}
                    >
                      <span>{role}</span>
                      {loginUser.role === role && <Check className="h-3.5 w-3.5" />}
                    </button>
                  ))}
                </div>
                <div className="border-t border-edge py-1.5">
                  <div className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
                    Demo Scenarios
                  </div>
                  {(
                    [
                      { id: 'default' as const, label: 'Default Campus Day' },
                      { id: 'graduation' as const, label: 'Graduation No-Dues Rush' },
                      { id: 'exam' as const, label: 'Exam Week Surge' },
                    ]
                  ).map((sc) => (
                    <button
                      key={sc.id}
                      type="button"
                      onClick={() => {
                        applyDemoScenario(sc.id);
                        setProfileOpen(false);
                      }}
                      className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-xs ${
                        activeScenario === sc.id
                          ? 'bg-accent-tint font-semibold text-accent-primary'
                          : 'hover:bg-subtle'
                      }`}
                    >
                      <span>{sc.label}</span>
                      {activeScenario === sc.id && <Check className="h-3.5 w-3.5" />}
                    </button>
                  ))}
                </div>
                <div className="border-t border-edge pt-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      resetDemoData();
                      setProfileOpen(false);
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs text-ink-secondary hover:bg-subtle hover:text-ink-primary"
                  >
                    <RotateCcw className="h-3.5 w-3.5" /> Reset Demo Data
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      logout();
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs text-status-danger-text hover:bg-status-danger-bg"
                  >
                    <LogOut className="h-3.5 w-3.5" /> View Login Screen
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* MOBILE / TABLET (<1280px): Fixed Bottom Floating Pill Nav (.u-navfab) */}
      <nav
        aria-label="Mobile workspace navigation"
        className="u-navfab no-scrollbar fixed bottom-3 left-1/2 z-40 flex max-w-[calc(100vw-24px)] -translate-x-1/2 items-center gap-1 overflow-x-auto rounded-full border border-edge bg-card p-1 shadow-elevated xl:hidden"
      >
        {navTabs.map((tab) => {
          const Icon = tab.icon;
          const active = tab.id === activeTab;
          return (
            <button
              key={tab.id}
              type="button"
              aria-label={tab.label}
              aria-current={active ? 'page' : undefined}
              title={tab.label}
              onClick={() => setActiveTab(tab.id)}
              className={`flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs transition-all ${
                active
                  ? 'bg-accent-primary font-semibold text-white shadow-subtle'
                  : 'text-ink-secondary hover:bg-subtle hover:text-ink-primary'
              }`}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" />
              {active && <span className="whitespace-nowrap">{tab.label}</span>}
            </button>
          );
        })}
      </nav>
    </>
  );
}
