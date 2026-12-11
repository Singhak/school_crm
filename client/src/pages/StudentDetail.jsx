import React, { useCallback, useEffect, useState } from 'react';
import { MESSAGES } from '../constants/messages';
import { getAdmissionSlip, getStudentById } from '../services/studentService';

function formatDate(value) {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '-';
  return date.toISOString().slice(0, 10);
}

export default function StudentDetail({ studentId, onBack, onEdit }) {
  const [student, setStudent] = useState(null);
  const [admission, setAdmission] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [slip, setSlip] = useState(null);
  const [slipLoading, setSlipLoading] = useState(false);
  const [slipError, setSlipError] = useState('');

  const loadDetail = useCallback(async () => {
    if (!studentId) return;
    setLoading(true);
    setError('');
    try {
      const res = await getStudentById(studentId);
      const data = res && res.data ? res.data : {};
      setStudent(data.student || null);
      setAdmission(data.admission || null);
    } catch (err) {
      setError(err.message || 'Student detail lane me error aaya');
      setStudent(null);
      setAdmission(null);
    } finally {
      setLoading(false);
    }
  }, [studentId]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  async function handleOpenSlip() {
    const admissionId =
      (admission && (admission._id || admission.id)) ||
      (student && student.admissionId);

    if (!admissionId) {
      setSlipError('Admission record not found.');
      return;
    }

    setSlipLoading(true);
    setSlipError('');
    try {
      const res = await getAdmissionSlip(admissionId);
      setSlip(res && res.data ? res.data : null);
    } catch (err) {
      setSlipError(err.message || MESSAGES.LOAD_FAILED);
    } finally {
      setSlipLoading(false);
    }
  }

  if (loading) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-8 text-center">
        <p className="text-slate-500 text-sm">Loading student detail...</p>
      </div>
    );
  }

  if (error || !student) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
        <div className="bg-red-100 text-red-600 px-4 py-3 rounded-lg mb-4 text-sm" role="alert">
          {error || 'Student not found.'}
        </div>
        <button
          type="button"
          className="w-full md:w-auto h-[44px] px-5 rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 text-sm font-semibold cursor-pointer transition-colors"
          onClick={onBack}
        >
          Back to List
        </button>
      </div>
    );
  }

  const statusKey = String(student.status || 'active').toLowerCase();
  const isActive = statusKey === 'active';
  const statusLabel = isActive ? 'Active' : 'Left';
  const statusBadgeClass = isActive
    ? 'bg-green-100 text-green-800'
    : 'bg-red-100 text-red-800';

  const admissionDate = admission ? admission.admission_date : student.created_at;

  return (
    <div className="space-y-5">
      <div className="print:hidden bg-white rounded-xl border border-slate-200 shadow-sm p-4 md:p-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-slate-200 pb-4 mb-5">
          <div>
            <div className="flex items-center gap-3 flex-wrap">
              <h2 className="text-lg font-semibold text-slate-900">{student.student_name}</h2>
              <span
                className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold ${statusBadgeClass}`}
              >
                {statusLabel}
              </span>
            </div>
            <p className="text-sm text-slate-500 mt-1">
              Admission No: <span className="font-semibold text-slate-700">{student.admission_no}</span>
            </p>
          </div>

          <div className="flex flex-col md:flex-row gap-2">
            <button
              type="button"
              className="w-full md:w-auto h-[44px] px-4 rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 text-sm font-semibold cursor-pointer transition-colors"
              onClick={onBack}
            >
              Back
            </button>
            <button
              type="button"
              disabled={slipLoading}
              className="w-full md:w-auto h-[44px] px-4 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-sm font-semibold cursor-pointer transition-colors disabled:opacity-50"
              onClick={handleOpenSlip}
            >
              {slipLoading ? 'Loading Slip...' : 'Admission Slip'}
            </button>
            <button
              type="button"
              className="w-full md:w-auto h-[44px] px-5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold cursor-pointer transition-colors"
              onClick={() => onEdit && onEdit(student)}
            >
              Edit
            </button>
          </div>
        </div>

        {slipError ? (
          <div className="bg-red-100 text-red-600 px-4 py-3 rounded-lg mb-4 text-sm" role="alert">
            {slipError}
          </div>
        ) : null}

        <dl className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
          <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
            <dt className="text-slate-500 font-medium">Student Name</dt>
            <dd className="text-slate-900 font-semibold mt-1">{student.student_name}</dd>
          </div>

          <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
            <dt className="text-slate-500 font-medium">Admission No</dt>
            <dd className="text-slate-900 font-semibold mt-1">{student.admission_no}</dd>
          </div>

          <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
            <dt className="text-slate-500 font-medium">Class</dt>
            <dd className="text-slate-900 font-semibold mt-1">{student.class_name}</dd>
          </div>

          <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
            <dt className="text-slate-500 font-medium">Section</dt>
            <dd className="text-slate-900 font-semibold mt-1">{student.section}</dd>
          </div>

          <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
            <dt className="text-slate-500 font-medium">Roll No</dt>
            <dd className="text-slate-900 font-semibold mt-1">{student.roll_no || '-'}</dd>
          </div>

          <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
            <dt className="text-slate-500 font-medium">Mobile</dt>
            <dd className="text-slate-900 font-semibold mt-1">{student.mobile}</dd>
          </div>

          <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
            <dt className="text-slate-500 font-medium">Parent Name</dt>
            <dd className="text-slate-900 font-semibold mt-1">{student.parent_name}</dd>
          </div>

          <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
            <dt className="text-slate-500 font-medium">Admission Date</dt>
            <dd className="text-slate-900 font-semibold mt-1">{formatDate(admissionDate)}</dd>
          </div>

          <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
            <dt className="text-slate-500 font-medium">Status</dt>
            <dd className="text-slate-900 font-semibold mt-1">{statusLabel}</dd>
          </div>

          <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
            <dt className="text-slate-500 font-medium">Address</dt>
            <dd className="text-slate-900 font-semibold mt-1">{student.address || '-'}</dd>
          </div>
        </dl>
      </div>

      {slip ? (
        <section
          className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 md:p-8 print:shadow-none print:border-slate-300"
          aria-label="Admission Slip"
          data-testid="admission-slip"
        >
          <div className="flex items-start justify-between border-b-2 border-slate-900 pb-4 mb-6">
            <div>
              <h3 className="text-2xl font-bold text-slate-900">{slip.school_name}</h3>
              <p className="text-sm font-medium text-slate-500 mt-1">Admission Confirmation Slip</p>
            </div>
            <div className="text-right text-sm">
              <p className="text-slate-500">Admission No</p>
              <p className="font-bold text-slate-900">{slip.admission_no}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm mb-8">
            <div>
              <span className="text-slate-500 block">Student Name</span>
              <span className="font-semibold text-slate-900">{slip.student_name}</span>
            </div>
            <div>
              <span className="text-slate-500 block">Admission Date</span>
              <span className="font-semibold text-slate-900">{formatDate(slip.admission_date)}</span>
            </div>
            <div>
              <span className="text-slate-500 block">Class &amp; Section</span>
              <span className="font-semibold text-slate-900">
                {slip.class_name} - {slip.section}
              </span>
            </div>
            <div>
              <span className="text-slate-500 block">Parent Name</span>
              <span className="font-semibold text-slate-900">{slip.parent_name || '-'}</span>
            </div>
            <div>
              <span className="text-slate-500 block">Mobile</span>
              <span className="font-semibold text-slate-900">{slip.mobile || '-'}</span>
            </div>
            <div>
              <span className="text-slate-500 block">Roll No</span>
              <span className="font-semibold text-slate-900">{slip.roll_no || '-'}</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-8 pt-10 mt-6 border-t border-slate-200 text-sm">
            <div>
              <div className="border-b border-slate-400 h-10 mb-2" />
              <p className="text-slate-700 font-medium">Parent / Guardian Signature</p>
            </div>
            <div className="text-right">
              <div className="border-b border-slate-400 h-10 mb-2" />
              <p className="text-slate-700 font-medium">Principal / Authorized Signature</p>
            </div>
          </div>

          <div className="print:hidden flex flex-col md:flex-row justify-end gap-2 mt-6 pt-4 border-t border-slate-200">
            <button
              type="button"
              className="w-full md:w-auto h-[44px] px-4 rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 text-sm font-semibold cursor-pointer transition-colors"
              onClick={() => setSlip(null)}
            >
              Close Slip
            </button>
            <button
              type="button"
              className="w-full md:w-auto h-[44px] px-5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold cursor-pointer transition-colors"
              onClick={() => window.print()}
            >
              Print Slip
            </button>
          </div>
        </section>
      ) : null}
    </div>
  );
}
