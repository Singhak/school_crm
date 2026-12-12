import React, { useEffect, useMemo, useState } from 'react';
import { AlertCircleIcon, CheckCircleIcon, XCircleIcon } from './Icons';

export default function StudentMarksModal({
  isOpen,
  student,
  exam,
  subjects = [],
  savedMarks = {},
  draftMarks = {},
  initialAbsent = false,
  isPublished = false,
  hasNextStudent = false,
  onClose,
  onSaveStudent,
}) {
  const [localMarks, setLocalMarks] = useState({});
  const [localAbsent, setLocalAbsent] = useState(false);
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const studentId = student ? String(student._id || student.id) : '';
  const isSavedAbsent = Object.values(savedMarks).some((m) => m.isAbsent);

  useEffect(() => {
    if (!isOpen || !student) return;
    const init = {};
    subjects.forEach((sub) => {
      const saved = savedMarks[sub.subject];
      if (saved) {
        init[sub.subject] = saved.isAbsent ? '' : String(saved.marksObtained);
      } else if (draftMarks[sub.subject] !== undefined) {
        init[sub.subject] = String(draftMarks[sub.subject]);
      } else {
        init[sub.subject] = '';
      }
    });
    setLocalMarks(init);
    setLocalAbsent(isSavedAbsent || Boolean(initialAbsent));
    setErrors({});
    setSubmitError('');
  }, [isOpen, studentId, subjects, savedMarks, draftMarks, initialAbsent, isSavedAbsent]);

  const summary = useMemo(() => {
    let obtained = 0;
    let maxTotal = 0;
    let enteredSubjects = 0;

    subjects.forEach((sub) => {
      const total = Number(sub.totalMarks) || 0;
      maxTotal += total;
      if (!localAbsent) {
        const raw = localMarks[sub.subject];
        if (raw !== undefined && String(raw).trim() !== '') {
          const num = Number(raw);
          if (Number.isFinite(num) && num >= 0 && num <= total) {
            obtained += num;
            enteredSubjects += 1;
          }
        }
      }
    });

    const percentage = maxTotal > 0 ? Math.round((obtained / maxTotal) * 1000) / 10 : 0;
    return { obtained, maxTotal, percentage, enteredSubjects };
  }, [subjects, localMarks, localAbsent]);

  if (!isOpen || !student || !exam) return null;

  function handleChange(subject, val, totalMarks) {
    setSubmitError('');
    setLocalMarks((prev) => ({ ...prev, [subject]: val }));
    let errMsg = '';
    if (String(val).trim() !== '') {
      const num = Number(val);
      if (!Number.isFinite(num) || num < 0 || num > Number(totalMarks)) {
        errMsg = `Must be between 0 and ${totalMarks}`;
      }
    }
    setErrors((prev) => ({ ...prev, [subject]: errMsg }));
  }

  async function handleSave(advanceNext) {
    if (isPublished) return;
    setSubmitError('');

    const entries = [];
    const nextErrors = {};
    let hasError = false;

    subjects.forEach((sub) => {
      if (localAbsent) {
        entries.push({
          studentId,
          subject: sub.subject,
          marksObtained: -1,
          isAbsent: true,
        });
        return;
      }

      const raw = localMarks[sub.subject];
      if (raw === undefined || raw === null || String(raw).trim() === '') {
        return;
      }

      const num = Number(raw);
      if (!Number.isFinite(num) || num < 0 || num > Number(sub.totalMarks)) {
        hasError = true;
        nextErrors[sub.subject] = `Must be between 0 and ${sub.totalMarks}`;
        return;
      }

      entries.push({
        studentId,
        subject: sub.subject,
        marksObtained: Math.round(num * 100) / 100,
        isAbsent: false,
      });
    });

    if (hasError) {
      setErrors(nextErrors);
      setSubmitError('Please fix the highlighted marks before saving.');
      return;
    }

    if (entries.length === 0) {
      setSubmitError('Enter marks for at least one subject or mark Absent.');
      return;
    }

    setIsSaving(true);
    try {
      await onSaveStudent({ studentId, entries, advanceNext });
    } catch (err) {
      setSubmitError(err.message || 'Unable to save marks.');
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="student-marks-modal-title"
    >
      <div className="bg-white rounded-[16px] border border-slate-200 shadow-xl w-full max-w-xl max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-start justify-between gap-4">
          <div>
            <h2 id="student-marks-modal-title" className="text-lg font-bold text-slate-900">
              {student.student_name}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Adm: {student.admission_no || '—'}
              {student.roll_no ? ` • Roll: ${student.roll_no}` : ''}
              {student.section ? ` • Sec: ${student.section}` : ''}
              {' • '}
              {exam.name} ({exam.className})
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
          >
            <XCircleIcon className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-4">
          {/* Absent Toggle */}
          <div className="flex items-center justify-between gap-3 p-3.5 rounded-[12px] bg-slate-50 border border-slate-200">
            <div>
              <p className="text-sm font-semibold text-slate-800">Mark Student Absent</p>
              <p className="text-xs text-slate-500">
                Marks all subjects as Absent for this student
              </p>
            </div>
            <label className="inline-flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={localAbsent}
                disabled={isPublished}
                onChange={(e) => {
                  setLocalAbsent(e.target.checked);
                  if (e.target.checked) setErrors({});
                }}
                className="w-4 h-4 rounded border-slate-300 text-blue-700 focus:ring-blue-700"
              />
              <span className="text-sm font-medium text-slate-700">Absent</span>
            </label>
          </div>

          {submitError ? (
            <div className="bg-red-50 border border-red-200 rounded-[12px] p-3 text-xs sm:text-sm font-medium text-red-700 flex items-center gap-2">
              <AlertCircleIcon className="w-4 h-4 shrink-0" />
              <span>{submitError}</span>
            </div>
          ) : null}

          {/* Subjects List */}
          <div className="space-y-3">
            {subjects.map((sub) => {
              const saved = savedMarks[sub.subject];
              const fieldError = errors[sub.subject] || '';

              return (
                <div
                  key={sub.subject}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-[12px] border border-slate-200 bg-white"
                >
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-slate-900">{sub.subject}</span>
                    <span className="text-xs text-slate-500">(Max: {sub.totalMarks})</span>
                    {saved ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-green-100 text-green-800">
                        <CheckCircleIcon className="w-3 h-3" />
                        Saved
                      </span>
                    ) : null}
                  </div>

                  <div className="w-full sm:w-44">
                    <div className="relative">
                      <input
                        type={localAbsent ? 'text' : 'number'}
                        step="any"
                        value={localAbsent ? 'Absent' : localMarks[sub.subject] ?? ''}
                        disabled={isPublished || localAbsent}
                        onChange={(e) => handleChange(sub.subject, e.target.value, sub.totalMarks)}
                        placeholder={`0 - ${sub.totalMarks}`}
                        className={`w-full h-[40px] rounded-[10px] border bg-white px-3 pr-14 text-sm text-slate-900 focus:outline-none focus:ring-1 disabled:bg-slate-50 disabled:text-slate-500 ${
                          fieldError
                            ? 'border-red-500 focus:border-red-600 focus:ring-red-600'
                            : 'border-slate-200 focus:border-blue-700 focus:ring-blue-700'
                        }`}
                      />
                      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium text-slate-400 pointer-events-none">
                        / {sub.totalMarks}
                      </span>
                    </div>
                    {fieldError ? (
                      <p className="text-[11px] text-red-600 mt-1">{fieldError}</p>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Live Summary */}
          <div className="rounded-[12px] bg-blue-50 border border-blue-200 p-3.5 flex items-center justify-between text-sm">
            <span className="font-medium text-blue-800">
              {localAbsent
                ? 'Student Marked Absent'
                : `Entered: ${summary.enteredSubjects}/${subjects.length} subjects`}
            </span>
            {!localAbsent ? (
              <span className="font-bold text-blue-800">
                Total: {summary.obtained} / {summary.maxTotal} ({summary.percentage}%)
              </span>
            ) : null}
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex flex-wrap items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="h-[40px] px-4 rounded-[10px] border border-slate-200 bg-white hover:bg-slate-100 text-sm font-semibold text-slate-700 cursor-pointer"
          >
            Cancel
          </button>
          {!isPublished ? (
            <>
              <button
                type="button"
                disabled={isSaving}
                onClick={() => handleSave(false)}
                className="h-[40px] px-4 rounded-[10px] bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold disabled:opacity-50 cursor-pointer"
              >
                {isSaving ? 'Saving...' : 'Save Marks'}
              </button>
              {hasNextStudent ? (
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() => handleSave(true)}
                  className="h-[40px] px-4 rounded-[10px] bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold disabled:opacity-50 cursor-pointer"
                >
                  {isSaving ? 'Saving...' : 'Save & Next Student →'}
                </button>
              ) : null}
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}
