import React, { useCallback, useEffect, useMemo, useState } from 'react';
import StatsCard from '../components/StatsCard';
import Pagination from '../components/Pagination';
import Toast from '../components/Toast';
import { LayersIcon, SearchIcon, UsersIcon } from '../components/Icons';
import { MESSAGES } from '../constants/messages';
import {
  getUsers,
  removeUserExtraRole,
  updateUserExtraRoles,
} from '../services/authService';

const ROLE_FILTERS = ['All', 'Owner', 'Principal', 'Teacher', 'Accountant', 'Receptionist'];
const ASSIGNABLE_EXTRA_ROLES = ['Accountant', 'Receptionist', 'Teacher'];

function getInitials(name) {
  const parts = String(name || 'U')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'U';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export default function UserDetail({ sessionData }) {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [roleFilter, setRoleFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [selectedUserId, setSelectedUserId] = useState(null);
  const [selectedExtraRoles, setSelectedExtraRoles] = useState([]);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState({ open: false, title: '', subtitle: '', tone: 'success' });

  const currentUserRole = String(
    (sessionData && (sessionData.role || (sessionData.user && sessionData.user.role))) || ''
  ).toLowerCase();
  const isOwnerOrAdmin =
    currentUserRole === 'owner' || currentUserRole === 'superadmin' || currentUserRole === 'admin';

  const availableExtraRoleOptions = useMemo(() => {
    if (isOwnerOrAdmin) {
      return [...ASSIGNABLE_EXTRA_ROLES, 'Principal'];
    }
    return ASSIGNABLE_EXTRA_ROLES;
  }, [isOwnerOrAdmin]);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getUsers();
      const list = (res && res.data && res.data.users) || [];
      setUsers(list);
      if (list.length > 0) {
        setSelectedUserId((prev) => {
          if (prev && list.some((u) => u.id === prev)) return prev;
          const principalOrTeacher = list.find(
            (u) => u.role === 'Principal' || u.role === 'Teacher'
          );
          return (principalOrTeacher || list[0]).id;
        });
      }
    } catch (err) {
      setToast({
        open: true,
        title: (err && err.message) || MESSAGES.LOAD_FAILED,
        subtitle: MESSAGES.SERVER_RETRY_SUBTITLE,
        tone: 'error',
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  useEffect(() => {
    setPage(1);
  }, [roleFilter, search]);

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter !== 'All' && u.role !== roleFilter) return false;
      if (!q) return true;
      return (
        String(u.name || '').toLowerCase().includes(q) ||
        String(u.mobile || '').toLowerCase().includes(q) ||
        String(u.email || '').toLowerCase().includes(q)
      );
    });
  }, [users, roleFilter, search]);

  const totalUserPages = filteredUsers.length === 0 ? 0 : Math.ceil(filteredUsers.length / limit);
  const pagedUsers = useMemo(() => {
    const start = (page - 1) * limit;
    return filteredUsers.slice(start, start + limit);
  }, [filteredUsers, page, limit]);

  const selectedUser = useMemo(
    () => users.find((u) => u.id === selectedUserId) || null,
    [users, selectedUserId]
  );

  useEffect(() => {
    if (selectedUser) {
      setSelectedExtraRoles(
        Array.isArray(selectedUser.extraRoles) ? [...selectedUser.extraRoles] : []
      );
    } else {
      setSelectedExtraRoles([]);
    }
  }, [selectedUser]);

  const stats = useMemo(() => {
    const total = users.length;
    const multiRoleCount = users.filter(
      (u) => Array.isArray(u.extraRoles) && u.extraRoles.length > 0
    ).length;
    const staffCount = users.filter((u) => u.role !== 'Parent').length;
    return { total, multiRoleCount, staffCount };
  }, [users]);

  function handleToggleExtraRole(roleName) {
    if (!selectedUser || roleName === selectedUser.role) return;
    setSelectedExtraRoles((prev) => {
      if (prev.includes(roleName)) {
        return prev.filter((r) => r !== roleName);
      }
      if (prev.length >= 2) {
        setToast({
          open: true,
          title: MESSAGES.USER_EXTRA_ROLES_MAX,
          subtitle: '',
          tone: 'warning',
        });
        return prev;
      }
      return [...prev, roleName];
    });
  }

  async function handleSaveExtraRoles() {
    if (!selectedUser) return;
    setSaving(true);
    try {
      const res = await updateUserExtraRoles(selectedUser.id, selectedExtraRoles);
      const updatedUser = res && res.data && res.data.user;
      if (updatedUser) {
        setUsers((prev) => prev.map((u) => (u.id === updatedUser.id ? updatedUser : u)));
      }
      setToast({
        open: true,
        title: MESSAGES.USER_EXTRA_ROLES_SAVED,
        subtitle: '',
        tone: 'success',
      });
    } catch (err) {
      setToast({
        open: true,
        title: (err && err.message) || MESSAGES.SAVE_FAILED,
        subtitle: '',
        tone: 'error',
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleQuickRemoveRole(roleName) {
    if (!selectedUser) return;
    setSaving(true);
    try {
      const res = await removeUserExtraRole(selectedUser.id, roleName);
      const updatedUser = res && res.data && res.data.user;
      if (updatedUser) {
        setUsers((prev) => prev.map((u) => (u.id === updatedUser.id ? updatedUser : u)));
      }
      setToast({
        open: true,
        title: MESSAGES.USER_EXTRA_ROLE_REMOVED,
        subtitle: '',
        tone: 'success',
      });
    } catch (err) {
      setToast({
        open: true,
        title: (err && err.message) || MESSAGES.UPDATE_FAILED,
        subtitle: '',
        tone: 'error',
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Stats Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatsCard
          label="Total Users"
          value={stats.total}
          trend="School directory"
          trendTone="neutral"
          Icon={UsersIcon}
          accent="blue"
          loading={loading}
        />
        <StatsCard
          label="Multi-Role Users"
          value={stats.multiRoleCount}
          trend="2 roles, 1 login"
          trendTone="positive"
          Icon={LayersIcon}
          accent="green"
          loading={loading}
        />
        <StatsCard
          label="Staff Accounts"
          value={stats.staffCount}
          trend="Active roles"
          trendTone="neutral"
          Icon={UsersIcon}
          accent="amber"
          loading={loading}
        />
      </div>

      {/* Filter Pills + Search */}
      <div className="bg-[var(--bg-card)] rounded-2xl border border-[var(--border-color)] shadow-sm p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          {ROLE_FILTERS.map((role) => {
            const active = roleFilter === role;
            return (
              <button
                key={role}
                type="button"
                onClick={() => setRoleFilter(role)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-[var(--primary)] text-white'
                    : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border border-[var(--border-color)] hover:text-[var(--text-primary)]'
                }`}
              >
                {role}
              </button>
            );
          })}
        </div>

        <div className="relative w-full lg:w-72">
          <SearchIcon className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={MESSAGES.USERS_SEARCH_PLACEHOLDER}
            className="w-full h-11 pl-10 pr-4 rounded-lg border border-[var(--border-color)] bg-[var(--bg-app)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
          />
        </div>
      </div>

      {/* Main Split View: Users List + User Detail Extra Roles */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: User List */}
        <div className="lg:col-span-7 bg-[var(--bg-card)] rounded-2xl border border-[var(--border-color)] shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-[var(--border-color)] flex items-center justify-between">
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              {MESSAGES.USERS_PAGE_TITLE}
            </h2>
            <span className="text-xs font-medium text-[var(--text-muted)]">
              {filteredUsers.length} users
            </span>
          </div>

          {loading ? (
            <div className="p-6 space-y-3">
              {[1, 2, 3, 4].map((row) => (
                <div
                  key={row}
                  className="h-14 rounded-xl bg-slate-100 dark:bg-slate-800 animate-pulse"
                />
              ))}
            </div>
          ) : filteredUsers.length === 0 ? (
            <div className="p-10 text-center space-y-2">
              <UsersIcon className="w-10 h-10 text-[var(--text-muted)] mx-auto" />
              <p className="text-base font-semibold text-[var(--text-primary)]">
                {MESSAGES.USERS_EMPTY_TITLE}
              </p>
              <p className="text-sm text-[var(--text-muted)]">{MESSAGES.USERS_EMPTY_TEXT}</p>
            </div>
          ) : (
            <>
              {/* Desktop Table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[var(--border-color)] text-xs font-semibold text-[var(--text-muted)] uppercase">
                      <th className="py-3 px-5">User</th>
                      <th className="py-3 px-4">Primary Role</th>
                      <th className="py-3 px-4">Extra Roles</th>
                      <th className="py-3 px-5 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-color)]">
                    {pagedUsers.map((u) => {
                      const isSelected = selectedUser && selectedUser.id === u.id;
                      const extras = Array.isArray(u.extraRoles) ? u.extraRoles : [];
                      return (
                        <tr
                          key={u.id}
                          onClick={() => setSelectedUserId(u.id)}
                          className={`cursor-pointer transition-colors ${
                            isSelected
                              ? 'bg-blue-50/70 dark:bg-blue-950/30'
                              : 'hover:bg-blue-50/40 dark:hover:bg-slate-800/60'
                          }`}
                        >
                          <td className="py-3.5 px-5">
                            <div className="flex items-center gap-3">
                              <div className="w-9 h-9 rounded-full bg-[var(--primary-soft)] text-[var(--primary)] font-bold text-xs flex items-center justify-center shrink-0">
                                {getInitials(u.name)}
                              </div>
                              <div className="min-w-0">
                                <p className="text-sm font-semibold text-[var(--text-primary)] truncate">
                                  {u.name}
                                </p>
                                <p className="text-xs text-[var(--text-muted)] truncate">
                                  {u.mobile || u.email || MESSAGES.NOT_SET}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="py-3.5 px-4">
                            <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300">
                              {u.role}
                            </span>
                          </td>
                          <td className="py-3.5 px-4">
                            {extras.length > 0 ? (
                              <div className="flex flex-wrap gap-1.5">
                                {extras.map((er) => (
                                  <span
                                    key={er}
                                    className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300"
                                  >
                                    {er}
                                  </span>
                                ))}
                              </div>
                            ) : (
                              <span className="text-xs text-[var(--text-muted)]">None</span>
                            )}
                          </td>
                          <td className="py-3.5 px-5 text-right">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedUserId(u.id);
                              }}
                              className="px-3 py-1.5 rounded-lg text-xs font-semibold text-[var(--primary)] hover:bg-[var(--primary-soft)] cursor-pointer"
                            >
                              Manage
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Mobile Card List */}
              <div className="md:hidden divide-y divide-[var(--border-color)]">
                {pagedUsers.map((u) => {
                  const isSelected = selectedUser && selectedUser.id === u.id;
                  const extras = Array.isArray(u.extraRoles) ? u.extraRoles : [];
                  return (
                    <div
                      key={u.id}
                      onClick={() => setSelectedUserId(u.id)}
                      className={`p-4 space-y-2.5 cursor-pointer ${
                        isSelected ? 'bg-blue-50/70 dark:bg-blue-950/30' : ''
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-9 h-9 rounded-full bg-[var(--primary-soft)] text-[var(--primary)] font-bold text-xs flex items-center justify-center shrink-0">
                            {getInitials(u.name)}
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-[var(--text-primary)] truncate">
                              {u.name}
                            </p>
                            <p className="text-xs text-[var(--text-muted)] truncate">{u.mobile}</p>
                          </div>
                        </div>
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300">
                          {u.role}
                        </span>
                      </div>
                      {extras.length > 0 ? (
                        <div className="flex flex-wrap gap-1.5">
                          {extras.map((er) => (
                            <span
                              key={er}
                              className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300"
                            >
                              + {er}
                            </span>
                          ))}
                        </div>
                      ) : null}
                    </div>
                  );
                })}
              </div>
              <div className="p-4 border-t border-[var(--border-color)]">
                <Pagination
                  page={page}
                  limit={limit}
                  total={filteredUsers.length}
                  totalPages={totalUserPages}
                  onPageChange={setPage}
                  onLimitChange={(nextLimit) => {
                    setLimit(nextLimit);
                    setPage(1);
                  }}
                  itemLabel="users"
                />
              </div>
            </>
          )}
        </div>

        {/* Right: User Detail & Extra Roles Section */}
        <div className="lg:col-span-5 bg-[var(--bg-card)] rounded-2xl border border-[var(--border-color)] shadow-sm p-5 space-y-5 h-fit">
          <div className="border-b border-[var(--border-color)] pb-4">
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              {MESSAGES.USER_DETAIL_TITLE}
            </h2>
            <p className="text-xs text-[var(--text-muted)] mt-1">
              {MESSAGES.USERS_PAGE_SUBTITLE}
            </p>
          </div>

          {!selectedUser ? (
            <p className="text-sm text-[var(--text-muted)] py-6 text-center">
              {MESSAGES.USER_SELECT_PROMPT}
            </p>
          ) : (
            <div className="space-y-5">
              {/* User Summary */}
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-full bg-[var(--primary)] text-white font-bold text-sm flex items-center justify-center shrink-0">
                  {getInitials(selectedUser.name)}
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="text-base font-bold text-[var(--text-primary)] truncate">
                    {selectedUser.name}
                  </h3>
                  <p className="text-xs text-[var(--text-muted)] truncate">
                    {selectedUser.mobile}
                    {selectedUser.email ? ` • ${selectedUser.email}` : ''}
                  </p>
                </div>
              </div>

              {/* Primary Role (Read-only) */}
              <div className="p-3.5 rounded-xl bg-[var(--bg-app)] border border-[var(--border-color)] space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-[var(--text-muted)]">
                    {MESSAGES.USER_PRIMARY_ROLE_LABEL}
                  </span>
                  <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300">
                    {selectedUser.role}
                  </span>
                </div>
                <p className="text-xs text-[var(--text-muted)]">
                  {MESSAGES.USER_PRIMARY_ROLE_NOTE}
                </p>
              </div>

              {/* Extra Roles Selector */}
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-medium text-[var(--text-muted)] uppercase tracking-wider">
                    {MESSAGES.USER_EXTRA_ROLES_LABEL}
                  </label>
                  <p className="text-xs text-[var(--text-muted)] mt-1">
                    {MESSAGES.USER_EXTRA_ROLES_HELP}
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {availableExtraRoleOptions.map((roleOption) => {
                    const isPrimary = selectedUser.role === roleOption;
                    const isChecked = selectedExtraRoles.includes(roleOption);
                    return (
                      <button
                        key={roleOption}
                        type="button"
                        disabled={isPrimary || saving}
                        onClick={() => handleToggleExtraRole(roleOption)}
                        className={`h-11 px-3.5 rounded-xl border text-sm font-semibold flex items-center justify-between transition-colors ${
                          isPrimary
                            ? 'opacity-50 cursor-not-allowed border-[var(--border-color)] bg-[var(--bg-app)] text-[var(--text-muted)]'
                            : isChecked
                              ? 'border-[var(--primary)] bg-[var(--primary-soft)] text-[var(--primary)] cursor-pointer'
                              : 'border-[var(--border-color)] bg-[var(--bg-card)] text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer'
                        }`}
                      >
                        <span>{roleOption}</span>
                        <span
                          className={`w-4 h-4 rounded border flex items-center justify-center text-[11px] ${
                            isChecked
                              ? 'bg-[var(--primary)] border-[var(--primary)] text-white'
                              : 'border-[var(--border-color)]'
                          }`}
                        >
                          {isChecked ? '✓' : ''}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Active Extra Roles with quick remove */}
                {Array.isArray(selectedUser.extraRoles) && selectedUser.extraRoles.length > 0 ? (
                  <div className="pt-2 space-y-1.5">
                    <span className="text-xs font-medium text-[var(--text-muted)]">
                      Currently Assigned
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {selectedUser.extraRoles.map((er) => (
                        <span
                          key={er}
                          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300"
                        >
                          {er}
                          <button
                            type="button"
                            disabled={saving}
                            onClick={() => handleQuickRemoveRole(er)}
                            aria-label={`Remove ${er}`}
                            className="hover:text-red-600 cursor-pointer font-bold"
                          >
                            ×
                          </button>
                        </span>
                      ))}
                    </div>
                  </div>
                ) : null}
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleSaveExtraRoles}
                  className="w-full sm:w-auto h-11 px-6 rounded-[10px] bg-[var(--primary)] text-white text-sm font-semibold hover:opacity-95 disabled:opacity-60 cursor-pointer transition-opacity"
                >
                  {saving ? MESSAGES.BTN_SAVING : MESSAGES.BTN_SAVE}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      <Toast
        open={toast.open}
        title={toast.title}
        subtitle={toast.subtitle}
        tone={toast.tone}
        onClose={() => setToast((prev) => ({ ...prev, open: false }))}
      />
    </div>
  );
}
