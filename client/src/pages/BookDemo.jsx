import React, { useState } from 'react';
import Toast from '../components/Toast';
import { MoonIcon, SunIcon } from '../components/Icons';
import { useTheme } from '../context/ThemeContext';
import { MESSAGES } from '../constants/messages';
import { createLead } from '../services/authService';

const INPUT_CLASS =
  'w-full h-[44px] rounded-[8px] border border-[var(--border-color)] bg-[var(--bg-surface)] px-3.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:bg-[var(--bg-card)] focus:border-[var(--primary)] focus:ring-1 focus:ring-[var(--primary)]';

export default function BookDemo({ embedded = false, onSuccessToast }) {
  const { isDark, toggleTheme } = useTheme();
  const [form, setForm] = useState({
    schoolName: '',
    principalName: '',
    mobile: '',
    city: '',
    studentCount: '',
  });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState({
    open: false,
    title: '',
    subtitle: '',
    tone: 'success',
    canRetry: false,
  });

  function showToast(next) {
    if (embedded && typeof onSuccessToast === 'function' && next.tone === 'success') {
      onSuccessToast(next);
    }
    setToast({ open: true, ...next });
  }

  function handleChange(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: '' }));
    }
  }

  function validate() {
    const nextErrors = {};
    if (!form.schoolName.trim()) {
      nextErrors.schoolName = MESSAGES.DEMO_SCHOOL_NAME_REQUIRED;
    }
    if (!form.principalName.trim()) {
      nextErrors.principalName = MESSAGES.DEMO_PRINCIPAL_NAME_REQUIRED;
    }
    const cleanMobile = form.mobile.replace(/\D/g, '');
    if (!/^\d{10}$/.test(cleanMobile)) {
      nextErrors.mobile = MESSAGES.MOBILE_INVALID;
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }

  async function submitLead() {
    setSubmitting(true);
    try {
      const cleanMobile = form.mobile.replace(/\D/g, '');
      await createLead({
        schoolName: form.schoolName.trim(),
        principalName: form.principalName.trim(),
        mobile: cleanMobile,
        city: form.city.trim(),
        studentCount: form.studentCount ? Number(form.studentCount) : 0,
      });

      setForm({
        schoolName: '',
        principalName: '',
        mobile: '',
        city: '',
        studentCount: '',
      });
      setErrors({});
      showToast({
        title: MESSAGES.DEMO_REQUEST_SUCCESS,
        subtitle: 'Our onboarding team will reach out shortly.',
        tone: 'success',
        canRetry: false,
      });
    } catch (err) {
      showToast({
        title: err && err.isNetworkError ? MESSAGES.SERVER_UNREACHABLE : err.message || MESSAGES.DEMO_REQUEST_FAILED,
        subtitle: MESSAGES.SERVER_RETRY_SUBTITLE,
        tone: 'error',
        canRetry: Boolean(err && err.isNetworkError),
      });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (submitting) return;
    if (!validate()) return;
    await submitLead();
  }

  const formCard = (
    <div className="bg-[var(--bg-card)] border border-[var(--border-color)] rounded-2xl shadow-sm p-6 sm:p-8">
      <div className="mb-6">
        <h2 className="text-xl font-bold text-[var(--text-primary)]">Book a Free Demo</h2>
        <p className="text-sm text-[var(--text-secondary)] mt-1">
          Share your school details and our team will schedule a personalized walkthrough.
        </p>
      </div>

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="demo-school-name"
              className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5"
            >
              School Name <span className="text-red-600">*</span>
            </label>
            <input
              id="demo-school-name"
              type="text"
              value={form.schoolName}
              onChange={(e) => handleChange('schoolName', e.target.value)}
              placeholder="e.g., Greenwood Public School"
              className={INPUT_CLASS}
            />
            {errors.schoolName ? (
              <p className="text-xs text-red-600 mt-1">{errors.schoolName}</p>
            ) : null}
          </div>

          <div>
            <label
              htmlFor="demo-principal-name"
              className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5"
            >
              Principal Name <span className="text-red-600">*</span>
            </label>
            <input
              id="demo-principal-name"
              type="text"
              value={form.principalName}
              onChange={(e) => handleChange('principalName', e.target.value)}
              placeholder="e.g., Anil Sharma"
              className={INPUT_CLASS}
            />
            {errors.principalName ? (
              <p className="text-xs text-red-600 mt-1">{errors.principalName}</p>
            ) : null}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label
              htmlFor="demo-mobile"
              className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5"
            >
              Mobile Number <span className="text-red-600">*</span>
            </label>
            <input
              id="demo-mobile"
              type="tel"
              maxLength={10}
              value={form.mobile}
              onChange={(e) => handleChange('mobile', e.target.value)}
              placeholder="10-digit mobile number"
              className={INPUT_CLASS}
            />
            {errors.mobile ? (
              <p className="text-xs text-red-600 mt-1">{errors.mobile}</p>
            ) : null}
          </div>

          <div>
            <label
              htmlFor="demo-city"
              className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5"
            >
              City
            </label>
            <input
              id="demo-city"
              type="text"
              value={form.city}
              onChange={(e) => handleChange('city', e.target.value)}
              placeholder="e.g., Lucknow"
              className={INPUT_CLASS}
            />
          </div>

          <div>
            <label
              htmlFor="demo-students"
              className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5"
            >
              Students Count
            </label>
            <input
              id="demo-students"
              type="number"
              min="0"
              value={form.studentCount}
              onChange={(e) => handleChange('studentCount', e.target.value)}
              placeholder="e.g., 500"
              className={INPUT_CLASS}
            />
          </div>
        </div>

        <div className="pt-2 flex justify-end">
          <button
            type="submit"
            disabled={submitting}
            className="w-full md:w-auto min-w-[180px] h-[44px] px-6 rounded-[10px] bg-[#1E40AF] hover:bg-[#1D4ED8] text-white text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60"
          >
            {submitting ? MESSAGES.BTN_SUBMITTING : 'Book Free Demo'}
          </button>
        </div>
      </form>
    </div>
  );

  if (embedded) {
    return (
      <>
        {formCard}
        <Toast
          open={toast.open}
          title={toast.title}
          subtitle={toast.subtitle}
          tone={toast.tone}
          onRetry={toast.canRetry ? submitLead : undefined}
          onClose={() => setToast((prev) => ({ ...prev, open: false }))}
        />
      </>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--bg-app)] text-[var(--text-primary)] flex flex-col transition-colors duration-200">
      <header className="h-16 border-b border-[var(--border-color)] bg-[var(--bg-card)] sticky top-0 z-30">
        <div className="max-w-5xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between">
          <a href="/" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#1E40AF] text-white flex items-center justify-center font-bold text-sm">
              SC
            </div>
            <span className="font-bold text-base text-[var(--text-primary)]">School CRM</span>
          </a>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              className="h-10 w-10 rounded-[10px] border border-[var(--border-color)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] flex items-center justify-center cursor-pointer"
            >
              {isDark ? <SunIcon className="w-4 h-4" /> : <MoonIcon className="w-4 h-4" />}
            </button>
            <a
              href="/login"
              className="h-10 px-4 rounded-[10px] border border-[var(--border-color)] bg-[var(--bg-card)] text-sm font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-hover)] inline-flex items-center"
            >
              {MESSAGES.AUTH_LOGIN_BUTTON}
            </a>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-3xl w-full mx-auto px-4 py-10">
        {formCard}
      </main>

      <Toast
        open={toast.open}
        title={toast.title}
        subtitle={toast.subtitle}
        tone={toast.tone}
        onRetry={toast.canRetry ? submitLead : undefined}
        onClose={() => setToast((prev) => ({ ...prev, open: false }))}
      />
    </div>
  );
}
