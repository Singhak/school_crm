import React, { useState } from 'react';
import { convertEnquiryToAdmission } from '../services/admissionService';
import { MESSAGES } from '../constants/messages';

const INPUT_CLASS =
  'w-full h-[44px] rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-700 focus:ring-1 focus:ring-blue-700';

const READONLY_INPUT_CLASS =
  'w-full h-[44px] rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm text-slate-500 cursor-not-allowed';

const LABEL_CLASS = 'block text-sm font-medium text-slate-700 mb-1';

const FEE_PLANS = ['Monthly', 'Quarterly', 'Half-Yearly', 'Annual', 'Full Year'];
const CATEGORIES = ['General', 'OBC', 'SC', 'ST', 'EWS'];
const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
const LOST_STATUSES = ['lost', 'rejected', 'not_interested'];

function getTodayDateString() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export default function AdmissionForm({ enquiry, onSuccess, onCancel }) {
  const enquiryStatus = String((enquiry && enquiry.status) || '').toLowerCase();
  const isLostEnquiry = LOST_STATUSES.includes(enquiryStatus);

  const [studentName, setStudentName] = useState((enquiry && enquiry.student_name) || '');
  const [mobile, setMobile] = useState((enquiry && enquiry.mobile) || '');
  const [dob, setDob] = useState(
    enquiry && enquiry.dob ? new Date(enquiry.dob).toISOString().slice(0, 10) : ''
  );
  const [gender, setGender] = useState((enquiry && enquiry.gender) || '');
  const [parentName, setParentName] = useState((enquiry && enquiry.parent_name) || '');
  const [className, setClassName] = useState((enquiry && enquiry.class_seeking) || '');
  const [section, setSection] = useState('');
  const [rollNo, setRollNo] = useState('');
  const [admissionDate, setAdmissionDate] = useState(getTodayDateString());
  const [feePlan, setFeePlan] = useState('');
  const [guardianName, setGuardianName] = useState('');
  const [category, setCategory] = useState('');
  const [bloodGroup, setBloodGroup] = useState('');
  const [address, setAddress] = useState((enquiry && enquiry.address) || '');

  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState(
    isLostEnquiry ? MESSAGES.ADMISSION_LOST_ENQUIRY : ''
  );
  const [isSaving, setIsSaving] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    if (isSaving || !enquiry) return;

    if (isLostEnquiry) {
      setFormError(MESSAGES.ADMISSION_LOST_ENQUIRY);
      return;
    }

    const nextErrors = {};
    if (!studentName.trim()) {
      nextErrors.studentName = MESSAGES.STUDENT_NAME_REQUIRED;
    }
    if (!mobile.trim() || !/^\d{10}$/.test(mobile.trim())) {
      nextErrors.mobile = MESSAGES.MOBILE_INVALID;
    }
    if (!className.trim()) {
      nextErrors.className = MESSAGES.CLASS_REQUIRED;
    }
    if (!section.trim()) {
      nextErrors.section = 'Section is required.';
    }
    if (!admissionDate) {
      nextErrors.admissionDate = 'Admission date is required.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      return;
    }

    setFieldErrors({});
    setFormError('');
    setIsSaving(true);

    try {
      const res = await convertEnquiryToAdmission(enquiry._id || enquiry.id, {
        student_name: studentName.trim(),
        mobile: mobile.trim(),
        dob: dob || undefined,
        gender: gender || undefined,
        parent_name: parentName.trim(),
        class_name: className.trim(),
        section: section.trim(),
        roll_no: rollNo.trim(),
        admission_date: admissionDate,
        fee_plan: feePlan,
        guardian_name: guardianName.trim(),
        category,
        blood_group: bloodGroup,
        address: address.trim(),
      });

      if (onSuccess) {
        onSuccess(res.data);
      }
    } catch (err) {
      setFormError(err.message || MESSAGES.SAVE_FAILED);
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 md:p-6">
      <div className="flex items-center justify-between mb-5">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">Convert To Admission</h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Verify auto-filled enquiry details and save the admission.
          </p>
        </div>
        {onCancel ? (
          <button
            type="button"
            className="text-slate-500 hover:text-slate-700 text-xl leading-none cursor-pointer"
            onClick={onCancel}
            disabled={isSaving}
            aria-label="Close"
          >
            &times;
          </button>
        ) : null}
      </div>

      {formError ? (
        <div
          className="bg-red-100 text-red-600 px-4 py-3 rounded-lg mb-4 text-sm font-medium"
          role="alert"
        >
          {formError}
        </div>
      ) : null}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label htmlFor="admission-no" className={LABEL_CLASS}>
              Admission No (Auto)
            </label>
            <input
              id="admission-no"
              type="text"
              className={READONLY_INPUT_CLASS}
              value="Auto-generated (e.g. ADM-2026-001)"
              readOnly
              disabled
            />
          </div>

          <div>
            <label htmlFor="admission-date" className={LABEL_CLASS}>
              Admission Date <span className="text-red-600">*</span>
            </label>
            <input
              id="admission-date"
              type="date"
              className={INPUT_CLASS}
              value={admissionDate}
              onChange={(e) => setAdmissionDate(e.target.value)}
            />
            {fieldErrors.admissionDate ? (
              <p className="text-xs text-red-600 mt-1" role="alert">
                {fieldErrors.admissionDate}
              </p>
            ) : null}
          </div>

          <div>
            <label htmlFor="student-name" className={LABEL_CLASS}>
              Student Name <span className="text-red-600">*</span>
            </label>
            <input
              id="student-name"
              type="text"
              className={INPUT_CLASS}
              value={studentName}
              onChange={(e) => setStudentName(e.target.value)}
              placeholder="Enter student name"
            />
            {fieldErrors.studentName ? (
              <p className="text-xs text-red-600 mt-1" role="alert">
                {fieldErrors.studentName}
              </p>
            ) : null}
          </div>

          <div>
            <label htmlFor="student-mobile" className={LABEL_CLASS}>
              Mobile No <span className="text-red-600">*</span>
            </label>
            <input
              id="student-mobile"
              type="text"
              className={INPUT_CLASS}
              value={mobile}
              onChange={(e) => setMobile(e.target.value)}
              placeholder="10 digit mobile number"
            />
            {fieldErrors.mobile ? (
              <p className="text-xs text-red-600 mt-1" role="alert">
                {fieldErrors.mobile}
              </p>
            ) : null}
          </div>

          <div>
            <label htmlFor="student-dob" className={LABEL_CLASS}>
              Date of Birth
            </label>
            <input
              id="student-dob"
              type="date"
              className={INPUT_CLASS}
              value={dob}
              onChange={(e) => setDob(e.target.value)}
            />
          </div>

          <div>
            <label htmlFor="student-gender" className={LABEL_CLASS}>
              Gender
            </label>
            <select
              id="student-gender"
              className={INPUT_CLASS}
              value={gender}
              onChange={(e) => setGender(e.target.value)}
            >
              <option value="">Select Gender</option>
              <option value="Male">Male</option>
              <option value="Female">Female</option>
              <option value="Other">Other</option>
            </select>
          </div>

          <div>
            <label htmlFor="parent-name" className={LABEL_CLASS}>
              Parent Name <span className="text-red-600">*</span>
            </label>
            <input
              id="parent-name"
              type="text"
              className={INPUT_CLASS}
              value={parentName}
              onChange={(e) => setParentName(e.target.value)}
              placeholder="Enter parent name"
            />
          </div>

          <div>
            <label htmlFor="guardian-name" className={LABEL_CLASS}>
              Guardian Name
            </label>
            <input
              id="guardian-name"
              type="text"
              className={INPUT_CLASS}
              value={guardianName}
              onChange={(e) => setGuardianName(e.target.value)}
              placeholder="Enter guardian name (if different)"
            />
          </div>

          <div>
            <label htmlFor="admission-class" className={LABEL_CLASS}>
              Class <span className="text-red-600">*</span>
            </label>
            <input
              id="admission-class"
              type="text"
              className={INPUT_CLASS}
              value={className}
              onChange={(e) => setClassName(e.target.value)}
              placeholder="Enter class (e.g. Class 1)"
            />
            {fieldErrors.className ? (
              <p className="text-xs text-red-600 mt-1" role="alert">
                {fieldErrors.className}
              </p>
            ) : null}
          </div>

          <div>
            <label htmlFor="admission-section" className={LABEL_CLASS}>
              Section <span className="text-red-600">*</span>
            </label>
            <input
              id="admission-section"
              type="text"
              className={INPUT_CLASS}
              value={section}
              onChange={(e) => setSection(e.target.value)}
              placeholder="Enter section (e.g. A, B)"
            />
            {fieldErrors.section ? (
              <p className="text-xs text-red-600 mt-1" role="alert">
                {fieldErrors.section}
              </p>
            ) : null}
          </div>

          <div>
            <label htmlFor="admission-roll-no" className={LABEL_CLASS}>
              Roll No
            </label>
            <input
              id="admission-roll-no"
              type="text"
              className={INPUT_CLASS}
              value={rollNo}
              onChange={(e) => setRollNo(e.target.value)}
              placeholder="Enter roll number"
            />
          </div>

          <div>
            <label htmlFor="admission-fee-plan" className={LABEL_CLASS}>
              Fee Plan
            </label>
            <select
              id="admission-fee-plan"
              className={INPUT_CLASS}
              value={feePlan}
              onChange={(e) => setFeePlan(e.target.value)}
            >
              <option value="">Select Fee Plan</option>
              {FEE_PLANS.map((plan) => (
                <option key={plan} value={plan}>
                  {plan}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="student-category" className={LABEL_CLASS}>
              Category
            </label>
            <select
              id="student-category"
              className={INPUT_CLASS}
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              <option value="">Select Category</option>
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="student-blood-group" className={LABEL_CLASS}>
              Blood Group
            </label>
            <select
              id="student-blood-group"
              className={INPUT_CLASS}
              value={bloodGroup}
              onChange={(e) => setBloodGroup(e.target.value)}
            >
              <option value="">Select Blood Group</option>
              {BLOOD_GROUPS.map((bg) => (
                <option key={bg} value={bg}>
                  {bg}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <label htmlFor="student-address" className={LABEL_CLASS}>
              Address
            </label>
            <input
              id="student-address"
              type="text"
              className={INPUT_CLASS}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Enter full address"
            />
          </div>
        </div>

        <div className="flex flex-col-reverse md:flex-row md:justify-end gap-3 pt-2">
          {onCancel ? (
            <button
              type="button"
              className="w-full md:w-auto h-[44px] px-4 rounded-lg bg-white border border-slate-200 text-slate-700 text-sm font-semibold hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
              onClick={onCancel}
              disabled={isSaving}
            >
              Cancel
            </button>
          ) : null}
          <button
            type="submit"
            className="w-full md:w-auto h-[44px] px-5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer transition-colors"
            disabled={isSaving || isLostEnquiry}
          >
            {isSaving ? 'Saving...' : 'Save Admission'}
          </button>
        </div>
      </form>
    </div>
  );
}
