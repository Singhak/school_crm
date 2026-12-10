import React from 'react';

function formatCurrency(amount) {
  const num = Number(amount);
  if (!Number.isFinite(num)) return '₹0';
  if (num < 0) {
    return `-₹${Math.abs(num).toLocaleString('en-IN')}`;
  }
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

function formatDateTime(dateVal) {
  if (!dateVal) return '-';
  const d = new Date(dateVal);
  if (Number.isNaN(d.getTime())) return '-';
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function LedgerRow({ entry, onReprint, onCorrect, reprintingId }) {
  const isCorrection = entry.type === 'correction';
  const isReprinting = reprintingId === (entry._id || entry.receiptNo);

  return (
    <tr
      className={`border-b border-slate-100 transition-colors ${
        isCorrection ? 'bg-amber-50/40 hover:bg-amber-50/70' : 'bg-white hover:bg-slate-50'
      }`}
      data-testid="ledger-row"
    >
      <td className="px-4 py-3.5 text-sm text-slate-700 whitespace-nowrap">
        <div>{formatDate(entry.paymentDate)}</div>
        {isCorrection && entry.correctedAt ? (
          <div className="text-xs text-slate-500 mt-0.5">
            {formatDateTime(entry.correctedAt)}
          </div>
        ) : null}
      </td>

      <td className="px-4 py-3.5 text-sm font-semibold text-slate-900 whitespace-nowrap">
        <div>{entry.receiptNo}</div>
        {isCorrection && entry.linkedReceiptNo ? (
          <div className="text-xs font-normal text-slate-500 mt-0.5">
            Ref: {entry.linkedReceiptNo}
          </div>
        ) : null}
      </td>

      <td className="px-4 py-3.5 text-sm whitespace-nowrap">
        {isCorrection ? (
          <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-800">
            Correction
          </span>
        ) : (
          <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-green-100 text-green-800">
            Payment
          </span>
        )}
      </td>

      <td
        className={`px-4 py-3.5 text-sm font-bold whitespace-nowrap ${
          isCorrection ? 'text-red-600' : 'text-green-600'
        }`}
      >
        {formatCurrency(entry.amountPaid)}
      </td>

      <td className="px-4 py-3.5 text-sm text-slate-700 whitespace-nowrap">
        {entry.paymentMode || '-'}
      </td>

      <td className="px-4 py-3.5 text-sm text-slate-700 min-w-[200px]">
        {isCorrection ? (
          <div>
            <p className="font-medium text-slate-900">
              Reason: {entry.reason || '-'}
            </p>
            {entry.remark ? (
              <p className="text-xs text-slate-500 mt-0.5">Remark: {entry.remark}</p>
            ) : null}
            <p className="text-xs text-slate-500 mt-0.5">
              Corrected by {entry.correctedBy || 'Admin'}
            </p>
          </div>
        ) : (
          <div>
            <p className="text-slate-700">{entry.remark || '-'}</p>
            {entry.collectedBy ? (
              <p className="text-xs text-slate-500 mt-0.5">By: {entry.collectedBy}</p>
            ) : null}
          </div>
        )}
      </td>

      <td
        className="px-4 py-3.5 text-sm font-semibold text-slate-900 whitespace-nowrap"
        data-testid="running-balance"
      >
        {formatCurrency(entry.runningBalance)}
      </td>

      <td className="px-4 py-3.5 text-sm whitespace-nowrap">
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={isReprinting}
            onClick={() => onReprint(entry)}
            className="h-[36px] px-3 rounded-[10px] border border-blue-700 bg-white text-blue-700 hover:bg-blue-50 text-xs font-semibold cursor-pointer transition-colors disabled:opacity-50"
            data-testid="reprint-btn"
          >
            {isReprinting ? 'Opening...' : 'Reprint'}
          </button>

          {!isCorrection ? (
            <button
              type="button"
              onClick={() => onCorrect(entry)}
              className="h-[36px] px-3 rounded-[10px] bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold cursor-pointer transition-colors"
              data-testid="correction-btn"
            >
              Correction
            </button>
          ) : null}
        </div>
      </td>
    </tr>
  );
}
