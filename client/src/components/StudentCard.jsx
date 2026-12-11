import React from 'react';

export default function StudentCard({ student, onSelect, viewMode = 'grid' }) {
  const statusKey = String(student.status || 'active').toLowerCase();
  const isActive = statusKey === 'active';
  const statusLabel = isActive ? 'Active' : 'Left';
  const statusBadgeClass = isActive
    ? 'bg-green-100 text-green-800'
    : 'bg-red-100 text-red-800';

  function handleKeyDown(e) {
    if ((e.key === 'Enter' || e.key === ' ') && onSelect) {
      e.preventDefault();
      onSelect(student);
    }
  }

  if (viewMode === 'list') {
    return (
      <article
        className="bg-white rounded-2xl border border-slate-200 shadow-sm hover:shadow-md hover:border-blue-200 transition-all duration-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer"
        data-testid="student-card"
        role="button"
        tabIndex={0}
        onClick={() => onSelect && onSelect(student)}
        onKeyDown={handleKeyDown}
      >
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm font-bold text-slate-900 truncate">{student.student_name}</h3>
            <span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-100 text-amber-800 whitespace-nowrap">
              {student.admission_no}
            </span>
            <span
              className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-semibold whitespace-nowrap ${statusBadgeClass}`}
            >
              {statusLabel}
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Class: {student.class_name} - Section {student.section}
            {student.roll_no ? ` | Roll No: ${student.roll_no}` : ''}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-slate-500 shrink-0">
          <span>
            <strong className="font-medium text-slate-700">Parent:</strong> {student.parent_name}
          </span>
          <span>
            <strong className="font-medium text-slate-700">Mobile:</strong> {student.mobile}
          </span>
        </div>
      </article>
    );
  }

  return (
    <article
      className="bg-white rounded-2xl border border-slate-200 shadow-sm hover:shadow-md hover:border-blue-200 transition-all duration-200 p-5 flex flex-col justify-between gap-3 cursor-pointer"
      data-testid="student-card"
      role="button"
      tabIndex={0}
      onClick={() => onSelect && onSelect(student)}
      onKeyDown={handleKeyDown}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-slate-900">{student.student_name}</h3>
          <p className="text-sm text-slate-500 mt-0.5">
            Class: {student.class_name} - Section {student.section}
            {student.roll_no ? ` | Roll No: ${student.roll_no}` : ''}
          </p>
        </div>
        <div className="flex flex-col items-end gap-1">
          <span className="inline-block px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-800 whitespace-nowrap">
            {student.admission_no}
          </span>
          <span
            className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold whitespace-nowrap ${statusBadgeClass}`}
          >
            {statusLabel}
          </span>
        </div>
      </div>

      <div className="space-y-1 text-sm text-slate-500">
        <p>
          <span className="font-medium text-slate-700">Parent:</span> {student.parent_name}
        </p>
        <p>
          <span className="font-medium text-slate-700">Mobile:</span> {student.mobile}
        </p>
      </div>
    </article>
  );
}
