import React, { useCallback, useEffect, useMemo, useState } from 'react';
import OnboardingStepper from '../components/OnboardingStepper';
import Toast from '../components/Toast';
import { MoonIcon, SunIcon } from '../components/Icons';
import { useTheme } from '../context/ThemeContext';
import { MESSAGES } from '../constants/messages';
import {
  getOnboarding,
  saveStep1,
  saveStep2,
  saveStep3,
  saveStep4,
  sendOtp,
  verifyOtp,
} from '../services/onboardingService';

const INPUT_CLASS =
  'w-full h-[44px] rounded-[8px] border border-[var(--border-color)] bg-[var(--bg-surface)] px-3.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:bg-[var(--bg-card)] focus:border-[var(--primary)] focus:ring-1 focus:ring-[var(--primary)]';

const CLASS_OPTIONS = Array.from({ length: 12 }, (_, idx) => `Class ${idx + 1}`);
const MEDIUM_OPTIONS = ['English', 'Hindi', 'Both'];

const BENEFITS = [
  'Manage enquiries, admissions, and student records in one place.',
  'Track fee collections, dues, and automated reminders effortlessly.',
  'Mark daily attendance and publish exam report cards in clicks.',
  'Connect teachers, parents, and admins with instant updates.',
];

function parseStudentCsv(text) {
  const lines = String(text || '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length === 0) return [];

  const rows = [];
  const firstCols = lines[0].split(',').map((c) => c.trim().toLowerCase());
  const hasHeader =
    firstCols.includes('student_name') ||
    firstCols.includes('name') ||
    firstCols.includes('mobile');
  const startIndex = hasHeader ? 1 : 0;

  for (let i = startIndex; i < lines.length; i += 1) {
    const cols = lines[i].split(',').map((c) => c.trim());
    if (cols.length < 4) continue;
    rows.push({
      student_name: cols[0] || '',
      parent_name: cols[1] || '',
      mobile: (cols[2] || '').replace(/\D/g, ''),
      class_name: cols[3] || 'Class 1',
      section: cols[4] || 'A',
    });
  }
  return rows;
}

export default function Onboarding() {
  const { isDark, toggleTheme } = useTheme();
  const token = useMemo(() => {
    if (typeof window === 'undefined') return '';
    return new URLSearchParams(window.location.search).get('token') || '';
  }, []);

  const [loading, setLoading] = useState(true);
  const [expiredError, setExpiredError] = useState('');
  const [school, setSchool] = useState(null);
  const [otpVerified, setOtpVerified] = useState(false);
  const [currentStep, setCurrentStep] = useState(1);
  const [maxCompletedStep, setMaxCompletedStep] = useState(1);

  // OTP state
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [devOtpHint, setDevOtpHint] = useState('');
  const [otpError, setOtpError] = useState('');
  const [otpBusy, setOtpBusy] = useState(false);

  // Step 1 state
  const [schoolName, setSchoolName] = useState('');
  const [city, setCity] = useState('');
  const [medium, setMedium] = useState('English');
  const [totalStudents, setTotalStudents] = useState('0');

  // Step 2 state
  const [adminName, setAdminName] = useState('');
  const [adminMobile, setAdminMobile] = useState('');
  const [adminPassword, setAdminPassword] = useState('');

  // Step 3 state
  const [selectedClasses, setSelectedClasses] = useState(['Class 1', 'Class 2', 'Class 3']);

  // Step 4 state
  const [teacherMobileInput, setTeacherMobileInput] = useState('');
  const [teacherMobiles, setTeacherMobiles] = useState([]);
  const [generatedInvites, setGeneratedInvites] = useState([]);
  const [studentsList, setStudentsList] = useState([]);
  const [manualStudent, setManualStudent] = useState({
    student_name: '',
    parent_name: '',
    mobile: '',
    class_name: 'Class 1',
    section: 'A',
  });

  const [fieldErrors, setFieldErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState({
    open: false,
    title: '',
    subtitle: '',
    tone: 'info',
    canRetry: false,
  });

  const showToast = useCallback((title, tone = 'info', subtitle = '', canRetry = false) => {
    setToast({ open: true, title, subtitle, tone, canRetry });
  }, []);

  const loadOnboarding = useCallback(async () => {
    if (!token) {
      setExpiredError(MESSAGES.ONBOARDING_LINK_INVALID);
      setLoading(false);
      return;
    }

    setLoading(true);
    setExpiredError('');
    try {
      const res = await getOnboarding(token);
      const data = res && res.data ? res.data : {};

      if (data.onboardingComplete) {
        try {
          window.localStorage.removeItem('onboarding_token');
        } catch {
          // Ignore storage errors
        }
        window.location.replace('/dashboard');
        return;
      }

      try {
        window.localStorage.setItem('onboarding_token', token);
      } catch {
        // Ignore storage errors
      }

      const s = data.school || {};
      setSchool(s);
      setOtpVerified(Boolean(data.otpVerified));

      const step = Math.min(Math.max(Number(data.onboardingStep) || 1, 1), 4);
      setCurrentStep(step);
      setMaxCompletedStep(step);

      setSchoolName(s.name || '');
      setCity(s.city || '');
      setMedium(s.medium || 'English');
      setTotalStudents(String(s.totalStudents ?? 0));

      setAdminName((s.adminAccount && s.adminAccount.name) || s.principalName || '');
      setAdminMobile((s.adminAccount && s.adminAccount.mobile) || s.principalMobile || '');

      if (Array.isArray(s.classes) && s.classes.length > 0) {
        setSelectedClasses(s.classes.map((c) => c.className));
      }
      if (Array.isArray(s.teacherInvites) && s.teacherInvites.length > 0) {
        setGeneratedInvites(s.teacherInvites);
      }
    } catch (err) {
      if (err.code === 'TOKEN_EXPIRED' || err.status === 410) {
        setExpiredError(MESSAGES.ONBOARDING_LINK_EXPIRED);
      } else if (err.code === 'INVALID_TOKEN' || err.status === 404 || err.status === 400) {
        setExpiredError(err.message || MESSAGES.ONBOARDING_LINK_INVALID);
      } else {
        showToast(MESSAGES.SERVER_UNREACHABLE, 'error', MESSAGES.SERVER_RETRY_SUBTITLE, true);
      }
    } finally {
      setLoading(false);
    }
  }, [token, showToast]);

  useEffect(() => {
    loadOnboarding();
  }, [loadOnboarding]);

  async function handleSendOtp() {
    if (otpBusy) return;
    setOtpError('');
    setOtpBusy(true);
    try {
      const res = await sendOtp(token);
      setOtpSent(true);
      if (res && res.data && res.data.devOtp) {
        setDevOtpHint(res.data.devOtp);
      }
      showToast(MESSAGES.ONBOARDING_OTP_SENT, 'success');
    } catch (err) {
      if (err.isNetworkError) {
        showToast(MESSAGES.SERVER_UNREACHABLE, 'error', MESSAGES.SERVER_RETRY_SUBTITLE);
      } else {
        setOtpError(err.message || MESSAGES.LOAD_FAILED);
      }
    } finally {
      setOtpBusy(false);
    }
  }

  async function handleVerifyOtp(e) {
    e.preventDefault();
    if (otpBusy) return;
    setOtpError('');

    if (!/^\d{6}$/.test(otpCode.trim())) {
      setOtpError(MESSAGES.ONBOARDING_OTP_REQUIRED);
      return;
    }

    setOtpBusy(true);
    try {
      const res = await verifyOtp(token, otpCode.trim());
      setOtpVerified(true);
      if (res && res.data && res.data.onboardingStep) {
        const nextStep = Math.min(Math.max(Number(res.data.onboardingStep) || 1, 1), 4);
        setCurrentStep(nextStep);
        setMaxCompletedStep(nextStep);
      }
      showToast(MESSAGES.ONBOARDING_OTP_VERIFIED, 'success');
    } catch (err) {
      if (err.isNetworkError) {
        showToast(MESSAGES.SERVER_UNREACHABLE, 'error', MESSAGES.SERVER_RETRY_SUBTITLE);
      } else {
        setOtpError(err.message || MESSAGES.LOAD_FAILED);
      }
    } finally {
      setOtpBusy(false);
    }
  }

  async function handleStep1Submit(e) {
    e.preventDefault();
    if (submitting) return;
    const errors = {};
    if (!schoolName.trim()) errors.schoolName = MESSAGES.DEMO_SCHOOL_NAME_REQUIRED;
    if (!city.trim()) errors.city = MESSAGES.REQUIRED_FIELDS;
    if (Number(totalStudents) < 0 || Number.isNaN(Number(totalStudents))) {
      errors.totalStudents = MESSAGES.REQUIRED_FIELDS;
    }
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }
    setFieldErrors({});
    setSubmitting(true);
    try {
      await saveStep1({
        token,
        name: schoolName.trim(),
        city: city.trim(),
        medium,
        totalStudents: Number(totalStudents || 0),
      });
      setCurrentStep(2);
      setMaxCompletedStep((prev) => Math.max(prev, 2));
      showToast(MESSAGES.DATA_SAVED, 'success');
    } catch (err) {
      showToast(err.message || MESSAGES.SAVE_FAILED, 'error');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleStep2Submit(e) {
    e.preventDefault();
    if (submitting) return;
    const errors = {};
    const cleanMobile = adminMobile.replace(/\D/g, '');
    if (!adminName.trim()) errors.adminName = MESSAGES.REQUIRED_FIELDS;
    if (!/^\d{10}$/.test(cleanMobile)) errors.adminMobile = MESSAGES.MOBILE_INVALID;
    if (!adminPassword || adminPassword.length < 6) {
      errors.adminPassword = MESSAGES.ONBOARDING_PASSWORD_MIN;
    }
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }
    setFieldErrors({});
    setSubmitting(true);
    try {
      await saveStep2({
        token,
        adminName: adminName.trim(),
        mobile: cleanMobile,
        password: adminPassword,
      });
      setCurrentStep(3);
      setMaxCompletedStep((prev) => Math.max(prev, 3));
      showToast(MESSAGES.DATA_SAVED, 'success');
    } catch (err) {
      showToast(err.message || MESSAGES.SAVE_FAILED, 'error');
    } finally {
      setSubmitting(false);
    }
  }

  function toggleClassOption(cls) {
    setSelectedClasses((prev) =>
      prev.includes(cls) ? prev.filter((item) => item !== cls) : [...prev, cls]
    );
  }

  async function handleStep3Submit(e) {
    e.preventDefault();
    if (submitting) return;
    if (selectedClasses.length === 0) {
      setFieldErrors({ classes: MESSAGES.ONBOARDING_CLASSES_REQUIRED });
      return;
    }
    setFieldErrors({});
    setSubmitting(true);
    try {
      await saveStep3({ token, classes: selectedClasses });
      setCurrentStep(4);
      setMaxCompletedStep((prev) => Math.max(prev, 4));
      showToast(MESSAGES.DATA_SAVED, 'success');
    } catch (err) {
      showToast(err.message || MESSAGES.SAVE_FAILED, 'error');
    } finally {
      setSubmitting(false);
    }
  }

  function handleAddTeacherMobile() {
    const clean = teacherMobileInput.replace(/\D/g, '');
    if (!/^\d{10}$/.test(clean)) {
      setFieldErrors({ teacherMobile: MESSAGES.MOBILE_INVALID });
      return;
    }
    setFieldErrors({});
    if (!teacherMobiles.includes(clean)) {
      setTeacherMobiles((prev) => [...prev, clean]);
    }
    setTeacherMobileInput('');
  }

  function handleCsvUpload(e) {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const parsed = parseStudentCsv(ev.target.result);
      if (parsed.length === 0) {
        showToast('No valid student rows found in CSV.', 'warning');
        return;
      }
      setStudentsList((prev) => [...prev, ...parsed]);
      showToast(`${parsed.length} students loaded from CSV.`, 'success');
    };
    reader.readAsText(file);
  }

  function handleAddManualStudent() {
    const cleanMobile = manualStudent.mobile.replace(/\D/g, '');
    if (
      !manualStudent.student_name.trim() ||
      !manualStudent.parent_name.trim() ||
      !/^\d{10}$/.test(cleanMobile)
    ) {
      setFieldErrors({ manualStudent: MESSAGES.REQUIRED_FIELDS });
      return;
    }
    setFieldErrors({});
    setStudentsList((prev) => [
      ...prev,
      {
        student_name: manualStudent.student_name.trim(),
        parent_name: manualStudent.parent_name.trim(),
        mobile: cleanMobile,
        class_name: manualStudent.class_name || 'Class 1',
        section: manualStudent.section || 'A',
      },
    ]);
    setManualStudent({
      student_name: '',
      parent_name: '',
      mobile: '',
      class_name: manualStudent.class_name || 'Class 1',
      section: 'A',
    });
  }

  async function completeOnboarding(skip = false) {
    if (submitting) return;
    setSubmitting(true);
    try {
      const res = await saveStep4({
        token,
        teacherMobiles: skip ? [] : teacherMobiles,
        students: skip ? [] : studentsList,
        skip,
      });
      const data = res && res.data ? res.data : {};
      try {
        window.localStorage.removeItem('onboarding_token');
        if (data.token) {
          window.localStorage.setItem('token', data.token);
        }
      } catch {
        // Ignore storage errors
      }
      showToast(MESSAGES.ONBOARDING_COMPLETE_SUCCESS, 'success');
      window.location.replace('/dashboard');
    } catch (err) {
      showToast(err.message || MESSAGES.SAVE_FAILED, 'error');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-[var(--bg-app)] text-[var(--text-primary)] flex transition-colors duration-200">
      {/* Left Blue Panel (Desktop >= 1024px) */}
      {!expiredError && (
        <aside className="hidden lg:flex lg:w-[400px] xl:w-[440px] shrink-0 bg-gradient-to-br from-[#1E40AF] to-[#1E3A8A] text-white p-10 flex-col justify-between">
          <div className="space-y-8">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-[12px] bg-white/15 flex items-center justify-center font-bold text-lg">
                S
              </div>
              <div>
                <p className="font-bold text-base leading-tight">School CRM</p>
                <p className="text-xs text-blue-200">V3 Premium</p>
              </div>
            </div>

            <div className="space-y-3">
              <h1 className="text-2xl font-bold leading-snug">
                {MESSAGES.ONBOARDING_WELCOME_TITLE}
              </h1>
              <p className="text-sm text-blue-100 leading-relaxed">
                {MESSAGES.ONBOARDING_WELCOME_SUBTITLE}
              </p>
              {school && school.name && (
                <div className="mt-4 inline-flex items-center px-3 py-1.5 rounded-full bg-white/15 text-xs font-semibold">
                  Setting up: {school.name}
                </div>
              )}
            </div>

            <ul className="space-y-3.5 pt-2">
              {BENEFITS.map((benefit) => (
                <li key={benefit} className="flex items-start gap-3 text-sm text-blue-50">
                  <span className="h-5 w-5 rounded-full bg-white/20 flex items-center justify-center text-xs shrink-0 mt-0.5">
                    ✓
                  </span>
                  <span>{benefit}</span>
                </li>
              ))}
            </ul>
          </div>

          <p className="text-xs text-blue-200">
            Need help? Contact your School CRM onboarding specialist.
          </p>
        </aside>
      )}

      {/* Right Main Area */}
      <main className="flex-1 flex flex-col min-h-screen p-4 sm:p-8 lg:p-12 justify-center items-center relative">
        <button
          type="button"
          onClick={toggleTheme}
          aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          className="fixed top-4 right-4 h-10 w-10 rounded-[10px] border border-[var(--border-color)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] flex items-center justify-center cursor-pointer transition-colors"
        >
          {isDark ? <SunIcon className="h-5 w-5" /> : <MoonIcon className="h-5 w-5" />}
        </button>

        <div className="w-full max-w-[640px]">
          {loading ? (
            <div className="rounded-[16px] border border-[var(--border-color)] bg-[var(--bg-card)] p-8 text-center shadow-[0_1px_3px_rgba(0,0,0,0.08)]">
              <p className="text-sm text-[var(--text-secondary)]">{MESSAGES.LOADING}</p>
            </div>
          ) : expiredError ? (
            <div
              className="rounded-[16px] border border-[var(--border-color)] bg-[var(--bg-card)] p-8 text-center space-y-4 shadow-[0_1px_3px_rgba(0,0,0,0.08)]"
              data-testid="onboarding-expired-card"
            >
              <div className="mx-auto h-12 w-12 rounded-full bg-[#EFF6FF] dark:bg-blue-900/30 text-[#1E40AF] dark:text-blue-300 flex items-center justify-center text-xl font-bold">
                !
              </div>
              <h2 className="text-lg font-bold text-[var(--text-primary)]">
                Onboarding Link Unavailable
              </h2>
              <p className="text-sm text-[var(--text-secondary)]">{expiredError}</p>
              <a
                href="/book-demo"
                className="inline-flex items-center justify-center h-[44px] px-6 rounded-[10px] bg-[#1E40AF] text-white text-sm font-semibold hover:bg-[#1E3A8A] transition-colors"
              >
                {MESSAGES.LEADS_BOOK_DEMO_BTN}
              </a>
            </div>
          ) : !otpVerified ? (
            <div
              className="rounded-[16px] border border-[var(--border-color)] bg-[var(--bg-card)] p-6 sm:p-8 space-y-6 shadow-[0_1px_3px_rgba(0,0,0,0.08)]"
              data-testid="onboarding-otp-gate"
            >
              <div className="space-y-1.5">
                <h2 className="text-xl font-bold text-[var(--text-primary)]">
                  {MESSAGES.ONBOARDING_OTP_TITLE}
                </h2>
                <p className="text-sm text-[var(--text-secondary)]">
                  {MESSAGES.ONBOARDING_OTP_SUBTITLE}
                </p>
                {school && school.maskedMobile && (
                  <p className="text-xs font-medium text-[var(--text-secondary)] pt-1">
                    Registered Mobile: <span className="text-[var(--text-primary)]">{school.maskedMobile}</span>
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={handleSendOtp}
                  disabled={otpBusy}
                  className="h-[44px] px-5 rounded-[10px] bg-[#1E40AF] text-white text-sm font-semibold hover:bg-[#1E3A8A] disabled:opacity-60 cursor-pointer transition-colors"
                >
                  {otpSent ? MESSAGES.ONBOARDING_OTP_RESEND : MESSAGES.ONBOARDING_OTP_SEND}
                </button>
                {devOtpHint && (
                  <span className="text-xs text-[var(--text-secondary)]">
                    Test OTP: <strong className="text-[var(--text-primary)]">{devOtpHint}</strong>
                  </span>
                )}
              </div>

              <form onSubmit={handleVerifyOtp} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                    6-Digit OTP *
                  </label>
                  <input
                    type="text"
                    maxLength={6}
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                    placeholder="Enter 6-digit OTP"
                    className={INPUT_CLASS}
                  />
                  {otpError && <p className="mt-1 text-xs text-[#DC2626]">{otpError}</p>}
                </div>

                <button
                  type="submit"
                  disabled={otpBusy}
                  className="w-full sm:w-auto h-[44px] px-6 rounded-[10px] bg-[#1E40AF] text-white text-sm font-semibold hover:bg-[#1E3A8A] disabled:opacity-60 cursor-pointer transition-colors"
                >
                  {MESSAGES.ONBOARDING_OTP_VERIFY}
                </button>
              </form>
            </div>
          ) : (
            <div className="rounded-[16px] border border-[var(--border-color)] bg-[var(--bg-card)] p-6 sm:p-8 space-y-6 shadow-[0_1px_3px_rgba(0,0,0,0.08)]">
              <OnboardingStepper
                currentStep={currentStep}
                maxCompletedStep={maxCompletedStep}
                onStepClick={(stepId) => setCurrentStep(stepId)}
              />

              {currentStep === 1 && (
                <form onSubmit={handleStep1Submit} className="space-y-4" data-testid="onboarding-step-1">
                  <h2 className="text-lg font-bold text-[var(--text-primary)]">
                    {MESSAGES.ONBOARDING_STEP_SCHOOL}
                  </h2>

                  <div>
                    <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                      School Name *
                    </label>
                    <input
                      type="text"
                      value={schoolName}
                      onChange={(e) => setSchoolName(e.target.value)}
                      placeholder="Enter school name"
                      className={INPUT_CLASS}
                    />
                    {fieldErrors.schoolName && (
                      <p className="mt-1 text-xs text-[#DC2626]">{fieldErrors.schoolName}</p>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                        City *
                      </label>
                      <input
                        type="text"
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        placeholder="Enter city"
                        className={INPUT_CLASS}
                      />
                      {fieldErrors.city && (
                        <p className="mt-1 text-xs text-[#DC2626]">{fieldErrors.city}</p>
                      )}
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                        Medium *
                      </label>
                      <select
                        value={medium}
                        onChange={(e) => setMedium(e.target.value)}
                        className={INPUT_CLASS}
                      >
                        {MEDIUM_OPTIONS.map((m) => (
                          <option key={m} value={m}>
                            {m}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                      Total Students *
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={totalStudents}
                      onChange={(e) => setTotalStudents(e.target.value)}
                      placeholder="Enter approximate student count"
                      className={INPUT_CLASS}
                    />
                    {fieldErrors.totalStudents && (
                      <p className="mt-1 text-xs text-[#DC2626]">{fieldErrors.totalStudents}</p>
                    )}
                  </div>

                  <div className="pt-2 flex justify-end">
                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full sm:w-auto h-[44px] px-6 rounded-[10px] bg-[#1E40AF] text-white text-sm font-semibold hover:bg-[#1E3A8A] disabled:opacity-60 cursor-pointer transition-colors"
                    >
                      {submitting ? MESSAGES.BTN_SAVING : MESSAGES.ONBOARDING_CONTINUE}
                    </button>
                  </div>
                </form>
              )}

              {currentStep === 2 && (
                <form onSubmit={handleStep2Submit} className="space-y-4" data-testid="onboarding-step-2">
                  <h2 className="text-lg font-bold text-[var(--text-primary)]">
                    {MESSAGES.ONBOARDING_STEP_ADMIN}
                  </h2>

                  <div>
                    <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                      Admin Name *
                    </label>
                    <input
                      type="text"
                      value={adminName}
                      onChange={(e) => setAdminName(e.target.value)}
                      placeholder="Enter admin full name"
                      className={INPUT_CLASS}
                    />
                    {fieldErrors.adminName && (
                      <p className="mt-1 text-xs text-[#DC2626]">{fieldErrors.adminName}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                      Mobile Number *
                    </label>
                    <input
                      type="tel"
                      maxLength={10}
                      value={adminMobile}
                      onChange={(e) => setAdminMobile(e.target.value.replace(/\D/g, ''))}
                      placeholder="Enter 10-digit mobile number"
                      className={INPUT_CLASS}
                    />
                    {fieldErrors.adminMobile && (
                      <p className="mt-1 text-xs text-[#DC2626]">{fieldErrors.adminMobile}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                      Password *
                    </label>
                    <input
                      type="password"
                      value={adminPassword}
                      onChange={(e) => setAdminPassword(e.target.value)}
                      placeholder="Minimum 6 characters"
                      className={INPUT_CLASS}
                    />
                    {fieldErrors.adminPassword && (
                      <p className="mt-1 text-xs text-[#DC2626]">{fieldErrors.adminPassword}</p>
                    )}
                  </div>

                  <div className="pt-2 flex flex-col-reverse sm:flex-row justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => setCurrentStep(1)}
                      className="h-[44px] px-5 rounded-[10px] border border-[var(--border-color)] text-sm font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
                    >
                      {MESSAGES.BTN_BACK}
                    </button>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="h-[44px] px-6 rounded-[10px] bg-[#1E40AF] text-white text-sm font-semibold hover:bg-[#1E3A8A] disabled:opacity-60 cursor-pointer transition-colors"
                    >
                      {submitting ? MESSAGES.BTN_SAVING : MESSAGES.ONBOARDING_CONTINUE}
                    </button>
                  </div>
                </form>
              )}

              {currentStep === 3 && (
                <form onSubmit={handleStep3Submit} className="space-y-4" data-testid="onboarding-step-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="text-lg font-bold text-[var(--text-primary)]">
                        {MESSAGES.ONBOARDING_STEP_CLASSES}
                      </h2>
                      <p className="text-xs text-[var(--text-secondary)]">
                        Sections A and B will be created automatically for each selected class.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedClasses(
                          selectedClasses.length === CLASS_OPTIONS.length ? [] : [...CLASS_OPTIONS]
                        )
                      }
                      className="text-xs font-semibold text-[#1E40AF] dark:text-blue-400 cursor-pointer"
                    >
                      {selectedClasses.length === CLASS_OPTIONS.length ? 'Clear All' : 'Select All'}
                    </button>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                    {CLASS_OPTIONS.map((cls) => {
                      const checked = selectedClasses.includes(cls);
                      return (
                        <label
                          key={cls}
                          className={`flex items-center justify-between p-3 rounded-[10px] border cursor-pointer transition-colors ${
                            checked
                              ? 'border-[#1E40AF] bg-[#EFF6FF] dark:bg-[#1E3A8A]/30'
                              : 'border-[var(--border-color)] bg-[var(--bg-surface)]'
                          }`}
                        >
                          <span className="flex items-center gap-2 text-sm font-medium">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleClassOption(cls)}
                              className="h-4 w-4 accent-[#1E40AF]"
                            />
                            {cls}
                          </span>
                          {checked && (
                            <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[#16A34A]/15 text-[#16A34A]">
                              A, B
                            </span>
                          )}
                        </label>
                      );
                    })}
                  </div>
                  {fieldErrors.classes && (
                    <p className="text-xs text-[#DC2626]">{fieldErrors.classes}</p>
                  )}

                  <div className="pt-2 flex flex-col-reverse sm:flex-row justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => setCurrentStep(2)}
                      className="h-[44px] px-5 rounded-[10px] border border-[var(--border-color)] text-sm font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
                    >
                      {MESSAGES.BTN_BACK}
                    </button>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="h-[44px] px-6 rounded-[10px] bg-[#1E40AF] text-white text-sm font-semibold hover:bg-[#1E3A8A] disabled:opacity-60 cursor-pointer transition-colors"
                    >
                      {submitting ? MESSAGES.BTN_SAVING : MESSAGES.ONBOARDING_CONTINUE}
                    </button>
                  </div>
                </form>
              )}

              {currentStep === 4 && (
                <div className="space-y-6" data-testid="onboarding-step-4">
                  <div>
                    <h2 className="text-lg font-bold text-[var(--text-primary)]">
                      {MESSAGES.ONBOARDING_STEP_INVITE}
                    </h2>
                    <p className="text-xs text-[var(--text-secondary)]">
                      Invite teachers via mobile number or import initial students. You can also skip this step.
                    </p>
                  </div>

                  {/* Teacher Invite */}
                  <div className="space-y-2.5 p-4 rounded-[12px] border border-[var(--border-color)] bg-[var(--bg-surface)]">
                    <label className="block text-xs font-semibold text-[var(--text-primary)]">
                      Invite Teachers (Mobile Number)
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="tel"
                        maxLength={10}
                        value={teacherMobileInput}
                        onChange={(e) => setTeacherMobileInput(e.target.value.replace(/\D/g, ''))}
                        placeholder="Enter 10-digit teacher mobile"
                        className={INPUT_CLASS}
                      />
                      <button
                        type="button"
                        onClick={handleAddTeacherMobile}
                        className="h-[44px] px-4 rounded-[10px] bg-[#1E40AF] text-white text-sm font-semibold shrink-0 cursor-pointer"
                      >
                        {MESSAGES.BTN_ADD}
                      </button>
                    </div>
                    {fieldErrors.teacherMobile && (
                      <p className="text-xs text-[#DC2626]">{fieldErrors.teacherMobile}</p>
                    )}
                    {teacherMobiles.length > 0 && (
                      <div className="flex flex-wrap gap-2 pt-1">
                        {teacherMobiles.map((m) => (
                          <span
                            key={m}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-[#EFF6FF] text-[#1E40AF] border border-[#1E40AF]/20"
                          >
                            {m}
                            <button
                              type="button"
                              onClick={() =>
                                setTeacherMobiles((prev) => prev.filter((item) => item !== m))
                              }
                              className="text-xs font-bold cursor-pointer"
                            >
                              ×
                            </button>
                          </span>
                        ))}
                      </div>
                    )}
                    {generatedInvites.length > 0 && (
                      <p className="text-xs text-[#16A34A]">
                        {generatedInvites.length} teacher invite link(s) generated.
                      </p>
                    )}
                  </div>

                  {/* Student CSV + Manual */}
                  <div className="space-y-3 p-4 rounded-[12px] border border-[var(--border-color)] bg-[var(--bg-surface)]">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label className="text-xs font-semibold text-[var(--text-primary)]">
                        Import Students (CSV or Manual)
                      </label>
                      <label className="text-xs font-semibold text-[#1E40AF] dark:text-blue-400 cursor-pointer">
                        Upload CSV
                        <input
                          type="file"
                          accept=".csv"
                          onChange={handleCsvUpload}
                          className="hidden"
                        />
                      </label>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <input
                        type="text"
                        value={manualStudent.student_name}
                        onChange={(e) =>
                          setManualStudent((p) => ({ ...p, student_name: e.target.value }))
                        }
                        placeholder="Student Name"
                        className={INPUT_CLASS}
                      />
                      <input
                        type="text"
                        value={manualStudent.parent_name}
                        onChange={(e) =>
                          setManualStudent((p) => ({ ...p, parent_name: e.target.value }))
                        }
                        placeholder="Parent Name"
                        className={INPUT_CLASS}
                      />
                      <input
                        type="tel"
                        maxLength={10}
                        value={manualStudent.mobile}
                        onChange={(e) =>
                          setManualStudent((p) => ({
                            ...p,
                            mobile: e.target.value.replace(/\D/g, ''),
                          }))
                        }
                        placeholder="Parent Mobile (10 digits)"
                        className={INPUT_CLASS}
                      />
                      <div className="flex gap-2">
                        <select
                          value={manualStudent.class_name}
                          onChange={(e) =>
                            setManualStudent((p) => ({ ...p, class_name: e.target.value }))
                          }
                          className={INPUT_CLASS}
                        >
                          {CLASS_OPTIONS.map((c) => (
                            <option key={c} value={c}>
                              {c}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={handleAddManualStudent}
                          className="h-[44px] px-4 rounded-[10px] border border-[#1E40AF] text-[#1E40AF] dark:text-blue-300 text-sm font-semibold shrink-0 cursor-pointer"
                        >
                          {MESSAGES.BTN_ADD}
                        </button>
                      </div>
                    </div>
                    {fieldErrors.manualStudent && (
                      <p className="text-xs text-[#DC2626]">{fieldErrors.manualStudent}</p>
                    )}
                    {studentsList.length > 0 && (
                      <p className="text-xs text-[#16A34A] font-medium">
                        {studentsList.length} student(s) ready to import.
                      </p>
                    )}
                  </div>

                  <div className="pt-2 flex flex-col-reverse sm:flex-row justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => completeOnboarding(true)}
                      disabled={submitting}
                      className="h-[44px] px-5 rounded-[10px] border border-[var(--border-color)] text-sm font-semibold text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] cursor-pointer"
                      data-testid="onboarding-skip-btn"
                    >
                      {MESSAGES.ONBOARDING_SKIP}
                    </button>
                    <button
                      type="button"
                      onClick={() => completeOnboarding(false)}
                      disabled={submitting}
                      className="h-[44px] px-6 rounded-[10px] bg-[#1E40AF] text-white text-sm font-semibold hover:bg-[#1E3A8A] disabled:opacity-60 cursor-pointer transition-colors"
                      data-testid="onboarding-finish-btn"
                    >
                      {submitting ? MESSAGES.BTN_SAVING : MESSAGES.ONBOARDING_FINISH}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </main>

      <Toast
        open={toast.open}
        title={toast.title}
        subtitle={toast.subtitle}
        tone={toast.tone}
        canRetry={toast.canRetry}
        onRetry={loadOnboarding}
        onClose={() => setToast((prev) => ({ ...prev, open: false }))}
      />
    </div>
  );
}
