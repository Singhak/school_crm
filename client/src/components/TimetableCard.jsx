import React from 'react';
import { CalendarIcon, ClockIcon, UsersIcon } from './Icons';
import { MESSAGES } from '../constants/messages';

export default function TimetableCard({ assign, onDelete, deleting = false }) {
  const teacherName = assign.teacherName || 'Teacher';
  const timeRange =
    assign.startTime && assign.endTime
      ? `${assign.startTime} - ${assign.endTime}`
      : assign.startTime || assign.endTime || MESSAGES.NOT_SET;

  return (
    <article
      className="bg-white rounded-2xl border border-slate-200 shadow-sm hover:shadow-md hover:border-blue-200 transition-all duration-200 p-5 flex flex-col justify-between gap-4"
      data-testid="timetable-card"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <div className="w-10 h-10 rounded-full bg-blue-50 text-blue-700 flex items-center justify-center shrink-0 font-bold text-sm">
            P{assign.period}
          </div>
          <div className="min-w-0">
            <h3 className="text-base font-bold text-slate-900 truncate">{assign.subject}</h3>
            <p className="text-sm text-slate-500 mt-0.5 truncate">{assign.className}</p>
          </div>
        </div>

        <span className="inline-block px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap bg-amber-100 text-amber-800">
          {assign.day}
        </span>
      </div>

      <div className="space-y-2 text-sm text-slate-600">
        <div className="flex items-center gap-2">
          <UsersIcon className="w-4 h-4 text-slate-400 shrink-0" />
          <span className="font-medium text-slate-700 truncate">{teacherName}</span>
        </div>
        <div className="flex items-center gap-2">
          <ClockIcon className="w-4 h-4 text-slate-400 shrink-0" />
          <span>{timeRange}</span>
        </div>
        <div className="flex items-center gap-2">
          <CalendarIcon className="w-4 h-4 text-slate-400 shrink-0" />
          <span>Period {assign.period}</span>
        </div>
      </div>

      {onDelete ? (
        <button
          type="button"
          onClick={() => onDelete(assign)}
          disabled={deleting}
          className="w-full h-[44px] rounded-[10px] border border-red-200 bg-white hover:bg-red-50 text-sm font-semibold text-red-600 cursor-pointer disabled:opacity-50 transition-colors"
        >
          {deleting ? MESSAGES.TEACHER_ASSIGN_DELETING : MESSAGES.TEACHER_ASSIGN_DELETE}
        </button>
      ) : null}
    </article>
  );
}
