import React, { useState } from 'react';
import { CalendarIcon, ClipboardListIcon, UsersIcon } from './Icons';
import { MESSAGES } from '../constants/messages';

function formatDate(dateValue) {
  if (!dateValue) return '-';
  const d = new Date(dateValue);
  if (Number.isNaN(d.getTime())) return '-';
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function normalizeLinkHref(link) {
  const trimmed = String(link || '').trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

export default function HomeworkSubmissionCard({
  submission,
  onCheckSubmission,
  onAttemptEdit,
  checkingId = '',
}) {
  const [isCheckOpen, setIsCheckOpen] = useState(false);
  const [remark, setRemark] = useState(submission?.remark || '');
  const [marks, setMarks] = useState(
    submission?.marks !== null && submission?.marks !== undefined ? String(submission.marks) : ''
  );
  const [checkError, setCheckError] = useState('');

  if (!submission) return null;

  const isChecked = submission.status === 'Checked';
  const isChecking = checkingId === submission._id;
  const studentName =
    submission.studentName ||
    (submission.student && submission.student.student_name) ||
    'Student';
  const admissionNo = submission.student && submission.student.admission_no;

  async function handleSaveCheck(e) {
    e.preventDefault();
    setCheckError('');
    if (marks !== '' && (Number.isNaN(Number(marks)) || Number(marks) < 0)) {
      setCheckError(MESSAGES.MARKS_INVALID);
      return;
    }

    if (onCheckSubmission) {
      const ok = await onCheckSubmission(submission._id, {
        remark: remark.trim(),
        marks: marks === '' ? null : Number(marks),
      });
      if (ok) {
        setIsCheckOpen(false);
      }
    }
  }

  return (
    <article className="bg-white rounded-2xl border border-slate-200 shadow-sm hover:shadow-md hover:border-blue-200 transition-all duration-200 p-5">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <span className="inline-flex items-center gap-1.5 text-base font-bold text-slate-900">
              <UsersIcon className="w-[18px] h-[18px] text-slate-500" />
              {studentName}
            </span>
            {admissionNo ? (
              <span className="text-xs text-slate-500 font-medium">({admissionNo})</span>
            ) : null}

            <span
              className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${
                isChecked
                  ? 'bg-green-100 text-green-800'
                  : 'bg-amber-100 text-amber-800'
              }`}
            >
              {submission.status}
            </span>
          </div>

          <p className="text-sm text-slate-700 whitespace-pre-line">{submission.submitText}</p>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 mt-3 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1.5">
              <CalendarIcon className="w-3.5 h-3.5 text-slate-500" />
              Submit Date:{' '}
              <strong className="font-semibold text-slate-700">
                {formatDate(submission.submittedAt || submission.created_at)}
              </strong>
            </span>

            {submission.submitLink ? (
              <a
                href={normalizeLinkHref(submission.submitLink)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-blue-700 font-semibold hover:underline"
              >
                <ClipboardListIcon className="w-3.5 h-3.5" />
                View Link
              </a>
            ) : null}

            {submission.remark ? (
              <span>
                Remark:{' '}
                <strong className="font-semibold text-slate-900">{submission.remark}</strong>
              </span>
            ) : null}

            {submission.marks !== null && submission.marks !== undefined ? (
              <span>
                Marks:{' '}
                <strong className="font-semibold text-green-700">{submission.marks}</strong>
              </span>
            ) : null}
          </div>
        </div>

        <div className="flex sm:flex-col items-center sm:items-end gap-2 shrink-0 pt-2 sm:pt-0">
          {!isChecked ? (
            <button
              type="button"
              disabled={isChecking}
              onClick={() => {
                setCheckError('');
                setIsCheckOpen((prev) => !prev);
              }}
              className="h-[44px] px-4 rounded-[10px] bg-green-600 hover:bg-green-700 text-white text-sm font-semibold cursor-pointer transition-colors disabled:opacity-50 w-full sm:w-auto"
            >
              {isCheckOpen ? 'Close' : 'Check'}
            </button>
          ) : null}

          <button
            type="button"
            onClick={() => onAttemptEdit && onAttemptEdit(submission)}
            className="h-[44px] px-4 rounded-[10px] border border-slate-200 bg-white text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer transition-colors w-full sm:w-auto"
          >
            Edit
          </button>
        </div>
      </div>

      {isCheckOpen && !isChecked ? (
        <form
          onSubmit={handleSaveCheck}
          className="mt-4 pt-4 border-t border-slate-200 grid grid-cols-1 md:grid-cols-3 gap-4 items-end"
        >
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Remark (Optional)
            </label>
            <input
              type="text"
              value={remark}
              onChange={(e) => setRemark(e.target.value)}
              placeholder="e.g. Good work"
              className="w-full h-[44px] px-3.5 rounded-[10px] border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-700 focus:ring-1 focus:ring-blue-700"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Marks (Optional)
            </label>
            <input
              type="number"
              min="0"
              step="0.5"
              value={marks}
              onChange={(e) => setMarks(e.target.value)}
              placeholder="e.g. 9"
              className="w-full h-[44px] px-3.5 rounded-[10px] border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-700 focus:ring-1 focus:ring-blue-700"
            />
          </div>

          <div className="flex items-center gap-2">
            <button
              type="submit"
              disabled={isChecking}
              className="h-[44px] px-5 rounded-[10px] bg-green-600 hover:bg-green-700 text-white text-sm font-semibold cursor-pointer transition-colors disabled:opacity-50"
            >
              {isChecking ? 'Saving...' : 'Save Check'}
            </button>
            <button
              type="button"
              onClick={() => setIsCheckOpen(false)}
              className="h-[44px] px-4 rounded-[10px] border border-slate-200 bg-white text-slate-700 text-sm font-semibold hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
          </div>

          {checkError ? (
            <p className="md:col-span-3 text-xs text-red-600">{checkError}</p>
          ) : null}
        </form>
      ) : null}
    </article>
  );
}
