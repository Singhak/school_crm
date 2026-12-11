import React, { useCallback, useEffect, useState } from 'react';
import Receipt from '../components/Receipt';
import ReportCard from '../components/ReportCard';
import {
  AlertCircleIcon,
  CheckCircleIcon,
  ClipboardListIcon,
  RefreshIcon,
  SearchIcon,
  UsersIcon,
  WalletIcon,
} from '../components/Icons';
import { collectFee, getReceiptById, getStudentFees } from '../services/feeService';
import { getStudents } from '../services/studentService';
import { MESSAGES } from '../constants/messages';

const PAYMENT_MODES = ['Cash', 'UPI', 'Card'];

const INPUT_CLASS =
  'w-full h-[44px] rounded-[10px] border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-700 focus:ring-1 focus:ring-blue-700';

const LABEL_CLASS = 'block text-sm font-medium text-slate-700 mb-1';

function formatCurrency(amount) {
  const num = Number(amount);
  if (!Number.isFinite(num)) return '₹0';
  return `₹${num.toLocaleString('en-IN')}`;
}

function formatDate(dateVal) {
  if (!dateVal) return '-';
  const d = new Date(dateVal);
  if (Number.isNaN(d.getTime())) return '-';
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export default function FeeCollect() {
  const [searchTerm, setSearchTerm] = useState('');
  const [students, setStudents] = useState([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState('');

  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [feeDetail, setFeeDetail] = useState(null);
  const [loadingFeeDetail, setLoadingFeeDetail] = useState(false);
  const [feeDetailError, setFeeDetailError] = useState('');

  const [amountPaid, setAmountPaid] = useState('');
  const [paymentMode, setPaymentMode] = useState('Cash');
  const [remark, setRemark] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [isCollecting, setIsCollecting] = useState(false);

  const [activeReceipt, setActiveReceipt] = useState(null);

  const searchStudents = useCallback(async (query) => {
    setSearching(true);
    setSearchError('');
    try {
      const res = await getStudents({ search: query });
      setStudents(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      setSearchError(err.message || MESSAGES.LOAD_FAILED);
      setStudents([]);
    } finally {
      setSearching(false);
    }
  }, []);

  useEffect(() => {
    searchStudents('');
  }, [searchStudents]);

  const loadStudentFeeDetail = useCallback(async (studentId) => {
    if (!studentId) return;
    setLoadingFeeDetail(true);
    setFeeDetailError('');
    try {
      const res = await getStudentFees(studentId);
      setFeeDetail(res.data || null);
    } catch (err) {
      setFeeDetailError(err.message || 'Unable to load student fee details.');
      setFeeDetail(null);
    } finally {
      setLoadingFeeDetail(false);
    }
  }, []);

  function handleSearchSubmit(e) {
    e.preventDefault();
    searchStudents(searchTerm);
  }

  function handleSelectStudent(student) {
    const id = student._id || student.id;
    setSelectedStudentId(id);
    setAmountPaid('');
    setPaymentMode('Cash');
    setRemark('');
    setFieldErrors({});
    setFormError('');
    setSuccessMsg('');
    setActiveReceipt(null);
    loadStudentFeeDetail(id);
  }

  async function handleCollectSubmit(e) {
    e.preventDefault();
    if (isCollecting || !selectedStudentId || !feeDetail) return;

    const nextErrors = {};
    const numericAmount = Number(amountPaid);

    if (
      amountPaid === '' ||
      amountPaid === null ||
      amountPaid === undefined ||
      !Number.isFinite(numericAmount) ||
      numericAmount <= 0
    ) {
      nextErrors.amountPaid = 'Amount must be greater than 0.';
    } else if (numericAmount > Number(feeDetail.dueAmount || 0)) {
      nextErrors.amountPaid = 'Amount paid cannot exceed the due amount.';
    }

    if (!PAYMENT_MODES.includes(paymentMode)) {
      nextErrors.paymentMode = 'Please select a payment mode.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      return;
    }

    setFieldErrors({});
    setFormError('');
    setSuccessMsg('');
    setIsCollecting(true);

    try {
      const res = await collectFee({
        studentId: selectedStudentId,
        amountPaid: Math.round(numericAmount * 100) / 100,
        paymentMode,
        remark: remark.trim(),
      });

      const receipt = res.data && res.data.receipt ? res.data.receipt : null;
      setActiveReceipt(receipt);
      setSuccessMsg(MESSAGES.FEE_PAYMENT_SAVED);
      setAmountPaid('');
      setRemark('');
      await loadStudentFeeDetail(selectedStudentId);
    } catch (err) {
      const msg = err.message || MESSAGES.SAVE_FAILED;
      if (msg.toLowerCase().includes('exceed') || msg.toLowerCase().includes('due')) {
        setFieldErrors({ amountPaid: msg });
      } else {
        setFormError(msg);
      }
    } finally {
      setIsCollecting(false);
    }
  }

  async function handleViewReceipt(paymentId) {
    try {
      const res = await getReceiptById(paymentId);
      setActiveReceipt(res.data || null);
    } catch (err) {
      setFormError(err.message || 'Unable to load receipt.');
    }
  }

  const statTotalFee = !selectedStudentId
    ? '--'
    : loadingFeeDetail
    ? 'Loading...'
    : feeDetail
    ? formatCurrency(feeDetail.totalFee)
    : '--';
  const statPaid = !selectedStudentId
    ? '--'
    : loadingFeeDetail
    ? 'Loading...'
    : feeDetail
    ? formatCurrency(feeDetail.paidAmount)
    : '--';
  const statDue = !selectedStudentId
    ? '--'
    : loadingFeeDetail
    ? 'Loading...'
    : feeDetail
    ? formatCurrency(feeDetail.dueAmount)
    : '--';
  const statPayments = !selectedStudentId
    ? students.length
    : feeDetail && Array.isArray(feeDetail.payments)
    ? feeDetail.payments.length
    : 0;
  const statPaymentsLabel = selectedStudentId && feeDetail ? 'Payments' : 'Students Listed';

  return (
    <div className="space-y-6">
      <section
        className="print:hidden grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5"
        aria-label="Fee Collect Stats"
      >
        <ReportCard label="Total Fee" value={statTotalFee} Icon={WalletIcon} />
        <ReportCard label="Paid" value={statPaid} Icon={CheckCircleIcon} />
        <ReportCard label="Due" value={statDue} Icon={AlertCircleIcon} />
        <ReportCard label={statPaymentsLabel} value={statPayments} Icon={ClipboardListIcon} />
      </section>

      {!selectedStudentId ? (
        <div className="print:hidden bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-slate-900 dark:text-white">
              Select a student to view fees
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
              Choose a student from the list below to inspect total fees, paid amount, pending dues, and payment history.
            </p>
          </div>
          <a
            href="#fee-student-search"
            onClick={(e) => {
              e.preventDefault();
              const el = document.getElementById('fee-student-search');
              if (el) el.focus();
            }}
            className="h-9 px-4 rounded-[10px] bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold inline-flex items-center justify-center shrink-0 transition-colors"
          >
            Select Student
          </a>
        </div>
      ) : null}

      <div className="print:hidden bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
        <div className="border-b border-slate-200 pb-4 mb-5">
          <h2 className="text-lg font-semibold text-slate-900">Fee Collect</h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Search for a student by name or admission number and collect fees.
          </p>
        </div>

        <form onSubmit={handleSearchSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-5">
          <div>
            <label htmlFor="fee-student-search" className={LABEL_CLASS}>
              Search Student (Name / Admission No.)
            </label>
            <div className="relative">
              <SearchIcon className="w-[18px] h-[18px] text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="fee-student-search"
                type="text"
                className={`${INPUT_CLASS} pl-10`}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Enter student name or ADM-2026-001"
              />
            </div>
          </div>

          <div className="flex items-end">
            <button
              type="submit"
              disabled={searching}
              className="w-full md:w-auto h-[44px] px-6 rounded-[10px] bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold cursor-pointer transition-colors disabled:opacity-50"
            >
              {searching ? 'Searching...' : 'Search Student'}
            </button>
          </div>
        </form>

        {searchError ? (
          <div
            className="bg-red-50 border border-red-200 rounded-2xl p-4 mb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            role="alert"
          >
            <div>
              <p className="text-sm font-semibold text-red-700">{searchError}</p>
              <p className="text-xs text-red-600 mt-0.5">{MESSAGES.SERVER_UNREACHABLE}</p>
            </div>
            <button
              type="button"
              onClick={() => searchStudents(searchTerm)}
              className="h-[44px] px-4 rounded-[10px] bg-white border border-red-200 text-red-700 hover:bg-red-100 text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer shrink-0"
            >
              <RefreshIcon className="w-4 h-4" />
              <span>Retry</span>
            </button>
          </div>
        ) : null}

        {searching ? (
          <p className="text-sm text-slate-500 py-4">Loading students...</p>
        ) : students.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 py-10 px-4 text-center">
            <div className="w-12 h-12 rounded-full bg-blue-50 text-blue-700 flex items-center justify-center mx-auto mb-3">
              <UsersIcon className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-slate-900">{MESSAGES.STUDENT_EMPTY_TITLE}</h3>
            <p className="text-sm text-slate-500 mt-1">
              Check the name or admission number, or reset your search.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchTerm('');
                searchStudents('');
              }}
              className="mt-4 h-[44px] px-5 rounded-[10px] bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer transition-colors"
            >
              <RefreshIcon className="w-4 h-4" />
              <span>Reset Search</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {students.map((student) => {
              const id = student._id || student.id;
              const isSelected = String(id) === String(selectedStudentId);
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => handleSelectStudent(student)}
                  className={`text-left p-4 rounded-2xl border transition-all duration-200 cursor-pointer ${
                    isSelected
                      ? 'border-blue-700 bg-blue-50 shadow-sm'
                      : 'border-slate-200 bg-white shadow-sm hover:shadow-md hover:border-blue-200'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-base font-bold text-slate-900">{student.student_name}</p>
                      <p className="text-sm text-slate-500 mt-0.5">
                        {student.admission_no} • {student.class_name} - {student.section}
                      </p>
                    </div>
                    <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-800">
                      {isSelected ? 'Selected' : 'Select'}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {selectedStudentId ? (
        <div className="print:hidden bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
          {loadingFeeDetail ? (
            <p className="text-sm text-slate-500 py-4">Loading student fee details...</p>
          ) : feeDetailError ? (
            <div
              className="bg-red-50 border border-red-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              role="alert"
            >
              <div>
                <p className="text-sm font-semibold text-red-700">{feeDetailError}</p>
                <p className="text-xs text-red-600 mt-0.5">{MESSAGES.SERVER_UNREACHABLE}</p>
              </div>
              <button
                type="button"
                onClick={() => loadStudentFeeDetail(selectedStudentId)}
                className="h-[44px] px-4 rounded-[10px] bg-white border border-red-200 text-red-700 hover:bg-red-100 text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer shrink-0"
              >
                <RefreshIcon className="w-4 h-4" />
                <span>Retry</span>
              </button>
            </div>
          ) : feeDetail ? (
            <div className="space-y-6">
              <div className="border-b border-slate-200 pb-4">
                <h3 className="text-lg font-semibold text-slate-900">
                  {feeDetail.student.student_name}
                </h3>
                <p className="text-sm text-slate-500 mt-0.5">
                  Admission No: {feeDetail.student.admission_no} • Class:{' '}
                  {feeDetail.student.class_name} - {feeDetail.student.section}
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl border border-slate-200 bg-slate-50">
                  <p className="text-sm text-slate-500">Total Fee</p>
                  <p className="text-2xl font-bold text-slate-900 mt-1" data-testid="student-total-fee">
                    {formatCurrency(feeDetail.totalFee)}
                  </p>
                </div>

                <div className="p-4 rounded-xl border border-slate-200 bg-slate-50">
                  <p className="text-sm text-slate-500">Paid</p>
                  <p className="text-2xl font-bold text-green-600 mt-1" data-testid="student-paid-fee">
                    {formatCurrency(feeDetail.paidAmount)}
                  </p>
                </div>

                <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 md:col-span-2">
                  <p className="text-sm text-slate-500">Due Fee</p>
                  <p className="text-2xl font-bold text-red-600 mt-1" data-testid="student-due-fee">
                    {formatCurrency(feeDetail.dueAmount)}
                  </p>
                </div>
              </div>

              {formError ? (
                <div className="bg-red-100 text-red-600 px-4 py-3 rounded-lg text-sm" role="alert">
                  {formError}
                </div>
              ) : null}

              {successMsg ? (
                <div
                  className="bg-green-100 text-green-600 px-4 py-3 rounded-lg text-sm font-medium"
                  role="status"
                >
                  {successMsg}
                </div>
              ) : null}

              <form onSubmit={handleCollectSubmit} noValidate>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="fee-collect-amount" className={LABEL_CLASS}>
                      Amount (₹) <span className="text-red-600">*</span>
                    </label>
                    <input
                      id="fee-collect-amount"
                      type="number"
                      min="1"
                      step="1"
                      className={INPUT_CLASS}
                      value={amountPaid}
                      onChange={(e) => setAmountPaid(e.target.value)}
                      placeholder="Amount likhein"
                    />
                    {fieldErrors.amountPaid ? (
                      <p className="text-xs text-red-600 mt-1" role="alert">
                        {fieldErrors.amountPaid}
                      </p>
                    ) : null}
                  </div>

                  <div>
                    <label htmlFor="fee-collect-mode" className={LABEL_CLASS}>
                      Payment Mode <span className="text-red-600">*</span>
                    </label>
                    <select
                      id="fee-collect-mode"
                      className={INPUT_CLASS}
                      value={paymentMode}
                      onChange={(e) => setPaymentMode(e.target.value)}
                    >
                      {PAYMENT_MODES.map((mode) => (
                        <option key={mode} value={mode}>
                          {mode}
                        </option>
                      ))}
                    </select>
                    {fieldErrors.paymentMode ? (
                      <p className="text-xs text-red-600 mt-1" role="alert">
                        {fieldErrors.paymentMode}
                      </p>
                    ) : null}
                  </div>

                  <div className="md:col-span-2">
                    <label htmlFor="fee-collect-remark" className={LABEL_CLASS}>
                      Remark
                    </label>
                    <input
                      id="fee-collect-remark"
                      type="text"
                      className={INPUT_CLASS}
                      value={remark}
                      onChange={(e) => setRemark(e.target.value)}
                      placeholder="Optional remark likhein"
                    />
                  </div>
                </div>

                <div className="flex justify-end mt-5">
                  <button
                    type="submit"
                    disabled={isCollecting || Number(feeDetail.dueAmount || 0) <= 0}
                    className="w-full md:w-auto h-[44px] px-6 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold cursor-pointer transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isCollecting ? 'Collecting...' : 'Collect Fee'}
                  </button>
                </div>
              </form>

              <div className="border-t border-slate-200 pt-5">
                <h4 className="text-base font-semibold text-slate-900 mb-3">Payment History</h4>
                {Array.isArray(feeDetail.payments) && feeDetail.payments.length > 0 ? (
                  <div className="space-y-3">
                    {feeDetail.payments.map((payment) => (
                      <div
                        key={payment._id || payment.receiptNo}
                        className="flex flex-col md:flex-row md:items-center justify-between gap-3 p-4 rounded-xl border border-slate-200 bg-white"
                      >
                        <div>
                          <p className="text-sm font-bold text-slate-900">
                            {payment.receiptNo} • {formatCurrency(payment.amountPaid)}
                          </p>
                          <p className="text-xs text-slate-500 mt-0.5">
                            {formatDate(payment.paymentDate)} • {payment.paymentMode}
                            {payment.remark ? ` • ${payment.remark}` : ''}
                          </p>
                        </div>
                        <button
                          type="button"
                          className="w-full md:w-auto h-[44px] px-4 rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 text-sm font-semibold cursor-pointer transition-colors"
                          onClick={() => handleViewReceipt(payment._id || payment.receiptNo)}
                        >
                          View Receipt
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-slate-500">No payments recorded yet.</p>
                )}
              </div>
            </div>
          ) : null}
        </div>
      ) : null}

      {activeReceipt ? (
        <Receipt receipt={activeReceipt} onClose={() => setActiveReceipt(null)} />
      ) : null}
    </div>
  );
}
