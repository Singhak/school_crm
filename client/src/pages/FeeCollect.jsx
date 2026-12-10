import React, { useCallback, useEffect, useState } from 'react';
import Receipt from '../components/Receipt';
import { collectFee, getReceiptById, getStudentFees } from '../services/feeService';
import { getStudents } from '../services/studentService';

const PAYMENT_MODES = ['Cash', 'UPI', 'Card'];

const INPUT_CLASS =
  'w-full h-[44px] rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-700 focus:ring-1 focus:ring-blue-700';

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
      setSearchError(err.message || 'Students search karne me error aaya');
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
      setFeeDetailError(err.message || 'Student fee detail lane me error aaya');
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
      nextErrors.amountPaid = 'Amount 0 se zyada hona chahiye';
    } else if (numericAmount > Number(feeDetail.dueAmount || 0)) {
      nextErrors.amountPaid = 'Due se zyada Fee nahi le sakte';
    }

    if (!PAYMENT_MODES.includes(paymentMode)) {
      nextErrors.paymentMode = 'Payment Mode chunein';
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
      setSuccessMsg('Fee collect ho gayi');
      setAmountPaid('');
      setRemark('');
      await loadStudentFeeDetail(selectedStudentId);
    } catch (err) {
      const msg = err.message || 'Fee collect karne me error aaya';
      if (msg.includes('Due se zyada')) {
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
      setFormError(err.message || 'Receipt lane me error aaya');
    }
  }

  return (
    <div className="space-y-6">
      <div className="print:hidden bg-white rounded-xl border border-slate-200 shadow-sm p-4 md:p-6">
        <div className="border-b border-slate-200 pb-4 mb-5">
          <h2 className="text-lg font-semibold text-slate-900">Fee Collect</h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Student ko Naam ya Admission No se search karein aur fee collect karein
          </p>
        </div>

        <form onSubmit={handleSearchSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-5">
          <div>
            <label htmlFor="fee-student-search" className={LABEL_CLASS}>
              Student Search (Naam / Admission No)
            </label>
            <input
              id="fee-student-search"
              type="text"
              className={INPUT_CLASS}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Student naam ya ADM-2026-001 likhein"
            />
          </div>

          <div className="flex items-end">
            <button
              type="submit"
              disabled={searching}
              className="w-full md:w-auto h-[44px] px-6 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold cursor-pointer transition-colors disabled:opacity-50"
            >
              {searching ? 'Searching...' : 'Search Student'}
            </button>
          </div>
        </form>

        {searchError ? (
          <div className="bg-red-100 text-red-600 px-4 py-3 rounded-lg mb-4 text-sm" role="alert">
            {searchError}
          </div>
        ) : null}

        {searching ? (
          <p className="text-sm text-slate-500 py-4">Students load ho rahe hain...</p>
        ) : students.length === 0 ? (
          <div className="rounded-xl border border-slate-200 p-6 text-center">
            <p className="text-sm text-slate-500">Koi Student nahi mila</p>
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
                  className={`text-left p-4 rounded-xl border transition-colors cursor-pointer ${
                    isSelected
                      ? 'border-blue-700 bg-blue-50'
                      : 'border-slate-200 bg-white hover:bg-slate-50'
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
        <div className="print:hidden bg-white rounded-xl border border-slate-200 shadow-sm p-4 md:p-6">
          {loadingFeeDetail ? (
            <p className="text-sm text-slate-500 py-4">Student fee detail load ho rahi hai...</p>
          ) : feeDetailError ? (
            <div className="bg-red-100 text-red-600 px-4 py-3 rounded-lg text-sm" role="alert">
              {feeDetailError}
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
                  <p className="text-sm text-slate-500">Abhi tak koi payment nahi hui hai</p>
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
