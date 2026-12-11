import React, { useCallback, useEffect, useState } from 'react';
import LedgerRow from '../components/LedgerRow';
import Pagination from '../components/Pagination';
import { MESSAGES } from '../constants/messages';
import {
  AlertCircleIcon,
  BarChartIcon,
  CalendarIcon,
  CheckCircleIcon,
  ClipboardListIcon,
  RefreshIcon,
  SearchIcon,
  UsersIcon,
  XCircleIcon,
} from '../components/Icons';
import {
  createTeacherCorrection,
  getTeacherLedger,
  getTeachers,
} from '../services/teacherService';

const INPUT_CLASS =
  'w-full h-[44px] rounded-[10px] border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-700 focus:ring-1 focus:ring-blue-700';

const LABEL_CLASS = 'block text-sm font-medium text-slate-700 mb-1';

const STATUS_OPTIONS = ['Present', 'Absent', 'Late', 'Leave'];

export default function TeacherLedger({ initialTeacherId = '' }) {
  const [searchTerm, setSearchTerm] = useState('');
  const [teachers, setTeachers] = useState([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState('');

  const [selectedTeacherId, setSelectedTeacherId] = useState(initialTeacherId || '');
  const [ledger, setLedger] = useState(null);
  const [ledgerPage, setLedgerPage] = useState(1);
  const [ledgerLimit, setLedgerLimit] = useState(20);
  const [ledgerPagination, setLedgerPagination] = useState({ total: 0, totalPages: 0 });
  const [loadingLedger, setLoadingLedger] = useState(false);
  const [ledgerError, setLedgerError] = useState('');

  const [correctionTarget, setCorrectionTarget] = useState(null);
  const [newStatus, setNewStatus] = useState('Present');
  const [reason, setReason] = useState('');
  const [reasonError, setReasonError] = useState('');
  const [correctionFormError, setCorrectionFormError] = useState('');
  const [submittingCorrection, setSubmittingCorrection] = useState(false);

  const [successMsg, setSuccessMsg] = useState('');

  const searchTeachers = useCallback(async (query) => {
    setSearching(true);
    setSearchError('');
    try {
      const res = await getTeachers({ search: query });
      setTeachers(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      setSearchError(
        err.message || MESSAGES.SERVER_UNREACHABLE
      );
      setTeachers([]);
    } finally {
      setSearching(false);
    }
  }, []);

  useEffect(() => {
    searchTeachers('');
  }, [searchTeachers]);

  const loadLedger = useCallback(async (teacherId, pageArg = ledgerPage, limitArg = ledgerLimit) => {
    if (!teacherId) return;
    setLoadingLedger(true);
    setLedgerError('');
    try {
      const res = await getTeacherLedger(teacherId, { page: pageArg, limit: limitArg });
      setLedger(res.data || null);
      const pg = (res && res.pagination) || (res && res.data && res.data.pagination);
      setLedgerPagination(pg || { total: 0, totalPages: 0 });
    } catch (err) {
      setLedgerError(
        err.message || MESSAGES.SERVER_UNREACHABLE
      );
      setLedger(null);
      setLedgerPagination({ total: 0, totalPages: 0 });
    } finally {
      setLoadingLedger(false);
    }
  }, [ledgerPage, ledgerLimit]);

  useEffect(() => {
    if (initialTeacherId) {
      setSelectedTeacherId(initialTeacherId);
      setLedgerPage(1);
      loadLedger(initialTeacherId, 1, ledgerLimit);
    }
  }, [initialTeacherId, loadLedger, ledgerLimit]);

  function handleSearchSubmit(e) {
    e.preventDefault();
    searchTeachers(searchTerm);
  }

  function handleSelectTeacher(teacher) {
    const id = teacher._id || teacher.id;
    setSelectedTeacherId(id);
    setLedgerPage(1);
    setCorrectionTarget(null);
    setSuccessMsg('');
    loadLedger(id, 1, ledgerLimit);
  }

  function openCorrectionModal(entry) {
    setCorrectionTarget(entry);
    setNewStatus(entry.status === 'Absent' ? 'Present' : 'Absent');
    setReason('');
    setReasonError('');
    setCorrectionFormError('');
    setSuccessMsg('');
  }

  function closeCorrectionModal() {
    setCorrectionTarget(null);
    setReason('');
    setReasonError('');
    setCorrectionFormError('');
  }

  async function handleSubmitCorrection(e) {
    e.preventDefault();
    if (!correctionTarget) return;

    const trimmedReason = String(reason || '').trim();
    if (!trimmedReason) {
      setReasonError('Reason required for correction');
      return;
    }

    setReasonError('');
    setCorrectionFormError('');
    setSubmittingCorrection(true);

    try {
      await createTeacherCorrection({
        teacherId: selectedTeacherId,
        date: correctionTarget.date,
        linkedId: correctionTarget._id,
        newStatus,
        reason: trimmedReason,
      });

      closeCorrectionModal();
      setSuccessMsg('Teacher attendance correction saved. Original record preserved.');
      await loadLedger(selectedTeacherId);
    } catch (err) {
      setCorrectionFormError(
        err.message || MESSAGES.SERVER_UNREACHABLE
      );
    } finally {
      setSubmittingCorrection(false);
    }
  }

  const stats = (ledger && ledger.stats) || {
    totalDays: 0,
    present: 0,
    absent: 0,
    percentage: 0,
  };
  const teacherInfo = ledger && ledger.teacher;
  const entries = (ledger && ledger.entries) || [];

  return (
    <div className="space-y-6">
      {/* 4 Stats Cards */}
      <section
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5"
        aria-label="Teacher Attendance Stats"
      >
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-5 flex items-center justify-between">
          <div>
            <p className="text-[13px] font-medium text-slate-500">Total Days</p>
            <p
              className="text-[28px] font-bold text-slate-900 mt-1"
              data-testid="stat-total-days"
            >
              {stats.totalDays}
            </p>
          </div>
          <div className="w-10 h-10 rounded-full bg-blue-50 text-blue-700 flex items-center justify-center">
            <CalendarIcon className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-5 flex items-center justify-between">
          <div>
            <p className="text-[13px] font-medium text-slate-500">Present</p>
            <p
              className="text-[28px] font-bold text-green-600 mt-1"
              data-testid="stat-present"
            >
              {stats.present}
            </p>
          </div>
          <div className="w-10 h-10 rounded-full bg-blue-50 text-blue-700 flex items-center justify-center">
            <CheckCircleIcon className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-5 flex items-center justify-between">
          <div>
            <p className="text-[13px] font-medium text-slate-500">Absent</p>
            <p
              className="text-[28px] font-bold text-red-600 mt-1"
              data-testid="stat-absent"
            >
              {stats.absent}
            </p>
          </div>
          <div className="w-10 h-10 rounded-full bg-blue-50 text-blue-700 flex items-center justify-center">
            <XCircleIcon className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-5 flex items-center justify-between">
          <div>
            <p className="text-[13px] font-medium text-slate-500">Attendance %</p>
            <p
              className="text-[28px] font-bold text-blue-700 mt-1"
              data-testid="stat-percentage"
            >
              {stats.percentage}%
            </p>
          </div>
          <div className="w-10 h-10 rounded-full bg-blue-50 text-blue-700 flex items-center justify-center">
            <BarChartIcon className="w-5 h-5" />
          </div>
        </div>
      </section>

      {/* Search Teacher Card */}
      <section className="bg-white rounded-2xl shadow-sm border border-slate-200 p-5 space-y-4">
        <h2 className="text-lg font-semibold text-slate-900">
          Search Teacher
        </h2>

        <form onSubmit={handleSearchSubmit} className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <SearchIcon className="w-[18px] h-[18px] text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Enter teacher name or subject..."
              aria-label="Search Teacher"
              className={`${INPUT_CLASS} pl-9`}
            />
          </div>
          <button
            type="submit"
            disabled={searching}
            className="h-[44px] px-5 rounded-[10px] bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold cursor-pointer transition-colors disabled:opacity-50"
          >
            {searching ? 'Searching...' : 'Search'}
          </button>
          {searchTerm ? (
            <button
              type="button"
              onClick={() => {
                setSearchTerm('');
                searchTeachers('');
              }}
              className="h-[44px] px-4 rounded-[10px] text-sm font-medium text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              Reset
            </button>
          ) : null}
        </form>

        {searchError ? (
          <div className="rounded-xl border border-red-200 bg-red-50 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex items-center gap-2 text-sm text-red-600">
              <AlertCircleIcon className="w-5 h-5 shrink-0" />
              <span>{searchError}</span>
            </div>
            <button
              type="button"
              onClick={() => searchTeachers(searchTerm)}
              className="h-[40px] px-4 rounded-[10px] bg-white border border-red-200 text-red-600 text-sm font-semibold inline-flex items-center gap-2 cursor-pointer hover:bg-red-100/50"
            >
              <RefreshIcon className="w-4 h-4" />
              Retry
            </button>
          </div>
        ) : null}

        {teachers.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 max-h-60 overflow-y-auto pr-1">
            {teachers.map((t) => {
              const id = t._id || t.id;
              const isSelected = selectedTeacherId === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => handleSelectTeacher(t)}
                  className={`text-left p-3.5 rounded-xl border transition-all cursor-pointer ${
                    isSelected
                      ? 'border-blue-700 bg-blue-50/70 ring-1 ring-blue-700'
                      : 'border-slate-200 bg-white hover:border-blue-200 hover:shadow-sm'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-slate-900 truncate">
                      {t.name}
                    </span>
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                        t.status === 'Active'
                          ? 'bg-green-100 text-green-800'
                          : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {t.status}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-1 truncate">
                    Subjects:{' '}
                    {Array.isArray(t.subjects) && t.subjects.length > 0
                      ? t.subjects.join(', ')
                      : '-'}
                  </p>
                </button>
              );
            })}
          </div>
        ) : !searching && !searchError ? (
          <div className="text-center py-6">
            <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-500 flex items-center justify-center mx-auto mb-2">
              <UsersIcon className="w-6 h-6" />
            </div>
            <p className="text-sm font-semibold text-slate-900">{MESSAGES.TEACHER_EMPTY_TITLE}</p>
            <p className="text-xs text-slate-500 mt-0.5">
              Try a different name or subject.
            </p>
          </div>
        ) : null}
      </section>

      {/* Success Banner */}
      {successMsg ? (
        <div className="rounded-xl border border-green-200 bg-green-50 p-4 flex items-center gap-2.5 text-sm font-medium text-green-700">
          <CheckCircleIcon className="w-5 h-5 shrink-0" />
          <span>{successMsg}</span>
        </div>
      ) : null}

      {/* Ledger Section */}
      {selectedTeacherId ? (
        <section className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
          {loadingLedger ? (
            <div className="p-10 text-center text-sm text-slate-500">
              Loading teacher ledger...
            </div>
          ) : ledgerError ? (
            <div className="p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-red-50">
              <div className="flex items-center gap-2 text-sm text-red-600">
                <AlertCircleIcon className="w-5 h-5 shrink-0" />
                <span>{ledgerError}</span>
              </div>
              <button
                type="button"
                onClick={() => loadLedger(selectedTeacherId)}
                className="h-[40px] px-4 rounded-[10px] bg-white border border-red-200 text-red-600 text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
              >
                <RefreshIcon className="w-4 h-4" />
                Retry
              </button>
            </div>
          ) : (
            <>
              {teacherInfo ? (
                <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 bg-slate-50/60">
                  <div>
                    <h3 className="text-base font-bold text-slate-900">
                      {teacherInfo.name}
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Subjects:{' '}
                      {Array.isArray(teacherInfo.subjects) && teacherInfo.subjects.length > 0
                        ? teacherInfo.subjects.join(', ')
                        : '-'}{' '}
                      | Mobile: {teacherInfo.mobile || '-'} | Status: {teacherInfo.status}
                    </p>
                  </div>
                  <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-blue-100 text-blue-800">
                    Audit Trail Active (Original Safe)
                  </span>
                </div>
              ) : null}

              {entries.length === 0 ? (
                <div className="p-10 text-center">
                  <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-500 flex items-center justify-center mx-auto mb-3">
                    <ClipboardListIcon className="w-6 h-6" />
                  </div>
                  <p className="text-base font-semibold text-slate-900">
                    No Attendance Records Found
                  </p>
                  <p className="text-sm text-slate-500 mt-1">
                    No attendance has been marked for this teacher yet.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-slate-700 text-sm font-semibold">
                        <th className="px-4 py-3.5">Date</th>
                        <th className="px-4 py-3.5">Original Status</th>
                        <th className="px-4 py-3.5">New Status</th>
                        <th className="px-4 py-3.5">Type</th>
                        <th className="px-4 py-3.5">Reason</th>
                        <th className="px-4 py-3.5">Corrected By</th>
                        <th className="px-4 py-3.5">Time</th>
                        <th className="px-4 py-3.5">Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {entries.map((entry) => (
                        <LedgerRow
                          key={entry._id}
                          variant="attendance"
                          entry={entry}
                          onCorrect={openCorrectionModal}
                        />
                      ))}
                    </tbody>
                  </table>
                  <div className="p-4 border-t border-slate-100">
                    <Pagination
                      page={ledgerPage}
                      limit={ledgerLimit}
                      total={ledgerPagination.total}
                      totalPages={ledgerPagination.totalPages}
                      onPageChange={(nextPage) => {
                        setLedgerPage(nextPage);
                        loadLedger(selectedTeacherId, nextPage, ledgerLimit);
                      }}
                      onLimitChange={(nextLimit) => {
                        setLedgerLimit(nextLimit);
                        setLedgerPage(1);
                        loadLedger(selectedTeacherId, 1, nextLimit);
                      }}
                      itemLabel="entries"
                    />
                  </div>
                </div>
              )}
            </>
          )}
        </section>
      ) : (
        <section className="bg-white rounded-2xl shadow-sm border border-slate-200 p-10 text-center">
          <div className="w-12 h-12 rounded-full bg-blue-50 text-blue-700 flex items-center justify-center mx-auto mb-3">
            <ClipboardListIcon className="w-6 h-6" />
          </div>
          <p className="text-base font-semibold text-slate-900">
            Select a Teacher
          </p>
          <p className="text-sm text-slate-500 mt-1">
            Click on a teacher from the list above to view their Attendance Ledger and Correction History.
          </p>
        </section>
      )}

      {/* Correction Modal */}
      {correctionTarget ? (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="teacher-correction-modal-title"
        >
          <div className="w-full max-w-lg bg-white rounded-2xl shadow-lg border border-slate-200 p-6 space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3
                  id="teacher-correction-modal-title"
                  className="text-lg font-bold text-slate-900"
                >
                  Teacher Attendance Correction
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Original entry will not be deleted or edited — a new audit entry will be created.
                </p>
              </div>
              <button
                type="button"
                onClick={closeCorrectionModal}
                className="text-sm font-medium text-slate-500 hover:text-slate-700 cursor-pointer"
              >
                Close
              </button>
            </div>

            <form onSubmit={handleSubmitCorrection} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className={LABEL_CLASS}>Original Date</label>
                  <input
                    type="text"
                    readOnly
                    value={correctionTarget.date || '-'}
                    className={`${INPUT_CLASS} bg-slate-50 text-slate-600`}
                  />
                </div>

                <div>
                  <label className={LABEL_CLASS}>Original Status</label>
                  <input
                    type="text"
                    readOnly
                    value={correctionTarget.originalStatus || correctionTarget.status || '-'}
                    className={`${INPUT_CLASS} bg-slate-50 text-slate-600`}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="teacher-correction-status" className={LABEL_CLASS}>
                  New Status <span className="text-red-600">*</span>
                </label>
                <select
                  id="teacher-correction-status"
                  value={newStatus}
                  onChange={(e) => setNewStatus(e.target.value)}
                  className={INPUT_CLASS}
                >
                  {STATUS_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="teacher-correction-reason" className={LABEL_CLASS}>
                  Reason <span className="text-red-600">*</span>
                </label>
                <textarea
                  id="teacher-correction-reason"
                  rows={3}
                  value={reason}
                  onChange={(e) => {
                    setReason(e.target.value);
                    if (reasonError) setReasonError('');
                  }}
                  placeholder="Enter reason for correction (e.g. Incorrectly marked)..."
                  className="w-full rounded-[10px] border border-slate-200 bg-white p-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-700 focus:ring-1 focus:ring-blue-700"
                />
                {reasonError ? (
                  <p className="text-xs text-red-600 mt-1" role="alert">
                    {reasonError}
                  </p>
                ) : null}
              </div>

              {correctionFormError ? (
                <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-600">
                  {correctionFormError}
                </div>
              ) : null}

              <div className="flex flex-col sm:flex-row sm:justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={closeCorrectionModal}
                  className="h-[44px] px-4 rounded-[10px] border border-slate-200 bg-white text-slate-700 text-sm font-semibold cursor-pointer hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingCorrection}
                  className="h-[44px] px-5 rounded-[10px] bg-orange-500 hover:bg-orange-600 text-white text-sm font-semibold cursor-pointer transition-colors disabled:opacity-50"
                  data-testid="submit-correction-btn"
                >
                  {submittingCorrection ? 'Saving...' : 'Save Correction'}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
