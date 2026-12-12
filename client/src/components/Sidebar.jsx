import React, { useState } from 'react';
import { logout } from '../services/authService';
import {
  AlertCircleIcon,
  AwardIcon,
  BarChartIcon,
  BellIcon,
  BookOpenIcon,
  BuildingIcon,
  CalendarIcon,
  CheckCircleIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ClipboardListIcon,
  ClockIcon,
  EditIcon,
  FileTextIcon,
  GraduationCapIcon,
  HomeIcon,
  LayersIcon,
  MegaphoneIcon,
  MessageSquareIcon,
  PlusIcon,
  ReceiptIcon,
  SendIcon,
  ShieldIcon,
  TrendingUpIcon,
  UserCheckIcon,
  UsersIcon,
  WalletIcon,
} from './Icons';
import { MESSAGES } from '../constants/messages';

function LogOutIcon({ className = 'w-[18px] h-[18px]' }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" strokeLinecap="round" strokeLinejoin="round" />
      <polyline points="16 17 21 12 16 7" strokeLinecap="round" strokeLinejoin="round" />
      <line x1="21" y1="12" x2="9" y2="12" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export const NAV_GROUPS = [
  {
    group: 'MAIN',
    items: [
      { id: 'dashboard', label: 'Dashboard', title: 'Dashboard', Icon: HomeIcon },
      { id: 'my-children', label: 'My Children', title: 'My Children', Icon: UsersIcon },
      { id: 'parent-attendance', label: 'Attendance', title: 'Child Attendance', Icon: CalendarIcon },
      { id: 'parent-fees', label: 'Fees', title: 'Child Fees (View Only)', Icon: WalletIcon },
      { id: 'users', label: 'User Roles', title: 'User Roles & Access', Icon: ShieldIcon },
      { id: 'notices', label: 'Notice Board', title: 'Notice Board & Announcements', Icon: MegaphoneIcon },
      { id: 'homework', label: 'Homework', title: 'Homework Assign & View', Icon: BookOpenIcon },
      { id: 'notifications', label: 'Notify & Ledger', title: 'Corrections & WhatsApp Notifications', Icon: MessageSquareIcon },
      { id: 'super-admin-leads', label: 'Leads & Schools', title: 'Super Admin Leads & Schools', Icon: BuildingIcon },
      { id: 'parent-profile', label: 'Profile', title: 'Parent Profile', Icon: UserCheckIcon },
    ],
  },
  {
    group: 'ADMISSION',
    items: [
      { id: 'enquiries-new', label: 'Add Enquiry', title: 'Add New Enquiry', Icon: PlusIcon },
      { id: 'enquiries', label: 'Enquiry List', title: 'Enquiry List', Icon: ClipboardListIcon },
      { id: 'students', label: 'Student List', title: 'Student List', Icon: GraduationCapIcon },
    ],
  },
  {
    group: 'TEACHER',
    items: [
      { id: 'my-classes', label: 'My Classes', title: 'My Assigned Classes', Icon: LayersIcon },
      { id: 'teachers', label: 'Teacher List', title: 'Teacher Management', Icon: UserCheckIcon },
      { id: 'teacher-assign', label: 'Class Assign', title: 'Class-Subject Assign', Icon: LayersIcon },
      { id: 'timetable', label: 'Timetable', title: 'Weekly Timetable', Icon: CalendarIcon },
      { id: 'teacher-leave', label: 'Teacher Leave', title: 'Teacher Leave & Approval', Icon: ClockIcon },
      { id: 'teacher-profile', label: 'My Profile', title: 'My Profile & Leave', Icon: UserCheckIcon },
      { id: 'teacher-report', label: 'Teacher Report', title: 'Teacher Attendance Report', Icon: BarChartIcon },
      { id: 'teacher-ledger', label: 'Teacher Ledger', title: 'Teacher Ledger & Correction', Icon: FileTextIcon },
    ],
  },
  {
    group: 'ATTENDANCE',
    items: [
      { id: 'attendance', label: 'Attendance', title: 'Mark Daily Attendance', Icon: CheckCircleIcon },
      { id: 'attendance-report', label: 'Attendance Report', title: 'Attendance Report', Icon: TrendingUpIcon },
      { id: 'absent-alerts', label: 'Absent Alerts', title: 'Absent Notification - WhatsApp', Icon: AlertCircleIcon },
      { id: 'leave-management', label: 'Leave Requests', title: 'Leave Application & Approval', Icon: ClockIcon },
      { id: 'attendance-ledger', label: 'Attendance Ledger', title: 'Attendance Ledger & Correction', Icon: FileTextIcon },
    ],
  },
  {
    group: 'FEES',
    items: [
      { id: 'fees', label: 'Fee Structure', title: 'Fee Structure', Icon: LayersIcon },
      { id: 'fee-collect', label: 'Fee Collect', title: 'Fee Collect', Icon: ReceiptIcon },
      { id: 'fee-ledger', label: 'Fee Ledger', title: 'Fee Ledger', Icon: FileTextIcon },
      { id: 'fee-due', label: 'Due List', title: 'Fee Due List & Reminders', Icon: BellIcon },
      { id: 'fee-report', label: 'Reports', title: 'Fee Collection Report', Icon: BarChartIcon },
    ],
  },
  {
    group: 'EXAMS',
    items: [
      { id: 'exams', label: 'Exam Setup', title: 'Exam Setup', Icon: ClipboardListIcon },
      { id: 'marks-entry', label: 'Marks Entry', title: 'Marks Entry', Icon: EditIcon },
      { id: 'results', label: 'Results & Cards', title: 'Result & Report Card', Icon: AwardIcon },
      { id: 'result-notify', label: 'Result Notify', title: 'Result Publish & Notification', Icon: SendIcon },
      { id: 'exam-analysis', label: 'Exam Analysis', title: 'Exam Analysis & Top 5', Icon: TrendingUpIcon },
      { id: 'marks-ledger', label: 'Marks Ledger', title: 'Marks Ledger & Correction', Icon: FileTextIcon },
    ],
  },
];

export const NAV_ITEMS = NAV_GROUPS.flatMap((section) => section.items);

const ROLE_ALLOWED_TABS = {
  owner: new Set([
    'dashboard',
    'users',
    'notices',
    'notifications',
    'enquiries',
    'students',
    'teachers',
    'teacher-report',
    'teacher-ledger',
    'attendance-report',
    'fees',
    'fee-ledger',
    'fee-due',
    'fee-report',
  ]),
  principal: new Set([
    'dashboard',
    'users',
    'notices',
    'homework',
    'notifications',
    'enquiries',
    'students',
    'teachers',
    'teacher-assign',
    'timetable',
    'teacher-leave',
    'teacher-report',
    'teacher-ledger',
    'attendance',
    'attendance-report',
    'absent-alerts',
    'leave-management',
    'attendance-ledger',
    'fee-due',
    'fee-report',
    'exams',
    'marks-entry',
    'results',
    'result-notify',
    'exam-analysis',
    'marks-ledger',
  ]),
  teacher: new Set([
    'dashboard',
    'my-classes',
    'timetable',
    'attendance',
    'homework',
    'marks-entry',
    'notices',
    'teacher-profile',
  ]),
  accountant: new Set([
    'dashboard',
    'fees',
    'fee-collect',
    'fee-ledger',
    'fee-due',
    'fee-report',
  ]),
  receptionist: new Set([
    'dashboard',
    'enquiries-new',
    'enquiries',
    'students',
    'notices',
  ]),
  parent: new Set([
    'dashboard',
    'my-children',
    'parent-attendance',
    'parent-fees',
    'homework',
    'notices',
    'results',
    'parent-profile',
  ]),
};

const PARENT_ONLY_TABS = new Set(['my-children', 'parent-attendance', 'parent-fees', 'parent-profile']);

export function getNavGroupsForRole(userRole, extraRoles = []) {
  const normalized = String(userRole || '').toLowerCase();
  if (normalized === 'parent') {
    return [
      {
        group: 'PARENT',
        items: [
          { id: 'dashboard', label: 'Dashboard', title: 'Dashboard', Icon: HomeIcon },
          { id: 'my-children', label: 'My Children', title: 'My Children', Icon: UsersIcon },
          { id: 'parent-attendance', label: 'Attendance', title: 'Child Attendance', Icon: CalendarIcon },
          { id: 'parent-fees', label: 'Fees', title: 'Child Fees (View Only)', Icon: WalletIcon },
          { id: 'homework', label: 'Homework', title: 'Homework', Icon: ClipboardListIcon },
          { id: 'notices', label: 'Notices', title: 'Notices', Icon: BellIcon },
          { id: 'results', label: 'Results', title: 'Exam Results', Icon: BarChartIcon },
          { id: 'parent-profile', label: 'Profile', title: 'Parent Profile', Icon: UsersIcon },
        ],
      },
    ];
  }
  if (normalized === 'superadmin') {
    const superAdminAllowed = new Set(['super-admin-leads', 'notifications']);
    return NAV_GROUPS.map((section) => ({
      ...section,
      items: section.items.filter((item) => superAdminAllowed.has(item.id)),
    })).filter((section) => section.items.length > 0);
  }
  if (normalized === 'admin' || normalized === 'schooladmin') {
    return NAV_GROUPS.map((section) => ({
      ...section,
      items: section.items.filter(
        (item) =>
          item.id !== 'my-classes' &&
          item.id !== 'teacher-profile' &&
          item.id !== 'super-admin-leads' &&
          !PARENT_ONLY_TABS.has(item.id)
      ),
    })).filter((section) => section.items.length > 0);
  }

const PRINCIPAL_GROUP_DEFS = [
  { group: 'Overview', defaultOpen: true, ids: ['dashboard'] },
  { group: 'Admissions', defaultOpen: true, ids: ['enquiries', 'students'] },
  {
    group: 'Academics',
    defaultOpen: false,
    ids: [
      'homework',
      'timetable',
      'attendance',
      'attendance-report',
      'absent-alerts',
      'leave-management',
      'attendance-ledger',
      'exams',
      'marks-entry',
      'results',
      'result-notify',
      'exam-analysis',
      'marks-ledger',
    ],
  },
  { group: 'Finance', defaultOpen: false, ids: ['fee-due', 'fee-report'] },
  {
    group: 'People',
    defaultOpen: false,
    ids: ['teachers', 'teacher-assign', 'teacher-leave', 'teacher-report', 'teacher-ledger', 'notices'],
  },
  { group: 'Settings', defaultOpen: false, ids: ['users', 'notifications'] },
];

  const normalizedExtras = Array.isArray(extraRoles)
    ? extraRoles.map((r) => String(r || '').toLowerCase()).filter(Boolean)
    : [];
  const allRoles = [normalized, ...normalizedExtras].filter(Boolean);
  const hasKnownRole = allRoles.some((r) => Boolean(ROLE_ALLOWED_TABS[r]));

  if (normalized === 'principal' && normalizedExtras.length === 0) {
    const itemById = new Map(NAV_ITEMS.map((item) => [item.id, item]));
    return PRINCIPAL_GROUP_DEFS.map((def) => ({
      group: def.group,
      collapsible: true,
      defaultOpen: def.defaultOpen,
      items: def.ids.map((id) => itemById.get(id)).filter(Boolean),
    })).filter((section) => section.items.length > 0);
  }

  if (hasKnownRole) {
    const allowed = new Set();
    allRoles.forEach((r) => {
      const roleSet = ROLE_ALLOWED_TABS[r];
      if (roleSet) {
        roleSet.forEach((tabId) => allowed.add(tabId));
      }
    });
    return NAV_GROUPS.map((section) => ({
      ...section,
      items: section.items.filter((item) => allowed.has(item.id)),
    })).filter((section) => section.items.length > 0);
  }
  return NAV_GROUPS.map((section) => ({
    ...section,
    items: section.items.filter(
      (item) => item.id !== 'super-admin-leads' && !PARENT_ONLY_TABS.has(item.id)
    ),
  })).filter((section) => section.items.length > 0);
}

export default function Sidebar({
  activeTab,
  onSelectTab,
  collapsed,
  onToggleCollapse,
  mobileOpen = false,
  onCloseMobile,
  userRole = '',
  extraRoles = [],
}) {
  const [hoveredTooltip, setHoveredTooltip] = useState(null);
  const [openGroups, setOpenGroups] = useState(() => ({
    Overview: true,
    Admissions: true,
  }));

  function toggleGroup(groupName) {
    setOpenGroups((prev) => ({ ...prev, [groupName]: !prev[groupName] }));
  }

  function showTooltip(e, label) {
    if (!collapsed) return;
    const rect = e.currentTarget.getBoundingClientRect();
    setHoveredTooltip({
      label,
      top: rect.top + rect.height / 2,
      left: rect.right + 12,
    });
  }

  function hideTooltip() {
    setHoveredTooltip(null);
  }

  return (
    <>
      {mobileOpen ? (
        <div
          className="fixed inset-0 bg-slate-950/50 z-40 md:hidden print:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      ) : null}

      <aside
        className={`print:hidden fixed md:sticky md:top-0 md:h-screen inset-y-0 left-0 z-50 shrink-0 bg-[var(--bg-card)] border-r border-[var(--border-color)] flex flex-col transition-all duration-200 ${
          collapsed ? 'md:w-[72px]' : 'md:w-[260px]'
        } w-[260px] ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        }`}
        aria-label="Sidebar Navigation"
      >
        {/* Brand Header */}
        <div
          className={`h-16 border-b border-[var(--border-color)] flex items-center justify-between shrink-0 ${
            collapsed ? 'md:justify-center md:px-2 px-5' : 'px-5'
          }`}
        >
          <div className={`flex items-center gap-2.5 min-w-0 ${collapsed ? 'md:hidden' : ''}`}>
            <div className="w-9 h-9 rounded-[10px] bg-[var(--primary)] text-white flex items-center justify-center font-bold text-sm shrink-0">
              SC
            </div>
            <div>
              <span className="block text-base font-bold text-[var(--text-primary)] leading-tight truncate">
                School CRM
              </span>
              <span className="block text-xs text-[var(--text-muted)] truncate">
                Admin Portal
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="hidden md:flex w-8 h-8 rounded-lg items-center justify-center text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] cursor-pointer transition-colors shrink-0"
          >
            {collapsed ? (
              <ChevronRightIcon className="w-[18px] h-[18px]" />
            ) : (
              <ChevronLeftIcon className="w-[18px] h-[18px]" />
            )}
          </button>
        </div>

        {/* Grouped Navigation */}
        <nav
          className="flex-1 overflow-y-auto overflow-x-hidden no-scrollbar py-3 px-3 space-y-4"
          aria-label="Primary Navigation"
        >
          {getNavGroupsForRole(userRole, extraRoles).map((section, groupIdx) => {
            const isCollapsible = Boolean(section.collapsible);
            const hasActiveChild = section.items.some((item) => item.id === activeTab);
            const isOpen = !isCollapsible || Boolean(openGroups[section.group]) || hasActiveChild;
            const showItems = collapsed || isOpen;

            return (
              <div key={section.group}>
                {collapsed ? (
                  groupIdx > 0 && section.items.length > 0 ? (
                    <div className="hidden md:block my-2 border-t border-[var(--border-color)]" />
                  ) : null
                ) : null}
                {isCollapsible && !collapsed ? (
                  <button
                    type="button"
                    onClick={() => toggleGroup(section.group)}
                    aria-expanded={isOpen}
                    className="w-full px-3 mb-1.5 flex items-center justify-between text-[11px] font-bold tracking-wider uppercase text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    <span>{section.group}</span>
                    <span className="text-xs font-semibold">{isOpen ? '−' : '+'}</span>
                  </button>
                ) : (
                  <p
                    className={`px-3 mb-1.5 text-[11px] font-bold tracking-wider uppercase text-[var(--text-muted)] ${
                      collapsed ? 'md:hidden' : ''
                    }`}
                  >
                    {section.group}
                  </p>
                )}

                {showItems ? (
                  <div className="space-y-1">
                    {section.items.map((item) => {
                      const Icon = item.Icon;
                      const isActive = activeTab === item.id;
                      return (
                        <div key={item.id} className="relative">
                          <button
                            type="button"
                            onClick={() => onSelectTab(item.id)}
                            onMouseEnter={(e) => showTooltip(e, item.label)}
                            onMouseLeave={hideTooltip}
                            onFocus={(e) => showTooltip(e, item.label)}
                            onBlur={hideTooltip}
                            title={collapsed ? item.label : undefined}
                            aria-label={item.label}
                            aria-current={isActive ? 'page' : undefined}
                            className={`w-full h-[44px] rounded-full text-sm font-semibold flex items-center cursor-pointer transition-colors ${
                              collapsed
                                ? 'md:w-11 md:h-11 md:mx-auto md:justify-center md:px-0 px-3.5 gap-3'
                                : 'px-3.5 gap-3'
                            } ${
                              isActive
                                ? 'bg-[var(--primary)] text-white shadow-sm'
                                : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
                            }`}
                          >
                            <Icon
                              className={`w-[18px] h-[18px] shrink-0 ${
                                isActive ? 'text-white' : 'text-[var(--text-muted)]'
                              }`}
                            />
                            <span className={`truncate ${collapsed ? 'md:hidden' : ''}`}>
                              {item.label}
                            </span>
                          </button>
                        </div>
                      );
                    })}
                  </div>
                ) : null}
              </div>
            );
          })}
        </nav>

        {/* Bottom Log Out Button */}
        <div className="p-3 border-t border-[var(--border-color)] shrink-0">
          <button
            type="button"
            onClick={async () => {
              await logout();
              window.location.replace('/login');
            }}
            onMouseEnter={(e) => showTooltip(e, MESSAGES.AUTH_LOGOUT_BUTTON)}
            onMouseLeave={hideTooltip}
            aria-label={MESSAGES.AUTH_LOGOUT_BUTTON}
            className={`flex items-center text-xs font-semibold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer transition-colors ${
              collapsed
                ? 'w-10 h-10 mx-auto rounded-full justify-center'
                : 'w-full h-[40px] rounded-[10px] gap-2.5 px-3'
            }`}
          >
            <LogOutIcon className="w-[18px] h-[18px] shrink-0" />
            <span className={collapsed ? 'md:hidden' : ''}>{MESSAGES.AUTH_LOGOUT_BUTTON}</span>
          </button>

          <p
            className={`mt-2 text-[11px] text-[var(--text-muted)] text-center ${
              collapsed ? 'md:hidden' : ''
            }`}
          >
            Academic Year 2026-27
          </p>
        </div>
      </aside>

      {/* Fixed floating tooltip when collapsed so overflow-x-hidden never clips it */}
      {collapsed && hoveredTooltip ? (
        <div
          role="tooltip"
          style={{ top: hoveredTooltip.top, left: hoveredTooltip.left }}
          className="hidden md:block fixed -translate-y-1/2 px-2.5 py-1.5 rounded-lg bg-slate-900 dark:bg-slate-700 text-white text-xs font-medium whitespace-nowrap shadow-lg pointer-events-none z-50"
        >
          {hoveredTooltip.label}
        </div>
      ) : null}
    </>
  );
}
