import React from 'react';

function formatDate(dateValue) {
  if (!dateValue) return '—';
  const parsed = new Date(dateValue);
  if (Number.isNaN(parsed.getTime())) return '—';
  return parsed.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export default function ReportCardView({ reportCard, onBack, onPrint }) {
  if (!reportCard) return null;

  const { exam = {}, student = {}, subjects = [], summary = {} } = reportCard;
  const isPass = summary.result === 'Pass';

  function handlePrint() {
    if (typeof onPrint === 'function') {
      onPrint();
    } else if (typeof window !== 'undefined') {
      window.print();
    }
  }

  return (
    <div className="space-y-5">
      {/* Action Bar - Hidden on Print */}
      <div className="print:hidden flex flex-wrap items-center justify-between gap-3">
        {typeof onBack === 'function' ? (
          <button
            type="button"
            onClick={onBack}
            className="h-[44px] px-4 rounded-[10px] border border-slate-200 bg-white text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            ← Back to Result List
          </button>
        ) : (
          <div />
        )}

        <button
          type="button"
          onClick={handlePrint}
          className="h-[44px] px-5 rounded-[10px] bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold cursor-pointer transition-colors"
        >
          Print Report Card
        </button>
      </div>

      {/* Printable Report Card */}
      <article className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 md:p-8 print:shadow-none print:border-slate-300 print:p-6">
        {/* School & Exam Header */}
        <header className="border-b border-slate-200 pb-5 mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-blue-700 text-white flex items-center justify-center font-bold text-lg print:border print:border-blue-700">
              SC
            </div>
            <div>
              <h2 className="text-xl md:text-2xl font-bold text-slate-900">
                School CRM - Progress Report Card
              </h2>
              <p className="text-sm text-slate-500">
                {exam.name || 'Exam'} • Academic Year {exam.academicYear || '2026-27'}
              </p>
            </div>
          </div>

          <div className="text-left sm:text-right">
            <span
              className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold ${
                isPass ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
              }`}
            >
              Result: {summary.result || '—'}
            </span>
            <p className="text-xs text-slate-500 mt-1.5">
              Exam Date: {formatDate(exam.examDate)}
            </p>
          </div>
        </header>

        {/* Student Info Grid */}
        <section className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 bg-slate-50 rounded-xl border border-slate-200 p-4 mb-6">
          <div>
            <p className="text-xs font-medium text-slate-500">Student Naam</p>
            <p className="text-sm font-bold text-slate-900 mt-0.5">
              {student.student_name || 'Student'}
            </p>
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Class / Section</p>
            <p className="text-sm font-semibold text-slate-900 mt-0.5">
              {student.class_name || exam.className || '—'}
              {student.section ? ` (${student.section})` : ''}
            </p>
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Admission / Roll No</p>
            <p className="text-sm font-semibold text-slate-900 mt-0.5">
              {student.admission_no || '—'}
              {student.roll_no ? ` / Roll #${student.roll_no}` : ''}
            </p>
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Parent Naam</p>
            <p className="text-sm font-semibold text-slate-900 mt-0.5">
              {student.parent_name || '—'}
            </p>
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Exam</p>
            <p className="text-sm font-semibold text-slate-900 mt-0.5">{exam.name || '—'}</p>
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Class Rank</p>
            <p className="text-sm font-bold text-blue-700 mt-0.5">
              {summary.rank ? `Rank #${summary.rank}` : '—'}
              {summary.totalStudents ? ` (of ${summary.totalStudents})` : ''}
            </p>
          </div>
        </section>

        {/* Subject-wise Marks Table */}
        <section className="overflow-x-auto mb-6">
          <table className="w-full text-left border-collapse border border-slate-200 rounded-xl overflow-hidden">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200">
                <th className="py-3 px-4 text-xs font-semibold text-slate-700 uppercase">
                  Subject
                </th>
                <th className="py-3 px-4 text-xs font-semibold text-slate-700 uppercase text-right">
                  Total Marks
                </th>
                <th className="py-3 px-4 text-xs font-semibold text-slate-700 uppercase text-right">
                  Obtained
                </th>
                <th className="py-3 px-4 text-xs font-semibold text-slate-700 uppercase text-right">
                  %
                </th>
                <th className="py-3 px-4 text-xs font-semibold text-slate-700 uppercase text-center">
                  Grade
                </th>
                <th className="py-3 px-4 text-xs font-semibold text-slate-700 uppercase text-center">
                  Status
                </th>
              </tr>
            </thead>
            <tbody>
              {subjects.map((sub) => {
                const subFail = sub.result === 'Fail';
                return (
                  <tr
                    key={sub.subject}
                    className={`border-b border-slate-100 ${
                      subFail ? 'bg-red-50/70' : 'bg-white'
                    }`}
                  >
                    <td className="py-3 px-4 text-sm font-semibold text-slate-900">
                      {sub.subject}
                    </td>
                    <td className="py-3 px-4 text-sm text-slate-700 text-right">
                      {sub.totalMarks}
                    </td>
                    <td
                      className={`py-3 px-4 text-sm font-semibold text-right ${
                        subFail ? 'text-red-600' : 'text-slate-900'
                      }`}
                    >
                      {sub.isAbsent ? 'AB (Absent)' : sub.marksObtained}
                    </td>
                    <td className="py-3 px-4 text-sm text-slate-700 text-right">
                      {sub.percentage}%
                    </td>
                    <td className="py-3 px-4 text-sm font-semibold text-center text-slate-900">
                      {sub.grade}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                          subFail
                            ? 'bg-red-100 text-red-800'
                            : 'bg-green-100 text-green-800'
                        }`}
                      >
                        {sub.result}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr className="bg-slate-50 border-t-2 border-slate-200 font-bold">
                <td className="py-3.5 px-4 text-sm text-slate-900">Grand Total</td>
                <td className="py-3.5 px-4 text-sm text-slate-900 text-right">
                  {summary.totalMarks ?? 0}
                </td>
                <td className="py-3.5 px-4 text-sm text-slate-900 text-right">
                  {summary.totalObtained ?? 0}
                </td>
                <td className="py-3.5 px-4 text-sm text-blue-700 text-right">
                  {summary.percentage ?? 0}%
                </td>
                <td className="py-3.5 px-4 text-sm text-slate-900 text-center">
                  {summary.grade || '—'}
                </td>
                <td className="py-3.5 px-4 text-center">
                  <span
                    className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold ${
                      isPass ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                    }`}
                  >
                    {summary.result || '—'}
                  </span>
                </td>
              </tr>
            </tfoot>
          </table>
        </section>

        {/* Overall Summary Cards */}
        <section className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-10">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
            <p className="text-xs text-slate-500">Total Marks</p>
            <p className="text-lg font-bold text-slate-900 mt-0.5">
              {summary.totalObtained ?? 0} / {summary.totalMarks ?? 0}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
            <p className="text-xs text-slate-500">Percentage</p>
            <p className="text-lg font-bold text-blue-700 mt-0.5">
              {summary.percentage ?? 0}%
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
            <p className="text-xs text-slate-500">Overall Grade</p>
            <p className="text-lg font-bold text-slate-900 mt-0.5">{summary.grade || '—'}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
            <p className="text-xs text-slate-500">Rank</p>
            <p className="text-lg font-bold text-slate-900 mt-0.5">
              {summary.rank ? `#${summary.rank}` : '—'}
            </p>
          </div>
        </section>

        {/* Signature Area */}
        <footer className="pt-8 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-3 gap-8 text-center">
          <div>
            <div className="h-10 border-b border-slate-300 mx-4" />
            <p className="text-xs font-semibold text-slate-600 mt-2">Class Teacher Signature</p>
          </div>
          <div>
            <div className="h-10 border-b border-slate-300 mx-4" />
            <p className="text-xs font-semibold text-slate-600 mt-2">Parent Signature</p>
          </div>
          <div>
            <div className="h-10 border-b border-slate-300 mx-4" />
            <p className="text-xs font-semibold text-slate-600 mt-2">Principal Signature</p>
          </div>
        </footer>
      </article>
    </div>
  );
}
