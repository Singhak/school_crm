import React, { useCallback, useEffect, useMemo, useState } from 'react';
import StatsCard from '../components/StatsCard';
import Toast from '../components/Toast';
import {
  BellIcon,
  CalendarIcon,
  CheckCircleIcon,
  ClipboardListIcon,
  RefreshIcon,
  UsersIcon,
} from '../components/Icons';
import { getReceptionistSummary } from '../services/authService';
import { MESSAGES } from '../constants/messages';

const STATUS_BADGES = {
  new: 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300',
  followup: 'bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-300',
  visited: 'bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300',
  admitted: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300',
  lost: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
  rejected: 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300',
};

function formatStatusLabel(status) {
  const s = String(status || 'new').toLowerCase();
  if (s === 'followup') return 'Follow-up';
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function formatDate(value) {
  if (!value) return '-';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '-';
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

export default function ReceptionistDashboard({ sessionData = null, onNavigate }) {
  const user = (sessionData && sessionData.user) || {};
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    newEnquiriesToday: 0,
    followUpPending: 0,
    admissionsToday: 0,
    callsPending: 0,
  });
  const [enquiries, setEnquiries] = useState([]);
  const [statusFilter, setStatusFilter] = useState('All');
  const [toast, setToast] = useState({ open: false, title: '', subtitle: '', tone: 'info' });

  const loadSummary = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getReceptionistSummary();
      const data = (res && res.data) || {};
      if (data.stats) setStats(data.stats);
      setEnquiries(Array.isArray(data.enquiries) ? data.enquiries : []);
    } catch (err) {
      setToast({
        open: true,
        title: MESSAGES.SERVER_UNREACHABLE,
        subtitle: (err && err.message) || MESSAGES.SERVER_RETRY_SUBTITLE,
        tone: 'error',
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSummary();
  }, [loadSummary]);

  const filteredEnquiries = useMemo(() => {
    if (statusFilter === 'All') return enquiries;
    const key = statusFilter.toLowerCase();
    return enquiries.filter((e) => String(e.status || '').toLowerCase() === key);
  }, [enquiries, statusFilter]);

  function handleFollowUpCall(enquiry) {
    if (enquiry && enquiry.mobile && typeof window !== 'undefined') {
      setToast({
        open: true,
        title: `Follow-up Call: ${enquiry.studentName}`,
        subtitle: `Parent contact: ${enquiry.mobile}`,
        tone: 'info',
      });
    }
    if (onNavigate) {
      onNavigate('enquiries');
    }
  }

  const pendingFollowups = useMemo(
    () =>
      enquiries.filter((e) => {
        const s = String(e.status || '').toLowerCase();
        return s === 'new' || s === 'followup';
      }),
    [enquiries]
  );

  return (
    <div className="space-y-4 sm:space-y-6 pb-20 md:pb-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 sm:gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[var(--text-primary)]">
            Receptionist Dashboard{user.name ? ` — ${user.name}` : ''}
          </h1>
          <p className="hidden sm:block text-sm text-[var(--text-secondary)] mt-0.5">
            Front-desk enquiries, follow-up calls, and daily admissions overview.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={loadSummary}
            className="inline-flex items-center gap-2 px-3 sm:px-4 h-9 sm:h-10 rounded-[10px] border border-[var(--border-color)] bg-[var(--bg-card)] text-xs sm:text-sm font-medium text-[var(--text-primary)] hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
          >
            <RefreshIcon className="w-4 h-4" />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate && onNavigate('enquiries-new')}
            className="inline-flex items-center gap-2 px-3 sm:px-4 h-9 sm:h-10 rounded-[10px] bg-[#1E40AF] text-white text-xs sm:text-sm font-medium hover:bg-blue-800 transition-colors"
          >
            <ClipboardListIcon className="w-4 h-4" />
            <span>Add Enquiry</span>
          </button>
        </div>
      </div>

      <div className="flex flex-col gap-4 sm:gap-6">
        {/* Mobile: Compact 2-col KPI row placed AFTER Today's Follow-ups; Desktop: 4-col top row */}
        <div className="order-2 md:order-1">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4 md:hidden">
            {[
              { label: 'New Today', value: stats.newEnquiriesToday, tab: 'enquiries', accent: 'text-blue-700 dark:text-blue-400' },
              { label: 'Pending Follow-ups', value: stats.followUpPending, tab: 'enquiries-pending', accent: 'text-amber-600 dark:text-amber-400' },
              { label: 'Admissions', value: stats.admissionsToday, tab: 'students', accent: 'text-emerald-600 dark:text-emerald-400' },
              { label: 'Calls Pending', value: stats.callsPending, tab: 'enquiries-pending', accent: 'text-purple-600 dark:text-purple-400' },
            ].map((kpi) => (
              <button
                key={kpi.label}
                type="button"
                onClick={() => onNavigate && onNavigate(kpi.tab)}
                className="text-left p-3 rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] shadow-sm"
              >
                <div className={`text-lg font-bold leading-tight ${kpi.accent}`}>{loading ? '-' : kpi.value}</div>
                <div className="text-[11px] font-medium text-[var(--text-secondary)] mt-0.5 truncate">{kpi.label}</div>
              </button>
            ))}
          </div>

          <div className="hidden md:grid md:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatsCard
              label="New Enquiries Today"
              value={stats.newEnquiriesToday}
              trend="Today"
              trendTone="positive"
              Icon={ClipboardListIcon}
              accent="blue"
              loading={loading}
              onClick={() => onNavigate && onNavigate('enquiries')}
            />
            <StatsCard
              label="Follow-up Pending"
              value={stats.followUpPending}
              trend="Needs action"
              trendTone="amber"
              Icon={CalendarIcon}
              accent="amber"
              loading={loading}
              onClick={() => onNavigate && onNavigate('enquiries-pending')}
            />
            <StatsCard
              label="Admissions Today"
              value={stats.admissionsToday}
              trend="Confirmed"
              trendTone="positive"
              Icon={CheckCircleIcon}
              accent="green"
              loading={loading}
              onClick={() => onNavigate && onNavigate('students')}
            />
            <StatsCard
              label="Calls Pending"
              value={stats.callsPending}
              trend="Callback queue"
              trendTone="amber"
              Icon={BellIcon}
              accent="purple"
              loading={loading}
              onClick={() => onNavigate && onNavigate('enquiries-pending')}
            />
          </div>
        </div>

        {/* Mobile-first Today's Follow-ups summary */}
        <div className="order-1 md:hidden bg-[var(--bg-card)] rounded-2xl border border-[var(--border-color)] shadow-sm overflow-hidden">
          <div className="px-4 py-3 border-b border-[var(--border-color)] flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">
              Today&apos;s Follow-ups ({pendingFollowups.length})
            </h2>
            <button
              type="button"
              onClick={() => onNavigate && onNavigate('enquiries-pending')}
              className="text-xs font-semibold text-[var(--primary)] hover:underline"
            >
              View All
            </button>
          </div>
          {pendingFollowups.length === 0 ? (
            <div className="p-4 text-xs text-[var(--text-secondary)]">No pending follow-ups.</div>
          ) : (
            <div className="divide-y divide-[var(--border-color)]">
              {pendingFollowups.slice(0, 4).map((e) => (
                <div key={e.id} className="px-4 py-2.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[var(--text-primary)] truncate">{e.studentName}</p>
                    <p className="text-xs text-[var(--text-secondary)] truncate">
                      {e.className} • {formatDate(e.nextFollowupDate || e.followupDate)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleFollowUpCall(e)}
                    className="px-2.5 h-7 rounded-lg bg-[#1E40AF] text-white text-xs font-semibold shrink-0"
                  >
                    Call
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="order-3 md:order-2 bg-[var(--bg-card)] rounded-2xl border border-[var(--border-color)] shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-[var(--border-color)] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-[var(--text-primary)]">Enquiry List</h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Recent admission enquiries and scheduled follow-ups.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {['All', 'New', 'Followup', 'Visited', 'Admitted'].map((pill) => {
              const active = statusFilter === pill;
              const label = pill === 'Followup' ? 'Follow-up' : pill;
              return (
                <button
                  key={pill}
                  type="button"
                  onClick={() => setStatusFilter(pill)}
                  className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors ${
                    active
                      ? 'bg-[#1E40AF] text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>

        {filteredEnquiries.length === 0 ? (
          <div className="p-10 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-500 flex items-center justify-center mx-auto">
              <UsersIcon className="w-6 h-6" />
            </div>
            <h3 className="text-base font-semibold text-[var(--text-primary)]">No enquiries yet</h3>
            <p className="text-sm text-[var(--text-secondary)]">
              Start by adding a new admission enquiry from a parent or visitor.
            </p>
            <button
              type="button"
              onClick={() => onNavigate && onNavigate('enquiries-new')}
              className="inline-flex items-center gap-2 px-4 h-10 rounded-[10px] bg-[#1E40AF] text-white text-sm font-medium hover:bg-blue-800 transition-colors"
            >
              <ClipboardListIcon className="w-4 h-4" />
              <span>Add Enquiry</span>
            </button>
          </div>
        ) : (
          <>
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 dark:bg-slate-800/60 text-xs uppercase text-[var(--text-secondary)]">
                  <tr>
                    <th className="px-5 py-3 font-semibold">Student</th>
                    <th className="px-5 py-3 font-semibold">Contact</th>
                    <th className="px-5 py-3 font-semibold">Class</th>
                    <th className="px-5 py-3 font-semibold">Source</th>
                    <th className="px-5 py-3 font-semibold">Status</th>
                    <th className="px-5 py-3 font-semibold">Follow-up Date</th>
                    <th className="px-5 py-3 font-semibold text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-color)]">
                  {filteredEnquiries.map((e) => (
                    <tr
                      key={e.id}
                      className="hover:bg-blue-50/50 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="px-5 py-3.5">
                        <div className="font-medium text-[var(--text-primary)]">{e.studentName}</div>
                        <div className="text-xs text-[var(--text-secondary)]">{e.parentName}</div>
                      </td>
                      <td className="px-5 py-3.5 text-[var(--text-secondary)]">{e.mobile || '-'}</td>
                      <td className="px-5 py-3.5 text-[var(--text-primary)]">{e.className}</td>
                      <td className="px-5 py-3.5 text-[var(--text-secondary)]">{e.source}</td>
                      <td className="px-5 py-3.5">
                        <span
                          className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold ${
                            STATUS_BADGES[String(e.status || 'new').toLowerCase()] || STATUS_BADGES.new
                          }`}
                        >
                          {formatStatusLabel(e.status)}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-[var(--text-secondary)]">
                        {formatDate(e.nextFollowupDate || e.followupDate)}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => handleFollowUpCall(e)}
                          className="inline-flex items-center px-3 h-8 rounded-lg bg-[#1E40AF] text-white text-xs font-semibold hover:bg-blue-800"
                        >
                          Follow-up Call
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="md:hidden divide-y divide-[var(--border-color)]">
              {filteredEnquiries.map((e) => (
                <div key={e.id} className="p-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="font-semibold text-[var(--text-primary)]">{e.studentName}</div>
                      <div className="text-xs text-[var(--text-secondary)]">
                        {e.className} • {e.mobile || '-'}
                      </div>
                    </div>
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                        STATUS_BADGES[String(e.status || 'new').toLowerCase()] || STATUS_BADGES.new
                      }`}
                    >
                      {formatStatusLabel(e.status)}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleFollowUpCall(e)}
                    className="w-full h-9 rounded-lg bg-[#1E40AF] text-white text-xs font-semibold"
                  >
                    Follow-up Call
                  </button>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
      </div>

      <Toast
        open={toast.open}
        title={toast.title}
        subtitle={toast.subtitle}
        tone={toast.tone}
        onRetry={toast.tone === 'error' ? loadSummary : undefined}
        onClose={() => setToast((prev) => ({ ...prev, open: false }))}
      />
    </div>
  );
}
