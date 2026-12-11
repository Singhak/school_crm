import React, { useCallback, useEffect, useState } from 'react';
import StatsCard from '../components/StatsCard';
import Toast from '../components/Toast';
import {
  BarChartIcon,
  CheckCircleIcon,
  RefreshIcon,
  UsersIcon,
  WalletIcon,
} from '../components/Icons';
import { getOwnerSummary } from '../services/authService';
import { MESSAGES } from '../constants/messages';

function formatCurrency(amount) {
  const num = Number(amount) || 0;
  return `₹${num.toLocaleString('en-IN')}`;
}

function formatDate(value) {
  if (!value) return '-';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '-';
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

export default function OwnerDashboard({ sessionData = null, onNavigate }) {
  const user = (sessionData && sessionData.user) || {};
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalFeesCollectedToday: 0,
    pendingFees: 0,
    totalStudents: 0,
    totalTeachers: 0,
    presentToday: 0,
  });
  const [dailyCollection, setDailyCollection] = useState([]);
  const [toast, setToast] = useState({ open: false, title: '', subtitle: '', tone: 'info' });

  const loadSummary = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getOwnerSummary();
      const data = (res && res.data) || {};
      if (data.stats) setStats(data.stats);
      setDailyCollection(Array.isArray(data.dailyCollection) ? data.dailyCollection : []);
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

  return (
    <div className="space-y-6 pb-20 md:pb-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">
            Owner Dashboard{user.name ? ` — ${user.name}` : ''}
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-0.5">
            Financial overview, daily fee collection, and school-wide metrics.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={loadSummary}
            className="inline-flex items-center gap-2 px-4 h-10 rounded-[10px] border border-[var(--border-color)] bg-[var(--bg-card)] text-sm font-medium text-[var(--text-primary)] hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
          >
            <RefreshIcon className="w-4 h-4" />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate && onNavigate('fee-ledger')}
            className="inline-flex items-center gap-2 px-4 h-10 rounded-[10px] bg-[#1E40AF] text-white text-sm font-medium hover:bg-blue-800 transition-colors"
          >
            <CheckCircleIcon className="w-4 h-4" />
            <span>Approve Discount / Refund</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <StatsCard
          label="Total Fees Collected Today"
          value={formatCurrency(stats.totalFeesCollectedToday)}
          trend="Today"
          trendTone="positive"
          Icon={WalletIcon}
          accent="green"
          loading={loading}
          onClick={() => onNavigate && onNavigate('fee-report')}
        />
        <StatsCard
          label="Pending Fees"
          value={formatCurrency(stats.pendingFees)}
          trend="Due balance"
          trendTone="amber"
          Icon={WalletIcon}
          accent="amber"
          loading={loading}
          onClick={() => onNavigate && onNavigate('fee-due')}
        />
        <StatsCard
          label="Total Students"
          value={stats.totalStudents}
          trend="Active"
          trendTone="neutral"
          Icon={UsersIcon}
          accent="blue"
          loading={loading}
          onClick={() => onNavigate && onNavigate('students')}
        />
        <StatsCard
          label="Total Teachers"
          value={stats.totalTeachers}
          trend="Active"
          trendTone="neutral"
          Icon={UsersIcon}
          accent="blue"
          loading={loading}
          onClick={() => onNavigate && onNavigate('teachers')}
        />
        <StatsCard
          label="Present Today"
          value={stats.presentToday}
          trend="Students"
          trendTone="positive"
          Icon={CheckCircleIcon}
          accent="green"
          loading={loading}
        />
      </div>

      <div className="bg-[var(--bg-card)] rounded-2xl border border-[var(--border-color)] shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-[var(--border-color)] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              Daily Collection
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Recent fee payments and receipts collected by the accounts team.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onNavigate && onNavigate('fee-report')}
              className="inline-flex items-center gap-1.5 px-3.5 h-9 rounded-[10px] border border-[var(--border-color)] text-xs font-semibold text-[var(--text-primary)] hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <BarChartIcon className="w-4 h-4" />
              <span>View Full Fees Report</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate && onNavigate('teacher-report')}
              className="inline-flex items-center gap-1.5 px-3.5 h-9 rounded-[10px] border border-[var(--border-color)] text-xs font-semibold text-[var(--text-primary)] hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <UsersIcon className="w-4 h-4" />
              <span>View Teacher Report</span>
            </button>
          </div>
        </div>

        {loading ? (
          <div className="p-8 text-center text-sm text-[var(--text-secondary)]">
            {MESSAGES.LOADING}
          </div>
        ) : dailyCollection.length === 0 ? (
          <div className="p-10 text-center flex flex-col items-center gap-3">
            <div className="w-12 h-12 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400">
              <WalletIcon className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-[var(--text-primary)]">No data yet</h3>
              <p className="text-sm text-[var(--text-secondary)] mt-0.5">
                No fee collections have been recorded yet.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate && onNavigate('fee-report')}
              className="px-4 h-10 rounded-[10px] bg-[#1E40AF] text-white text-sm font-medium hover:bg-blue-800 transition-colors"
            >
              View Full Fees Report
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[var(--border-color)] text-xs font-semibold uppercase text-[var(--text-secondary)]">
                  <th className="py-3 px-4">Receipt No</th>
                  <th className="py-3 px-4">Student</th>
                  <th className="py-3 px-4">Class</th>
                  <th className="py-3 px-4">Amount</th>
                  <th className="py-3 px-4">Mode</th>
                  <th className="py-3 px-4">Collected By</th>
                  <th className="py-3 px-4">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-color)] text-sm">
                {dailyCollection.map((row) => (
                  <tr
                    key={row.id}
                    className="hover:bg-blue-50/50 dark:hover:bg-slate-800/60 transition-colors"
                  >
                    <td className="py-3 px-4 font-medium text-[var(--text-primary)]">
                      {row.receiptNo}
                    </td>
                    <td className="py-3 px-4 text-[var(--text-primary)]">{row.studentName}</td>
                    <td className="py-3 px-4 text-[var(--text-secondary)]">{row.className}</td>
                    <td className="py-3 px-4 font-semibold text-[#16A34A]">
                      {formatCurrency(row.amountPaid)}
                    </td>
                    <td className="py-3 px-4">
                      <span className="inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-50 text-[#1E40AF] dark:bg-blue-950 dark:text-blue-300">
                        {row.paymentMode}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-[var(--text-secondary)]">{row.collectedBy}</td>
                    <td className="py-3 px-4 text-[var(--text-secondary)]">
                      {formatDate(row.paymentDate)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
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
