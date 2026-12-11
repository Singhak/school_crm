import React, { useCallback, useEffect, useState } from 'react';
import StatsCard from '../components/StatsCard';
import Toast from '../components/Toast';
import {
  BellIcon,
  CalendarIcon,
  CheckCircleIcon,
  ClipboardListIcon,
  RefreshIcon,
  WalletIcon,
} from '../components/Icons';
import { getAccountantSummary } from '../services/authService';
import api from '../services/api';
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

export default function AccountantDashboard({ sessionData = null, onNavigate }) {
  const user = (sessionData && sessionData.user) || {};
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    collectedToday: 0,
    pendingToday: 0,
    dueThisMonth: 0,
    receiptsToday: 0,
  });
  const [dueList, setDueList] = useState([]);
  const [recentPayments, setRecentPayments] = useState([]);
  const [sendingId, setSendingId] = useState('');
  const [toast, setToast] = useState({ open: false, title: '', subtitle: '', tone: 'info' });

  const loadSummary = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getAccountantSummary();
      const data = (res && res.data) || {};
      if (data.stats) setStats(data.stats);
      setDueList(Array.isArray(data.dueList) ? data.dueList : []);
      setRecentPayments(Array.isArray(data.recentPayments) ? data.recentPayments : []);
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

  async function handleSendReminder(studentId) {
    if (!studentId || sendingId) return;
    setSendingId(studentId);
    try {
      await api.post(`/fees/reminder/${studentId}`);
      setToast({
        open: true,
        title: MESSAGES.FEE_REMINDER_SENT,
        subtitle: 'Fee due reminder has been recorded.',
        tone: 'success',
      });
    } catch (err) {
      setToast({
        open: true,
        title: MESSAGES.LOAD_FAILED,
        subtitle: (err && err.message) || 'Unable to send fee reminder.',
        tone: 'error',
      });
    } finally {
      setSendingId('');
    }
  }

  function handlePrintReceipt(payment) {
    if (typeof window !== 'undefined' && typeof window.print === 'function') {
      window.print();
    } else if (onNavigate) {
      onNavigate('fee-ledger');
    }
    if (payment && payment.receiptNo) {
      setToast({
        open: true,
        title: `Receipt ${payment.receiptNo}`,
        subtitle: 'Print dialog opened.',
        tone: 'info',
      });
    }
  }

  return (
    <div className="space-y-6 pb-20 md:pb-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">
            Accountant Dashboard{user.name ? ` — ${user.name}` : ''}
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-0.5">
            Fee collections, pending dues, receipts, and payment reminders.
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
            onClick={() => onNavigate && onNavigate('fee-collect')}
            className="inline-flex items-center gap-2 px-4 h-10 rounded-[10px] bg-[#1E40AF] text-white text-sm font-medium hover:bg-blue-800 transition-colors"
          >
            <WalletIcon className="w-4 h-4" />
            <span>Collect Fees</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatsCard
          label="Collected Today"
          value={formatCurrency(stats.collectedToday)}
          trend="Today"
          trendTone="positive"
          Icon={WalletIcon}
          accent="green"
          loading={loading}
          onClick={() => onNavigate && onNavigate('fee-report')}
        />
        <StatsCard
          label="Pending Today"
          value={formatCurrency(stats.pendingToday)}
          trend="Due balance"
          trendTone="amber"
          Icon={BellIcon}
          accent="amber"
          loading={loading}
          onClick={() => onNavigate && onNavigate('fee-due')}
        />
        <StatsCard
          label="Due This Month"
          value={formatCurrency(stats.dueThisMonth)}
          trend="Current cycle"
          trendTone="amber"
          Icon={CalendarIcon}
          accent="purple"
          loading={loading}
          onClick={() => onNavigate && onNavigate('fee-due')}
        />
        <StatsCard
          label="Receipts Today"
          value={stats.receiptsToday}
          trend="Issued"
          trendTone="positive"
          Icon={CheckCircleIcon}
          accent="blue"
          loading={loading}
          onClick={() => onNavigate && onNavigate('fee-ledger')}
        />
      </div>

      <div className="bg-[var(--bg-card)] rounded-2xl border border-[var(--border-color)] shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-[var(--border-color)] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-[var(--text-primary)]">Due List</h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Students with pending fee balances eligible for collection or reminders.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onNavigate && onNavigate('fee-due')}
              className="inline-flex items-center gap-1.5 px-3.5 h-9 rounded-[10px] border border-[var(--border-color)] text-xs font-semibold text-[var(--text-primary)] hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <span>View Full Due List</span>
            </button>
          </div>
        </div>

        {dueList.length === 0 ? (
          <div className="p-10 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-500 flex items-center justify-center mx-auto">
              <CheckCircleIcon className="w-6 h-6" />
            </div>
            <h3 className="text-base font-semibold text-[var(--text-primary)]">No due fees</h3>
            <p className="text-sm text-[var(--text-secondary)]">
              All active students are up to date on their fee payments.
            </p>
            <button
              type="button"
              onClick={() => onNavigate && onNavigate('fee-collect')}
              className="inline-flex items-center gap-2 px-4 h-10 rounded-[10px] bg-[#1E40AF] text-white text-sm font-medium hover:bg-blue-800 transition-colors"
            >
              <WalletIcon className="w-4 h-4" />
              <span>Collect Fees</span>
            </button>
          </div>
        ) : (
          <>
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 dark:bg-slate-800/60 text-xs uppercase text-[var(--text-secondary)]">
                  <tr>
                    <th className="px-5 py-3 font-semibold">Student</th>
                    <th className="px-5 py-3 font-semibold">Class</th>
                    <th className="px-5 py-3 font-semibold">Total Fee</th>
                    <th className="px-5 py-3 font-semibold">Paid</th>
                    <th className="px-5 py-3 font-semibold">Due Amount</th>
                    <th className="px-5 py-3 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-color)]">
                  {dueList.slice(0, 10).map((row) => (
                    <tr
                      key={row.studentId}
                      className="hover:bg-blue-50/50 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="px-5 py-3.5">
                        <div className="font-medium text-[var(--text-primary)]">{row.studentName}</div>
                        <div className="text-xs text-[var(--text-secondary)]">{row.mobile || '-'}</div>
                      </td>
                      <td className="px-5 py-3.5 text-[var(--text-secondary)]">
                        {row.className} {row.section !== '-' ? `(${row.section})` : ''}
                      </td>
                      <td className="px-5 py-3.5 text-[var(--text-primary)]">
                        {formatCurrency(row.totalFee)}
                      </td>
                      <td className="px-5 py-3.5 text-emerald-600 dark:text-emerald-400 font-medium">
                        {formatCurrency(row.paidAmount)}
                      </td>
                      <td className="px-5 py-3.5">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
                          {formatCurrency(row.dueAmount)}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-right space-x-2">
                        <button
                          type="button"
                          onClick={() => onNavigate && onNavigate('fee-collect')}
                          className="inline-flex items-center px-3 h-8 rounded-lg bg-[#1E40AF] text-white text-xs font-semibold hover:bg-blue-800"
                        >
                          Collect Fees
                        </button>
                        <button
                          type="button"
                          disabled={sendingId === row.studentId}
                          onClick={() => handleSendReminder(row.studentId)}
                          className="inline-flex items-center px-3 h-8 rounded-lg border border-[var(--border-color)] text-xs font-semibold text-[var(--text-primary)] hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50"
                        >
                          {sendingId === row.studentId ? 'Sending...' : 'Send Reminder'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="md:hidden divide-y divide-[var(--border-color)]">
              {dueList.slice(0, 10).map((row) => (
                <div key={row.studentId} className="p-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="font-semibold text-[var(--text-primary)]">{row.studentName}</div>
                      <div className="text-xs text-[var(--text-secondary)]">
                        Class {row.className} • {row.mobile || '-'}
                      </div>
                    </div>
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-800">
                      {formatCurrency(row.dueAmount)}
                    </span>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => onNavigate && onNavigate('fee-collect')}
                      className="flex-1 h-9 rounded-lg bg-[#1E40AF] text-white text-xs font-semibold"
                    >
                      Collect Fees
                    </button>
                    <button
                      type="button"
                      disabled={sendingId === row.studentId}
                      onClick={() => handleSendReminder(row.studentId)}
                      className="flex-1 h-9 rounded-lg border border-[var(--border-color)] text-xs font-semibold text-[var(--text-primary)]"
                    >
                      {sendingId === row.studentId ? 'Sending...' : 'Send Reminder'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      <div className="bg-[var(--bg-card)] rounded-2xl border border-[var(--border-color)] shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-[var(--border-color)] flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-[var(--text-primary)]">Recent Receipts</h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Latest fee receipts ready for printing or ledger review.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate && onNavigate('fee-ledger')}
            className="inline-flex items-center gap-1.5 px-3.5 h-9 rounded-[10px] border border-[var(--border-color)] text-xs font-semibold text-[var(--text-primary)] hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <ClipboardListIcon className="w-3.5 h-3.5" />
            <span>View Ledger</span>
          </button>
        </div>

        {recentPayments.length === 0 ? (
          <div className="p-8 text-center text-sm text-[var(--text-secondary)]">
            No receipts recorded yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 dark:bg-slate-800/60 text-xs uppercase text-[var(--text-secondary)]">
                <tr>
                  <th className="px-5 py-3 font-semibold">Receipt No</th>
                  <th className="px-5 py-3 font-semibold">Student</th>
                  <th className="px-5 py-3 font-semibold">Class</th>
                  <th className="px-5 py-3 font-semibold">Amount</th>
                  <th className="px-5 py-3 font-semibold">Mode</th>
                  <th className="px-5 py-3 font-semibold">Date</th>
                  <th className="px-5 py-3 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-color)]">
                {recentPayments.map((p) => (
                  <tr key={p.id} className="hover:bg-blue-50/50 dark:hover:bg-slate-800/40">
                    <td className="px-5 py-3 font-mono text-xs text-[var(--text-primary)]">{p.receiptNo}</td>
                    <td className="px-5 py-3 font-medium text-[var(--text-primary)]">{p.studentName}</td>
                    <td className="px-5 py-3 text-[var(--text-secondary)]">{p.className}</td>
                    <td className="px-5 py-3 font-semibold text-emerald-600 dark:text-emerald-400">
                      {formatCurrency(p.amountPaid)}
                    </td>
                    <td className="px-5 py-3 text-[var(--text-secondary)]">{p.paymentMode}</td>
                    <td className="px-5 py-3 text-[var(--text-secondary)]">{formatDate(p.paymentDate)}</td>
                    <td className="px-5 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => handlePrintReceipt(p)}
                        className="inline-flex items-center px-3 h-8 rounded-lg border border-[var(--border-color)] text-xs font-semibold text-[var(--text-primary)] hover:bg-slate-50 dark:hover:bg-slate-800"
                      >
                        Print Receipt
                      </button>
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
