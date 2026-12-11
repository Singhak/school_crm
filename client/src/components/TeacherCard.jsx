import React from 'react';
import { UsersIcon } from './Icons';
import { MESSAGES } from '../constants/messages';

export default function TeacherCard({ teacher, onSelect, viewMode = 'grid' }) {
  const statusValue = String(teacher.status || 'Active');
  const isActive = statusValue.toLowerCase() === 'active';
  const statusBadgeClass = isActive
    ? 'bg-green-100 text-green-800'
    : 'bg-red-100 text-red-800';
  const subjects = Array.isArray(teacher.subjects) ? teacher.subjects : [];

  if (viewMode === 'list') {
    return (
      <article
        className="bg-white rounded-2xl border border-slate-200 shadow-sm hover:shadow-md hover:border-blue-200 transition-all duration-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        data-testid="teacher-card"
      >
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <div className="w-10 h-10 rounded-full bg-blue-50 text-blue-700 flex items-center justify-center shrink-0">
            <UsersIcon className="w-5 h-5" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm font-bold text-slate-900 truncate">{teacher.name}</h3>
              <span
                className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-semibold whitespace-nowrap ${statusBadgeClass}`}
              >
                {isActive ? 'Active' : 'Inactive'}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-0.5 text-xs text-slate-500 mt-0.5">
              <span>{teacher.mobile}</span>
              <span>
                <strong className="font-medium text-slate-700">Qual:</strong>{' '}
                {teacher.qualification || '-'}
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 sm:max-w-xs">
          {subjects.length > 0 ? (
            subjects.map((subj) => (
              <span
                key={subj}
                className="inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-800"
              >
                {subj}
              </span>
            ))
          ) : (
            <span className="text-xs text-slate-400">{MESSAGES.TEACHER_NO_SUBJECT}</span>
          )}
        </div>

        <button
          type="button"
          onClick={() => onSelect && onSelect(teacher)}
          className="h-9 px-4 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 hover:border-blue-300 text-xs font-semibold text-blue-700 cursor-pointer transition-colors shrink-0 w-full sm:w-auto"
        >
          View Profile
        </button>
      </article>
    );
  }

  return (
    <article
      className="bg-white rounded-2xl border border-slate-200 shadow-sm hover:shadow-md hover:border-blue-200 transition-all duration-200 p-5 flex flex-col justify-between gap-4"
      data-testid="teacher-card"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <div className="w-10 h-10 rounded-full bg-blue-50 text-blue-700 flex items-center justify-center shrink-0">
            <UsersIcon className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h3 className="text-base font-bold text-slate-900 truncate">{teacher.name}</h3>
            <p className="text-sm text-slate-500 mt-0.5">{teacher.mobile}</p>
          </div>
        </div>

        <span
          className={`inline-block px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap ${statusBadgeClass}`}
        >
          {isActive ? 'Active' : 'Inactive'}
        </span>
      </div>

      <div className="space-y-2 text-sm text-slate-500">
        <div>
          <span className="font-medium text-slate-700">Qualification:</span>{' '}
          {teacher.qualification || '-'}
        </div>

        <div className="flex flex-wrap gap-1.5">
          {subjects.length > 0 ? (
            subjects.map((subj) => (
              <span
                key={subj}
                className="inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-800"
              >
                {subj}
              </span>
            ))
          ) : (
            <span className="text-xs text-slate-400">{MESSAGES.TEACHER_NO_SUBJECT}</span>
          )}
        </div>
      </div>

      <button
        type="button"
        onClick={() => onSelect && onSelect(teacher)}
        className="w-full h-[44px] rounded-[10px] border border-slate-200 bg-white hover:bg-slate-50 hover:border-blue-300 text-sm font-semibold text-blue-700 cursor-pointer transition-colors"
      >
        View Profile
      </button>
    </article>
  );
}
