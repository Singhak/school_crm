import React, { useCallback, useEffect, useState } from 'react';
import Receipt from '../components/Receipt';
import {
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
  'w-full h-[42px] rounded-[10px] border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-700 focus:ring-1 focus:ring-blue-700';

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

  const dueValue = feeDetail ? Number(feeDetail.dueAmount || 0) : 0;

  return (
    <div className="space-y-5">
      {/* 2-Column Split Workspace */}
      <div className="print:hidden grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Panel: Student Search & List (hidden on mobile when a student is selected) */}
        <section
          className={`lg:col-span-5 bg-white rounded-2xl border border-slate-200 shadow-sm p-4 space-y-4 ${
            selectedStudentId ? 'hidden lg:block' : 'block'
          }`}
        >
          <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div>
              <h2 className="text-base font-bold text-slate-900">Select Student</h2>
              <p className="text-xs text-slate-500">
                Search by name or admission number
              </p>
            </div>
            <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-700 whitespace-nowrap shrink-0">
              {students.length} found
            </span>
          </div>

          <form onSubmit={handleSearchSubmit} className="flex gap-2">
            <div className="relative flex-1">
              <SearchIcon className="w-[18px] h-[18px] text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="fee-student-search"
                type="text"
                className={`${INPUT_CLASS} pl-10`}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Name or ADM-2026-001"
              />
            </div>
            <button
              type="submit"
              disabled={searching}
              className="h-[42px] px-4 rounded-[10px] bg-blue-700 hover:bg-blue-800 text-white text-xs sm:text-sm font-semibold cursor-pointer transition-colors disabled:opacity-50 shrink-0"
            >
              {searching ? '...' : 'Search'}
            </button>
          </form>

          {searchError ? (
            <div
              className="bg-red-50 border border-red-200 rounded-xl p-3 flex items-center justify-between gap-2"
              role="alert"
            >
              <p className="text-xs font-semibold text-red-700">{searchError}</p>
              <button
                type="button"
                onClick={() => searchStudents(searchTerm)}
                className="px-3 py-1.5 rounded-lg bg-white border border-red-200 text-red-700 text-xs font-semibold cursor-pointer shrink-0"
              >
                Retry
              </button>
            </div>
          ) : null}

          {searching ? (
            <p className="text-sm text-slate-500 py-6 text-center">Loading students...</p>
          ) : students.length === 0 ? (
            <div className="rounded-xl border border-slate-200 py-8 px-4 text-center">
              <div className="w-10 h-10 rounded-full bg-blue-50 text-blue-700 flex items-center justify-center mx-auto mb-2">
                <UsersIcon className="w-5 h-5" />
              </div>
              <p className="text-sm font-bold text-slate-900">{MESSAGES.STUDENT_EMPTY_TITLE}</p>
              <button
                type="button"
                onClick={() => {
                  setSearchTerm('');
                  searchStudents('');
                }}
                className="mt-3 h-[36px] px-4 rounded-[10px] bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RefreshIcon className="w-3.5 h-3.5" />
                <span>Reset Search</span>
              </button>
            </div>
          ) : (
            <div className="space-y-2 max-h-[540px] overflow-y-auto pr-1">
              {students.map((student) => {
                const id = student._id || student.id;
                const isSelected = String(id) === String(selectedStudentId);
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => handleSelectStudent(student)}
                    className={`w-full text-left p-3 rounded-xl border transition-all cursor-pointer flex items-center justify-between gap-2 ${
                      isSelected
                        ? 'border-blue-700 bg-blue-50 shadow-sm'
                        : 'border-slate-200 bg-white hover:border-blue-300 hover:bg-slate-50'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-900 truncate">
                        {student.student_name}
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5 truncate">
                        {student.admission_no} • {student.class_name} - {student.section}
                      </p>
                    </div>
                    <span
                      className={`px-2.5 py-1 rounded-full text-[11px] font-semibold shrink-0 ${
                        isSelected
                          ? 'bg-blue-700 text-white'
                          : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {isSelected ? 'Selected' : 'Select'}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Right Panel: Fee Summary, Collect Form & History */}
        <section
          className={`lg:col-span-7 bg-white rounded-2xl border border-slate-200 shadow-sm p-5 ${
            !selectedStudentId ? 'hidden lg:block' : 'block'
          }`}
        >
          {!selectedStudentId ? (
            <div className="py-16 px-4 text-center space-y-3">
              <div className="w-12 h-12 rounded-full bg-blue-50 text-blue-700 flex items-center justify-center mx-auto">
                <WalletIcon className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-slate-900">
                Select a Student to Collect Fees
              </h3>
              <p className="text-sm text-slate-500 max-w-sm mx-auto">
                Choose any student from the left list to view their fee summary, collect payment, and generate a receipt.
              </p>
            </div>
          ) : loadingFeeDetail ? (
            <p className="text-sm text-slate-500 py-12 text-center">
              Loading student fee details...
            </p>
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
                className="h-[40px] px-4 rounded-[10px] bg-white border border-red-200 text-red-700 hover:bg-red-100 text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer shrink-0"
              >
                <RefreshIcon className="w-4 h-4" />
                <span>Retry</span>
              </button>
            </div>
          ) : feeDetail ? (
            <div className="space-y-5">
              {/* Student Header */}
              <div className="border-b border-slate-200 pb-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <button
                    type="button"
                    onClick={() => setSelectedStudentId('')}
                    className="lg:hidden mb-2 inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:underline cursor-pointer"
                  >
                    ← Back to Students
                  </button>
                  <h3 className="text-lg font-bold text-slate-900">
                    {feeDetail.student.student_name}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                    Admission No: {feeDetail.student.admission_no} • Class:{' '}
                    {feeDetail.student.class_name} - {feeDetail.student.section}
                  </p>
                </div>
                {dueValue <= 0 ? (
                  <span className="px-3 py-1 rounded-full text-xs font-semibold bg-green-100 text-green-800">
                    Fully Paid
                  </span>
                ) : (
                  <span className="px-3 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-800">
                    Payment Pending
                  </span>
                )}
              </div>

              {/* 3-Column Fee Summary Strip */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50">
                  <p className="text-xs font-medium text-slate-500">Total Fee</p>
                  <p className="text-xl font-bold text-slate-900 mt-1" data-testid="student-total-fee">
                    {formatCurrency(feeDetail.totalFee)}
                  </p>
                </div>

                <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50">
                  <p className="text-xs font-medium text-slate-500">Paid</p>
                  <p className="text-xl font-bold text-green-600 mt-1" data-testid="student-paid-fee">
                    {formatCurrency(feeDetail.paidAmount)}
                  </p>
                </div>

                <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50">
                  <p className="text-xs font-medium text-slate-500">Due Fee</p>
                  <p className="text-xl font-bold text-red-600 mt-1" data-testid="student-due-fee">
                    {formatCurrency(feeDetail.dueAmount)}
                  </p>
                </div>
              </div>

              {formError ? (
                <div className="bg-red-100 text-red-700 px-4 py-3 rounded-xl text-sm font-medium" role="alert">
                  {formError}
                </div>
              ) : null}

              {successMsg ? (
                <div
                  className="bg-green-100 text-green-800 px-4 py-3 rounded-xl text-sm font-medium"
                  role="status"
                >
                  {successMsg}
                </div>
              ) : null}

              {/* Collect Form */}
              <form onSubmit={handleCollectSubmit} className="space-y-4" noValidate>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <label htmlFor="fee-collect-amount" className="text-sm font-medium text-slate-700">
                        Amount (₹) <span className="text-red-600">*</span>
                      </label>
                      {dueValue > 0 ? (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setAmountPaid(String(dueValue));
                              setFieldErrors((prev) => ({ ...prev, amountPaid: '' }));
                            }}
                            className="px-2 py-0.5 rounded-md border border-blue-200 bg-blue-50 hover:bg-blue-100 text-[11px] font-semibold text-blue-700 cursor-pointer"
                          >
                            Full Due
                          </button>
                          {dueValue >= 2 ? (
                            <button
                              type="button"
                              onClick={() => {
                                setAmountPaid(String(Math.round(dueValue / 2)));
                                setFieldErrors((prev) => ({ ...prev, amountPaid: '' }));
                              }}
                              className="px-2 py-0.5 rounded-md border border-slate-200 bg-slate-50 hover:bg-slate-100 text-[11px] font-semibold text-slate-700 cursor-pointer"
                            >
                              50%
                            </button>
                          ) : null}
                        </div>
                      ) : null}
                    </div>
                    <input
                      id="fee-collect-amount"
                      type="number"
                      min="1"
                      step="1"
                      className={INPUT_CLASS}
                      value={amountPaid}
                      onChange={(e) => setAmountPaid(e.target.value)}
                      placeholder="Enter amount"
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

                  <div className="sm:col-span-2">
                    <label htmlFor="fee-collect-remark" className={LABEL_CLASS}>
                      Remark
                    </label>
                    <input
                      id="fee-collect-remark"
                      type="text"
                      className={INPUT_CLASS}
                      value={remark}
                      onChange={(e) => setRemark(e.target.value)}
                      placeholder="Optional payment note"
                    />
                  </div>
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={isCollecting || dueValue <= 0}
                    className="w-full sm:w-auto h-[42px] px-6 rounded-[10px] bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold cursor-pointer transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isCollecting ? 'Collecting...' : 'Collect Fee'}
                  </button>
                </div>
              </form>

              {/* Payment History */}
              <div className="border-t border-slate-200 pt-4">
                <h4 className="text-sm font-bold text-slate-900 mb-3">
                  Payment History ({Array.isArray(feeDetail.payments) ? feeDetail.payments.length : 0})
                </h4>
                {Array.isArray(feeDetail.payments) && feeDetail.payments.length > 0 ? (
                  <div className="space-y-2.5 max-h-[260px] overflow-y-auto pr-1">
                    {feeDetail.payments.map((payment) => (
                      <div
                        key={payment._id || payment.receiptNo}
                        className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 p-3 rounded-xl border border-slate-200 bg-white"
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
                          className="h-[36px] px-3.5 rounded-[10px] bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-semibold cursor-pointer transition-colors shrink-0"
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
        </section>
      </div>

      {activeReceipt ? (
        <Receipt receipt={activeReceipt} onClose={() => setActiveReceipt(null)} />
      ) : null}
    </div>
  );
}
