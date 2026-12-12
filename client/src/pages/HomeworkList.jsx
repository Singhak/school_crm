import React, { useCallback, useEffect, useRef, useState } from 'react';
import HomeworkCard from '../components/HomeworkCard';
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
  CalendarIcon,
  CheckCircleIcon,
  ClipboardListIcon,
  ClockIcon,
  FilterIcon,
  LayersIcon,
  PlusIcon,
  RefreshIcon,
  SearchIcon,
  UsersIcon,
} from '../components/Icons';
import {
  createHomework,
  getHomework,
  getHomeworkById,
  updateHomework,
} from '../services/dashboardService';
import { getDashboardNotifyHistory } from '../services/notificationService';
import useTeacherAssignedClasses from '../hooks/useTeacherAssignedClasses';

const CLASS_OPTIONS = [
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

const SUBJECT_OPTIONS = [
  'Maths',
  'Science',
  'English',
  'Hindi',
  'Social Studies',
  'Computer',
  'Sanskrit',
  'GK',
];

const STATUS_FILTER_OPTIONS = [
  { value: '', label: 'All Status' },
  { value: 'Active', label: 'Active' },
  { value: 'Pending', label: 'Pending' },
  { value: 'Overdue', label: 'Overdue' },
  { value: 'Inactive', label: 'Inactive' },
];

const INPUT_CLASS =
  'w-full h-[44px] rounded-[10px] border border-slate-200 bg-white pl-10 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-700 focus:ring-1 focus:ring-blue-700';

const LABEL_CLASS = 'block text-sm font-medium text-slate-700 mb-1';

function getLocalYMD(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function tomorrowDateInput() {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return getLocalYMD(d);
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

function normalizeLinkHref(rawLink) {
  if (!rawLink) return '';
  const trimmed = String(rawLink).trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

export default function HomeworkList({ onOpenHomework }) {
  const { classOptions } = useTeacherAssignedClasses(CLASS_OPTIONS);
  const titleInputRef = useRef(null);

  const [homeworkList, setHomeworkList] = useState([]);
  const [stats, setStats] = useState({ total: 0, active: 0, overdue: 0, inactive: 0 });
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState('');

  // Assign Form State
  const [className, setClassName] = useState('Class 1');

  useEffect(() => {
    if (classOptions.length > 0 && !classOptions.includes(className)) {
      setClassName(classOptions[0]);
    }
  }, [classOptions, className]);
  const [subject, setSubject] = useState('Maths');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [dueDate, setDueDate] = useState(tomorrowDateInput);
  const [attachmentLink, setAttachmentLink] = useState('');
  const [assignedBy, setAssignedBy] = useState('Teacher');
  const [formErrors, setFormErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState('');
  const [saveError, setSaveError] = useState('');

  // Filter State
  const [filterClass, setFilterClass] = useState('');
  const [filterSubject, setFilterSubject] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [searchTitle, setSearchTitle] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [pagination, setPagination] = useState({ total: 0, totalPages: 0 });

  // Detail & Status Update State
  const [selectedHomework, setSelectedHomework] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [updatingId, setUpdatingId] = useState('');

  // Correction & Notification Modals
  const [correctionTarget, setCorrectionTarget] = useState(null);
  const [notifyTarget, setNotifyTarget] = useState(null);
  const [historyTarget, setHistoryTarget] = useState(null);
  const [notifiedIds, setNotifiedIds] = useState(() => new Set());

  useEffect(() => {
    setPage(1);
  }, [filterClass, filterSubject, filterStatus, searchTitle]);

  const loadHomework = useCallback(async () => {
    setLoading(true);
    setFetchError('');
    try {
      const [res, histRes] = await Promise.all([
        getHomework({
          className: filterClass,
          subject: filterSubject,
          status: filterStatus,
          search: searchTitle,
          page,
          limit,
        }),
        getDashboardNotifyHistory({ type: 'Homework' }).catch(() => null),
      ]);
      const list = Array.isArray(res && res.data) ? res.data : [];
      setHomeworkList(list);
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
          active: list.filter((h) => h.status === 'Active').length,
          overdue: list.filter((h) => h.isOverdue).length,
          inactive: list.filter((h) => h.status === 'Inactive').length,
        });
      }
    } catch (err) {
      setFetchError(err.message || MESSAGES.LOAD_FAILED);
      setPagination({ total: 0, totalPages: 0 });
    } finally {
      setLoading(false);
    }
  }, [filterClass, filterSubject, filterStatus, searchTitle, page, limit]);

  useEffect(() => {
    loadHomework();
  }, [loadHomework]);

  function focusAssignForm() {
    if (titleInputRef.current) {
      titleInputRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
      titleInputRef.current.focus();
    }
  }

  async function handleAssignSubmit(e) {
    e.preventDefault();
    setSaveSuccess('');
    setSaveError('');

    const trimmedTitle = title.trim();
    const trimmedDescription = description.trim();
    const todayStr = getLocalYMD();
    const nextErrors = {};

    if (!className) {
      nextErrors.className = MESSAGES.CLASS_REQUIRED;
    }
    if (!subject) {
      nextErrors.subject = 'Subject is required.';
    }
    if (!trimmedTitle) {
      nextErrors.title = 'Title and description are required.';
    }
    if (!trimmedDescription) {
      nextErrors.description = 'Title and description are required.';
    }
    if (!dueDate || dueDate <= todayStr) {
      nextErrors.dueDate = MESSAGES.HOMEWORK_DUE_DATE_FUTURE;
    }

    if (Object.keys(nextErrors).length > 0) {
      setFormErrors(nextErrors);
      setSaveError(
        nextErrors.title || nextErrors.description
          ? 'Title and description are required.'
          : nextErrors.dueDate || MESSAGES.REQUIRED_FIELDS
      );
      return;
    }

    setFormErrors({});
    setSaving(true);
    try {
      const res = await createHomework({
        className,
        subject,
        title: trimmedTitle,
        description: trimmedDescription,
        dueDate,
        attachmentLink: attachmentLink.trim(),
        assignedBy: assignedBy.trim() || 'Teacher',
      });

      setSaveSuccess((res && res.message) || 'Homework assigned successfully.');
      setTitle('');
      setDescription('');
      setDueDate(tomorrowDateInput());
      setAttachmentLink('');
      await loadHomework();
    } catch (err) {
      setSaveError(err.message || MESSAGES.SAVE_FAILED);
    } finally {
      setSaving(false);
    }
  }

  async function handleViewDetail(hw) {
    if (onOpenHomework && hw && hw._id) {
      onOpenHomework(hw);
      return;
    }
    setSelectedHomework(hw);
    setDetailLoading(true);
    try {
      const res = await getHomeworkById(hw._id);
      if (res && res.data) {
        setSelectedHomework(res.data);
      }
    } catch {
      // Keep the card data visible if detail refresh fails
    } finally {
      setDetailLoading(false);
    }
  }

  async function handleToggleStatus(hw) {
    if (!hw || !hw._id) return;
    const nextStatus = hw.status === 'Inactive' ? 'Active' : 'Inactive';
    setUpdatingId(hw._id);
    setSaveError('');
    try {
      const res = await updateHomework(hw._id, { status: nextStatus });
      if (selectedHomework && selectedHomework._id === hw._id && res && res.data) {
        setSelectedHomework(res.data);
      }
      await loadHomework();
    } catch (err) {
      setSaveError(err.message || MESSAGES.UPDATE_FAILED);
    } finally {
      setUpdatingId('');
    }
  }

  function handleResetFilters() {
    setFilterClass('');
    setFilterSubject('');
    setFilterStatus('');
    setSearchTitle('');
  }

  const hasActiveFilters = Boolean(filterClass || filterSubject || filterStatus || searchTitle.trim());

  return (
    <div className="space-y-6">
      {/* Top 4 Stats Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <StatsCard
          label="Total Homework"
          value={stats.total}
          Icon={ClipboardListIcon}
          accent="blue"
          loading={loading}
        />
        <StatsCard
          label="Active"
          value={stats.active}
          Icon={CheckCircleIcon}
          accent="green"
          loading={loading}
        />
        <StatsCard
          label="Overdue"
          value={stats.overdue}
          Icon={AlertCircleIcon}
          accent="red"
          loading={loading}
        />
        <StatsCard
          label="Inactive"
          value={stats.inactive}
          Icon={ClockIcon}
          accent="amber"
          loading={loading}
        />
      </section>

      {/* Assign Homework Form Card */}
      <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 md:p-6">
        <div className="flex items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Assign New Homework</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Assign class-wise homework — due date must be in the future.
            </p>
          </div>
        </div>

        <form onSubmit={handleAssignSubmit} noValidate className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Class */}
          <div>
            <label htmlFor="hw-class" className={LABEL_CLASS}>
              Class <span className="text-red-600">*</span>
            </label>
            <div className="relative">
              <UsersIcon className="w-[18px] h-[18px] text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <select
                id="hw-class"
                value={className}
                onChange={(e) => {
                  setClassName(e.target.value);
                  if (formErrors.className) setFormErrors((prev) => ({ ...prev, className: '' }));
                }}
                className={INPUT_CLASS}
              >
                {classOptions.map((cls) => (
                  <option key={cls} value={cls}>
                    {cls}
                  </option>
                ))}
              </select>
            </div>
            {formErrors.className ? (
              <p className="text-xs text-red-600 mt-1">{formErrors.className}</p>
            ) : null}
          </div>

          {/* Subject */}
          <div>
            <label htmlFor="hw-subject" className={LABEL_CLASS}>
              Subject <span className="text-red-600">*</span>
            </label>
            <div className="relative">
              <LayersIcon className="w-[18px] h-[18px] text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <select
                id="hw-subject"
                value={subject}
                onChange={(e) => {
                  setSubject(e.target.value);
                  if (formErrors.subject) setFormErrors((prev) => ({ ...prev, subject: '' }));
                }}
                className={INPUT_CLASS}
              >
                {SUBJECT_OPTIONS.map((sub) => (
                  <option key={sub} value={sub}>
                    {sub}
                  </option>
                ))}
              </select>
            </div>
            {formErrors.subject ? (
              <p className="text-xs text-red-600 mt-1">{formErrors.subject}</p>
            ) : null}
          </div>

          {/* Title */}
          <div>
            <label htmlFor="hw-title" className={LABEL_CLASS}>
              Title <span className="text-red-600">*</span>
            </label>
            <div className="relative">
              <ClipboardListIcon className="w-[18px] h-[18px] text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                ref={titleInputRef}
                id="hw-title"
                type="text"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  if (formErrors.title) setFormErrors((prev) => ({ ...prev, title: '' }));
                }}
                placeholder="e.g. Maths Homework 1"
                className={INPUT_CLASS}
              />
            </div>
            {formErrors.title ? (
              <p className="text-xs text-red-600 mt-1">{formErrors.title}</p>
            ) : null}
          </div>

          {/* Due Date */}
          <div>
            <label htmlFor="hw-due-date" className={LABEL_CLASS}>
              Due Date (Future Only) <span className="text-red-600">*</span>
            </label>
            <div className="relative">
              <CalendarIcon className="w-[18px] h-[18px] text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="hw-due-date"
                type="date"
                min={tomorrowDateInput()}
                value={dueDate}
                onChange={(e) => {
                  setDueDate(e.target.value);
                  if (formErrors.dueDate) setFormErrors((prev) => ({ ...prev, dueDate: '' }));
                }}
                className={INPUT_CLASS}
              />
            </div>
            {formErrors.dueDate ? (
              <p className="text-xs text-red-600 mt-1">{formErrors.dueDate}</p>
            ) : null}
          </div>

          {/* Attachment Link (Optional - Link Only) */}
          <div>
            <label htmlFor="hw-link" className={LABEL_CLASS}>
              Attachment Link (Optional - Link Only)
            </label>
            <div className="relative">
              <ClipboardListIcon className="w-[18px] h-[18px] text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="hw-link"
                type="url"
                value={attachmentLink}
                onChange={(e) => setAttachmentLink(e.target.value)}
                placeholder="https://drive.google.com/..."
                className={INPUT_CLASS}
              />
            </div>
          </div>

          {/* Assigned By */}
          <div>
            <label htmlFor="hw-assigned-by" className={LABEL_CLASS}>
              Assigned By
            </label>
            <div className="relative">
              <UsersIcon className="w-[18px] h-[18px] text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="hw-assigned-by"
                type="text"
                value={assignedBy}
                onChange={(e) => setAssignedBy(e.target.value)}
                placeholder="Teacher Name"
                className={INPUT_CLASS}
              />
            </div>
          </div>

          {/* Description */}
          <div className="md:col-span-2">
            <label htmlFor="hw-description" className={LABEL_CLASS}>
              Description <span className="text-red-600">*</span>
            </label>
            <textarea
              id="hw-description"
              rows={3}
              value={description}
              onChange={(e) => {
                setDescription(e.target.value);
                if (formErrors.description) {
                  setFormErrors((prev) => ({ ...prev, description: '' }));
                }
              }}
              placeholder="Enter homework questions or instructions..."
              className="w-full rounded-[10px] border border-slate-200 bg-white p-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-700 focus:ring-1 focus:ring-blue-700"
            />
            {formErrors.description ? (
              <p className="text-xs text-red-600 mt-1">{formErrors.description}</p>
            ) : null}
          </div>

          {saveError ? (
            <div className="md:col-span-2 rounded-[10px] bg-red-50 border border-red-200 px-3.5 py-2.5 text-sm text-red-700">
              {saveError}
            </div>
          ) : null}

          {saveSuccess ? (
            <div className="md:col-span-2 rounded-[10px] bg-green-50 border border-green-200 px-3.5 py-2.5 text-sm text-green-700">
              {saveSuccess}
            </div>
          ) : null}

          <div className="md:col-span-2 flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="w-full md:w-auto h-[44px] px-6 rounded-[10px] bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors disabled:opacity-50"
            >
              <PlusIcon className="w-4 h-4" />
              {saving ? 'Saving...' : 'Assign Homework'}
            </button>
          </div>
        </form>
      </section>

      {/* Filter Card */}
      <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 items-end">
          {/* Search Title */}
          <div>
            <label htmlFor="filter-hw-search" className={LABEL_CLASS}>
              Search Title
            </label>
            <div className="relative">
              <SearchIcon className="w-[18px] h-[18px] text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="filter-hw-search"
                type="text"
                value={searchTitle}
                onChange={(e) => setSearchTitle(e.target.value)}
                placeholder="Homework title khojo..."
                className={INPUT_CLASS}
              />
            </div>
          </div>

          {/* Filter Class */}
          <div>
            <label htmlFor="filter-hw-class" className={LABEL_CLASS}>
              Filter Class
            </label>
            <div className="relative">
              <UsersIcon className="w-[18px] h-[18px] text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <select
                id="filter-hw-class"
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

          {/* Filter Subject */}
          <div>
            <label htmlFor="filter-hw-subject" className={LABEL_CLASS}>
              Filter Subject
            </label>
            <div className="relative">
              <LayersIcon className="w-[18px] h-[18px] text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <select
                id="filter-hw-subject"
                value={filterSubject}
                onChange={(e) => setFilterSubject(e.target.value)}
                className={INPUT_CLASS}
              >
                <option value="">All Subjects</option>
                {SUBJECT_OPTIONS.map((sub) => (
                  <option key={sub} value={sub}>
                    {sub}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Filter Status */}
          <div>
            <label htmlFor="filter-hw-status" className={LABEL_CLASS}>
              Filter Status
            </label>
            <div className="relative">
              <FilterIcon className="w-[18px] h-[18px] text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <select
                id="filter-hw-status"
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className={INPUT_CLASS}
              >
                {STATUS_FILTER_OPTIONS.map((opt) => (
                  <option key={opt.value || 'all'} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Reset & Refresh */}
          <div className="flex items-center gap-2">
            {hasActiveFilters ? (
              <button
                type="button"
                onClick={handleResetFilters}
                className="h-[44px] px-4 rounded-[10px] border border-slate-200 bg-white text-sm font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer transition-colors"
              >
                Reset
              </button>
            ) : null}
            <button
              type="button"
              onClick={loadHomework}
              className="h-[44px] px-4 rounded-[10px] border border-slate-200 bg-white text-sm font-semibold text-slate-700 hover:bg-slate-50 inline-flex items-center gap-2 cursor-pointer transition-colors"
            >
              <RefreshIcon className="w-4 h-4 text-slate-500" />
              Refresh
            </button>
          </div>
        </div>
      </section>

      {/* Homework List */}
      {fetchError ? (
        <section className="bg-red-50 border border-red-200 rounded-2xl p-6 text-center space-y-3">
          <div className="w-12 h-12 rounded-full bg-red-100 text-red-600 flex items-center justify-center mx-auto">
            <AlertCircleIcon className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-slate-900">Unable to Load Homework</h3>
          <p className="text-sm text-red-700">{fetchError}</p>
          <p className="text-xs text-slate-600">{MESSAGES.SERVER_UNREACHABLE}</p>
          <button
            type="button"
            onClick={loadHomework}
            className="h-[44px] px-5 rounded-[10px] bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
          >
            <RefreshIcon className="w-4 h-4" />
            Retry
          </button>
        </section>
      ) : loading ? (
        <section className="space-y-4">
          {[1, 2, 3].map((idx) => (
            <div
              key={idx}
              className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 animate-pulse space-y-3"
            >
              <div className="h-5 w-36 bg-slate-200 rounded-full" />
              <div className="h-5 w-2/3 bg-slate-200 rounded" />
              <div className="h-4 w-full bg-slate-100 rounded" />
            </div>
          ))}
        </section>
      ) : homeworkList.length === 0 ? (
        <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-10 text-center space-y-3">
          <div className="w-14 h-14 rounded-full bg-blue-50 text-blue-700 flex items-center justify-center mx-auto">
            <ClipboardListIcon className="w-7 h-7" />
          </div>
          <h3 className="text-lg font-bold text-slate-900">No Homework Found</h3>
          <p className="text-sm text-slate-500 max-w-md mx-auto">
            {hasActiveFilters
              ? 'No homework matches your filters. Reset filters or assign new homework.'
              : 'No homework has been assigned yet. Use the form above to assign homework.'}
          </p>
          <div className="pt-1 flex items-center justify-center gap-3">
            {hasActiveFilters ? (
              <button
                type="button"
                onClick={handleResetFilters}
                className="h-[44px] px-5 rounded-[10px] border border-slate-200 bg-white text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Reset Filters
              </button>
            ) : null}
            <button
              type="button"
              onClick={focusAssignForm}
              className="h-[44px] px-5 rounded-[10px] bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
            >
              <PlusIcon className="w-4 h-4" />
              Assign Homework
            </button>
          </div>
        </section>
      ) : (
        <section className="space-y-4">
          {homeworkList.map((hw) => (
            <HomeworkCard
              key={hw._id}
              homework={hw}
              onViewDetail={handleViewDetail}
              onToggleStatus={handleToggleStatus}
              onCorrect={(item) => setCorrectionTarget(item)}
              onNotify={(item) => setNotifyTarget(item)}
              onViewHistory={(item) => setHistoryTarget(item)}
              isNotified={notifiedIds.has(String(hw._id))}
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
            itemLabel="homework"
          />
        </section>
      )}

      {/* Homework Detail Modal */}
      {selectedHomework ? (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="hw-detail-title"
        >
          <div className="bg-white rounded-2xl shadow-lg border border-slate-200 max-w-lg w-full p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center rounded-full bg-blue-100 text-blue-800 px-3 py-1 text-xs font-semibold">
                  {selectedHomework.subject}
                </span>
                {selectedHomework.status === 'Inactive' ? (
                  <span className="inline-flex items-center rounded-full bg-slate-100 text-slate-600 px-3 py-1 text-xs font-semibold">
                    Inactive
                  </span>
                ) : selectedHomework.isOverdue || selectedHomework.displayStatus === 'Overdue' ? (
                  <span className="inline-flex items-center rounded-full bg-red-100 text-red-700 px-3 py-1 text-xs font-semibold">
                    Overdue
                  </span>
                ) : (
                  <span className="inline-flex items-center rounded-full bg-amber-100 text-amber-800 px-3 py-1 text-xs font-semibold">
                    Pending
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => setSelectedHomework(null)}
                className="text-sm font-semibold text-slate-500 hover:text-slate-900 cursor-pointer"
              >
                Close
              </button>
            </div>

            <div>
              <h3 id="hw-detail-title" className="text-xl font-bold text-slate-900">
                {selectedHomework.title}
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                Class: <strong className="text-slate-700">{selectedHomework.className}</strong> •
                Due Date:{' '}
                <strong
                  className={
                    selectedHomework.isOverdue || selectedHomework.displayStatus === 'Overdue'
                      ? 'text-red-600'
                      : 'text-slate-700'
                  }
                >
                  {formatDate(selectedHomework.dueDate)}
                </strong>{' '}
                • Assigned By:{' '}
                <strong className="text-slate-700">
                  {selectedHomework.assignedBy || 'Teacher'}
                </strong>
              </p>
            </div>

            {detailLoading ? (
              <p className="text-xs text-slate-500">Loading detail...</p>
            ) : null}

            <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 text-sm text-slate-700 whitespace-pre-line">
              {selectedHomework.description}
            </div>

            <div className="rounded-xl bg-blue-50/60 border border-blue-100 p-3.5 text-sm">
              <span className="block text-xs font-semibold text-slate-600 mb-1">
                Attachment Link
              </span>
              {selectedHomework.attachmentLink ? (
                <a
                  href={normalizeLinkHref(selectedHomework.attachmentLink)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-700 font-semibold underline break-all hover:text-blue-800"
                >
                  {selectedHomework.attachmentLink}
                </a>
              ) : (
                <span className="text-slate-500 text-xs">No attachment link</span>
              )}
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                disabled={updatingId === selectedHomework._id}
                onClick={() => handleToggleStatus(selectedHomework)}
                className={`h-[44px] px-4 rounded-[10px] border text-sm font-semibold cursor-pointer disabled:opacity-50 ${
                  selectedHomework.status === 'Inactive'
                    ? 'border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100'
                    : 'border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-100'
                }`}
              >
                {updatingId === selectedHomework._id
                  ? 'Updating...'
                  : selectedHomework.status === 'Inactive'
                    ? 'Activate Homework'
                    : 'Mark Inactive'}
              </button>
              <button
                type="button"
                onClick={() => setSelectedHomework(null)}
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
        initialType="Homework"
        initialItem={correctionTarget}
        homeworks={homeworkList}
        onSuccess={() => {
          setSaveSuccess('Homework correction saved successfully.');
          loadHomework();
        }}
      />

      <NotifyModal
        isOpen={Boolean(notifyTarget)}
        onClose={() => setNotifyTarget(null)}
        itemType="Homework"
        item={notifyTarget}
        onSuccess={(id) => {
          setNotifiedIds((prev) => new Set([...prev, String(id)]));
        }}
      />

      <CorrectionLedgerModal
        isOpen={Boolean(historyTarget)}
        onClose={() => setHistoryTarget(null)}
        itemType="Homework"
        item={historyTarget}
      />
    </div>
  );
}
