import React, { useEffect, useState } from 'react';
import Sidebar, { NAV_ITEMS } from './Sidebar';
import MobileNav from './MobileNav';
import BellIcon from './BellIcon';
import {
  MenuIcon,
  MoonIcon,
  SearchIcon,
  SunIcon,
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
  const { isDark, toggleTheme, isCompact, toggleDensity } = useTheme();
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

  const DEMO_EMAILS = [
    'admin@school.com',
    'owner@demo.com',
    'principal@demo.com',
    'teacher@demo.com',
    'priya@demo.com',
    'accountant@demo.com',
    'receptionist@demo.com',
    'anil@demo.com',
  ];

  const isDemoUser =
    Boolean(storedUser) &&
    (DEMO_EMAILS.includes(String(storedUser.email || '').toLowerCase()) ||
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
      if (data.school) {
        window.localStorage.setItem('school', JSON.stringify(data.school));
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
        <header className="print:hidden sticky top-0 z-30 h-16 bg-[var(--bg-card)] border-b border-[var(--border-color)] px-3 sm:px-4 md:px-6 flex items-center justify-between gap-2 sm:gap-3 transition-colors duration-200">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="md:hidden h-9 w-9 sm:h-10 sm:w-10 rounded-[10px] border border-[var(--border-color)] bg-[var(--bg-card)] text-[var(--text-secondary)] flex items-center justify-center cursor-pointer shrink-0"
              aria-label="Toggle menu"
            >
              <MenuIcon className="w-5 h-5" />
            </button>
            <h1 className="text-base sm:text-lg md:text-2xl font-bold text-[var(--text-primary)] truncate">
              {currentNav.title}
            </h1>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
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

            {/* View Density Toggle (Standard / Compact) */}
            <button
              type="button"
              onClick={toggleDensity}
              aria-label={isCompact ? 'Switch to standard view' : 'Switch to compact view'}
              title={isCompact ? 'View: Compact (click for Standard)' : 'View: Standard (click for Compact)'}
              className={`h-9 sm:h-10 px-2 sm:px-2.5 rounded-[10px] border text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors ${
                isCompact
                  ? 'border-blue-500 bg-blue-50 text-blue-700'
                  : 'border-[var(--border-color)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
              }`}
            >
              <span className="hidden sm:inline">{isCompact ? 'Compact' : 'Standard'}</span>
              <span className="sm:hidden">{isCompact ? 'Cmp' : 'Std'}</span>
            </button>

            {/* Theme Toggle Button */}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              title={isDark ? 'Light mode' : 'Dark mode'}
              className="h-9 w-9 sm:h-10 sm:w-10 rounded-[10px] border border-[var(--border-color)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] flex items-center justify-center cursor-pointer transition-colors"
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
                className="h-9 max-w-[92px] sm:max-w-none rounded-[10px] border border-[var(--border-color)] bg-[var(--bg-surface)] px-1.5 sm:px-2.5 text-xs font-semibold text-[var(--text-primary)] cursor-pointer focus:outline-none focus:border-[var(--primary)]"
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

            <div className="inline-flex items-center gap-2 px-1.5 sm:px-3 py-1.5 rounded-full bg-[var(--bg-surface)] border border-[var(--border-color)]">
              <span className="w-6 h-6 rounded-full bg-[var(--primary)] text-white text-xs font-bold flex items-center justify-center">
                {(storedUser && storedUser.name ? storedUser.name[0] : 'U').toUpperCase()}
              </span>
              <span className="hidden sm:inline text-xs font-semibold text-[var(--text-secondary)]">
                {storedUser && storedUser.name
                  ? `${storedUser.name} - ${userRole || storedUser.role || 'User'}`
                  : userRole || (storedUser && storedUser.role) || 'User'}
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
      <MobileNav
        activeTab={activeTab}
        onSelectTab={handleSelect}
        onOpenMenu={() => setMobileMenuOpen(true)}
        userRole={userRole}
      />
    </div>
  );
}
