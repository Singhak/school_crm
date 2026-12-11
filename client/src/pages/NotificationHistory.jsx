import React, { useCallback, useEffect, useState } from 'react';
import LedgerRow from '../components/LedgerRow';
import StatsCard from '../components/StatsCard';
import { CorrectionModal } from '../components/CorrectionNotifyModals';
import {
  AlertCircleIcon,
  BellIcon,
  CheckCircleIcon,
  ClipboardListIcon,
  ClockIcon,
  RefreshIcon,
} from '../components/Icons';
import {
  getCorrectionHistory,
  getHomework,
  getNotices,
} from '../services/dashboardService';
import { getDashboardNotifyHistory } from '../services/notificationService';

function formatDateTime(dateVal) {
  if (!dateVal) return '-';
  const d = new Date(dateVal);
  if (Number.isNaN(d.getTime())) return '-';
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function NotificationHistory() {
  const [notifications, setNotifications] = useState([]);
  const [ledgerEntries, setLedgerEntries] = useState([]);
  const [notices, setNotices] = useState([]);
  const [homeworks, setHomeworks] = useState([]);
  const [stats, setStats] = useState({
    totalCorrections: 0,
    totalNotifications: 0,
    pendingNotify: 0,
  });
  const [typeFilter, setTypeFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState('');
  const [showCorrectionModal, setShowCorrectionModal] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setFetchError('');
    try {
      const [notifRes, corrRes, noticeRes, hwRes] = await Promise.all([
        getDashboardNotifyHistory({ type: typeFilter }),
        getCorrectionHistory({ type: typeFilter }),
        getNotices(),
        getHomework(),
      ]);

      setNotifications(Array.isArray(notifRes?.data) ? notifRes.data : []);
      if (notifRes?.stats) {
        setStats(notifRes.stats);
      }
      setLedgerEntries(Array.isArray(corrRes?.data) ? corrRes.data : []);
      setNotices(Array.isArray(noticeRes?.data) ? noticeRes.data : []);
      setHomeworks(Array.isArray(hwRes?.data) ? hwRes.data : []);
    } catch (err) {
      setFetchError(err.message || 'Server se connect nahi ho pa raha. Server chal raha hai? Check karo');
    } finally {
      setLoading(false);
    }
  }, [typeFilter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  return (
    <div className="space-y-6">
      {/* 4 Stats Cards - V2 Premium */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <StatsCard
          label="Total Corrections"
          value={stats.totalCorrections}
          Icon={ClipboardListIcon}
          iconBg="bg-amber-50"
          iconColor="text-amber-600"
        />
        <StatsCard
          label="Total Notifications"
          value={stats.totalNotifications}
          Icon={BellIcon}
          iconBg="bg-blue-50"
          iconColor="text-blue-700"
        />
        <StatsCard
          label="Pending Notify"
          value={stats.pendingNotify}
          Icon={ClockIcon}
          iconBg="bg-amber-50"
          iconColor="text-amber-600"
        />
        <StatsCard
          label="WhatsApp Sent"
          value={notifications.filter((n) => n.status === 'Sent').length}
          Icon={CheckCircleIcon}
          iconBg="bg-green-50"
          iconColor="text-green-600"
        />
      </section>

      {/* Filter & Action Bar */}
      <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="h-[44px] rounded-[10px] border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:outline-none focus:border-blue-700 focus:ring-1 focus:ring-blue-700"
            aria-label="Filter by Type"
          >
            <option value="">All Types (Notice + Homework)</option>
            <option value="Notice">Notice Only</option>
            <option value="Homework">Homework Only</option>
          </select>

          <button
            type="button"
            onClick={loadData}
            className="h-[44px] px-4 rounded-[10px] border border-slate-200 bg-white text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer inline-flex items-center gap-2"
          >
            <RefreshIcon className="w-4 h-4" />
            Refresh
          </button>
        </div>

        <button
          type="button"
          onClick={() => setShowCorrectionModal(true)}
          data-testid="open-correction-form-btn"
          className="h-[44px] px-5 rounded-[10px] bg-orange-500 hover:bg-orange-600 text-white text-sm font-semibold cursor-pointer transition-colors"
        >
          + New Correction
        </button>
      </section>

      {fetchError ? (
        <div className="bg-white rounded-2xl border border-red-200 shadow-sm p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3 text-red-600">
            <AlertCircleIcon className="w-6 h-6 shrink-0" />
            <div>
              <p className="font-semibold text-sm">{fetchError}</p>
              <p className="text-xs text-slate-500 mt-0.5">Server chal raha hai? Check karo</p>
            </div>
          </div>
          <button
            type="button"
            onClick={loadData}
            className="h-[44px] px-4 rounded-[10px] bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold cursor-pointer"
          >
            Retry
          </button>
        </div>
      ) : null}

      {/* Correction Ledger */}
      <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
        <div className="mb-4">
          <h2 className="text-lg font-semibold text-slate-900">
            Correction Ledger (Original + Corrections)
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Original entries kabhi delete nahi hoti — dono ledger me dikhti hain
          </p>
        </div>

        {loading ? (
          <p className="text-sm text-slate-500 py-8 text-center">Loading ledger...</p>
        ) : ledgerEntries.length === 0 ? (
          <div className="text-center py-8">
            <p className="text-sm font-semibold text-slate-700">Abhi koi correction nahi hui hai</p>
            <p className="text-xs text-slate-500 mt-1">
              Kisi Notice ya Homework par Correction button dabakar update karo
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-700">
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Entry Type</th>
                  <th className="px-4 py-3">Title</th>
                  <th className="px-4 py-3">Message / Description</th>
                  <th className="px-4 py-3">Reason</th>
                  <th className="px-4 py-3">By</th>
                </tr>
              </thead>
              <tbody>
                {ledgerEntries.map((entry) => (
                  <LedgerRow key={entry._id} variant="content" entry={entry} />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Notification History */}
      <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
        <div className="mb-4">
          <h2 className="text-lg font-semibold text-slate-900">
            WhatsApp Notification History
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Parents ko bheje gaye sabhi Notice aur Homework alerts
          </p>
        </div>

        {loading ? (
          <p className="text-sm text-slate-500 py-8 text-center">Loading notifications...</p>
        ) : notifications.length === 0 ? (
          <div className="text-center py-8">
            <p className="text-sm font-semibold text-slate-700">Koi notification abhi tak nahi bheja gaya</p>
          </div>
        ) : (
          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-700">
                  <th className="px-4 py-3">Sent At</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Student / Parent</th>
                  <th className="px-4 py-3">Message</th>
                  <th className="px-4 py-3">Channel</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody>
                {notifications.map((n) => (
                  <tr key={n._id} className="border-b border-slate-100 hover:bg-slate-50">
                    <td className="px-4 py-3 text-xs text-slate-600 whitespace-nowrap">
                      {formatDateTime(n.sentAt)}
                    </td>
                    <td className="px-4 py-3 text-xs whitespace-nowrap">
                      <span className="inline-flex items-center px-2.5 py-1 rounded-full font-semibold bg-blue-100 text-blue-800">
                        {n.type}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm text-slate-900 whitespace-nowrap">
                      <div className="font-semibold">
                        {n.studentId?.student_name || 'Student'}
                      </div>
                      <div className="text-xs text-slate-500">
                        {n.studentId?.parent_name || '-'} ({n.studentId?.class_name || '-'})
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-700 max-w-md whitespace-pre-line">
                      {n.message}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-700 whitespace-nowrap">
                      {n.channel || 'WhatsApp'}
                    </td>
                    <td className="px-4 py-3 text-xs whitespace-nowrap">
                      <span
                        className={`inline-flex items-center px-2.5 py-1 rounded-full font-semibold ${
                          n.status === 'Sent'
                            ? 'bg-green-100 text-green-800'
                            : 'bg-red-100 text-red-800'
                        }`}
                      >
                        {n.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <CorrectionModal
        isOpen={showCorrectionModal}
        onClose={() => setShowCorrectionModal(false)}
        initialType="Notice"
        notices={notices}
        homeworks={homeworks}
        onSuccess={loadData}
      />
    </div>
  );
}
