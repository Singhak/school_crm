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
import { createCorrection, getLedger } from '../services/attendanceService';
import { getStudents } from '../services/studentService';

const INPUT_CLASS =
  'w-full h-[44px] rounded-[10px] border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-700 focus:ring-1 focus:ring-blue-700';

const LABEL_CLASS = 'block text-sm font-medium text-slate-700 mb-1';

const STATUS_OPTIONS = ['Present', 'Absent', 'Late', 'Leave'];

export default function AttendanceLedger() {
  const [searchTerm, setSearchTerm] = useState('');
  const [students, setStudents] = useState([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState('');

  const [selectedStudentId, setSelectedStudentId] = useState('');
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

  const searchStudents = useCallback(async (query) => {
    setSearching(true);
    setSearchError('');
    try {
      const res = await getStudents({ search: query });
      setStudents(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      setSearchError(
        err.message || MESSAGES.SERVER_UNREACHABLE
      );
      setStudents([]);
    } finally {
      setSearching(false);
    }
  }, []);

  useEffect(() => {
    searchStudents('');
  }, [searchStudents]);

  const loadLedger = useCallback(async (studentId, pageArg = ledgerPage, limitArg = ledgerLimit) => {
    if (!studentId) return;
    setLoadingLedger(true);
    setLedgerError('');
    try {
      const res = await getLedger(studentId, { page: pageArg, limit: limitArg });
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

  function handleSearchSubmit(e) {
    e.preventDefault();
    searchStudents(searchTerm);
  }

  function handleSelectStudent(student) {
    const id = student._id || student.id;
    setSelectedStudentId(id);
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
      await createCorrection({
        studentId: selectedStudentId,
        date: correctionTarget.date,
        attendanceId: correctionTarget._id,
        newStatus,
        reason: trimmedReason,
      });

      closeCorrectionModal();
      setSuccessMsg(MESSAGES.ATTENDANCE_CORRECTION_SAVED);
      await loadLedger(selectedStudentId);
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
  const studentInfo = ledger && ledger.student;
  const entries = (ledger && ledger.entries) || [];

  return (
    <div className="space-y-6">
      {/* 4 Stats Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5" aria-label="Attendance Stats">
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-5 flex items-center justify-between">
          <div>
            <p className="text-[13px] font-medium text-slate-500">Total Days</p>
            <p className="text-[28px] font-bold text-slate-900 mt-1" data-testid="stat-total-days">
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
            <p className="text-[28px] font-bold text-green-600 mt-1" data-testid="stat-present">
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
            <p className="text-[28px] font-bold text-red-600 mt-1" data-testid="stat-absent">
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
            <p className="text-[28px] font-bold text-blue-700 mt-1" data-testid="stat-percentage">
              {stats.percentage}%
            </p>
          </div>
          <div className="w-10 h-10 rounded-full bg-blue-50 text-blue-700 flex items-center justify-center">
            <BarChartIcon className="w-5 h-5" />
          </div>
        </div>
      </section>

      {/* Search Student Card */}
      <section className="bg-white rounded-2xl shadow-sm border border-slate-200 p-5 space-y-4">
        <h2 className="text-lg font-semibold text-slate-900">
          Search Student
        </h2>

        <form onSubmit={handleSearchSubmit} className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <SearchIcon className="w-[18px] h-[18px] text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Enter student name or admission no..."
              aria-label="Search Student"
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
                searchStudents('');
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
              onClick={() => searchStudents(searchTerm)}
              className="h-[40px] px-4 rounded-[10px] bg-white border border-red-200 text-red-600 text-sm font-semibold inline-flex items-center gap-2 cursor-pointer hover:bg-red-100/50"
            >
              <RefreshIcon className="w-4 h-4" />
              Retry
            </button>
          </div>
        ) : null}

        {students.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 max-h-60 overflow-y-auto pr-1">
            {students.map((stu) => {
              const id = stu._id || stu.id;
              const isSelected = selectedStudentId === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => handleSelectStudent(stu)}
                  className={`text-left p-3.5 rounded-xl border transition-all cursor-pointer ${
                    isSelected
                      ? 'border-blue-700 bg-blue-50/70 ring-1 ring-blue-700'
                      : 'border-slate-200 bg-white hover:border-blue-200 hover:shadow-sm'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-slate-900 truncate">
                      {stu.student_name}
                    </span>
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-700">
                      {stu.class_name}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-1">
                    Adm No: {stu.admission_no || '-'}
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
            <p className="text-sm font-semibold text-slate-900">{MESSAGES.STUDENT_EMPTY_TITLE}</p>
            <p className="text-xs text-slate-500 mt-0.5">
              Try a different name or admission number.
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
      {selectedStudentId ? (
        <section className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
          {loadingLedger ? (
            <div className="p-10 text-center text-sm text-slate-500">
              Loading attendance ledger...
            </div>
          ) : ledgerError ? (
            <div className="p-6">
              <div className="rounded-xl border border-red-200 bg-red-50 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div className="flex items-center gap-2 text-sm text-red-600">
                  <AlertCircleIcon className="w-5 h-5 shrink-0" />
                  <span>{ledgerError}</span>
                </div>
                <button
                  type="button"
                  onClick={() => loadLedger(selectedStudentId)}
                  className="h-[40px] px-4 rounded-[10px] bg-white border border-red-200 text-red-600 text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
                >
                  <RefreshIcon className="w-4 h-4" />
                  Retry
                </button>
              </div>
            </div>
          ) : (
            <>
              {studentInfo ? (
                <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 bg-white">
                  <div>
                    <h2 className="text-lg font-bold text-slate-900">
                      {studentInfo.student_name}
                    </h2>
                    <p className="text-sm text-slate-500">
                      Class: {studentInfo.class_name || '-'} | Admission No:{' '}
                      {studentInfo.admission_no || '-'}
                    </p>
                  </div>
                  <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-blue-100 text-blue-800">
                    Audit Protected - Delete Blocked
                  </span>
                </div>
              ) : null}

              {entries.length === 0 ? (
                <div className="p-12 text-center">
                  <div className="w-14 h-14 rounded-full bg-blue-50 text-blue-700 flex items-center justify-center mx-auto mb-3">
                    <ClipboardListIcon className="w-7 h-7" />
                  </div>
                  <h3 className="text-base font-semibold text-slate-900">
                    No Attendance Records Found
                  </h3>
                  <p className="text-sm text-slate-500 mt-1">
                    The ledger will appear here once daily attendance is marked for this student.
                  </p>
                  <button
                    type="button"
                    onClick={() => loadLedger(selectedStudentId)}
                    className="mt-4 h-[44px] px-5 rounded-[10px] bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold cursor-pointer"
                  >
                    Refresh Ledger
                  </button>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-slate-700 text-sm font-semibold">
                        <th className="px-4 py-3.5 whitespace-nowrap">Date</th>
                        <th className="px-4 py-3.5 whitespace-nowrap">Original Status</th>
                        <th className="px-4 py-3.5 whitespace-nowrap">New Status</th>
                        <th className="px-4 py-3.5 whitespace-nowrap">Type</th>
                        <th className="px-4 py-3.5 whitespace-nowrap">Reason</th>
                        <th className="px-4 py-3.5 whitespace-nowrap">Corrected By</th>
                        <th className="px-4 py-3.5 whitespace-nowrap">Entry Date</th>
                        <th className="px-4 py-3.5 whitespace-nowrap">Action</th>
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
                        loadLedger(selectedStudentId, nextPage, ledgerLimit);
                      }}
                      onLimitChange={(nextLimit) => {
                        setLedgerLimit(nextLimit);
                        setLedgerPage(1);
                        loadLedger(selectedStudentId, 1, nextLimit);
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
        <section className="bg-white rounded-2xl shadow-sm border border-slate-200 p-12 text-center">
          <div className="w-14 h-14 rounded-full bg-blue-50 text-blue-700 flex items-center justify-center mx-auto mb-3">
            <ClipboardListIcon className="w-7 h-7" />
          </div>
          <h3 className="text-base font-semibold text-slate-900">
            Select a Student
          </h3>
          <p className="text-sm text-slate-500 mt-1">
            Choose a student from the list above to view their Attendance Ledger and Correction History.
          </p>
        </section>
      )}

      {/* Correction Modal */}
      {correctionTarget ? (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="correction-modal-title"
        >
          <div className="bg-white rounded-2xl shadow-lg border border-slate-200 w-full max-w-lg p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h2 id="correction-modal-title" className="text-lg font-bold text-slate-900">
                Attendance Correction Entry
              </h2>
              <button
                type="button"
                onClick={closeCorrectionModal}
                className="text-sm font-medium text-slate-500 hover:text-slate-800 cursor-pointer"
              >
                Close
              </button>
            </div>

            <form onSubmit={handleSubmitCorrection} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className={LABEL_CLASS}>Original Date</label>
                  <input
                    type="text"
                    readOnly
                    value={correctionTarget.date || ''}
                    className={`${INPUT_CLASS} bg-slate-50 text-slate-600`}
                  />
                </div>
                <div>
                  <label className={LABEL_CLASS}>Original Status</label>
                  <input
                    type="text"
                    readOnly
                    value={correctionTarget.originalStatus || correctionTarget.status || ''}
                    className={`${INPUT_CLASS} bg-slate-50 text-slate-600`}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="correction-new-status" className={LABEL_CLASS}>
                  New Status <span className="text-red-600">*</span>
                </label>
                <select
                  id="correction-new-status"
                  value={newStatus}
                  onChange={(e) => setNewStatus(e.target.value)}
                  className={INPUT_CLASS}
                >
                  {STATUS_OPTIONS.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="correction-reason" className={LABEL_CLASS}>
                  Reason <span className="text-red-600">*</span>
                </label>
                <input
                  id="correction-reason"
                  type="text"
                  value={reason}
                  onChange={(e) => {
                    setReason(e.target.value);
                    if (reasonError) setReasonError('');
                  }}
                  placeholder={MESSAGES.INCORRECT_TIME_PLACEHOLDER}
                  className={INPUT_CLASS}
                />
                {reasonError ? (
                  <p className="text-xs text-red-600 mt-1" data-testid="reason-error">
                    {reasonError}
                  </p>
                ) : null}
              </div>

              {correctionFormError ? (
                <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-600">
                  {correctionFormError}
                </div>
              ) : null}

              <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={closeCorrectionModal}
                  className="h-[44px] px-5 rounded-[10px] border border-slate-200 bg-white text-slate-700 text-sm font-semibold cursor-pointer hover:bg-slate-50"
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
