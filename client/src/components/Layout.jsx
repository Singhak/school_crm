import React, { useEffect, useState } from 'react';
import Sidebar, { NAV_ITEMS } from './Sidebar';
import BellIcon from './BellIcon';
import {
  ClipboardListIcon,
  HomeIcon,
  MenuIcon,
  MoonIcon,
  MoreHorizontalIcon,
  SearchIcon,
  SunIcon,
  UsersIcon,
  WalletIcon,
} from './Icons';
import { useTheme } from '../context/ThemeContext';
import { demoSwitchRole } from '../services/authService';

const SIDEBAR_STORAGE_KEY = 'sidebar-collapsed';

function getInitialCollapsed() {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(SIDEBAR_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

const MOBILE_BOTTOM_TABS = [
  { id: 'dashboard', label: 'Home', Icon: HomeIcon, matchIds: ['dashboard'] },
  { id: 'enquiries', label: 'Enquiry', Icon: ClipboardListIcon, matchIds: ['enquiries'] },
  { id: 'students', label: 'Students', Icon: UsersIcon, matchIds: ['students'] },
  {
    id: 'fee-collect',
    label: 'Fees',
    Icon: WalletIcon,
    matchIds: ['fees', 'fee-collect', 'fee-ledger', 'fee-due', 'fee-report'],
  },
];

export default function Layout({
  activeTab,
  onSelectTab,
  topbarSearch,
  onTopbarSearchChange,
  onTopbarSearchSubmit,
  userRole = '',
  extraRoles = [],
  children,
}) {
  const { isDark, toggleTheme } = useTheme();
  const [collapsed, setCollapsed] = useState(getInitialCollapsed);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [switchingRole, setSwitchingRole] = useState(false);

  const storedUser = (() => {
    try {
      const raw = window.localStorage.getItem('user');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  })();

  const isDemoUser =
    Boolean(storedUser) &&
    (storedUser.email === 'admin@school.com' ||
      storedUser.mobile === '9999999999' ||
      storedUser.id === 'demo-admin-1');

  async function handleDemoRoleSwitch(nextRole) {
    if (!nextRole || switchingRole) return;
    setSwitchingRole(true);
    try {
      const res = await demoSwitchRole(nextRole);
      const data = (res && res.data) || {};
      if (data.token) {
        window.localStorage.setItem('token', data.token);
      }
      if (data.refreshToken) {
        window.localStorage.setItem('refreshToken', data.refreshToken);
      }
      if (data.user) {
        window.localStorage.setItem('user', JSON.stringify(data.user));
      }
      window.location.replace(data.redirectTo || '/dashboard');
    } catch {
      setSwitchingRole(false);
    }
  }

  useEffect(() => {
    try {
      window.localStorage.setItem(SIDEBAR_STORAGE_KEY, String(collapsed));
    } catch {
      // Ignore storage errors
    }
  }, [collapsed]);

  const currentNav = NAV_ITEMS.find((item) => item.id === activeTab) || NAV_ITEMS[0];
  const isBottomTabMatched = MOBILE_BOTTOM_TABS.some((tab) =>
    tab.matchIds.includes(activeTab)
  );

  function handleSelect(tabId) {
    onSelectTab(tabId);
    setMobileMenuOpen(false);
  }

  return (
    <div className="min-h-screen bg-[var(--bg-app)] text-[var(--text-primary)] flex transition-colors duration-200">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={handleSelect}
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed((prev) => !prev)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        userRole={userRole}
        extraRoles={extraRoles}
      />

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Topbar 64px */}
        <header className="print:hidden sticky top-0 z-30 h-16 bg-[var(--bg-card)] border-b border-[var(--border-color)] px-4 md:px-6 flex items-center justify-between gap-3 transition-colors duration-200">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="md:hidden h-10 w-10 rounded-[10px] border border-[var(--border-color)] bg-[var(--bg-card)] text-[var(--text-secondary)] flex items-center justify-center cursor-pointer shrink-0"
              aria-label="Toggle menu"
            >
              <MenuIcon className="w-5 h-5" />
            </button>
            <h1 className="text-lg md:text-2xl font-bold text-[var(--text-primary)] truncate">
              {currentNav.title}
            </h1>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (onTopbarSearchSubmit) {
                  onTopbarSearchSubmit();
                }
              }}
              className="hidden sm:block relative w-52 md:w-64"
            >
              <SearchIcon className="w-[18px] h-[18px] text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={topbarSearch}
                onChange={(e) => onTopbarSearchChange(e.target.value)}
                placeholder="Search..."
                aria-label="Topbar Search"
                className="w-full h-[40px] rounded-[10px] border border-[var(--border-color)] bg-[var(--bg-surface)] pl-9 pr-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:bg-[var(--bg-card)] focus:border-[var(--primary)] focus:ring-1 focus:ring-[var(--primary)]"
              />
            </form>

            {/* Notification Bell */}
            <BellIcon onViewAll={() => handleSelect('notifications')} />

            {/* Theme Toggle Button */}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              title={isDark ? 'Light mode' : 'Dark mode'}
              className="h-10 w-10 rounded-[10px] border border-[var(--border-color)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] flex items-center justify-center cursor-pointer transition-colors"
            >
              {isDark ? (
                <SunIcon className="w-[18px] h-[18px] text-amber-400" />
              ) : (
                <MoonIcon className="w-[18px] h-[18px]" />
              )}
            </button>

            {isDemoUser ? (
              <select
                aria-label="Switch Demo Role"
                value={userRole || (storedUser && storedUser.role) || 'Owner'}
                disabled={switchingRole}
                onChange={(e) => handleDemoRoleSwitch(e.target.value)}
                className="h-9 rounded-[10px] border border-[var(--border-color)] bg-[var(--bg-surface)] px-2.5 text-xs font-semibold text-[var(--text-primary)] cursor-pointer focus:outline-none focus:border-[var(--primary)]"
              >
                <option value="Owner">Owner</option>
                <option value="Principal">Principal</option>
                <option value="Teacher">Teacher</option>
                <option value="Accountant">Accountant</option>
                <option value="Receptionist">Receptionist</option>
                <option value="Parent">Parent</option>
                <option value="SuperAdmin">SuperAdmin</option>
              </select>
            ) : null}

            <div className="inline-flex items-center gap-2 px-2.5 sm:px-3 py-1.5 rounded-full bg-[var(--bg-surface)] border border-[var(--border-color)]">
              <span className="w-6 h-6 rounded-full bg-[var(--primary)] text-white text-xs font-bold flex items-center justify-center">
                {(storedUser && storedUser.name ? storedUser.name[0] : 'A').toUpperCase()}
              </span>
              <span className="hidden sm:inline text-xs font-semibold text-[var(--text-secondary)]">
                {userRole || (storedUser && storedUser.role) || 'Admin'}
              </span>
            </div>
          </div>
        </header>

        {/* Content Area */}
        <main className="flex-1 p-4 md:p-6 pb-24 md:pb-6">
          <div className="max-w-[1280px] mx-auto">{children}</div>
        </main>
      </div>

      {/* Mobile Bottom Navigation (<768px) */}
      <nav
        className="print:hidden md:hidden fixed bottom-0 inset-x-0 z-30 h-16 bg-[var(--bg-card)] border-t border-[var(--border-color)] grid grid-cols-5 items-center px-1"
        aria-label="Mobile Bottom Navigation"
      >
        {MOBILE_BOTTOM_TABS.map((tab) => {
          const Icon = tab.Icon;
          const isActive = tab.matchIds.includes(activeTab);
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => handleSelect(tab.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`flex flex-col items-center justify-center gap-0.5 h-full cursor-pointer transition-colors ${
                isActive
                  ? 'text-[var(--primary)] dark:text-blue-400'
                  : 'text-[var(--text-muted)]'
              }`}
            >
              <span
                className={`px-3 py-1 rounded-full flex items-center justify-center transition-colors ${
                  isActive ? 'bg-[var(--primary)] text-white' : ''
                }`}
              >
                <Icon className="w-[18px] h-[18px]" />
              </span>
              <span className="text-[11px] font-semibold leading-none">{tab.label}</span>
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => setMobileMenuOpen(true)}
          className={`flex flex-col items-center justify-center gap-0.5 h-full cursor-pointer transition-colors ${
            !isBottomTabMatched
              ? 'text-[var(--primary)] dark:text-blue-400'
              : 'text-[var(--text-muted)]'
          }`}
          aria-label="More navigation options"
        >
          <span
            className={`px-3 py-1 rounded-full flex items-center justify-center transition-colors ${
              !isBottomTabMatched ? 'bg-[var(--primary)] text-white' : ''
            }`}
          >
            <MoreHorizontalIcon className="w-[18px] h-[18px]" />
          </span>
          <span className="text-[11px] font-semibold leading-none">More</span>
        </button>
      </nav>
    </div>
  );
}
