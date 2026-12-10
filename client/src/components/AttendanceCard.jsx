import React from 'react';

const STATUS_OPTIONS = [
  {
    value: 'Present',
    shortLabel: 'P',
    label: 'Present',
    activeClass: 'bg-green-600 text-white border-green-600',
    inactiveClass: 'bg-white text-slate-700 border-slate-200 hover:bg-green-50 hover:border-green-300',
  },
  {
    value: 'Absent',
    shortLabel: 'A',
    label: 'Absent',
    activeClass: 'bg-red-600 text-white border-red-600',
    inactiveClass: 'bg-white text-slate-700 border-slate-200 hover:bg-red-50 hover:border-red-300',
  },
  {
    value: 'Late',
    shortLabel: 'L',
    label: 'Late',
    activeClass: 'bg-amber-500 text-white border-amber-500',
    inactiveClass: 'bg-white text-slate-700 border-slate-200 hover:bg-amber-50 hover:border-amber-300',
  },
];

export default function AttendanceCard({ student, onStatusChange, disabled = false }) {
  const currentStatus = student.status || 'Present';

  return (
    <article
      className="bg-white rounded-2xl border border-slate-200 shadow-sm hover:shadow-md hover:border-blue-200 transition-all duration-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
      data-testid="attendance-card"
    >
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2 flex-wrap">
          <h3 className="text-base font-bold text-slate-900 truncate">
            {student.student_name}
          </h3>
          {student.saved ? (
            <span className="inline-block px-3 py-1 rounded-full text-xs font-semibold bg-green-100 text-green-800">
              Saved
            </span>
          ) : null}
        </div>
        <p className="text-sm text-slate-500 mt-0.5">
          Admission No: <span className="font-medium text-slate-700">{student.admission_no}</span>
          {student.roll_no ? ` · Roll: ${student.roll_no}` : ''}
          {student.section ? ` · Sec ${student.section}` : ''}
        </p>
      </div>

      <div className="flex items-center gap-2 shrink-0" role="group" aria-label={`Status for ${student.student_name}`}>
        {STATUS_OPTIONS.map((opt) => {
          const isSelected = currentStatus === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              disabled={disabled}
              onClick={() => onStatusChange(student.studentId, opt.value)}
              aria-pressed={isSelected}
              className={`h-[44px] px-3.5 rounded-[10px] border text-sm font-semibold transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                isSelected ? opt.activeClass : opt.inactiveClass
              }`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>
    </article>
  );
}
