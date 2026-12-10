import React from 'react';

function formatDate(value) {
  if (!value) return 'Not set';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Not set';
  return date.toISOString().slice(0, 10);
}

export default function AdmissionCard({ student }) {
  const statusKey = String(student.status || 'active').toLowerCase();
  const statusBadgeClass =
    statusKey === 'active' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800';

  return (
    <article
      className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 flex flex-col justify-between gap-3"
      data-testid="admission-card"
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
            className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize whitespace-nowrap ${statusBadgeClass}`}
          >
            {statusKey}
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
        {student.dob ? (
          <p>
            <span className="font-medium text-slate-700">DOB:</span> {formatDate(student.dob)}
          </p>
        ) : null}
        {student.blood_group || student.category ? (
          <p>
            {student.category ? (
              <>
                <span className="font-medium text-slate-700">Category:</span> {student.category}
              </>
            ) : null}
            {student.category && student.blood_group ? ' | ' : ''}
            {student.blood_group ? (
              <>
                <span className="font-medium text-slate-700">Blood Group:</span>{' '}
                {student.blood_group}
              </>
            ) : null}
          </p>
        ) : null}
      </div>
    </article>
  );
}
