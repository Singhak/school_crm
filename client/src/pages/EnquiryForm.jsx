import React, { useState } from 'react';
import Toast from '../components/Toast';
import { ChevronLeftIcon, ClipboardListIcon } from '../components/Icons';
import { MESSAGES } from '../constants/messages';
import { SERVER_ERROR_MSG } from '../services/api';
import { createEnquiry } from '../services/enquiryService';

const ENQUIRY_SOURCES = ['Walk-in', 'Phone', 'WhatsApp', 'Website', 'Referral', 'Banner'];
const CLASS_OPTIONS = [
  'Nursery',
  'LKG',
  'UKG',
  'Class 1',
  'Class 2',
  'Class 3',
  'Class 4',
  'Class 5',
  'Class 6',
  'Class 7',
  'Class 8',
  'Class 9',
  'Class 10',
  'Class 11',
  'Class 12',
];
const GENDER_OPTIONS = ['Male', 'Female', 'Other'];

const INPUT_CLASS =
  'w-full h-[44px] rounded-[10px] border border-[var(--border-color)] bg-[var(--bg-surface)] px-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:bg-[var(--bg-card)] focus:border-[var(--primary)] focus:ring-1 focus:ring-[var(--primary)]';

const LABEL_CLASS = 'block text-sm font-medium text-[var(--text-secondary)] mb-1';

function getTodayDateString() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export default function EnquiryForm({ onSuccess, onCancel } = {}) {
  const [form, setForm] = useState({
    student_name: '',
    parent_name: '',
    mobile: '',
    whatsapp_no: '',
    class_seeking: '',
    source: 'Walk-in',
    followup_date: getTodayDateString(),
    gender: '',
    dob: '',
    previous_school: '',
    address: '',
    remark: '',
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState({
    open: false,
    title: '',
    subtitle: '',
    tone: 'error',
  });

  function updateField(name, value) {
    setForm((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
  }

  function validate() {
    const errors = {};
    if (!form.student_name.trim()) {
      errors.student_name = 'Student name is required.';
    }
    if (!form.parent_name.trim()) {
      errors.parent_name = 'Parent name is required.';
    }
    const mobile = form.mobile.trim();
    if (!mobile) {
      errors.mobile = 'Mobile number is required.';
    } else if (!/^\d{10}$/.test(mobile)) {
      errors.mobile = 'Mobile number must be 10 digits.';
    }
    if (form.whatsapp_no.trim() && !/^\d{10}$/.test(form.whatsapp_no.trim())) {
      errors.whatsapp_no = 'WhatsApp number must be 10 digits.';
    }
    if (!form.class_seeking.trim()) {
      errors.class_seeking = 'Class seeking is required.';
    }
    if (!form.source.trim()) {
      errors.source = 'Source is required.';
    }
    return errors;
  }

  function handleBack() {
    if (onCancel) {
      onCancel();
    } else if (typeof window !== 'undefined') {
      window.location.assign('/enquiries');
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (submitting) return;

    const errors = validate();
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setSubmitting(true);
    setToast((prev) => ({ ...prev, open: false }));

    try {
      const payload = {
        student_name: form.student_name.trim(),
        parent_name: form.parent_name.trim(),
        mobile: form.mobile.trim(),
        whatsapp_no: form.whatsapp_no.trim(),
        class_seeking: form.class_seeking.trim(),
        source: form.source,
        followup_date: form.followup_date || '',
        gender: form.gender,
        dob: form.dob || '',
        previous_school: form.previous_school.trim(),
        address: form.address.trim(),
        remark: form.remark.trim(),
      };

      const res = await createEnquiry(payload);
      if (onSuccess) {
        onSuccess(res && res.data ? res.data : payload);
      } else if (typeof window !== 'undefined') {
        window.location.assign('/enquiries');
      }
    } catch (err) {
      if (err && (err.isAuthError || err.status === 401)) {
        return;
      }
      setToast({
        open: true,
        title: (err && err.message) || SERVER_ERROR_MSG,
        subtitle: MESSAGES.SERVER_RETRY_SUBTITLE,
        tone: 'error',
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6 pb-20 md:pb-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleBack}
            className="h-10 px-3 rounded-[10px] border border-[var(--border-color)] bg-[var(--bg-card)] text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] inline-flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <ChevronLeftIcon className="w-4 h-4" />
            <span>Back</span>
          </button>
          <div>
            <h1 className="text-2xl font-bold text-[var(--text-primary)]">New Admission Enquiry</h1>
            <p className="text-sm text-[var(--text-secondary)] mt-0.5">
              Capture student and parent details for admission follow-up.
            </p>
          </div>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        noValidate
        className="bg-[var(--bg-card)] rounded-2xl border border-[var(--border-color)] shadow-sm p-5 md:p-6 space-y-6"
      >
        <div className="flex items-center gap-2.5 pb-4 border-b border-[var(--border-color)]">
          <span className="w-9 h-9 rounded-xl bg-[var(--primary-soft)] text-[var(--primary)] dark:text-blue-300 flex items-center justify-center">
            <ClipboardListIcon className="w-5 h-5" />
          </span>
          <div>
            <h2 className="text-base font-semibold text-[var(--text-primary)]">Enquiry Details</h2>
            <p className="text-xs text-[var(--text-muted)]">Fields marked with * are required.</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label htmlFor="enquiry-student-name" className={LABEL_CLASS}>
              Student Name <span className="text-red-500">*</span>
            </label>
            <input
              id="enquiry-student-name"
              type="text"
              className={INPUT_CLASS}
              placeholder="e.g., Aarav Singh"
              value={form.student_name}
              onChange={(e) => updateField('student_name', e.target.value)}
            />
            {fieldErrors.student_name ? (
              <p className="text-xs text-red-500 mt-1" role="alert">
                {fieldErrors.student_name}
              </p>
            ) : null}
          </div>

          <div>
            <label htmlFor="enquiry-parent-name" className={LABEL_CLASS}>
              Parent Name <span className="text-red-500">*</span>
            </label>
            <input
              id="enquiry-parent-name"
              type="text"
              className={INPUT_CLASS}
              placeholder="e.g., Anil Singh"
              value={form.parent_name}
              onChange={(e) => updateField('parent_name', e.target.value)}
            />
            {fieldErrors.parent_name ? (
              <p className="text-xs text-red-500 mt-1" role="alert">
                {fieldErrors.parent_name}
              </p>
            ) : null}
          </div>

          <div>
            <label htmlFor="enquiry-mobile" className={LABEL_CLASS}>
              Mobile Number <span className="text-red-500">*</span>
            </label>
            <input
              id="enquiry-mobile"
              type="tel"
              inputMode="numeric"
              maxLength={10}
              className={INPUT_CLASS}
              placeholder="10-digit mobile number"
              value={form.mobile}
              onChange={(e) => updateField('mobile', e.target.value.replace(/\D/g, '').slice(0, 10))}
            />
            {fieldErrors.mobile ? (
              <p className="text-xs text-red-500 mt-1" role="alert">
                {fieldErrors.mobile}
              </p>
            ) : null}
          </div>

          <div>
            <label htmlFor="enquiry-class" className={LABEL_CLASS}>
              Class Seeking <span className="text-red-500">*</span>
            </label>
            <select
              id="enquiry-class"
              className={INPUT_CLASS}
              value={form.class_seeking}
              onChange={(e) => updateField('class_seeking', e.target.value)}
            >
              <option value="">Select class</option>
              {CLASS_OPTIONS.map((cls) => (
                <option key={cls} value={cls}>
                  {cls}
                </option>
              ))}
            </select>
            {fieldErrors.class_seeking ? (
              <p className="text-xs text-red-500 mt-1" role="alert">
                {fieldErrors.class_seeking}
              </p>
            ) : null}
          </div>

          <div>
            <label htmlFor="enquiry-source" className={LABEL_CLASS}>
              Enquiry Source <span className="text-red-500">*</span>
            </label>
            <select
              id="enquiry-source"
              className={INPUT_CLASS}
              value={form.source}
              onChange={(e) => updateField('source', e.target.value)}
            >
              <option value="">Select source</option>
              {ENQUIRY_SOURCES.map((src) => (
                <option key={src} value={src}>
                  {src}
                </option>
              ))}
            </select>
            {fieldErrors.source ? (
              <p className="text-xs text-red-500 mt-1" role="alert">
                {fieldErrors.source}
              </p>
            ) : null}
          </div>

          <div>
            <label htmlFor="enquiry-followup-date" className={LABEL_CLASS}>
              Follow-up Date
            </label>
            <input
              id="enquiry-followup-date"
              type="date"
              className={INPUT_CLASS}
              value={form.followup_date}
              onChange={(e) => updateField('followup_date', e.target.value)}
            />
          </div>

          <div>
            <label htmlFor="enquiry-whatsapp" className={LABEL_CLASS}>
              WhatsApp Number
            </label>
            <input
              id="enquiry-whatsapp"
              type="tel"
              inputMode="numeric"
              maxLength={10}
              className={INPUT_CLASS}
              placeholder="Optional 10-digit WhatsApp"
              value={form.whatsapp_no}
              onChange={(e) => updateField('whatsapp_no', e.target.value.replace(/\D/g, '').slice(0, 10))}
            />
            {fieldErrors.whatsapp_no ? (
              <p className="text-xs text-red-500 mt-1" role="alert">
                {fieldErrors.whatsapp_no}
              </p>
            ) : null}
          </div>

          <div>
            <label htmlFor="enquiry-gender" className={LABEL_CLASS}>
              Gender
            </label>
            <select
              id="enquiry-gender"
              className={INPUT_CLASS}
              value={form.gender}
              onChange={(e) => updateField('gender', e.target.value)}
            >
              <option value="">Select gender</option>
              {GENDER_OPTIONS.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="enquiry-dob" className={LABEL_CLASS}>
              Date of Birth
            </label>
            <input
              id="enquiry-dob"
              type="date"
              className={INPUT_CLASS}
              value={form.dob}
              onChange={(e) => updateField('dob', e.target.value)}
            />
          </div>

          <div>
            <label htmlFor="enquiry-previous-school" className={LABEL_CLASS}>
              Previous School
            </label>
            <input
              id="enquiry-previous-school"
              type="text"
              className={INPUT_CLASS}
              placeholder="Optional"
              value={form.previous_school}
              onChange={(e) => updateField('previous_school', e.target.value)}
            />
          </div>
        </div>

        <div>
          <label htmlFor="enquiry-address" className={LABEL_CLASS}>
            Address
          </label>
          <input
            id="enquiry-address"
            type="text"
            className={INPUT_CLASS}
            placeholder="Optional residential address"
            value={form.address}
            onChange={(e) => updateField('address', e.target.value)}
          />
        </div>

        <div>
          <label htmlFor="enquiry-remark" className={LABEL_CLASS}>
            Initial Remark
          </label>
          <textarea
            id="enquiry-remark"
            rows={3}
            className="w-full rounded-[10px] border border-[var(--border-color)] bg-[var(--bg-surface)] p-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:bg-[var(--bg-card)] focus:border-[var(--primary)] focus:ring-1 focus:ring-[var(--primary)]"
            placeholder="Notes from parent conversation..."
            value={form.remark}
            onChange={(e) => updateField('remark', e.target.value)}
          />
        </div>

        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3 pt-2 border-t border-[var(--border-color)]">
          <button
            type="button"
            onClick={handleBack}
            disabled={submitting}
            className="w-full sm:w-auto h-[44px] px-5 rounded-[10px] bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-secondary)] text-sm font-semibold hover:bg-[var(--bg-hover)] disabled:opacity-50 cursor-pointer transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="w-full sm:w-auto h-[44px] px-6 rounded-[10px] bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-white text-sm font-semibold disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer transition-colors"
          >
            {submitting ? 'Saving...' : 'Save Enquiry'}
          </button>
        </div>
      </form>

      <Toast
        open={toast.open}
        title={toast.title}
        subtitle={toast.subtitle}
        tone={toast.tone}
        onClose={() => setToast((prev) => ({ ...prev, open: false }))}
      />
    </div>
  );
}
