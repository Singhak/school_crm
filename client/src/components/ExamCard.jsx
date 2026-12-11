import React from 'react';
import { CalendarIcon, ClipboardListIcon } from './Icons';
import { MESSAGES } from '../constants/messages';

function formatDate(dateStr) {
  if (!dateStr) return MESSAGES.EXAM_DATE_NOT_SET;
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return MESSAGES.EXAM_DATE_NOT_SET;
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export default function ExamCard({ exam, onEdit }) {
  const isPublished = exam.status === 'Published';
  const statusBadgeClass = isPublished
    ? 'bg-green-100 text-green-800'
    : 'bg-amber-100 text-amber-800';

  const subjects = Array.isArray(exam.subjects) ? exam.subjects : [];
  const totalMarksSum = subjects.reduce((sum, s) => sum + (Number(s.totalMarks) || 0), 0);

  return (
    <article
      className="bg-white rounded-2xl border border-slate-200 shadow-sm hover:shadow-md hover:border-blue-200 transition-all duration-200 p-5 flex flex-col justify-between gap-4"
      data-testid="exam-card"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-full bg-blue-50 text-blue-700 flex items-center justify-center shrink-0">
            <ClipboardListIcon className="w-[18px] h-[18px]" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900">{exam.name}</h3>
            <p className="text-sm text-slate-500 mt-0.5">
              {exam.className} • {exam.academicYear}
            </p>
            <p className="text-xs text-slate-500 mt-1 inline-flex items-center gap-1.5">
              <CalendarIcon className="w-3.5 h-3.5 text-slate-400" />
              <span>{formatDate(exam.examDate)}</span>
            </p>
          </div>
        </div>

        <span
          className={`inline-block px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap ${statusBadgeClass}`}
        >
          {exam.status || 'Draft'}
        </span>
      </div>

      <div className="space-y-1.5 text-sm text-slate-700 border-t border-slate-100 pt-3">
        {subjects.map((item, idx) => (
          <div key={`${item.subject}-${idx}`} className="flex items-center justify-between gap-2">
            <span className="text-slate-700">{item.subject}</span>
            <span className="font-medium text-slate-900">{item.totalMarks} Marks</span>
          </div>
        ))}
      </div>

      <div className="flex items-center justify-between gap-3 border-t border-slate-200 pt-3">
        <div>
          <span className="text-xs text-slate-500 block">
            {subjects.length} {subjects.length === 1 ? 'Subject' : 'Subjects'}
          </span>
          <span className="text-base font-bold text-slate-900">Total: {totalMarksSum} Marks</span>
        </div>

        {onEdit ? (
          <button
            type="button"
            className="h-[44px] px-4 rounded-[10px] bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 text-sm font-semibold cursor-pointer transition-colors"
            onClick={() => onEdit(exam)}
          >
            Edit
          </button>
        ) : null}
      </div>
    </article>
  );
}
