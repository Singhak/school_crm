import React, { useState } from 'react';
import { updateStudent } from '../services/studentService';
import { MESSAGES } from '../constants/messages';

const INPUT_CLASS =
  'w-full h-[44px] rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-700 focus:ring-1 focus:ring-blue-700';

const LABEL_CLASS = 'block text-sm font-medium text-slate-700 mb-1';

export default function StudentEdit({ student, onSuccess, onCancel }) {
  const [studentName, setStudentName] = useState((student && student.student_name) || '');
  const [className, setClassName] = useState((student && student.class_name) || '');
  const [section, setSection] = useState((student && student.section) || '');
  const [mobile, setMobile] = useState((student && student.mobile) || '');
  const [address, setAddress] = useState((student && student.address) || '');
  const [rollNo, setRollNo] = useState((student && student.roll_no) || '');
  const [status, setStatus] = useState((student && student.status) || 'active');

  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    if (isSaving || !student) return;

    const nextErrors = {};
    if (!studentName.trim()) {
      nextErrors.studentName = MESSAGES.STUDENT_NAME_REQUIRED;
    }
    if (!className.trim()) {
      nextErrors.className = MESSAGES.CLASS_REQUIRED;
    }
    if (!section.trim()) {
      nextErrors.section = 'Section is required.';
    }
    if (!mobile.trim() || !/^\d{10}$/.test(mobile.trim())) {
      nextErrors.mobile = MESSAGES.MOBILE_INVALID;
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      return;
    }

    setFieldErrors({});
    setFormError('');
    setIsSaving(true);

    try {
      const res = await updateStudent(student._id || student.id, {
        student_name: studentName.trim(),
        class_name: className.trim(),
        section: section.trim(),
        mobile: mobile.trim(),
        address: address.trim(),
        roll_no: rollNo.trim(),
        status,
      });

      if (onSuccess) {
        onSuccess(res.data);
      }
    } catch (err) {
      setFormError(err.message || MESSAGES.UPDATE_FAILED);
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 md:p-6">
      <div className="flex items-center justify-between border-b border-slate-200 pb-4 mb-5">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">Edit Student</h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Admission No: {student && student.admission_no}
          </p>
        </div>
      </div>

      {formError ? (
        <div className="bg-red-100 text-red-600 px-4 py-3 rounded-lg mb-4 text-sm" role="alert">
          {formError}
        </div>
      ) : null}

      <form onSubmit={handleSubmit} noValidate>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label htmlFor="edit-student-name" className={LABEL_CLASS}>
              Student Name <span className="text-red-600">*</span>
            </label>
            <input
              id="edit-student-name"
              type="text"
              className={INPUT_CLASS}
              value={studentName}
              onChange={(e) => setStudentName(e.target.value)}
              placeholder="Enter student name"
            />
            {fieldErrors.studentName ? (
              <p className="text-xs text-red-600 mt-1">{fieldErrors.studentName}</p>
            ) : null}
          </div>

          <div>
            <label htmlFor="edit-mobile" className={LABEL_CLASS}>
              Mobile <span className="text-red-600">*</span>
            </label>
            <input
              id="edit-mobile"
              type="tel"
              maxLength={10}
              className={INPUT_CLASS}
              value={mobile}
              onChange={(e) => setMobile(e.target.value)}
              placeholder="10 digit mobile number"
            />
            {fieldErrors.mobile ? (
              <p className="text-xs text-red-600 mt-1">{fieldErrors.mobile}</p>
            ) : null}
          </div>

          <div>
            <label htmlFor="edit-class-name" className={LABEL_CLASS}>
              Class <span className="text-red-600">*</span>
            </label>
            <input
              id="edit-class-name"
              type="text"
              className={INPUT_CLASS}
              value={className}
              onChange={(e) => setClassName(e.target.value)}
              placeholder="Enter class"
            />
            {fieldErrors.className ? (
              <p className="text-xs text-red-600 mt-1">{fieldErrors.className}</p>
            ) : null}
          </div>

          <div>
            <label htmlFor="edit-section" className={LABEL_CLASS}>
              Section <span className="text-red-600">*</span>
            </label>
            <input
              id="edit-section"
              type="text"
              className={INPUT_CLASS}
              value={section}
              onChange={(e) => setSection(e.target.value)}
              placeholder="Enter section (e.g. A)"
            />
            {fieldErrors.section ? (
              <p className="text-xs text-red-600 mt-1">{fieldErrors.section}</p>
            ) : null}
          </div>

          <div>
            <label htmlFor="edit-roll-no" className={LABEL_CLASS}>
              Roll No
            </label>
            <input
              id="edit-roll-no"
              type="text"
              className={INPUT_CLASS}
              value={rollNo}
              onChange={(e) => setRollNo(e.target.value)}
              placeholder="Enter roll number"
            />
          </div>

          <div>
            <label htmlFor="edit-status" className={LABEL_CLASS}>
              Status
            </label>
            <select
              id="edit-status"
              className={INPUT_CLASS}
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            >
              <option value="active">Active</option>
              <option value="inactive">Left</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <label htmlFor="edit-address" className={LABEL_CLASS}>
              Address
            </label>
            <input
              id="edit-address"
              type="text"
              className={INPUT_CLASS}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Enter student address"
            />
          </div>
        </div>

        <div className="flex flex-col md:flex-row justify-end gap-3 mt-6">
          <button
            type="button"
            className="w-full md:w-auto h-[44px] px-5 rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 text-sm font-semibold cursor-pointer transition-colors"
            onClick={onCancel}
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSaving}
            className="w-full md:w-auto h-[44px] px-6 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold cursor-pointer transition-colors disabled:opacity-50"
          >
            {isSaving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </form>
    </div>
  );
}
