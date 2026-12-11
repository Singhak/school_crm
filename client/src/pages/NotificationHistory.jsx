import React, { useCallback, useEffect, useState } from 'react';
import LedgerRow from '../components/LedgerRow';
import StatsCard from '../components/StatsCard';
import Toast from '../components/Toast';
import Pagination from '../components/Pagination';
import { CorrectionModal } from '../components/CorrectionNotifyModals';
import {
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
import {
  getNotifications,
  getNotifyStudents,
  markRead,
  sendNotification,
  sendWhatsApp,
} from '../services/notificationService';
import { MESSAGES } from '../constants/messages';

const CHANNEL_FILTERS = ['All', 'InApp', 'WhatsApp', 'SMS', 'FCM'];
const NOTIFICATION_TYPE_OPTIONS = [
  { value: 'FeesReminder', label: 'Fees Reminder' },
  { value: 'Absent', label: 'Absent' },
  { value: 'Result', label: 'Result' },
  { value: 'Homework', label: 'Homework' },
  { value: 'Notice', label: 'Notice' },
];

function formatDateTime(dateVal) {
  if (!dateVal) return '-';
  const d = new Date(dateVal);
  if (Number.isNaN(d.getTime())) return '-';
  return d.toLocaleString('en-US', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function getStatusPillClass(status) {
  if (status === 'Sent') {
    return 'bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300';
  }
  if (status === 'Read') {
    return 'bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300';
  }
  if (status === 'Pending') {
    return 'bg-orange-100 text-orange-800 dark:bg-orange-900/40 dark:text-orange-300';
  }
  return 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300';
}

export default function NotificationHistory() {
  const [notifications, setNotifications] = useState([]);
  const [students, setStudents] = useState([]);
  const [ledgerEntries, setLedgerEntries] = useState([]);
  const [notices, setNotices] = useState([]);
  const [homeworks, setHomeworks] = useState([]);
  const [stats, setStats] = useState({
    total: 0,
    unread: 0,
    whatsappSent: 0,
    smsCount: 0,
    inAppCount: 0,
  });
  const [channelFilter, setChannelFilter] = useState('All');
  const [typeFilter, setTypeFilter] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [pagination, setPagination] = useState({ total: 0, totalPages: 0 });
  const [loading, setLoading] = useState(true);
  const [showCorrectionModal, setShowCorrectionModal] = useState(false);

  // Send Notification Modal State
  const [showSendModal, setShowSendModal] = useState(false);
  const [sendChannel, setSendChannel] = useState('WhatsApp');
  const [sendType, setSendType] = useState('FeesReminder');
  const [selectedStudentIds, setSelectedStudentIds] = useState([]);
  const [customMessage, setCustomMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [formError, setFormError] = useState('');

  // Toast State (V3: No big red banner)
  const [toast, setToast] = useState({
    open: false,
    title: '',
    subtitle: '',
    tone: 'error',
    hasRetry: false,
  });

  useEffect(() => {
    setPage(1);
  }, [channelFilter, typeFilter]);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [notifRes, corrRes, noticeRes, hwRes, studentRes] = await Promise.all([
        getNotifications({
          channel: channelFilter === 'All' ? '' : channelFilter,
          type: typeFilter,
          page,
          limit,
        }),
        getCorrectionHistory({ type: typeFilter === 'Notice' || typeFilter === 'Homework' ? typeFilter : '' }),
        getNotices(),
        getHomework(),
        getNotifyStudents(),
      ]);

      const items = Array.isArray(notifRes?.data) ? notifRes.data : [];
      setNotifications(items);
      if (notifRes?.pagination) {
        setPagination(notifRes.pagination);
      }
      if (notifRes?.stats) {
        setStats(notifRes.stats);
      } else {
        setStats({
          total: items.length,
          unread: items.filter((n) => n.status !== 'Read').length,
          whatsappSent: items.filter((n) => n.channel === 'WhatsApp' && n.status === 'Sent').length,
          smsCount: items.filter((n) => n.channel === 'SMS').length,
          inAppCount: items.filter((n) => n.channel === 'InApp').length,
        });
      }
      setLedgerEntries(Array.isArray(corrRes?.data) ? corrRes.data : []);
      setNotices(Array.isArray(noticeRes?.data) ? noticeRes.data : []);
      setHomeworks(Array.isArray(hwRes?.data) ? hwRes.data : []);
      setStudents(Array.isArray(studentRes?.data) ? studentRes.data : []);
    } catch (err) {
      setToast({
        open: true,
        title: err.message || MESSAGES.SERVER_UNREACHABLE,
        subtitle: MESSAGES.SERVER_RETRY_SUBTITLE,
        tone: 'error',
        hasRetry: true,
      });
    } finally {
      setLoading(false);
    }
  }, [channelFilter, typeFilter, page, limit]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleMarkRead(notificationId) {
    try {
      await markRead({ notificationId });
      setNotifications((prev) =>
        prev.map((item) =>
          item._id === notificationId ? { ...item, status: 'Read' } : item
        )
      );
      setStats((prev) => ({
        ...prev,
        unread: Math.max(0, (prev.unread || 0) - 1),
      }));
      setToast({
        open: true,
        title: MESSAGES.NOTIFICATION_MARKED_READ_SUCCESS,
        subtitle: '',
        tone: 'success',
        hasRetry: false,
      });
    } catch (err) {
      setToast({
        open: true,
        title: err.message || MESSAGES.UPDATE_FAILED,
        subtitle: '',
        tone: 'error',
        hasRetry: false,
      });
    }
  }

  function handleToggleStudent(studentId) {
    setSelectedStudentIds((prev) => {
      if (prev.includes(studentId)) {
        return prev.filter((id) => id !== studentId);
      }
      if (prev.length >= 50) {
        setFormError(MESSAGES.NOTIFICATION_BULK_LIMIT);
        return prev;
      }
      setFormError('');
      return [...prev, studentId];
    });
  }

  async function handleSendSubmit(e) {
    e.preventDefault();
    setFormError('');

    if (selectedStudentIds.length === 0) {
      setFormError(MESSAGES.NOTIFICATION_STUDENT_REQUIRED);
      return;
    }
    if (selectedStudentIds.length > 50) {
      setFormError(MESSAGES.NOTIFICATION_BULK_LIMIT);
      return;
    }
    if (sendChannel === 'InApp' && !customMessage.trim()) {
      setFormError(MESSAGES.NOTIFICATION_MESSAGE_REQUIRED);
      return;
    }

    setSending(true);
    try {
      if (sendChannel === 'WhatsApp') {
        await sendWhatsApp({
          type: sendType,
          studentIds: selectedStudentIds,
          message: customMessage.trim() || undefined,
        });
      } else {
        await sendNotification({
          type: sendType,
          channel: 'InApp',
          studentIds: selectedStudentIds,
          title: sendType === 'FeesReminder' ? 'Fees Reminder' : sendType,
          message: customMessage.trim(),
        });
      }

      setShowSendModal(false);
      setSelectedStudentIds([]);
      setCustomMessage('');
      setToast({
        open: true,
        title: MESSAGES.NOTIFICATION_SENT_SUCCESS,
        subtitle: '',
        tone: 'success',
        hasRetry: false,
      });
      await loadData();
    } catch (err) {
      setFormError(err.message || MESSAGES.NOTIFICATION_SEND_FAILED);
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="space-y-6">
      <Toast
        open={toast.open}
        title={toast.title}
        subtitle={toast.subtitle}
        tone={toast.tone}
        onRetry={toast.hasRetry ? loadData : undefined}
        onClose={() => setToast((prev) => ({ ...prev, open: false }))}
      />

      {/* 4 Stats Cards - V3 Premium */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatsCard
          label="Total Notifications"
          value={stats.total}
          Icon={BellIcon}
          iconBg="bg-blue-50 dark:bg-blue-950/40"
          iconColor="text-blue-700 dark:text-blue-400"
        />
        <StatsCard
          label="Unread Notifications"
          value={stats.unread}
          Icon={ClockIcon}
          iconBg="bg-orange-50 dark:bg-orange-950/40"
          iconColor="text-orange-600 dark:text-orange-400"
        />
        <StatsCard
          label="WhatsApp Sent"
          value={stats.whatsappSent}
          Icon={CheckCircleIcon}
          iconBg="bg-green-50 dark:bg-green-950/40"
          iconColor="text-green-600 dark:text-green-400"
        />
        <StatsCard
          label="SMS & In-App"
          value={(stats.smsCount || 0) + (stats.inAppCount || 0)}
          Icon={ClipboardListIcon}
          iconBg="bg-purple-50 dark:bg-purple-950/40"
          iconColor="text-purple-600 dark:text-purple-400"
        />
      </section>

      {/* Filter Pills & Actions */}
      <section className="bg-[var(--bg-card)] rounded-2xl border border-[var(--border-color)] shadow-sm p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          {CHANNEL_FILTERS.map((ch) => {
            const active = channelFilter === ch;
            return (
              <button
                key={ch}
                type="button"
                onClick={() => setChannelFilter(ch)}
                className={`h-[36px] px-3.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-[var(--primary)] text-white'
                    : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border border-[var(--border-color)] hover:bg-[var(--bg-hover)]'
                }`}
              >
                {ch}
              </button>
            );
          })}

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            aria-label="Filter by Type"
            className="h-[36px] rounded-[10px] border border-[var(--border-color)] bg-[var(--bg-card)] px-3 text-xs font-medium text-[var(--text-primary)] focus:outline-none focus:border-[var(--primary)]"
          >
            <option value="">All Types</option>
            <option value="FeesReminder">Fees Reminder</option>
            <option value="Absent">Absent</option>
            <option value="Result">Result</option>
            <option value="Homework">Homework</option>
            <option value="Notice">Notice</option>
            <option value="General">General</option>
          </select>

          <button
            type="button"
            onClick={loadData}
            className="h-[36px] px-3.5 rounded-[10px] border border-[var(--border-color)] bg-[var(--bg-card)] text-xs font-semibold text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] cursor-pointer inline-flex items-center gap-1.5"
          >
            <RefreshIcon className="w-3.5 h-3.5" />
            Refresh
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              setFormError('');
              setShowSendModal(true);
            }}
            data-testid="open-send-notification-btn"
            className="h-[44px] px-4 rounded-[10px] bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-white text-sm font-semibold cursor-pointer transition-colors"
          >
            {MESSAGES.NOTIFICATION_SEND_BTN}
          </button>
          <button
            type="button"
            onClick={() => setShowCorrectionModal(true)}
            data-testid="open-correction-form-btn"
            className="h-[44px] px-4 rounded-[10px] border border-[var(--border-color)] bg-[var(--bg-surface)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] text-sm font-semibold cursor-pointer transition-colors"
          >
            New Correction
          </button>
        </div>
      </section>

      {/* Notification History Table (Desktop) / Cards (Mobile) */}
      <section className="bg-[var(--bg-card)] rounded-2xl border border-[var(--border-color)] shadow-sm p-5">
        <div className="mb-4">
          <h2 className="text-base font-semibold text-[var(--text-primary)]">
            {MESSAGES.NOTIFICATION_HISTORY_TITLE}
          </h2>
          <p className="text-xs text-[var(--text-muted)] mt-0.5">
            {MESSAGES.NOTIFICATION_HISTORY_SUBTITLE}
          </p>
        </div>

        {loading ? (
          <p className="text-sm text-[var(--text-muted)] py-8 text-center">
            {MESSAGES.LOADING}
          </p>
        ) : notifications.length === 0 ? (
          <div className="text-center py-10">
            <BellIcon className="w-12 h-12 text-[var(--text-muted)] mx-auto mb-3 opacity-50" />
            <p className="text-base font-semibold text-[var(--text-primary)]">
              {MESSAGES.NOTIFICATION_EMPTY_TITLE}
            </p>
            <p className="text-sm text-[var(--text-muted)] mt-1">
              {MESSAGES.NOTIFICATION_EMPTY_TEXT}
            </p>
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto border border-[var(--border-color)] rounded-xl">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[var(--bg-surface)] border-b border-[var(--border-color)] text-xs font-semibold text-[var(--text-secondary)]">
                    <th className="px-4 py-3">To</th>
                    <th className="px-4 py-3">Message</th>
                    <th className="px-4 py-3">Channel</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Sent At</th>
                    <th className="px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {notifications.map((n) => {
                    const isUnread = n.status !== 'Read';
                    const recipientName =
                      (n.studentId && n.studentId.student_name) ||
                      (n.userId && n.userId.name) ||
                      'School User';
                    const recipientSub =
                      n.studentId
                        ? `${n.studentId.parent_name || 'Parent'} (${n.studentId.class_name || '-'})`
                        : n.mobile || (n.userId && n.userId.mobile) || n.type;

                    return (
                      <tr
                        key={n._id}
                        className="border-b border-[var(--border-color)] hover:bg-[var(--bg-hover)] transition-colors"
                      >
                        <td className="px-4 py-3 text-sm text-[var(--text-primary)] whitespace-nowrap">
                          <div className="flex items-center gap-2">
                            <span
                              className={`w-2 h-2 rounded-full shrink-0 ${
                                isUnread ? 'bg-blue-600' : 'bg-transparent'
                              }`}
                            />
                            <div>
                              <div className="font-semibold">{recipientName}</div>
                              <div className="text-xs text-[var(--text-muted)]">
                                {recipientSub}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-xs text-[var(--text-secondary)] max-w-md whitespace-pre-line">
                          <span className="inline-block font-semibold text-[var(--text-primary)] mr-1.5">
                            [{n.type}]
                          </span>
                          {n.message}
                        </td>
                        <td className="px-4 py-3 text-xs font-medium text-[var(--text-secondary)] whitespace-nowrap">
                          {n.channel || 'WhatsApp'}
                        </td>
                        <td className="px-4 py-3 text-xs whitespace-nowrap">
                          <span
                            className={`inline-flex items-center px-3 py-1 rounded-full font-semibold ${getStatusPillClass(
                              n.status
                            )}`}
                          >
                            {n.status}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-xs text-[var(--text-muted)] whitespace-nowrap">
                          {formatDateTime(n.sentAt)}
                        </td>
                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          {isUnread ? (
                            <button
                              type="button"
                              onClick={() => handleMarkRead(n._id)}
                              className="text-xs font-semibold text-[var(--primary)] hover:underline cursor-pointer"
                            >
                              {MESSAGES.NOTIFICATION_MARK_READ}
                            </button>
                          ) : (
                            <span className="text-xs text-[var(--text-muted)]">-</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Card List */}
            <div className="md:hidden space-y-3">
              {notifications.map((n) => {
                const isUnread = n.status !== 'Read';
                const recipientName =
                  (n.studentId && n.studentId.student_name) ||
                  (n.userId && n.userId.name) ||
                  'School User';
                return (
                  <div
                    key={n._id}
                    className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-4 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                            isUnread ? 'bg-blue-600' : 'bg-transparent'
                          }`}
                        />
                        <span className="text-sm font-semibold text-[var(--text-primary)] truncate">
                          {recipientName}
                        </span>
                      </div>
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${getStatusPillClass(
                          n.status
                        )}`}
                      >
                        {n.status}
                      </span>
                    </div>
                    <p className="text-xs text-[var(--text-secondary)] whitespace-pre-line">
                      {n.message}
                    </p>
                    <div className="flex items-center justify-between text-xs text-[var(--text-muted)] pt-1">
                      <span>
                        {n.channel || 'WhatsApp'} &bull; {formatDateTime(n.sentAt)}
                      </span>
                      {isUnread ? (
                        <button
                          type="button"
                          onClick={() => handleMarkRead(n._id)}
                          className="font-semibold text-[var(--primary)] cursor-pointer"
                        >
                          {MESSAGES.NOTIFICATION_MARK_READ}
                        </button>
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="mt-4">
              <Pagination
                page={page}
                limit={limit}
                total={pagination.total}
                totalPages={pagination.totalPages}
                onPageChange={setPage}
                onLimitChange={(nextLimit) => {
                  setLimit(nextLimit);
                  setPage(1);
                }}
                itemLabel="notifications"
              />
            </div>
          </>
        )}
      </section>

      {/* Correction Ledger */}
      <section className="bg-[var(--bg-card)] rounded-2xl border border-[var(--border-color)] shadow-sm p-5">
        <div className="mb-4">
          <h2 className="text-base font-semibold text-[var(--text-primary)]">
            Correction Ledger (Original + Corrections)
          </h2>
          <p className="text-xs text-[var(--text-muted)] mt-0.5">
            Original entries are preserved and never deleted.
          </p>
        </div>

        {loading ? (
          <p className="text-sm text-[var(--text-muted)] py-8 text-center">
            {MESSAGES.LOADING}
          </p>
        ) : ledgerEntries.length === 0 ? (
          <div className="text-center py-8">
            <p className="text-sm font-semibold text-[var(--text-primary)]">
              No corrections found.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto border border-[var(--border-color)] rounded-xl">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[var(--bg-surface)] border-b border-[var(--border-color)] text-xs font-semibold text-[var(--text-secondary)]">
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

      {/* Send Notification Modal */}
      {showSendModal ? (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-[var(--text-primary)]">
                {MESSAGES.NOTIFICATION_SEND_TITLE}
              </h3>
              <button
                type="button"
                onClick={() => setShowSendModal(false)}
                className="text-[var(--text-muted)] hover:text-[var(--text-primary)] text-lg cursor-pointer"
              >
                &times;
              </button>
            </div>

            <form onSubmit={handleSendSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                    Channel
                  </label>
                  <select
                    value={sendChannel}
                    onChange={(e) => setSendChannel(e.target.value)}
                    className="w-full h-[44px] rounded-[8px] border border-[var(--border-color)] bg-[var(--bg-surface)] px-3 text-sm text-[var(--text-primary)]"
                  >
                    <option value="WhatsApp">WhatsApp (WABA Template)</option>
                    <option value="InApp">In-App Notification</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                    Notification Type
                  </label>
                  <select
                    value={sendType}
                    onChange={(e) => setSendType(e.target.value)}
                    className="w-full h-[44px] rounded-[8px] border border-[var(--border-color)] bg-[var(--bg-surface)] px-3 text-sm text-[var(--text-primary)]"
                  >
                    {NOTIFICATION_TYPE_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-medium text-[var(--text-secondary)]">
                    Select Students (Max 50) *
                  </label>
                  <span className="text-xs text-[var(--text-muted)]">
                    {selectedStudentIds.length} / 50 selected
                  </span>
                </div>
                <div className="max-h-40 overflow-y-auto rounded-[8px] border border-[var(--border-color)] bg-[var(--bg-surface)] p-2 space-y-1">
                  {students.length === 0 ? (
                    <p className="text-xs text-[var(--text-muted)] p-2">
                      No students available.
                    </p>
                  ) : (
                    students.map((st) => (
                      <label
                        key={st._id}
                        className="flex items-center gap-2 px-2 py-1.5 rounded hover:bg-[var(--bg-hover)] cursor-pointer text-xs text-[var(--text-primary)]"
                      >
                        <input
                          type="checkbox"
                          checked={selectedStudentIds.includes(st._id)}
                          onChange={() => handleToggleStudent(st._id)}
                          className="rounded border-[var(--border-color)]"
                        />
                        <span className="font-medium">{st.student_name}</span>
                        <span className="text-[var(--text-muted)]">
                          ({st.class_name || '-'} &bull; {st.mobile || 'No mobile'})
                        </span>
                      </label>
                    ))
                  )}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                  Message {sendChannel === 'InApp' ? '*' : '(Optional custom override)'}
                </label>
                <textarea
                  rows={3}
                  value={customMessage}
                  onChange={(e) => setCustomMessage(e.target.value)}
                  placeholder="Enter notification message..."
                  className="w-full rounded-[8px] border border-[var(--border-color)] bg-[var(--bg-surface)] p-3 text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--primary)]"
                />
              </div>

              {formError ? (
                <p className="text-xs font-medium text-red-600 dark:text-red-400">
                  {formError}
                </p>
              ) : null}

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowSendModal(false)}
                  className="h-[44px] px-4 rounded-[10px] border border-[var(--border-color)] text-sm font-semibold text-[var(--text-secondary)] cursor-pointer"
                >
                  {MESSAGES.BTN_CANCEL}
                </button>
                <button
                  type="submit"
                  disabled={sending}
                  data-testid="submit-send-notification-btn"
                  className="h-[44px] px-5 rounded-[10px] bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
                >
                  {sending ? MESSAGES.BTN_SENDING : MESSAGES.BTN_SEND}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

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
