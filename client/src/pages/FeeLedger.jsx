import React, { useCallback, useEffect, useState } from 'react';
import LedgerRow from '../components/LedgerRow';
import Receipt from '../components/Receipt';
import Pagination from '../components/Pagination';
import {
  AlertCircleIcon,
  CheckCircleIcon,
  ClipboardListIcon,
  RefreshIcon,
  SearchIcon,
  UsersIcon,
  WalletIcon,
} from '../components/Icons';
import { createCorrection, getLedger, getReceipt } from '../services/feeService';
import { getStudents } from '../services/studentService';
import { MESSAGES } from '../constants/messages';

const INPUT_CLASS =
  'w-full h-[44px] rounded-[10px] border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-700 focus:ring-1 focus:ring-blue-700';

const LABEL_CLASS = 'block text-sm font-medium text-slate-700 mb-1';

function formatCurrency(amount) {
  const num = Number(amount);
  if (!Number.isFinite(num)) return '₹0';
  return `₹${num.toLocaleString('en-IN')}`;
}

export default function FeeLedger() {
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

  const [activeReceipt, setActiveReceipt] = useState(null);
  const [reprintingId, setReprintingId] = useState('');
  const [reprintError, setReprintError] = useState('');

  const [correctionTarget, setCorrectionTarget] = useState(null);
  const [correctionAmount, setCorrectionAmount] = useState('');
  const [correctionReason, setCorrectionReason] = useState('');
  const [correctionRemark, setCorrectionRemark] = useState('');
  const [correctionFieldErrors, setCorrectionFieldErrors] = useState({});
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
    setReprintError('');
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
    setActiveReceipt(null);
    setCorrectionTarget(null);
    setSuccessMsg('');
    loadLedger(id, 1, ledgerLimit);
  }

  async function handleReprint(entry) {
    const lookupId = entry._id || entry.receiptNo;
    setReprintingId(lookupId);
    setReprintError('');
    try {
      const res = await getReceipt(entry.receiptNo || entry._id);
      setActiveReceipt(res.data || null);
    } catch (err) {
      setReprintError(
        err.message || MESSAGES.SERVER_UNREACHABLE
      );
    } finally {
      setReprintingId('');
    }
  }

  function openCorrectionModal(entry) {
    setCorrectionTarget(entry);
    setCorrectionAmount('');
    setCorrectionReason('');
    setCorrectionRemark('');
    setCorrectionFieldErrors({});
    setCorrectionFormError('');
    setSuccessMsg('');
  }

  function closeCorrectionModal() {
    if (submittingCorrection) return;
    setCorrectionTarget(null);
    setCorrectionFieldErrors({});
    setCorrectionFormError('');
  }

  async function handleCorrectionSubmit(e) {
    e.preventDefault();
    if (!correctionTarget || submittingCorrection) return;

    const nextErrors = {};
    const trimmedReason = correctionReason.trim();
    const numericAmount = Number(correctionAmount);

    if (!trimmedReason) {
      nextErrors.reason = 'Reason required for correction';
    }

    if (
      correctionAmount === '' ||
      correctionAmount === null ||
      correctionAmount === undefined ||
      !Number.isFinite(numericAmount) ||
      numericAmount >= 0
    ) {
      nextErrors.correctionAmount = 'Correction amount must be negative (e.g., -500).';
    } else if (Math.abs(numericAmount) > Number(correctionTarget.amountPaid || 0)) {
      nextErrors.correctionAmount = 'Correction amount cannot exceed the original payment.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setCorrectionFieldErrors(nextErrors);
      setCorrectionFormError(nextErrors.reason || nextErrors.correctionAmount || '');
      return;
    }

    setSubmittingCorrection(true);
    setCorrectionFieldErrors({});
    setCorrectionFormError('');
    try {
      await createCorrection({
        originalReceiptNo: correctionTarget.receiptNo,
        correctionAmount: numericAmount,
        reason: trimmedReason,
        remark: correctionRemark.trim(),
      });

      setCorrectionTarget(null);
      setSuccessMsg(
        `Correction entry saved for ${correctionTarget.receiptNo}.`
      );
      await loadLedger(selectedStudentId);
    } catch (err) {
      setCorrectionFormError(err.message || MESSAGES.SAVE_FAILED);
    } finally {
      setSubmittingCorrection(false);
    }
  }

  const totalFee = ledger ? ledger.totalFee || 0 : 0;
  const totalPaid = ledger ? ledger.totalPaid || 0 : 0;
  const dueAmount = ledger ? ledger.dueAmount || 0 : 0;
  const totalPayments = ledger ? ledger.totalPayments || 0 : 0;
  const entries = ledger && Array.isArray(ledger.entries) ? ledger.entries : [];
  const selectedStudent = ledger ? ledger.student : null;

  return (
    <div className="space-y-6">
      {/* 4 Stats Cards - V2 Premium */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 print:hidden">
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-5 flex items-center justify-between">
          <div>
            <p className="text-[13px] font-medium text-slate-500">Total Fee</p>
            <p className="text-[28px] font-bold text-slate-900 mt-1" data-testid="stat-total-fee">
              {formatCurrency(totalFee)}
            </p>
          </div>
          <div className="w-10 h-10 rounded-full bg-blue-50 text-blue-700 flex items-center justify-center shrink-0">
            <WalletIcon className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-5 flex items-center justify-between">
          <div>
            <p className="text-[13px] font-medium text-slate-500">Total Paid</p>
            <p className="text-[28px] font-bold text-green-600 mt-1" data-testid="stat-total-paid">
              {formatCurrency(totalPaid)}
            </p>
          </div>
          <div className="w-10 h-10 rounded-full bg-blue-50 text-blue-700 flex items-center justify-center shrink-0">
            <CheckCircleIcon className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-5 flex items-center justify-between">
          <div>
            <p className="text-[13px] font-medium text-slate-500">Due</p>
            <p className="text-[28px] font-bold text-amber-600 mt-1" data-testid="stat-due">
              {formatCurrency(dueAmount)}
            </p>
          </div>
          <div className="w-10 h-10 rounded-full bg-blue-50 text-blue-700 flex items-center justify-center shrink-0">
            <AlertCircleIcon className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-5 flex items-center justify-between">
          <div>
            <p className="text-[13px] font-medium text-slate-500">Total Payments</p>
            <p className="text-[28px] font-bold text-slate-900 mt-1" data-testid="stat-total-payments">
              {totalPayments}
            </p>
          </div>
          <div className="w-10 h-10 rounded-full bg-blue-50 text-blue-700 flex items-center justify-center shrink-0">
            <ClipboardListIcon className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Student Search Card */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-5 print:hidden">
        <h2 className="text-lg font-semibold text-slate-900 mb-3">
          Search Student (Name / Admission No.)
        </h2>

        <form onSubmit={handleSearchSubmit} className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <SearchIcon className="w-[18px] h-[18px] text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by student name or admission no..."
              className="w-full h-[44px] rounded-[10px] border border-slate-200 bg-white pl-10 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-700 focus:ring-1 focus:ring-blue-700"
              data-testid="ledger-student-search"
            />
          </div>
          <button
            type="submit"
            disabled={searching}
            className="w-full md:w-auto h-[44px] px-5 rounded-[10px] bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold cursor-pointer transition-colors disabled:opacity-50"
          >
            {searching ? 'Searching...' : 'Search'}
          </button>
        </form>

        {searchError ? (
          <div className="mt-4 p-4 rounded-xl bg-red-50 border border-red-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-red-700">{searchError}</p>
              <p className="text-xs text-red-600 mt-0.5">{MESSAGES.SERVER_UNREACHABLE}</p>
            </div>
            <button
              type="button"
              onClick={() => searchStudents(searchTerm)}
              className="h-[44px] px-4 rounded-[10px] bg-white border border-red-200 text-red-700 hover:bg-red-100 text-sm font-semibold flex items-center gap-2 cursor-pointer shrink-0"
            >
              <RefreshIcon className="w-4 h-4" />
              <span>Retry</span>
            </button>
          </div>
        ) : null}

        {students.length > 0 ? (
          <div className="mt-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 max-h-60 overflow-y-auto pr-1">
            {students.map((student) => {
              const id = student._id || student.id;
              const isSelected = selectedStudentId === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => handleSelectStudent(student)}
                  className={`text-left p-3.5 rounded-xl border transition-all cursor-pointer ${
                    isSelected
                      ? 'border-blue-700 bg-blue-50/60 ring-1 ring-blue-700'
                      : 'border-slate-200 bg-white hover:border-blue-200 hover:shadow-sm'
                  }`}
                  data-testid={`student-option-${student.admission_no || id}`}
                >
                  <p className="text-sm font-bold text-slate-900 truncate">
                    {student.student_name}
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {student.admission_no || '-'} • {student.class_name || '-'}
                  </p>
                </button>
              );
            })}
          </div>
        ) : !searching && !searchError ? (
          <div className="mt-4 p-4 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-600 flex items-center justify-between gap-3">
            <span>{MESSAGES.STUDENT_EMPTY_TEXT}</span>
            {searchTerm ? (
              <button
                type="button"
                onClick={() => {
                  setSearchTerm('');
                  searchStudents('');
                }}
                className="text-sm font-semibold text-blue-700 hover:underline cursor-pointer"
              >
                Reset Search
              </button>
            ) : null}
          </div>
        ) : null}
      </div>

      {/* Selected Student Info & Messages */}
      {successMsg ? (
        <div
          className="p-4 rounded-xl bg-green-50 border border-green-200 text-sm font-medium text-green-700 print:hidden"
          data-testid="ledger-success"
        >
          {successMsg}
        </div>
      ) : null}

      {reprintError ? (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 flex items-center justify-between gap-3 print:hidden">
          <p className="text-sm font-medium text-red-700">{reprintError}</p>
          <button
            type="button"
            onClick={() => setReprintError('')}
            className="text-xs font-semibold text-red-700 underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      ) : null}

      {ledgerError ? (
        <div className="p-5 rounded-2xl bg-red-50 border border-red-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 print:hidden">
          <div>
            <p className="text-sm font-semibold text-red-700">{ledgerError}</p>
            <p className="text-xs text-red-600 mt-0.5">{MESSAGES.SERVER_UNREACHABLE}</p>
          </div>
          <button
            type="button"
            onClick={() => loadLedger(selectedStudentId)}
            className="h-[44px] px-4 rounded-[10px] bg-white border border-red-200 text-red-700 hover:bg-red-100 text-sm font-semibold flex items-center gap-2 cursor-pointer shrink-0"
          >
            <RefreshIcon className="w-4 h-4" />
            <span>Retry</span>
          </button>
        </div>
      ) : null}

      {/* Selected Student Summary + Ledger Table */}
      {selectedStudent ? (
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-5 print:hidden">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-200 mb-5">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                {selectedStudent.student_name}
              </h2>
              <p className="text-sm text-slate-500 mt-0.5">
                Class: {selectedStudent.class_name || '-'}
                {selectedStudent.section ? ` - ${selectedStudent.section}` : ''} • Admission No:{' '}
                {selectedStudent.admission_no || '-'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 text-sm">
              <div className="px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200">
                <span className="text-slate-500">Total Fee: </span>
                <span className="font-bold text-slate-900">{formatCurrency(totalFee)}</span>
              </div>
              <div className="px-3.5 py-2 rounded-xl bg-green-50 border border-green-200">
                <span className="text-green-700">Paid: </span>
                <span className="font-bold text-green-700">{formatCurrency(totalPaid)}</span>
              </div>
              <div className="px-3.5 py-2 rounded-xl bg-amber-50 border border-amber-200">
                <span className="text-amber-800">Due: </span>
                <span className="font-bold text-amber-800">{formatCurrency(dueAmount)}</span>
              </div>
            </div>
          </div>

          {loadingLedger ? (
            <div className="py-12 text-center text-sm text-slate-500">
              Loading ledger...
            </div>
          ) : entries.length === 0 ? (
            <div className="py-12 px-4 text-center">
              <div className="w-12 h-12 rounded-full bg-blue-50 text-blue-700 flex items-center justify-center mx-auto mb-3">
                <ClipboardListIcon className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-slate-900">
                No Fee Entries Found
              </h3>
              <p className="text-sm text-slate-500 mt-1 max-w-md mx-auto">
                No fee payments or correction entries have been recorded for this student yet.
              </p>
              <button
                type="button"
                onClick={() => loadLedger(selectedStudentId)}
                className="mt-4 h-[44px] px-5 rounded-[10px] bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer transition-colors"
              >
                <RefreshIcon className="w-4 h-4" />
                <span>Refresh Ledger</span>
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full text-left border-collapse" data-testid="ledger-table">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-700 text-sm font-semibold">
                    <th className="px-4 py-3 whitespace-nowrap">Date</th>
                    <th className="px-4 py-3 whitespace-nowrap">Receipt No</th>
                    <th className="px-4 py-3 whitespace-nowrap">Type</th>
                    <th className="px-4 py-3 whitespace-nowrap">Amount</th>
                    <th className="px-4 py-3 whitespace-nowrap">Mode</th>
                    <th className="px-4 py-3 whitespace-nowrap">Remark / Reason</th>
                    <th className="px-4 py-3 whitespace-nowrap">Running Balance</th>
                    <th className="px-4 py-3 whitespace-nowrap">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {entries.map((entry) => (
                    <LedgerRow
                      key={entry._id || entry.receiptNo}
                      entry={entry}
                      onReprint={handleReprint}
                      onCorrect={openCorrectionModal}
                      reprintingId={reprintingId}
                    />
                  ))}
                </tbody>
              </table>
              <div className="p-4 border-t border-slate-100 print:hidden">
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
        </div>
      ) : !ledgerError ? (
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 py-14 px-4 text-center print:hidden">
          <div className="w-12 h-12 rounded-full bg-blue-50 text-blue-700 flex items-center justify-center mx-auto mb-3">
            <UsersIcon className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-slate-900">
            Select a Student
          </h3>
          <p className="text-sm text-slate-500 mt-1 max-w-md mx-auto">
            Select a student above to view their Fee Ledger, reprint receipts, and add correction entries.
          </p>
          <button
            type="button"
            onClick={() => searchStudents(searchTerm)}
            className="mt-4 h-[44px] px-5 rounded-[10px] bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer transition-colors"
          >
            <SearchIcon className="w-4 h-4" />
            <span>Load Students</span>
          </button>
        </div>
      ) : null}

      {/* Receipt Reprint Modal */}
      {activeReceipt ? (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4 overflow-y-auto print:static print:bg-transparent print:p-0"
          data-testid="reprint-modal"
        >
          <div className="w-full max-w-2xl my-auto">
            <Receipt
              receipt={activeReceipt}
              isReprint={true}
              onClose={() => setActiveReceipt(null)}
            />
          </div>
        </div>
      ) : null}

      {/* Correction Entry Modal */}
      {correctionTarget ? (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4 overflow-y-auto print:hidden"
          data-testid="correction-modal"
        >
          <div className="w-full max-w-xl bg-white rounded-2xl shadow-lg border border-slate-200 p-5 md:p-6">
            <div className="flex items-center justify-between pb-4 border-b border-slate-200 mb-5">
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  Create Correction Entry
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Original payment will not be deleted; a negative correction entry will be added.
                </p>
              </div>
              <button
                type="button"
                onClick={closeCorrectionModal}
                className="h-[36px] px-3 rounded-[10px] border border-slate-200 text-slate-600 hover:bg-slate-50 text-xs font-semibold cursor-pointer"
              >
                Close
              </button>
            </div>

            {correctionFormError ? (
              <div
                className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-600 font-medium"
                data-testid="correction-form-error"
              >
                {correctionFormError}
              </div>
            ) : null}

            <form onSubmit={handleCorrectionSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className={LABEL_CLASS}>Original Receipt No</label>
                  <input
                    type="text"
                    value={correctionTarget.receiptNo || ''}
                    readOnly
                    disabled
                    className={`${INPUT_CLASS} bg-slate-100 text-slate-600 cursor-not-allowed`}
                    data-testid="correction-original-receipt"
                  />
                </div>

                <div>
                  <label className={LABEL_CLASS}>
                    Correction Amount <span className="text-red-600">*</span>
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={correctionAmount}
                    onChange={(e) => {
                      setCorrectionAmount(e.target.value);
                      if (correctionFieldErrors.correctionAmount) {
                        setCorrectionFieldErrors((prev) => ({ ...prev, correctionAmount: '' }));
                      }
                    }}
                    placeholder="-500"
                    className={INPUT_CLASS}
                    data-testid="correction-amount-input"
                  />
                  {correctionFieldErrors.correctionAmount ? (
                    <p className="text-xs text-red-600 mt-1" data-testid="correction-amount-error">
                      {correctionFieldErrors.correctionAmount}
                    </p>
                  ) : null}
                </div>

                <div className="md:col-span-2">
                  <label className={LABEL_CLASS}>
                    Reason <span className="text-red-600">*</span>
                  </label>
                  <input
                    type="text"
                    value={correctionReason}
                    onChange={(e) => {
                      setCorrectionReason(e.target.value);
                      if (correctionFieldErrors.reason) {
                        setCorrectionFieldErrors((prev) => ({ ...prev, reason: '' }));
                      }
                    }}
                    placeholder="Wrong amount entered"
                    className={INPUT_CLASS}
                    data-testid="correction-reason-input"
                  />
                  {correctionFieldErrors.reason ? (
                    <p className="text-xs text-red-600 mt-1" data-testid="correction-reason-error">
                      {correctionFieldErrors.reason}
                    </p>
                  ) : null}
                </div>

                <div className="md:col-span-2">
                  <label className={LABEL_CLASS}>Remark (Optional)</label>
                  <input
                    type="text"
                    value={correctionRemark}
                    onChange={(e) => setCorrectionRemark(e.target.value)}
                    placeholder="Additional note if any"
                    className={INPUT_CLASS}
                    data-testid="correction-remark-input"
                  />
                </div>
              </div>

              <div className="flex flex-col md:flex-row items-center justify-end gap-3 pt-4 border-t border-slate-200">
                <button
                  type="button"
                  disabled={submittingCorrection}
                  onClick={closeCorrectionModal}
                  className="w-full md:w-auto h-[44px] px-5 rounded-[10px] bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 text-sm font-semibold cursor-pointer transition-colors disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingCorrection}
                  className="w-full md:w-auto h-[44px] px-6 rounded-[10px] bg-orange-500 hover:bg-orange-600 text-white text-sm font-semibold cursor-pointer transition-colors disabled:opacity-50"
                  data-testid="correction-submit-btn"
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
