import React from 'react';
import {
  BellIcon,
  ClipboardListIcon,
  HomeIcon,
  LayersIcon,
  UsersIcon,
  WalletIcon,
} from './Icons';

export function getMobileNavItemsForRole(userRole) {
  const role = String(userRole || '').toLowerCase();

  const homeItem = {
    id: 'dashboard',
    label: 'Home',
    Icon: HomeIcon,
    matchIds: ['dashboard'],
  };

  if (role === 'teacher') {
    return [
      homeItem,
      {
        id: 'my-classes',
        label: 'Classes',
        Icon: LayersIcon,
        matchIds: ['my-classes', 'attendance', 'homework', 'marks-entry', 'timetable'],
      },
      {
        id: 'notices',
        label: 'Notices',
        Icon: BellIcon,
        matchIds: ['notices'],
      },
      {
        id: 'teacher-profile',
        label: 'Profile',
        Icon: UsersIcon,
        matchIds: ['teacher-profile'],
      },
    ];
  }

  if (role === 'accountant') {
    return [
      homeItem,
      {
        id: 'fee-collect',
        label: 'Fees',
        Icon: WalletIcon,
        matchIds: ['fees', 'fee-collect', 'fee-ledger', 'fee-report'],
      },
      {
        id: 'fee-due',
        label: 'Alerts',
        Icon: BellIcon,
        matchIds: ['fee-due'],
      },
      {
        id: 'menu',
        label: 'Profile',
        Icon: UsersIcon,
        matchIds: [],
        opensMenu: true,
      },
    ];
  }

  if (role === 'receptionist') {
    return [
      homeItem,
      {
        id: 'enquiries',
        label: 'Enquiry',
        Icon: ClipboardListIcon,
        matchIds: ['enquiries', 'enquiries-new', 'students'],
      },
      {
        id: 'notices',
        label: 'Notices',
        Icon: BellIcon,
        matchIds: ['notices'],
      },
      {
        id: 'menu',
        label: 'Profile',
        Icon: UsersIcon,
        matchIds: [],
        opensMenu: true,
      },
    ];
  }

  if (role === 'parent') {
    return [
      homeItem,
      {
        id: 'my-children',
        label: 'Children',
        Icon: UsersIcon,
        matchIds: ['my-children', 'parent-attendance', 'parent-fees', 'homework', 'results'],
      },
      {
        id: 'notices',
        label: 'Notices',
        Icon: BellIcon,
        matchIds: ['notices'],
      },
      {
        id: 'parent-profile',
        label: 'Profile',
        Icon: UsersIcon,
        matchIds: ['parent-profile'],
      },
    ];
  }

  return [
    homeItem,
    {
      id: 'enquiries',
      label: 'Enquiry',
      Icon: ClipboardListIcon,
      matchIds: ['enquiries', 'enquiries-new', 'students'],
    },
    {
      id: 'notifications',
      label: 'Notices',
      Icon: BellIcon,
      matchIds: ['notifications', 'notices'],
    },
    {
      id: 'users',
      label: 'Profile',
      Icon: UsersIcon,
      matchIds: ['users'],
    },
  ];
}

export default function MobileNav({ activeTab, onSelectTab, onOpenMenu, userRole = '' }) {
  const items = getMobileNavItemsForRole(userRole);

  return (
    <nav
      className="print:hidden md:hidden fixed bottom-0 inset-x-0 z-30 h-16 bg-[var(--bg-card)] border-t border-[var(--border-color)] grid grid-cols-4 items-center px-1"
      aria-label="Mobile Bottom Navigation"
    >
      {items.map((tab) => {
        const Icon = tab.Icon;
        const isActive = tab.matchIds.includes(activeTab);
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => {
              if (tab.opensMenu && onOpenMenu) {
                onOpenMenu();
              } else {
                onSelectTab(tab.id);
              }
            }}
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
    </nav>
  );
}
