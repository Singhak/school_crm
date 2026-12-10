import React from 'react';

const STATUS_OPTIONS = [
  {
    value: 'Present',
    label: 'Present',
    activeClass: 'bg-green-600 text-white border-green-600',
    inactiveClass:
      'bg-white text-slate-700 border-slate-200 hover:bg-green-50 hover:border-green-300',
  },
  {
    value: 'Absent',
    label: 'Absent',
    activeClass: 'bg-red-600 text-white border-red-600',
    inactiveClass:
      'bg-white text-slate-700 border-slate-200 hover:bg-red-50 hover:border-red-300',
  },
  {
    value: 'Late',
    label: 'Late',
    activeClass: 'bg-amber-500 text-white border-amber-500',
    inactiveClass:
      'bg-white text-slate-700 border-slate-200 hover:bg-amber-50 hover:border-amber-300',
  },
];

export default function TeacherAttendanceCard({
  teacher,
  onStatusChange,
  disabled = false,
}) {
  const currentStatus = teacher.status || 'Present';
  const isOnLeave = currentStatus === 'Leave';
  const subjectsText =
    Array.isArray(teacher.subjects) && teacher.subjects.length > 0
      ? teacher.subjects.join(', ')
      : 'No subjects';

  return (
    <article
      className="bg-white rounded-2xl border border-slate-200 shadow-sm hover:shadow-md hover:border-blue-200 transition-all duration-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
      data-testid="teacher-attendance-card"
    >
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2 flex-wrap">
          <h3 className="text-base font-bold text-slate-900 truncate">{teacher.name}</h3>
          {isOnLeave ? (
            <span className="inline-block px-3 py-1 rounded-full text-xs font-semibold bg-blue-100 text-blue-800">
              Leave
            </span>
          ) : null}
          {teacher.saved ? (
            <span className="inline-block px-3 py-1 rounded-full text-xs font-semibold bg-green-100 text-green-800">
              Saved
            </span>
          ) : null}
        </div>
        <p className="text-sm text-slate-500 mt-0.5 truncate">
          Subjects: <span className="font-medium text-slate-700">{subjectsText}</span>
        </p>
      </div>

      {isOnLeave ? (
        <div className="flex items-center shrink-0">
          <span className="h-[44px] px-4 rounded-[10px] bg-blue-100 text-blue-800 text-sm font-semibold inline-flex items-center">
            Approved Leave
          </span>
        </div>
      ) : (
        <div
          className="flex items-center gap-2 shrink-0"
          role="group"
          aria-label={`Status for ${teacher.name}`}
        >
          {STATUS_OPTIONS.map((opt) => {
            const isSelected = currentStatus === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                disabled={disabled}
                onClick={() => onStatusChange(teacher.teacherId, opt.value)}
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
      )}
    </article>
  );
}
