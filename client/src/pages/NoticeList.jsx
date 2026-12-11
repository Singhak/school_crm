import React, { useCallback, useEffect, useRef, useState } from 'react';
import NoticeCard from '../components/NoticeCard';
import StatsCard from '../components/StatsCard';
import Pagination from '../components/Pagination';
import { MESSAGES } from '../constants/messages';
import {
  CorrectionLedgerModal,
  CorrectionModal,
  NotifyModal,
} from '../components/CorrectionNotifyModals';
import {
  AlertCircleIcon,
  BellIcon,
  CalendarIcon,
  CheckCircleIcon,
  ClipboardListIcon,
  ClockIcon,
  FilterIcon,
  PlusIcon,
  RefreshIcon,
  UsersIcon,
} from '../components/Icons';
import {
  createNotice,
  getNotice,
  getNotices,
  updateNotice,
} from '../services/dashboardService';
import { getDashboardNotifyHistory } from '../services/notificationService';
import useTeacherAssignedClasses from '../hooks/useTeacherAssignedClasses';

const CLASS_OPTIONS = [
  'All',
  'Nursery',
  'LKG',
  'UKG',
  'Class 1',
  'Class 2',
  'Class 3',
  'Class 4',
  'Class 5',
  'Class 6',
  'Class 7',
  'Class 8',
  'Class 9',
  'Class 10',
  'Class 11',
  'Class 12',
];

const PRIORITY_OPTIONS = ['Normal', 'Important'];

const INPUT_CLASS =
  'w-full h-[44px] rounded-[10px] border border-slate-200 bg-white pl-10 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-700 focus:ring-1 focus:ring-blue-700';

const LABEL_CLASS = 'block text-sm font-medium text-slate-700 mb-1';

function todayDateInput() {
  return new Date().toISOString().slice(0, 10);
}

function formatDate(dateValue) {
  if (!dateValue) return '-';
  const d = new Date(dateValue);
  if (Number.isNaN(d.getTime())) return '-';
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export default function NoticeList() {
  const { classOptions } = useTeacherAssignedClasses(CLASS_OPTIONS);
  const titleInputRef = useRef(null);

  const [notices, setNotices] = useState([]);
  const [stats, setStats] = useState({ total: 0, important: 0, active: 0, inactive: 0 });
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState('');

  // Create Form State
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [className, setClassName] = useState('All');
  const [publishDate, setPublishDate] = useState(todayDateInput);
  const [priority, setPriority] = useState('Normal');
  const [createdBy, setCreatedBy] = useState('Admin');
  const [formErrors, setFormErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState('');
  const [saveError, setSaveError] = useState('');

  // Filter State
  const [filterClass, setFilterClass] = useState('');
  const [filterPriority, setFilterPriority] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [pagination, setPagination] = useState({ total: 0, totalPages: 0 });

  // Detail & Status Update State
  const [selectedNotice, setSelectedNotice] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [updatingId, setUpdatingId] = useState('');

  // Correction & Notification Modals
  const [correctionTarget, setCorrectionTarget] = useState(null);
  const [notifyTarget, setNotifyTarget] = useState(null);
  const [historyTarget, setHistoryTarget] = useState(null);
  const [notifiedIds, setNotifiedIds] = useState(() => new Set());

  useEffect(() => {
    setPage(1);
  }, [filterClass, filterPriority]);

  const loadNotices = useCallback(async () => {
    setLoading(true);
    setFetchError('');
    try {
      const [res, histRes] = await Promise.all([
        getNotices({
          className: filterClass,
          priority: filterPriority,
          page,
          limit,
        }),
        getDashboardNotifyHistory({ type: 'Notice' }).catch(() => null),
      ]);
      const list = Array.isArray(res && res.data) ? res.data : [];
      setNotices(list);
      if (res && res.pagination) {
        setPagination(res.pagination);
      }
      if (histRes && Array.isArray(histRes.data)) {
        setNotifiedIds(
          new Set(
            histRes.data
              .filter((n) => n.status === 'Sent' && n.refId)
              .map((n) => String(n.refId))
          )
        );
      }
      if (res && res.stats) {
        setStats(res.stats);
      } else {
        setStats({
          total: list.length,
          important: list.filter((n) => n.priority === 'Important' && n.status === 'Active').length,
          active: list.filter((n) => n.status === 'Active').length,
          inactive: list.filter((n) => n.status === 'Inactive').length,
        });
      }
    } catch (err) {
      setFetchError(err.message || MESSAGES.LOAD_FAILED);
      setPagination({ total: 0, totalPages: 0 });
    } finally {
      setLoading(false);
    }
  }, [filterClass, filterPriority, page, limit]);

  useEffect(() => {
    loadNotices();
  }, [loadNotices]);

  function focusCreateForm() {
    if (titleInputRef.current) {
      titleInputRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
      titleInputRef.current.focus();
    }
  }

  async function handleCreateSubmit(e) {
    e.preventDefault();
    setSaveSuccess('');
    setSaveError('');

    const trimmedTitle = title.trim();
    const trimmedMessage = message.trim();
    const nextErrors = {};

    if (!trimmedTitle) {
      nextErrors.title = MESSAGES.NOTICE_TITLE_MESSAGE_REQUIRED;
    }
    if (!trimmedMessage) {
      nextErrors.message = MESSAGES.NOTICE_TITLE_MESSAGE_REQUIRED;
    }

    if (Object.keys(nextErrors).length > 0) {
      setFormErrors(nextErrors);
      setSaveError(MESSAGES.NOTICE_TITLE_MESSAGE_REQUIRED);
      return;
    }

    setFormErrors({});
    setSaving(true);
    try {
      const res = await createNotice({
        title: trimmedTitle,
        message: trimmedMessage,
        className: className || 'All',
        publishDate: publishDate || todayDateInput(),
        priority: priority || 'Normal',
        createdBy: createdBy.trim() || 'Admin',
      });
      setTitle('');
      setMessage('');
      setClassName('All');
      setPublishDate(todayDateInput());
      setPriority('Normal');
      setCreatedBy('Admin');
      setSaveSuccess((res && res.message) || 'Notice saved successfully.');
      await loadNotices();
    } catch (err) {
      setSaveError(err.message || MESSAGES.SAVE_FAILED);
    } finally {
      setSaving(false);
    }
  }

  async function handleViewDetail(notice) {
    if (!notice || !notice._id) return;
    setSelectedNotice(notice);
    setDetailLoading(true);
    try {
      const res = await getNotice(notice._id);
      if (res && res.data) {
        setSelectedNotice(res.data);
      }
    } catch {
      // Keep already loaded notice data if detail fetch fails
    } finally {
      setDetailLoading(false);
    }
  }

  async function handleToggleStatus(notice) {
    if (!notice || !notice._id) return;
    const nextStatus = notice.status === 'Inactive' ? 'Active' : 'Inactive';
    setUpdatingId(notice._id);
    try {
      const res = await updateNotice(notice._id, { status: nextStatus });
      const updated = res && res.data ? res.data : { ...notice, status: nextStatus };
      if (selectedNotice && selectedNotice._id === notice._id) {
        setSelectedNotice(updated);
      }
      await loadNotices();
    } catch (err) {
      setFetchError(err.message || MESSAGES.UPDATE_FAILED);
    } finally {
      setUpdatingId('');
    }
  }

  function handleResetFilters() {
    setFilterClass('');
    setFilterPriority('');
  }

  return (
    <div className="space-y-6">
      {/* 4 Stats Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5" aria-label="Notice Stats">
        <StatsCard
          label="Total Notices"
          value={stats.total}
          subtitle="All announcements"
          Icon={ClipboardListIcon}
          accent="blue"
          loading={loading}
        />
        <StatsCard
          label="Important"
          value={stats.important}
          subtitle="Active important alerts"
          Icon={BellIcon}
          accent="amber"
          loading={loading}
        />
        <StatsCard
          label="Active"
          value={stats.active}
          subtitle="Visible on notice board"
          Icon={CheckCircleIcon}
          accent="blue"
          loading={loading}
        />
        <StatsCard
          label="Inactive"
          value={stats.inactive}
          subtitle="Archived notices"
          Icon={ClockIcon}
          accent="amber"
          loading={loading}
        />
      </section>

      {/* Create Notice Form Card */}
      <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 md:p-6">
        <div className="flex items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Create New Notice</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Publish a notice for all or a specific class.
            </p>
          </div>
        </div>

        <form onSubmit={handleCreateSubmit} noValidate className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Title */}
          <div>
            <label htmlFor="notice-title" className={LABEL_CLASS}>
              Title <span className="text-red-600">*</span>
            </label>
            <div className="relative">
              <ClipboardListIcon className="w-[18px] h-[18px] text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                ref={titleInputRef}
                id="notice-title"
                type="text"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  if (formErrors.title) setFormErrors((prev) => ({ ...prev, title: '' }));
                }}
                placeholder="e.g. Holiday Notice"
                className={INPUT_CLASS}
              />
            </div>
            {formErrors.title ? (
              <p className="text-xs text-red-600 mt-1">{formErrors.title}</p>
            ) : null}
          </div>

          {/* Class */}
          <div>
            <label htmlFor="notice-class" className={LABEL_CLASS}>
              Class
            </label>
            <div className="relative">
              <UsersIcon className="w-[18px] h-[18px] text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <select
                id="notice-class"
                value={className}
                onChange={(e) => setClassName(e.target.value)}
                className={INPUT_CLASS}
              >
                {classOptions.map((cls) => (
                  <option key={cls} value={cls}>
                    {cls === 'All' ? 'All Classes' : cls}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Publish Date */}
          <div>
            <label htmlFor="notice-date" className={LABEL_CLASS}>
              Publish Date
            </label>
            <div className="relative">
              <CalendarIcon className="w-[18px] h-[18px] text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="notice-date"
                type="date"
                value={publishDate}
                onChange={(e) => setPublishDate(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>
          </div>

          {/* Priority */}
          <div>
            <label htmlFor="notice-priority" className={LABEL_CLASS}>
              Priority
            </label>
            <div className="relative">
              <BellIcon className="w-[18px] h-[18px] text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <select
                id="notice-priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
                className={INPUT_CLASS}
              >
                {PRIORITY_OPTIONS.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Created By */}
          <div className="md:col-span-2">
            <label htmlFor="notice-created-by" className={LABEL_CLASS}>
              Created By
            </label>
            <div className="relative">
              <UsersIcon className="w-[18px] h-[18px] text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="notice-created-by"
                type="text"
                value={createdBy}
                onChange={(e) => setCreatedBy(e.target.value)}
                placeholder="Admin / Principal"
                className={INPUT_CLASS}
              />
            </div>
          </div>

          {/* Message */}
          <div className="md:col-span-2">
            <label htmlFor="notice-message" className={LABEL_CLASS}>
              Message <span className="text-red-600">*</span>
            </label>
            <textarea
              id="notice-message"
              rows={3}
              value={message}
              onChange={(e) => {
                setMessage(e.target.value);
                if (formErrors.message) setFormErrors((prev) => ({ ...prev, message: '' }));
              }}
              placeholder="Enter full notice message..."
              className="w-full rounded-[10px] border border-slate-200 bg-white p-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-700 focus:ring-1 focus:ring-blue-700"
            />
            {formErrors.message ? (
              <p className="text-xs text-red-600 mt-1">{formErrors.message}</p>
            ) : null}
          </div>

          {/* Form Feedback + Submit */}
          <div className="md:col-span-2 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-1">
            <div>
              {saveError ? (
                <p className="text-xs font-medium text-red-600">{saveError}</p>
              ) : null}
              {saveSuccess ? (
                <p className="text-xs font-medium text-green-600">{saveSuccess}</p>
              ) : null}
            </div>

            <button
              type="submit"
              disabled={saving}
              className="h-[44px] px-5 rounded-[10px] bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors disabled:opacity-50 w-full sm:w-auto"
            >
              <PlusIcon className="w-[18px] h-[18px]" />
              {saving ? 'Saving...' : 'Save Notice'}
            </button>
          </div>
        </form>
      </section>

      {/* Filter Card */}
      <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
          <div>
            <label htmlFor="filter-class" className={LABEL_CLASS}>
              Filter by Class
            </label>
            <div className="relative">
              <FilterIcon className="w-[18px] h-[18px] text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <select
                id="filter-class"
                value={filterClass}
                onChange={(e) => setFilterClass(e.target.value)}
                className={INPUT_CLASS}
              >
                <option value="">All Classes</option>
                {classOptions.map((cls) => (
                  <option key={cls} value={cls}>
                    {cls}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="filter-priority" className={LABEL_CLASS}>
              Filter by Priority
            </label>
            <div className="relative">
              <BellIcon className="w-[18px] h-[18px] text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <select
                id="filter-priority"
                value={filterPriority}
                onChange={(e) => setFilterPriority(e.target.value)}
                className={INPUT_CLASS}
              >
                <option value="">All Priorities</option>
                {PRIORITY_OPTIONS.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={loadNotices}
              className="h-[44px] px-4 rounded-[10px] bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              <RefreshIcon className="w-4 h-4" />
              Refresh
            </button>
            <button
              type="button"
              onClick={handleResetFilters}
              className="h-[44px] px-4 rounded-[10px] text-sm font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer transition-colors"
            >
              Reset
            </button>
          </div>
        </div>
      </section>

      {/* Error State */}
      {fetchError ? (
        <div className="bg-red-50 border border-red-200 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-start gap-3">
            <AlertCircleIcon className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-red-700">{fetchError}</p>
              <p className="text-xs text-red-600 mt-0.5">{MESSAGES.SERVER_UNREACHABLE}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={loadNotices}
            className="h-[44px] px-4 rounded-[10px] bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold cursor-pointer shrink-0"
          >
            Retry
          </button>
        </div>
      ) : null}

      {/* Notice List / Empty State */}
      {loading ? (
        <div className="space-y-4">
          {[1, 2].map((idx) => (
            <div
              key={idx}
              className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 animate-pulse"
            >
              <div className="h-4 w-24 bg-slate-200 rounded mb-3" />
              <div className="h-5 w-1/3 bg-slate-200 rounded mb-2" />
              <div className="h-4 w-2/3 bg-slate-100 rounded" />
            </div>
          ))}
        </div>
      ) : notices.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-10 text-center flex flex-col items-center">
          <div className="w-12 h-12 rounded-full bg-blue-50 text-blue-700 flex items-center justify-center mb-3">
            <BellIcon className="w-6 h-6" />
          </div>
          <h3 className="text-base font-semibold text-slate-900">No Notices Found</h3>
          <p className="text-sm text-slate-500 mt-1 mb-4">
            Create your first notice for students and parents.
          </p>
          <button
            type="button"
            onClick={focusCreateForm}
            className="h-[44px] px-5 rounded-[10px] bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer transition-colors"
          >
            <PlusIcon className="w-[18px] h-[18px]" />
            Create Notice
          </button>
        </div>
      ) : (
        <section className="space-y-4" aria-label="Notice List">
          {notices.map((notice) => (
            <NoticeCard
              key={notice._id}
              notice={notice}
              onViewDetail={handleViewDetail}
              onToggleStatus={handleToggleStatus}
              onCorrect={(n) => setCorrectionTarget(n)}
              onNotify={(n) => setNotifyTarget(n)}
              onViewHistory={(n) => setHistoryTarget(n)}
              isNotified={notifiedIds.has(String(notice._id))}
              updatingId={updatingId}
            />
          ))}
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
            itemLabel="notices"
          />
        </section>
      )}

      {/* Notice Detail Modal */}
      {selectedNotice ? (
        <div
          className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="notice-detail-title"
        >
          <div className="bg-white rounded-2xl border border-slate-200 shadow-lg max-w-lg w-full p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${
                    selectedNotice.priority === 'Important'
                      ? 'bg-red-100 text-red-700'
                      : 'bg-blue-100 text-blue-800'
                  }`}
                >
                  {selectedNotice.priority || 'Normal'}
                </span>
                <span
                  className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${
                    selectedNotice.status === 'Inactive'
                      ? 'bg-slate-100 text-slate-600'
                      : 'bg-green-100 text-green-800'
                  }`}
                >
                  {selectedNotice.status || 'Active'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setSelectedNotice(null)}
                className="text-sm font-semibold text-slate-500 hover:text-slate-900 cursor-pointer"
              >
                Close
              </button>
            </div>

            {detailLoading ? (
              <p className="text-sm text-slate-500">Loading detail...</p>
            ) : (
              <>
                <h3 id="notice-detail-title" className="text-lg font-bold text-slate-900">
                  {selectedNotice.title}
                </h3>
                <p className="text-sm text-slate-700 whitespace-pre-line bg-slate-50 rounded-xl p-4 border border-slate-200">
                  {selectedNotice.message}
                </p>
                <div className="grid grid-cols-2 gap-3 text-sm pt-1">
                  <div>
                    <span className="block text-xs text-slate-500">Class</span>
                    <span className="font-semibold text-slate-900">{selectedNotice.className || 'All'}</span>
                  </div>
                  <div>
                    <span className="block text-xs text-slate-500">Publish Date</span>
                    <span className="font-semibold text-slate-900">{formatDate(selectedNotice.publishDate)}</span>
                  </div>
                  <div>
                    <span className="block text-xs text-slate-500">Priority</span>
                    <span className="font-semibold text-slate-900">{selectedNotice.priority || 'Normal'}</span>
                  </div>
                  <div>
                    <span className="block text-xs text-slate-500">Created By</span>
                    <span className="font-semibold text-slate-900">{selectedNotice.createdBy || 'Admin'}</span>
                  </div>
                </div>
              </>
            )}

            <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-100">
              <button
                type="button"
                disabled={updatingId === selectedNotice._id}
                onClick={() => handleToggleStatus(selectedNotice)}
                className="h-[44px] px-4 rounded-[10px] border border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-100 text-sm font-semibold cursor-pointer disabled:opacity-50"
              >
                {selectedNotice.status === 'Inactive' ? 'Activate' : 'Inactive'}
              </button>
              <button
                type="button"
                onClick={() => setSelectedNotice(null)}
                className="h-[44px] px-5 rounded-[10px] bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      ) : null}

      <CorrectionModal
        isOpen={Boolean(correctionTarget)}
        onClose={() => setCorrectionTarget(null)}
        initialType="Notice"
        initialItem={correctionTarget}
        notices={notices}
        onSuccess={() => {
          setSaveSuccess('Notice correction saved successfully.');
          loadNotices();
        }}
      />

      <NotifyModal
        isOpen={Boolean(notifyTarget)}
        onClose={() => setNotifyTarget(null)}
        itemType="Notice"
        item={notifyTarget}
        onSuccess={(id) => {
          setNotifiedIds((prev) => new Set([...prev, String(id)]));
        }}
      />

      <CorrectionLedgerModal
        isOpen={Boolean(historyTarget)}
        onClose={() => setHistoryTarget(null)}
        itemType="Notice"
        item={historyTarget}
      />
    </div>
  );
}
