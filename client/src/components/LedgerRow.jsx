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

const ATTENDANCE_STATUS_BADGES = {
  Present: 'bg-green-100 text-green-800',
  Absent: 'bg-red-100 text-red-800',
  Late: 'bg-amber-100 text-amber-800',
  Leave: 'bg-blue-100 text-blue-800',
};

function AttendanceStatusBadge({ status }) {
  const cls = ATTENDANCE_STATUS_BADGES[status] || 'bg-slate-100 text-slate-700';
  return (
    <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold ${cls}`}>
      {status || '-'}
    </span>
  );
}

function AttendanceLedgerRow({ entry, onCorrect }) {
  const isCorrection = entry.type === 'correction';

  return (
    <tr
      className={`border-b border-slate-100 transition-colors ${
        isCorrection ? 'bg-amber-50/40 hover:bg-amber-50/70' : 'bg-white hover:bg-slate-50'
      }`}
      data-testid="attendance-ledger-row"
    >
      <td className="px-4 py-3.5 text-sm font-medium text-slate-900 whitespace-nowrap">
        {formatDate(entry.date)}
      </td>

      <td className="px-4 py-3.5 text-sm whitespace-nowrap">
        <AttendanceStatusBadge status={entry.originalStatus} />
      </td>

      <td className="px-4 py-3.5 text-sm whitespace-nowrap">
        <AttendanceStatusBadge status={entry.newStatus || entry.status} />
      </td>

      <td className="px-4 py-3.5 text-sm whitespace-nowrap">
        {isCorrection ? (
          <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-800">
            Correction
          </span>
        ) : (
          <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-blue-100 text-blue-800">
            Original
          </span>
        )}
      </td>

      <td className="px-4 py-3.5 text-sm text-slate-700 min-w-[180px]">
        {isCorrection ? (entry.reason || '-') : 'Daily Attendance'}
      </td>

      <td className="px-4 py-3.5 text-sm text-slate-700 whitespace-nowrap">
        {isCorrection ? (entry.correctedBy || 'Admin') : (entry.markedBy || 'Teacher')}
      </td>

      <td className="px-4 py-3.5 text-sm text-slate-600 whitespace-nowrap">
        {formatDateTime(isCorrection ? entry.correctedAt : entry.markedAt)}
      </td>

      <td className="px-4 py-3.5 text-sm whitespace-nowrap">
        {!isCorrection ? (
          <button
            type="button"
            onClick={() => onCorrect(entry)}
            className="h-[36px] px-3 rounded-[10px] bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold cursor-pointer transition-colors"
            data-testid="attendance-correction-btn"
          >
            Correction
          </button>
        ) : (
          <span className="text-xs text-slate-400">Audit Entry</span>
        )}
      </td>
    </tr>
  );
}

function formatMarksDisplay(value, totalMarks) {
  if (value === null || value === undefined) return '-';
  const num = Number(value);
  if (num === -1) return 'Absent';
  if (!Number.isFinite(num)) return '-';
  return totalMarks ? `${num} / ${totalMarks}` : String(num);
}

function MarksLedgerRow({ entry, onCorrect }) {
  const isCorrection = entry.type === 'correction';

  return (
    <tr
      className={`border-b border-slate-100 transition-colors ${
        isCorrection ? 'bg-amber-50/40 hover:bg-amber-50/70' : 'bg-white hover:bg-slate-50'
      }`}
      data-testid="marks-ledger-row"
    >
      <td className="px-4 py-3.5 text-sm font-medium text-slate-900 whitespace-nowrap">
        <div>{formatDate(entry.date)}</div>
        <div className="text-xs text-slate-500 mt-0.5">{formatDateTime(entry.date)}</div>
      </td>

      <td className="px-4 py-3.5 text-sm font-medium text-slate-900 whitespace-nowrap">
        <div>{entry.subject || '-'}</div>
        {entry.examName ? (
          <div className="text-xs text-slate-500 mt-0.5">{entry.examName}</div>
        ) : null}
      </td>

      <td className="px-4 py-3.5 text-sm text-slate-700 whitespace-nowrap">
        {formatMarksDisplay(entry.originalMarks, entry.totalMarks)}
      </td>

      <td className="px-4 py-3.5 text-sm font-semibold text-slate-900 whitespace-nowrap">
        {formatMarksDisplay(entry.newMarks, entry.totalMarks)}
      </td>

      <td className="px-4 py-3.5 text-sm whitespace-nowrap">
        {isCorrection ? (
          <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-800">
            Correction
          </span>
        ) : (
          <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-blue-100 text-blue-800">
            Original
          </span>
        )}
      </td>

      <td className="px-4 py-3.5 text-sm text-slate-700 min-w-[180px]">
        {isCorrection ? entry.reason || '-' : 'Initial Marks Entry'}
      </td>

      <td className="px-4 py-3.5 text-sm text-slate-700 whitespace-nowrap">
        {entry.correctedBy || 'Admin'}
      </td>

      <td className="px-4 py-3.5 text-sm whitespace-nowrap">
        {!isCorrection && onCorrect ? (
          <button
            type="button"
            onClick={() => onCorrect(entry)}
            className="h-[36px] px-3 rounded-[10px] bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold cursor-pointer transition-colors"
            data-testid="marks-correction-row-btn"
          >
            Correction
          </button>
        ) : (
          <span className="text-xs text-slate-400">Audit Entry</span>
        )}
      </td>
    </tr>
  );
}

function ContentLedgerRow({ entry }) {
  const isCorrection = entry.type === 'correction';
  const itemType = entry.itemType || (entry.subject ? 'Homework' : 'Notice');

  return (
    <tr
      className={`border-b border-slate-100 transition-colors ${
        isCorrection ? 'bg-amber-50/40 hover:bg-amber-50/70' : 'bg-white hover:bg-slate-50'
      }`}
      data-testid="content-ledger-row"
    >
      <td className="px-4 py-3.5 text-sm text-slate-700 whitespace-nowrap">
        <div>{formatDate(isCorrection ? entry.correctedAt || entry.created_at : entry.created_at)}</div>
        <div className="text-xs text-slate-500 mt-0.5">
          {formatDateTime(isCorrection ? entry.correctedAt || entry.created_at : entry.created_at)}
        </div>
      </td>

      <td className="px-4 py-3.5 text-sm whitespace-nowrap">
        <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-700">
          {itemType}
        </span>
      </td>

      <td className="px-4 py-3.5 text-sm whitespace-nowrap">
        {isCorrection ? (
          <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-800">
            Correction
          </span>
        ) : (
          <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-blue-100 text-blue-800">
            Original
          </span>
        )}
      </td>

      <td className="px-4 py-3.5 text-sm font-semibold text-slate-900 min-w-[180px]">
        <div>{entry.title || '-'}</div>
        {entry.className ? (
          <div className="text-xs font-normal text-slate-500 mt-0.5">
            Class: {entry.className}
            {entry.subject ? ` • ${entry.subject}` : ''}
          </div>
        ) : null}
      </td>

      <td className="px-4 py-3.5 text-sm text-slate-700 min-w-[220px]">
        <p className="line-clamp-2">{entry.message || entry.description || '-'}</p>
      </td>

      <td className="px-4 py-3.5 text-sm text-slate-700 min-w-[160px]">
        {isCorrection ? entry.reason || '-' : 'Initial Entry'}
      </td>

      <td className="px-4 py-3.5 text-sm text-slate-700 whitespace-nowrap">
        {isCorrection ? entry.correctedBy || 'Admin' : entry.createdBy || entry.assignedBy || 'Admin'}
      </td>
    </tr>
  );
}

export default function LedgerRow({ variant = 'fee', entry, onReprint, onCorrect, reprintingId }) {
  if (variant === 'attendance') {
    return <AttendanceLedgerRow entry={entry} onCorrect={onCorrect} />;
  }
  if (variant === 'marks') {
    return <MarksLedgerRow entry={entry} onCorrect={onCorrect} />;
  }
  if (variant === 'content') {
    return <ContentLedgerRow entry={entry} />;
  }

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
