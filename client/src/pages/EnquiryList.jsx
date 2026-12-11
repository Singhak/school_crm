import React, { useCallback, useEffect, useState } from 'react';
import EnquiryCard, {
  ENQUIRY_STATUS_CLASSES,
  ENQUIRY_STATUS_LABELS,
  formatEnquiryDate,
  getInitials,
  isEnquiryOverdue,
} from '../components/EnquiryCard';
import SearchBar from '../components/SearchBar';
import StatsCard from '../components/StatsCard';
import Pagination from '../components/Pagination';
import Toast from '../components/Toast';
import {
  AlertCircleIcon,
  CheckCircleIcon,
  ClipboardListIcon,
  PlusIcon,
  RefreshIcon,
  UsersIcon,
} from '../components/Icons';
import AdmissionForm from './AdmissionForm';
import { MESSAGES } from '../constants/messages';
import { SERVER_ERROR_MSG } from '../services/api';
import { getEnquiries, updateEnquiryFollowup } from '../services/enquiryService';

const LOST_REASONS = [
  'Fees Too High',
  'Distance',
  'No Seats Available',
  'Joined Another School',
  'No Response',
];

const STATUS_FILTER_PILLS = [
  { value: '', label: 'All', countKey: 'all' },
  { value: 'pending', label: 'Pending', countKey: 'pending' },
  { value: 'today', label: 'Today', countKey: 'today' },
  { value: 'overdue', label: 'Overdue', countKey: 'overdue' },
  { value: 'admitted', label: 'Admitted', countKey: 'admitted' },
  { value: 'rejected', label: 'Rejected', countKey: 'rejected' },
];

const INPUT_CLASS =
  'w-full h-[44px] rounded-[10px] border border-[var(--border-color)] bg-[var(--bg-surface)] px-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:bg-[var(--bg-card)] focus:border-[var(--primary)] focus:ring-1 focus:ring-[var(--primary)]';

const LABEL_CLASS = 'block text-sm font-medium text-[var(--text-secondary)] mb-1';

function getTodayDateString() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export default function EnquiryList({
  hideHeader = false,
  externalSearch = '',
  onNewEnquiry,
} = {}) {
  const [enquiries, setEnquiries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toastOpen, setToastOpen] = useState(false);
  const [toastTitle, setToastTitle] = useState(SERVER_ERROR_MSG);
  const [toastSubtitle, setToastSubtitle] = useState(MESSAGES.SERVER_RETRY_SUBTITLE);
  const [successMessage, setSuccessMessage] = useState('');

  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [filterKey, setFilterKey] = useState(() => {
    if (typeof window === 'undefined') return '';
    return new URLSearchParams(window.location.search).get('filter') || '';
  });
  const [followup, setFollowup] = useState('');
  const [customDate, setCustomDate] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [pagination, setPagination] = useState({ total: 0, totalPages: 0 });
  const [counts, setCounts] = useState({
    all: 0,
    pending: 0,
    today: 0,
    overdue: 0,
    admitted: 0,
    rejected: 0,
  });

  const [activeEnquiry, setActiveEnquiry] = useState(null);
  const [admissionEnquiry, setAdmissionEnquiry] = useState(null);
  const [modalStatus, setModalStatus] = useState('followup');
  const [nextFollowupDate, setNextFollowupDate] = useState('');
  const [followupRemark, setFollowupRemark] = useState('');
  const [lostReason, setLostReason] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [modalError, setModalError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const todayStr = getTodayDateString();
  const effectiveSearch = search || externalSearch;

  useEffect(() => {
    setPage(1);
  }, [effectiveSearch, status, followup, customDate, filterKey]);

  const loadEnquiries = useCallback(async () => {
    setLoading(true);
    setToastOpen(false);
    try {
      const res = await getEnquiries({
        search: effectiveSearch,
        status,
        followup: customDate || followup,
        filter: filterKey,
        page,
        limit,
      });
      setEnquiries(Array.isArray(res.data) ? res.data : []);
      if (res && res.counts) {
        setCounts(res.counts);
      }
      if (res && res.pagination) {
        setPagination(res.pagination);
      }
    } catch (err) {
      if (err && (err.isAuthError || err.status === 401)) {
        return;
      }
      setEnquiries([]);
      setPagination({ total: 0, totalPages: 0 });
      setToastTitle(SERVER_ERROR_MSG);
      setToastSubtitle(MESSAGES.SERVER_RETRY_SUBTITLE);
      setToastOpen(true);
    } finally {
      setLoading(false);
    }
  }, [effectiveSearch, status, followup, customDate, filterKey, page, limit]);

  useEffect(() => {
    loadEnquiries();
  }, [loadEnquiries]);

  function openFollowupModal(enquiry) {
    setActiveEnquiry(enquiry);
    const currentStatus = String(enquiry.status || 'new').toLowerCase();
    setModalStatus(currentStatus === 'new' ? 'followup' : currentStatus);
    const existingDate = enquiry.next_followup_date || enquiry.followup_date;
    setNextFollowupDate(existingDate ? new Date(existingDate).toISOString().slice(0, 10) : todayStr);
    setFollowupRemark(enquiry.followup_remark || '');
    setLostReason(enquiry.lost_reason || '');
    setFieldErrors({});
    setModalError('');
    setIsSaving(false);
  }

  function closeFollowupModal() {
    if (isSaving) return;
    setActiveEnquiry(null);
    setFieldErrors({});
    setModalError('');
  }

  async function handleFollowupSave(e) {
    e.preventDefault();
    if (isSaving || !activeEnquiry) return;

    const nextFieldErrors = {};
    const trimmedRemark = followupRemark.trim();
    if (!trimmedRemark) {
      nextFieldErrors.remark = 'Follow-up remark is required.';
    }

    const isLostOrRejected = modalStatus === 'lost' || modalStatus === 'rejected';
    if (isLostOrRejected && !lostReason.trim()) {
      nextFieldErrors.lostReason = 'Lost reason is required.';
    }

    if (nextFollowupDate && nextFollowupDate < todayStr) {
      nextFieldErrors.nextFollowupDate = 'Follow-up date cannot be in the past.';
    }

    if (Object.keys(nextFieldErrors).length > 0) {
      setFieldErrors(nextFieldErrors);
      return;
    }

    setFieldErrors({});
    setModalError('');
    setIsSaving(true);

    try {
      await updateEnquiryFollowup(activeEnquiry._id || activeEnquiry.id, {
        status: modalStatus,
        followup_remark: trimmedRemark,
        next_followup_date: nextFollowupDate || undefined,
        lost_reason: isLostOrRejected ? lostReason.trim() : undefined,
      });
      setActiveEnquiry(null);
      await loadEnquiries();
    } catch (err) {
      setModalError(err.message || MESSAGES.SAVE_FAILED);
    } finally {
      setIsSaving(false);
    }
  }

  function openAdmissionForm(enquiry) {
    setSuccessMessage('');
    setAdmissionEnquiry(enquiry);
  }

  async function handleAdmissionSuccess(data) {
    const admissionNo = data && data.admission ? data.admission.admission_no : '';
    setAdmissionEnquiry(null);
    setSuccessMessage(
      admissionNo
        ? `Admission saved successfully (${admissionNo}).`
        : MESSAGES.ADMISSION_SAVED
    );
    await loadEnquiries();
  }

  const showLostReason = modalStatus === 'lost' || modalStatus === 'rejected';

  const totalCount = enquiries.length;
  const newCount = enquiries.filter(
    (item) => String(item.status || 'new').toLowerCase() === 'new'
  ).length;
  const followupCount = enquiries.filter((item) =>
    ['followup', 'visited'].includes(String(item.status || '').toLowerCase())
  ).length;
  const admittedCount = enquiries.filter(
    (item) => String(item.status || '').toLowerCase() === 'admitted'
  ).length;
  const overdueCount = enquiries.filter((item) => isEnquiryOverdue(item)).length;

  const newShare = totalCount ? Math.round((newCount / totalCount) * 100) : 0;
  const admittedShare = totalCount ? Math.round((admittedCount / totalCount) * 100) : 0;

  function handleResetFilters() {
    setSearch('');
    setStatus('');
    setFilterKey('');
    setFollowup('');
    setCustomDate('');
  }

  function handleNewEnquiry() {
    if (onNewEnquiry) {
      onNewEnquiry();
    } else if (typeof window !== 'undefined') {
      window.location.assign('/enquiries/new');
    }
  }

  return (
    <div
      className={
        hideHeader
          ? 'text-[var(--text-primary)]'
          : 'min-h-screen bg-[var(--bg-app)] text-[var(--text-primary)]'
      }
    >
      {!hideHeader ? (
        <header className="bg-[var(--bg-card)] border-b border-[var(--border-color)] h-16 flex items-center px-4 md:px-6">
          <div className="w-full max-w-[1200px] mx-auto flex items-center justify-between">
            <h1 className="text-2xl font-bold text-[var(--text-primary)]">
              Enquiry List &amp; Follow-up
            </h1>
            <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-[var(--accent-amber-bg)] text-[var(--accent-amber-text)]">
              Admissions
            </span>
          </div>
        </header>
      ) : null}

      <div className={hideHeader ? '' : 'max-w-[1200px] mx-auto p-4 md:p-6'}>
        {/* Stats Cards: label + value + trend + colored icon bg */}
        <section
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 mb-5"
          aria-label="Enquiry Stats"
        >
          <StatsCard
            label="Total Enquiries"
            value={totalCount}
            trend={totalCount ? `${totalCount} active records` : 'No records'}
            trendTone="neutral"
            Icon={ClipboardListIcon}
            accent="blue"
            loading={loading}
          />
          <StatsCard
            label="New Enquiries"
            value={newCount}
            trend={`${newShare}% of total`}
            trendTone="positive"
            trendDirection="up"
            Icon={UsersIcon}
            accent="blue"
            loading={loading}
          />
          <StatsCard
            label="Follow-up"
            value={followupCount}
            trend={overdueCount > 0 ? `${overdueCount} overdue` : 'On schedule'}
            trendTone={overdueCount > 0 ? 'negative' : 'amber'}
            trendDirection={overdueCount > 0 ? 'down' : ''}
            Icon={AlertCircleIcon}
            accent="amber"
            loading={loading}
          />
          <StatsCard
            label="Admitted"
            value={admittedCount}
            trend={`${admittedShare}% conversion`}
            trendTone="positive"
            trendDirection="up"
            Icon={CheckCircleIcon}
            accent="green"
            loading={loading}
          />
        </section>

        {/* Filter Pills + New Enquiry Action */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div
            className="flex items-center gap-2 flex-wrap"
            role="group"
            aria-label="Quick status filters"
          >
            {STATUS_FILTER_PILLS.map((pill) => {
              const isActive = filterKey === pill.value && !status;
              const pillCount = counts && typeof counts[pill.countKey] === 'number' ? counts[pill.countKey] : 0;
              return (
                <button
                  key={pill.value || 'all'}
                  type="button"
                  onClick={() => {
                    setStatus('');
                    setFilterKey(pill.value);
                  }}
                  aria-pressed={isActive}
                  className={`h-9 px-4 rounded-full text-xs font-semibold transition-colors cursor-pointer border ${
                    isActive
                      ? 'bg-[var(--primary)] border-[var(--primary)] text-white shadow-sm'
                      : 'bg-[var(--bg-card)] border-[var(--border-color)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]'
                  }`}
                >
                  {pill.label} ({pillCount})
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={handleNewEnquiry}
            className="h-10 px-4 rounded-[10px] bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer transition-colors shrink-0"
          >
            <PlusIcon className="w-4 h-4" />
            <span>New Enquiry</span>
          </button>
        </div>

        <SearchBar
          search={search}
          onSearchChange={setSearch}
          status={status}
          onStatusChange={setStatus}
          followup={followup}
          onFollowupChange={setFollowup}
          customDate={customDate}
          onCustomDateChange={setCustomDate}
        />

        {successMessage ? (
          <div
            className="bg-[var(--accent-green-bg)] text-[var(--accent-green-text)] px-4 py-3 rounded-[10px] mb-4 text-sm font-medium"
            role="status"
          >
            {successMessage}
          </div>
        ) : null}

        {loading ? (
          <>
            <div className="hidden md:block bg-[var(--bg-card)] rounded-2xl border border-[var(--border-color)] shadow-sm overflow-hidden">
              <div className="p-4 border-b border-[var(--border-color)] bg-[var(--bg-surface)] h-11" />
              <div className="divide-y divide-[var(--border-color)]">
                {[1, 2, 3, 4].map((row) => (
                  <div key={row} className="p-4 flex items-center justify-between gap-4 animate-pulse">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-[var(--bg-surface)]" />
                      <div className="h-4 w-32 rounded bg-[var(--bg-surface)]" />
                    </div>
                    <div className="h-4 w-20 rounded bg-[var(--bg-surface)]" />
                    <div className="h-4 w-24 rounded bg-[var(--bg-surface)]" />
                    <div className="h-6 w-20 rounded-full bg-[var(--bg-surface)]" />
                  </div>
                ))}
              </div>
            </div>
            <div className="md:hidden grid grid-cols-1 gap-4">
              {[1, 2, 3].map((card) => (
                <div
                  key={card}
                  className="bg-[var(--bg-card)] rounded-2xl border border-[var(--border-color)] p-5 space-y-3 animate-pulse"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-[var(--bg-surface)]" />
                    <div className="space-y-1.5 flex-1">
                      <div className="h-4 w-32 rounded bg-[var(--bg-surface)]" />
                      <div className="h-3 w-24 rounded bg-[var(--bg-surface)]" />
                    </div>
                  </div>
                  <div className="h-10 rounded-[10px] bg-[var(--bg-surface)]" />
                </div>
              ))}
            </div>
          </>
        ) : enquiries.length === 0 ? (
          <div className="bg-[var(--bg-card)] rounded-2xl border border-[var(--border-color)] shadow-sm py-12 px-4 text-center">
            <div className="w-12 h-12 rounded-full bg-[var(--primary-soft)] text-[var(--primary)] dark:text-blue-400 flex items-center justify-center mx-auto mb-3">
              <ClipboardListIcon className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-[var(--text-primary)]">
              {MESSAGES.ENQUIRY_EMPTY_TITLE}
            </h3>
            <p className="text-sm text-[var(--text-muted)] mt-1 max-w-md mx-auto">
              {effectiveSearch || status || followup || customDate
                ? 'Try changing or resetting your filters.'
                : 'New enquiries will appear here once added.'}
            </p>
            <button
              type="button"
              onClick={
                effectiveSearch || status || followup || customDate
                  ? handleResetFilters
                  : handleNewEnquiry
              }
              className="mt-4 h-[44px] px-5 rounded-[10px] bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer transition-colors"
            >
              {effectiveSearch || status || followup || customDate ? (
                <>
                  <RefreshIcon className="w-4 h-4" />
                  <span>Reset Filters</span>
                </>
              ) : (
                <>
                  <PlusIcon className="w-4 h-4" />
                  <span>New Enquiry</span>
                </>
              )}
            </button>
          </div>
        ) : (
          <>
            {/* Desktop Table (>=768px) */}
            <div
              className="hidden md:block bg-[var(--bg-card)] rounded-2xl border border-[var(--border-color)] shadow-sm overflow-hidden"
              aria-label="Enquiry Table"
            >
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-[var(--bg-surface)] border-b border-[var(--border-color)] text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                      <th className="py-3.5 px-4">Student</th>
                      <th className="py-3.5 px-4">Class</th>
                      <th className="py-3.5 px-4">Mobile</th>
                      <th className="py-3.5 px-4">Follow-up Date</th>
                      <th className="py-3.5 px-4">Remark</th>
                      <th className="py-3.5 px-4">Status</th>
                      <th className="py-3.5 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-color)] text-sm">
                    {enquiries.map((enquiry) => {
                      const overdue = isEnquiryOverdue(enquiry);
                      const statusKey = String(enquiry.status || 'new').toLowerCase();
                      const statusLabel = ENQUIRY_STATUS_LABELS[statusKey] || enquiry.status;
                      const badgeClass =
                        ENQUIRY_STATUS_CLASSES[statusKey] ||
                        'bg-[var(--bg-surface)] text-[var(--text-secondary)]';
                      const followupDate = enquiry.next_followup_date || enquiry.followup_date;
                      const isAdmitted = statusKey === 'admitted';

                      return (
                        <tr
                          key={enquiry._id || enquiry.id}
                          className={`transition-colors ${
                            overdue
                              ? 'bg-[var(--accent-red-bg)]/40 hover:bg-[var(--accent-red-bg)]/60'
                              : 'hover:bg-[var(--bg-hover)]'
                          }`}
                        >
                          <td className="py-3.5 px-4 font-semibold text-[var(--text-primary)] whitespace-nowrap">
                            <div className="flex items-center gap-3">
                              <span className="w-8 h-8 rounded-full bg-[var(--primary-soft)] text-[var(--primary)] dark:text-blue-300 text-xs font-bold flex items-center justify-center shrink-0">
                                {getInitials(enquiry.student_name)}
                              </span>
                              <span>{enquiry.student_name}</span>
                            </div>
                          </td>
                          <td className="py-3.5 px-4 text-[var(--text-secondary)] whitespace-nowrap">
                            {enquiry.class_seeking}
                          </td>
                          <td className="py-3.5 px-4 text-[var(--text-secondary)] whitespace-nowrap">
                            {enquiry.mobile}
                          </td>
                          <td
                            className={`py-3.5 px-4 whitespace-nowrap ${
                              overdue
                                ? 'text-[var(--accent-red-text)] font-semibold'
                                : 'text-[var(--text-secondary)]'
                            }`}
                          >
                            {formatEnquiryDate(followupDate)}
                            {overdue ? ' (Overdue)' : ''}
                          </td>
                          <td className="py-3.5 px-4 text-[var(--text-muted)] max-w-[220px] truncate">
                            {enquiry.followup_remark || '-'}
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <span
                              className={`inline-block px-3 py-1 rounded-full text-xs font-semibold ${badgeClass}`}
                            >
                              {statusLabel}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap text-right">
                            <div className="inline-flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => openAdmissionForm(enquiry)}
                                disabled={isAdmitted}
                                className="h-9 px-3 rounded-[10px] bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-secondary)] text-xs font-semibold hover:bg-[var(--bg-hover)] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer transition-colors"
                              >
                                {isAdmitted ? 'Admitted' : 'Admit'}
                              </button>
                              <button
                                type="button"
                                onClick={() => openFollowupModal(enquiry)}
                                className="h-9 px-3 rounded-[10px] bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-white text-xs font-semibold cursor-pointer transition-colors"
                              >
                                Follow-up
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Mobile Cards (<768px) */}
            <section
              className="md:hidden grid grid-cols-1 gap-4"
              aria-label="Enquiry List"
            >
              {enquiries.map((enquiry) => (
                <EnquiryCard
                  key={enquiry._id || enquiry.id}
                  enquiry={enquiry}
                  onFollowupClick={openFollowupModal}
                  onConvertClick={openAdmissionForm}
                />
              ))}
            </section>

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
                itemLabel="enquiries"
              />
            </div>
          </>
        )}
      </div>

      {admissionEnquiry ? (
        <div
          className="fixed inset-0 bg-slate-950/60 flex items-center justify-center p-4 z-50 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-label="Admission Form"
        >
          <div className="w-full max-w-3xl my-8">
            <AdmissionForm
              enquiry={admissionEnquiry}
              onSuccess={handleAdmissionSuccess}
              onCancel={() => setAdmissionEnquiry(null)}
            />
          </div>
        </div>
      ) : null}

      {activeEnquiry ? (
        <div
          className="fixed inset-0 bg-slate-950/60 flex items-center justify-center p-4 z-50"
          role="dialog"
          aria-modal="true"
          aria-labelledby="followup-modal-title"
        >
          <div className="bg-[var(--bg-card)] rounded-2xl border border-[var(--border-color)] shadow-lg w-full max-w-md p-6">
            <div className="flex items-center justify-between mb-4">
              <h2
                id="followup-modal-title"
                className="text-lg font-semibold text-[var(--text-primary)]"
              >
                Follow-up: {activeEnquiry.student_name}
              </h2>
              <button
                type="button"
                className="text-[var(--text-muted)] hover:text-[var(--text-primary)] text-xl leading-none cursor-pointer"
                onClick={closeFollowupModal}
                disabled={isSaving}
                aria-label="Close"
              >
                &times;
              </button>
            </div>

            <form onSubmit={handleFollowupSave} className="space-y-4">
              <div>
                <label htmlFor="followup-status" className={LABEL_CLASS}>
                  Status
                </label>
                <select
                  id="followup-status"
                  className={INPUT_CLASS}
                  value={modalStatus}
                  onChange={(e) => setModalStatus(e.target.value)}
                >
                  <option value="followup">Follow-up</option>
                  <option value="visited">Visited</option>
                  <option value="admitted">Admitted</option>
                  <option value="lost">Lost / Rejected</option>
                </select>
              </div>

              {showLostReason ? (
                <div>
                  <label htmlFor="lost-reason" className={LABEL_CLASS}>
                    Lost Reason <span className="text-red-500">*</span>
                  </label>
                  <select
                    id="lost-reason"
                    className={INPUT_CLASS}
                    value={lostReason}
                    onChange={(e) => setLostReason(e.target.value)}
                  >
                    <option value="">Select reason</option>
                    {LOST_REASONS.map((reason) => (
                      <option key={reason} value={reason}>
                        {reason}
                      </option>
                    ))}
                  </select>
                  {fieldErrors.lostReason ? (
                    <p className="text-xs text-red-500 mt-1" role="alert">
                      {fieldErrors.lostReason}
                    </p>
                  ) : null}
                </div>
              ) : null}

              <div>
                <label htmlFor="next-followup-date" className={LABEL_CLASS}>
                  Next Follow-up Date
                </label>
                <input
                  id="next-followup-date"
                  type="date"
                  className={INPUT_CLASS}
                  min={todayStr}
                  value={nextFollowupDate}
                  onChange={(e) => setNextFollowupDate(e.target.value)}
                />
                {fieldErrors.nextFollowupDate ? (
                  <p className="text-xs text-red-500 mt-1" role="alert">
                    {fieldErrors.nextFollowupDate}
                  </p>
                ) : null}
              </div>

              <div>
                <label htmlFor="followup-remark" className={LABEL_CLASS}>
                  Follow-up Remark <span className="text-red-500">*</span>
                </label>
                <textarea
                  id="followup-remark"
                  rows={3}
                  className="w-full rounded-[10px] border border-[var(--border-color)] bg-[var(--bg-surface)] p-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:bg-[var(--bg-card)] focus:border-[var(--primary)] focus:ring-1 focus:ring-[var(--primary)]"
                  value={followupRemark}
                  onChange={(e) => setFollowupRemark(e.target.value)}
                  placeholder="Enter call or visit remark..."
                />
                {fieldErrors.remark ? (
                  <p className="text-xs text-red-500 mt-1" role="alert">
                    {fieldErrors.remark}
                  </p>
                ) : null}
              </div>

              {modalError ? (
                <p className="text-xs text-red-500" role="alert">
                  {modalError}
                </p>
              ) : null}

              <div className="flex flex-col-reverse md:flex-row md:justify-end gap-3 pt-2">
                <button
                  type="button"
                  className="w-full md:w-auto h-[44px] px-4 rounded-[10px] bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-secondary)] text-sm font-semibold hover:bg-[var(--bg-hover)] disabled:opacity-50 cursor-pointer"
                  onClick={closeFollowupModal}
                  disabled={isSaving}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="w-full md:w-auto h-[44px] px-5 rounded-[10px] bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-white text-sm font-semibold disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer transition-colors"
                  disabled={isSaving}
                >
                  {isSaving ? 'Saving...' : 'Save Follow-up'}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
      <Toast
        open={toastOpen}
        title={toastTitle}
        subtitle={toastSubtitle}
        onRetry={loadEnquiries}
        onClose={() => setToastOpen(false)}
      />
    </div>
  );
}
