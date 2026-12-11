import React from 'react';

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

export default function Receipt({ receipt, onClose, isReprint = false }) {
  if (!receipt) return null;

  const student = receipt.student || {};

  return (
    <div
      className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 md:p-6"
      data-testid="fee-receipt"
    >
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-200 pb-4 mb-5">
        <div>
          <div className="flex items-center gap-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-blue-700">
              Fee Payment Receipt
            </p>
            {isReprint ? (
              <span
                className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-800 border border-amber-200"
                data-testid="reprint-mark"
              >
                Reprint
              </span>
            ) : null}
          </div>
          <h2 className="text-xl font-bold text-slate-900 mt-0.5">
            {receipt.schoolName || 'School CRM Academy'}
          </h2>
        </div>

        <div className="text-left md:text-right">
          <p className="text-xs text-slate-500">Receipt No</p>
          <p className="text-base font-bold text-slate-900" data-testid="receipt-no">
            {receipt.receiptNo}
          </p>
          <p className="text-xs text-slate-500 mt-0.5">
            Date: {formatDate(receipt.paymentDate)}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-5">
        <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
          <p className="text-xs text-slate-500">Student Name</p>
          <p className="text-sm font-semibold text-slate-900 mt-0.5">
            {student.student_name || '-'}
          </p>
          {student.admission_no ? (
            <p className="text-xs text-slate-500 mt-0.5">
              Admission No: {student.admission_no}
            </p>
          ) : null}
        </div>

        <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
          <p className="text-xs text-slate-500">Class</p>
          <p className="text-sm font-semibold text-slate-900 mt-0.5">
            {student.class_name || '-'}
            {student.section ? ` - ${student.section}` : ''}
          </p>
          {student.parent_name ? (
            <p className="text-xs text-slate-500 mt-0.5">Parent: {student.parent_name}</p>
          ) : null}
        </div>

        <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
          <p className="text-xs text-slate-500">Amount Paid</p>
          <p className="text-lg font-bold text-green-600 mt-0.5" data-testid="receipt-amount">
            {formatCurrency(receipt.amountPaid)}
          </p>
        </div>

        <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
          <p className="text-xs text-slate-500">Payment Mode</p>
          <p className="text-sm font-semibold text-slate-900 mt-0.5">
            {receipt.paymentMode}
          </p>
          {receipt.remark ? (
            <p className="text-xs text-slate-500 mt-0.5">Remark: {receipt.remark}</p>
          ) : null}
        </div>
      </div>

      {receipt.dueAmount !== null && receipt.dueAmount !== undefined ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6 text-sm">
          <div className="flex items-center justify-between px-3 py-2 rounded-lg border border-slate-200">
            <span className="text-slate-500">Total Fee</span>
            <span className="font-semibold text-slate-900">
              {formatCurrency(receipt.totalFee)}
            </span>
          </div>
          <div className="flex items-center justify-between px-3 py-2 rounded-lg border border-slate-200">
            <span className="text-slate-500">Remaining Due</span>
            <span className="font-semibold text-slate-900">
              {formatCurrency(receipt.dueAmount)}
            </span>
          </div>
        </div>
      ) : null}

      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-t border-slate-200 pt-5">
        <div>
          <p className="text-xs text-slate-500">Collected By</p>
          <p className="text-sm font-medium text-slate-700 mt-0.5">
            {receipt.collectedBy || 'Accountant'}
          </p>
        </div>

        <div className="text-left md:text-right">
          <div className="w-48 border-b border-slate-300 h-10 mb-1 md:ml-auto" />
          <p className="text-xs font-medium text-slate-500">Authorized Signature</p>
        </div>
      </div>

      <div className="print:hidden flex flex-col md:flex-row items-center justify-end gap-3 mt-6 pt-4 border-t border-slate-200">
        {onClose ? (
          <button
            type="button"
            className="w-full md:w-auto h-[44px] px-4 rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 text-sm font-semibold cursor-pointer transition-colors"
            onClick={onClose}
          >
            Close
          </button>
        ) : null}
        <button
          type="button"
          className="w-full md:w-auto h-[44px] px-6 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold cursor-pointer transition-colors"
          onClick={() => window.print()}
        >
          Print Receipt
        </button>
      </div>
    </div>
  );
}
