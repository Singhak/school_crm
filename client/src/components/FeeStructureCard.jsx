import React from 'react';

function formatCurrency(value) {
  const num = Number(value) || 0;
  return `₹${num.toLocaleString('en-IN')}`;
}

export default function FeeStructureCard({ structure, onEdit }) {
  const isActive = structure.isActive !== false;
  const statusBadgeClass = isActive
    ? 'bg-green-100 text-green-800'
    : 'bg-red-100 text-red-800';

  return (
    <article
      className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 flex flex-col justify-between gap-3"
      data-testid="fee-structure-card"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-slate-900">{structure.className}</h3>
          <p className="text-sm text-slate-500 mt-0.5">
            Academic Year: {structure.academicYear}
          </p>
        </div>
        <span
          className={`inline-block px-2.5 py-1 rounded-full text-xs font-semibold whitespace-nowrap ${statusBadgeClass}`}
        >
          {isActive ? 'Active' : 'Inactive'}
        </span>
      </div>

      <div className="space-y-1.5 text-sm text-slate-700 border-t border-slate-100 pt-3">
        {Array.isArray(structure.feeItems) &&
          structure.feeItems.map((item, idx) => (
            <div key={`${item.name}-${idx}`} className="flex items-center justify-between gap-2">
              <span className="text-slate-700">
                {item.name}{' '}
                <span className="text-xs text-slate-500 capitalize">({item.type || 'monthly'})</span>
              </span>
              <span className="font-medium text-slate-900">{formatCurrency(item.amount)}</span>
            </div>
          ))}
      </div>

      <div className="flex items-center justify-between gap-3 border-t border-slate-200 pt-3">
        <div>
          <span className="text-xs text-slate-500 block">Total Amount</span>
          <span className="text-base font-bold text-slate-900">
            {formatCurrency(structure.totalAmount)}
          </span>
        </div>

        {onEdit ? (
          <button
            type="button"
            className="h-[44px] px-4 rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 text-sm font-semibold cursor-pointer transition-colors"
            onClick={() => onEdit(structure)}
          >
            Edit
          </button>
        ) : null}
      </div>
    </article>
  );
}
