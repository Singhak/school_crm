import React from 'react';
import { CheckCircleIcon } from './Icons';

export default function MarksRow({
  student,
  subjects = [],
  draftMarks = {},
  savedMarks = {},
  isAbsent = false,
  isSavedAbsent = false,
  isPublished = false,
  errors = {},
  onMarksChange,
  onAbsentChange,
}) {
  const studentId = student._id || student.id;
  const hasAllSaved =
    subjects.length > 0 && subjects.every((sub) => Boolean(savedMarks[sub.subject]));

  return (
    <div className="bg-white rounded-[16px] border border-slate-200 shadow-sm hover:shadow-md hover:border-blue-200 transition-all duration-200 p-5">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        {/* Student Info + Absent Checkbox */}
        <div className="flex items-start sm:items-center justify-between gap-4 lg:w-[260px] shrink-0">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-base font-bold text-slate-900 truncate">
                {student.student_name}
              </h3>
              {isSavedAbsent ? (
                <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-800">
                  Absent
                </span>
              ) : hasAllSaved ? (
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold bg-green-100 text-green-800">
                  <CheckCircleIcon className="w-3.5 h-3.5" />
                  Saved
                </span>
              ) : null}
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Adm: {student.admission_no || '—'}
              {student.roll_no ? ` • Roll: ${student.roll_no}` : ''}
              {student.section ? ` • Sec: ${student.section}` : ''}
            </p>
          </div>

          <label className="inline-flex items-center gap-2 px-3 py-2 rounded-[10px] border border-slate-200 bg-slate-50 text-sm font-medium text-slate-700 cursor-pointer shrink-0 select-none">
            <input
              type="checkbox"
              checked={isAbsent}
              disabled={isPublished || hasAllSaved}
              onChange={(e) => onAbsentChange(studentId, e.target.checked)}
              className="w-4 h-4 rounded border-slate-300 text-blue-700 focus:ring-blue-700 disabled:opacity-50"
            />
            <span>Absent</span>
          </label>
        </div>

        {/* Subject-wise Marks Inputs */}
        <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {subjects.map((sub) => {
            const subjectName = sub.subject;
            const totalMarks = sub.totalMarks;
            const saved = savedMarks[subjectName];
            const value = saved
              ? saved.isAbsent
                ? 'Absent'
                : String(saved.marksObtained)
              : draftMarks[subjectName] ?? '';
            const fieldError = errors[subjectName] || '';
            const isInputDisabled = isPublished || Boolean(saved) || isAbsent;

            return (
              <div key={subjectName}>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  {subjectName}{' '}
                  <span className="text-xs font-normal text-slate-500">
                    (Total: {totalMarks})
                  </span>
                </label>
                <div className="relative">
                  <input
                    type={saved && saved.isAbsent ? 'text' : 'number'}
                    step="any"
                    value={isAbsent && !saved ? 'Absent' : value}
                    disabled={isInputDisabled}
                    onChange={(e) => onMarksChange(studentId, subjectName, e.target.value)}
                    placeholder={`Total ${totalMarks}`}
                    aria-label={`${student.student_name} ${subjectName} marks`}
                    className={`w-full h-[44px] rounded-[10px] border bg-white px-3 pr-16 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-1 disabled:bg-slate-50 disabled:text-slate-500 ${
                      fieldError
                        ? 'border-red-500 focus:border-red-600 focus:ring-red-600'
                        : 'border-slate-200 focus:border-blue-700 focus:ring-blue-700'
                    }`}
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium text-slate-400 pointer-events-none">
                    / {totalMarks}
                  </span>
                </div>
                {fieldError ? (
                  <p className="text-xs text-red-600 mt-1">{fieldError}</p>
                ) : null}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
