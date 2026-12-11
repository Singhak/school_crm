import React, { useEffect, useState } from 'react';
import Toast from '../components/Toast';
import { MoonIcon, SunIcon } from '../components/Icons';
import { useTheme } from '../context/ThemeContext';
import { MESSAGES } from '../constants/messages';
import {
  demoLogin,
  firebaseVerify,
  getDemoStatus,
  googleLogin,
  sendOtp,
  verifyOtp,
} from '../services/authService';
import {
  isFirebaseClientConfigured,
  sendFirebasePhoneOtp,
  signInWithFirebaseGoogle,
} from '../services/firebase';
import {
  SERVER_ERROR_MSG,
  SESSION_EXPIRED_KEY,
  SESSION_EXPIRED_MSG,
} from '../services/api';

const INPUT_CLASS =
  'w-full h-[44px] rounded-[10px] border border-[var(--border-color)] bg-[var(--bg-surface)] px-3.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:bg-[var(--bg-card)] focus:border-[var(--primary)] focus:ring-1 focus:ring-[var(--primary)]';

function GoogleIcon() {
  return (
    <svg className="w-[18px] h-[18px] shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
      />
    </svg>
  );
}

const DEMO_ROLES = [
  { role: 'Receptionist', name: 'Ritu Verma' },
  { role: 'Teacher', name: 'Priya Sharma' },
  { role: 'Parent', name: 'Anil Singh' },
  { role: 'Accountant', name: 'Suresh Gupta' },
  { role: 'Principal', name: 'Meena Iyer' },
  { role: 'Owner', name: 'Rajesh Singh' },
];

export default function Login() {
  const { isDark, toggleTheme } = useTheme();
  const [mobile, setMobile] = useState(() => {
    try {
      return window.localStorage.getItem('last_mobile') || '';
    } catch {
      return '';
    }
  });
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otpMode, setOtpMode] = useState('firebase');
  const [firebaseConfirmation, setFirebaseConfirmation] = useState(null);
  const [fallbackCountdown, setFallbackCountdown] = useState(0);
  const [pendingFirebaseIdToken, setPendingFirebaseIdToken] = useState('');
  const [mobileError, setMobileError] = useState('');
  const [otpError, setOtpError] = useState('');
  const [sendingOtp, setSendingOtp] = useState(false);
  const [verifyingOtp, setVerifyingOtp] = useState(false);
  const [googleModalOpen, setGoogleModalOpen] = useState(false);
  const [googleEmail, setGoogleEmail] = useState('');
  const [googleName, setGoogleName] = useState('');
  const [googleEmailError, setGoogleEmailError] = useState('');
  const [googleLoading, setGoogleLoading] = useState(false);
  const [pendingGoogleProfile, setPendingGoogleProfile] = useState(null);
  const [googleMobile, setGoogleMobile] = useState('');
  const [googleMobileError, setGoogleMobileError] = useState('');
  const [demoLoadingRole, setDemoLoadingRole] = useState('');
  const [demoLoginEnabled, setDemoLoginEnabled] = useState(
    import.meta.env.VITE_ENABLE_DEMO_LOGIN !== 'false'
  );
  const [lastAction, setLastAction] = useState(null);

  const [toastState, setToastState] = useState({
    open: false,
    title: '',
    subtitle: '',
    tone: 'warning',
    canRetry: false,
  });

  useEffect(() => {
    if (import.meta.env.VITE_ENABLE_DEMO_LOGIN === 'false') {
      setDemoLoginEnabled(false);
      return;
    }
    getDemoStatus()
      .then((res) => {
        if (res && res.data && res.data.enabled === false) {
          setDemoLoginEnabled(false);
        }
      })
      .catch(() => {
        // Keep env default if status check fails
      });
  }, []);

  useEffect(() => {
    try {
      const expiredMsg = window.sessionStorage.getItem(SESSION_EXPIRED_KEY);
      if (expiredMsg) {
        window.sessionStorage.removeItem(SESSION_EXPIRED_KEY);
        setToastState({
          open: true,
          title: expiredMsg || SESSION_EXPIRED_MSG,
          subtitle: MESSAGES.AUTH_LOGIN_SUBTITLE,
          tone: 'warning',
          canRetry: false,
        });
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  useEffect(() => {
    if (import.meta.env.VITE_ENABLE_DEMO_LOGIN === 'false') {
      setDemoLoginEnabled(false);
      return;
    }
    getDemoStatus()
      .then((res) => {
        if (res && res.data && res.data.enabled === false) {
          setDemoLoginEnabled(false);
        }
      })
      .catch(() => {
        // Keep env default if status check fails
      });
  }, []);

  useEffect(() => {
    if (!otpSent || otpMode !== 'firebase' || fallbackCountdown <= 0) return undefined;
    const timer = window.setInterval(() => {
      setFallbackCountdown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [otpSent, otpMode, fallbackCountdown]);

  function validateMobile(value) {
    const trimmed = String(value || '').trim();
    return /^\d{10}$/.test(trimmed);
  }

  async function requestOtp(modeOverride) {
    const trimmedMobile = mobile.trim();
    if (!validateMobile(trimmedMobile)) {
      setMobileError(MESSAGES.OTP_MOBILE_INVALID);
      return;
    }

    const useFirebase =
      modeOverride !== 'whatsapp' && isFirebaseClientConfigured();

    setMobileError('');
    setOtpError('');
    setLastAction(modeOverride === 'whatsapp' ? 'send-whatsapp' : 'send');
    setSendingOtp(true);

    try {
      if (useFirebase) {
        const confirmation = await sendFirebasePhoneOtp(trimmedMobile, 'recaptcha-container');
        setFirebaseConfirmation(confirmation);
        setOtpMode('firebase');
        setFallbackCountdown(60);
      } else {
        await sendOtp(trimmedMobile);
        setFirebaseConfirmation(null);
        setOtpMode('whatsapp');
        setFallbackCountdown(0);
      }
      setOtpSent(true);
      setOtp('');
      setToastState({
        open: true,
        title: MESSAGES.OTP_SENT_TOAST,
        subtitle: useFirebase
          ? MESSAGES.OTP_SENT_SUBTITLE
          : MESSAGES.OTP_SENT_WHATSAPP_SUBTITLE,
        tone: 'success',
        canRetry: false,
      });
    } catch (err) {
      if (useFirebase) {
        setFallbackCountdown(0);
      }
      if (err && err.isNetworkError) {
        setToastState({
          open: true,
          title: SERVER_ERROR_MSG,
          subtitle: MESSAGES.SERVER_RETRY_SUBTITLE,
          tone: 'error',
          canRetry: true,
        });
      } else {
        setMobileError((err && err.message) || MESSAGES.SAVE_FAILED);
      }
    } finally {
      setSendingOtp(false);
    }
  }

  async function submitVerifyOtp() {
    const trimmedMobile = mobile.trim();
    const trimmedOtp = otp.trim();

    if (!validateMobile(trimmedMobile)) {
      setMobileError(MESSAGES.OTP_MOBILE_INVALID);
      return;
    }
    if (!/^\d{6}$/.test(trimmedOtp)) {
      setOtpError(MESSAGES.OTP_REQUIRED);
      return;
    }

    setMobileError('');
    setOtpError('');
    setLastAction('verify');
    setVerifyingOtp(true);

    try {
      let data = {};
      if (otpMode === 'firebase' && firebaseConfirmation) {
        const credential = await firebaseConfirmation.confirm(trimmedOtp);
        const idToken = await credential.user.getIdToken();
        const res = await firebaseVerify(idToken);
        data = (res && res.data) || {};
      } else {
        const res = await verifyOtp(trimmedMobile, trimmedOtp);
        data = (res && res.data) || {};
      }

      if (!data.token) {
        setOtpError(MESSAGES.AUTH_TOKEN_MISSING);
        return;
      }

      completeAuthRedirect(data);
    } catch (err) {
      if (err && err.isNetworkError) {
        setToastState({
          open: true,
          title: SERVER_ERROR_MSG,
          subtitle: MESSAGES.SERVER_RETRY_SUBTITLE,
          tone: 'error',
          canRetry: true,
        });
      } else {
        setOtpError((err && err.message) || MESSAGES.SAVE_FAILED);
      }
    } finally {
      setVerifyingOtp(false);
    }
  }

  function handleSendOtpSubmit(e) {
    e.preventDefault();
    if (sendingOtp) return;
    requestOtp();
  }

  function handleVerifyOtpSubmit(e) {
    e.preventDefault();
    if (verifyingOtp) return;
    submitVerifyOtp();
  }

  function handleChangeMobile() {
    setOtpSent(false);
    setOtp('');
    setOtpError('');
    setMobileError('');
  }

  function completeAuthRedirect(data) {
    try {
      window.localStorage.setItem('token', data.token);
      if (data.refreshToken) {
        window.localStorage.setItem('refreshToken', data.refreshToken);
      }
      if (data.user) {
        window.localStorage.setItem('user', JSON.stringify(data.user));
        if (data.user.mobile) {
          window.localStorage.setItem('last_mobile', data.user.mobile);
        }
      }
      if (data.school) {
        window.localStorage.setItem('school', JSON.stringify(data.school));
      } else {
        window.localStorage.removeItem('school');
      }
      if (data.onboardingComplete === false && data.onboardingToken) {
        window.localStorage.setItem('onboarding_token', data.onboardingToken);
      } else {
        window.localStorage.removeItem('onboarding_token');
      }
    } catch {
      // Ignore storage errors
    }

    if (data.onboardingComplete === false) {
      const target = data.onboardingToken
        ? `/onboarding?token=${encodeURIComponent(data.onboardingToken)}`
        : '/onboarding';
      window.location.replace(target);
      return;
    }

    window.location.replace(data.redirectTo || '/dashboard');
  }

  async function handleDemoLogin(role) {
    if (demoLoadingRole) return;
    setDemoLoadingRole(role);
    setLastAction('demo');
    try {
      try {
        window.localStorage.removeItem('token');
        window.localStorage.removeItem('refreshToken');
        window.localStorage.removeItem('user');
        window.localStorage.removeItem('school');
      } catch {
        // Ignore storage errors
      }
      const res = await demoLogin(role);
      const data = (res && res.data) || {};
      if (!data.token) {
        setToastState({
          open: true,
          title: MESSAGES.AUTH_TOKEN_MISSING,
          subtitle: MESSAGES.AUTH_LOGIN_SUBTITLE,
          tone: 'error',
          canRetry: false,
        });
        return;
      }
      completeAuthRedirect(data);
    } catch (err) {
      if (err && err.isNetworkError) {
        setToastState({
          open: true,
          title: SERVER_ERROR_MSG,
          subtitle: MESSAGES.SERVER_RETRY_SUBTITLE,
          tone: 'error',
          canRetry: true,
        });
      } else {
        setToastState({
          open: true,
          title: (err && err.message) || MESSAGES.AUTH_INVALID_CREDENTIALS,
          subtitle: MESSAGES.AUTH_LOGIN_SUBTITLE,
          tone: 'error',
          canRetry: false,
        });
      }
    } finally {
      setDemoLoadingRole('');
    }
  }

  async function handleOpenGoogleAuth() {
    setGoogleEmailError('');
    setGoogleMobileError('');
    if (!isFirebaseClientConfigured()) {
      setGoogleModalOpen(true);
      return;
    }

    setLastAction('google');
    setGoogleLoading(true);
    try {
      const { idToken } = await signInWithFirebaseGoogle();
      const res = await firebaseVerify(idToken);
      const data = (res && res.data) || {};

      if (data.needsMobile) {
        setPendingFirebaseIdToken(idToken);
        setPendingGoogleProfile(data.firebaseProfile || {});
        setGoogleMobile('');
        setGoogleMobileError('');
        return;
      }

      if (!data.token) {
        setToastState({
          open: true,
          title: MESSAGES.AUTH_TOKEN_MISSING,
          subtitle: MESSAGES.AUTH_LOGIN_SUBTITLE,
          tone: 'error',
          canRetry: false,
        });
        return;
      }

      completeAuthRedirect(data);
    } catch (err) {
      if (err && err.isNetworkError) {
        setToastState({
          open: true,
          title: SERVER_ERROR_MSG,
          subtitle: MESSAGES.SERVER_RETRY_SUBTITLE,
          tone: 'error',
          canRetry: true,
        });
      } else {
        setToastState({
          open: true,
          title: (err && err.message) || MESSAGES.SAVE_FAILED,
          subtitle: MESSAGES.AUTH_LOGIN_SUBTITLE,
          tone: 'error',
          canRetry: false,
        });
      }
    } finally {
      setGoogleLoading(false);
    }
  }

  async function submitGoogleAuth(e) {
    if (e && e.preventDefault) e.preventDefault();
    const trimmedEmail = googleEmail.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setGoogleEmailError(MESSAGES.GOOGLE_EMAIL_INVALID);
      return;
    }

    setGoogleEmailError('');
    setLastAction('google');
    setGoogleLoading(true);

    try {
      const res = await googleLogin({
        email: trimmedEmail,
        name: googleName.trim(),
      });
      const data = (res && res.data) || {};

      if (data.needsMobile) {
        setPendingGoogleProfile(
          data.googleProfile || { email: trimmedEmail, name: googleName.trim() }
        );
        setGoogleModalOpen(false);
        setGoogleMobile('');
        setGoogleMobileError('');
        return;
      }

      if (!data.token) {
        setGoogleEmailError(MESSAGES.AUTH_TOKEN_MISSING);
        return;
      }

      completeAuthRedirect(data);
    } catch (err) {
      if (err && err.isNetworkError) {
        setToastState({
          open: true,
          title: SERVER_ERROR_MSG,
          subtitle: MESSAGES.SERVER_RETRY_SUBTITLE,
          tone: 'error',
          canRetry: true,
        });
      } else {
        setGoogleEmailError((err && err.message) || MESSAGES.SAVE_FAILED);
      }
    } finally {
      setGoogleLoading(false);
    }
  }

  async function submitGoogleMobile(e) {
    if (e && e.preventDefault) e.preventDefault();
    const trimmedMobile = googleMobile.trim();
    if (!validateMobile(trimmedMobile)) {
      setGoogleMobileError(MESSAGES.OTP_MOBILE_INVALID);
      return;
    }

    setGoogleMobileError('');
    setLastAction('google-mobile');
    setGoogleLoading(true);

    try {
      const res = pendingFirebaseIdToken
        ? await firebaseVerify(pendingFirebaseIdToken, { mobile: trimmedMobile })
        : await googleLogin({
            ...(pendingGoogleProfile || {}),
            mobile: trimmedMobile,
          });
      const data = (res && res.data) || {};
      if (!data.token) {
        setGoogleMobileError(MESSAGES.AUTH_TOKEN_MISSING);
        return;
      }
      completeAuthRedirect(data);
    } catch (err) {
      if (err && err.isNetworkError) {
        setToastState({
          open: true,
          title: SERVER_ERROR_MSG,
          subtitle: MESSAGES.SERVER_RETRY_SUBTITLE,
          tone: 'error',
          canRetry: true,
        });
      } else {
        setGoogleMobileError((err && err.message) || MESSAGES.SAVE_FAILED);
      }
    } finally {
      setGoogleLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[var(--bg-app)] text-[var(--text-primary)] flex flex-col justify-center items-center p-4 transition-colors duration-200">
      <div className="fixed top-4 left-4">
        <button
          type="button"
          onClick={toggleTheme}
          aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          className="h-10 w-10 rounded-[10px] border border-[var(--border-color)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] flex items-center justify-center cursor-pointer transition-colors"
        >
          {isDark ? (
            <SunIcon className="w-[18px] h-[18px] text-amber-400" />
          ) : (
            <MoonIcon className="w-[18px] h-[18px]" />
          )}
        </button>
      </div>

      <div className="w-full max-w-md bg-[var(--bg-card)] rounded-2xl border border-[var(--border-color)] shadow-sm p-6 sm:p-8">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-[10px] bg-[var(--primary)] text-white flex items-center justify-center font-bold text-sm shrink-0">
            SC
          </div>
          <div>
            <h1 className="text-xl font-bold text-[var(--text-primary)] leading-tight">
              School CRM
            </h1>
            <p className="text-xs text-[var(--text-muted)]">{MESSAGES.OTP_LOGIN_SUBTITLE}</p>
          </div>
        </div>

        <form
          onSubmit={otpSent ? handleVerifyOtpSubmit : handleSendOtpSubmit}
          className="space-y-4"
          noValidate
        >
          <div>
            <div className="flex items-center justify-between mb-1">
              <label
                htmlFor="login-mobile"
                className="block text-xs font-medium text-[var(--text-secondary)]"
              >
                {MESSAGES.OTP_MOBILE_LABEL} <span className="text-red-500">*</span>
              </label>
              {otpSent ? (
                <button
                  type="button"
                  onClick={handleChangeMobile}
                  className="text-xs font-medium text-[var(--primary)] hover:underline cursor-pointer"
                >
                  {MESSAGES.OTP_CHANGE_MOBILE}
                </button>
              ) : null}
            </div>
            <input
              id="login-mobile"
              type="tel"
              inputMode="numeric"
              maxLength={10}
              disabled={otpSent}
              className={`${INPUT_CLASS} ${otpSent ? 'opacity-70 cursor-not-allowed' : ''}`}
              value={mobile}
              onChange={(e) => {
                setMobile(e.target.value);
                if (mobileError) setMobileError('');
              }}
              placeholder={MESSAGES.OTP_MOBILE_PLACEHOLDER}
              autoComplete="tel-national"
            />
            {mobileError ? (
              <p className="text-xs text-red-500 mt-1" role="alert">
                {mobileError}
              </p>
            ) : null}
          </div>

          {!otpSent ? (
            <button
              type="submit"
              disabled={sendingOtp}
              className="w-full h-[44px] rounded-[10px] bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-white text-sm font-semibold disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer transition-colors"
            >
              {sendingOtp ? MESSAGES.OTP_SENDING_BUTTON : MESSAGES.OTP_SEND_BUTTON}
            </button>
          ) : (
            <>
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label
                    htmlFor="login-otp"
                    className="block text-xs font-medium text-[var(--text-secondary)]"
                  >
                    {MESSAGES.OTP_INPUT_LABEL} <span className="text-red-500">*</span>
                  </label>
                  <button
                    type="button"
                    onClick={requestOtp}
                    disabled={sendingOtp}
                    className="text-xs font-medium text-[var(--primary)] hover:underline disabled:opacity-50 cursor-pointer"
                  >
                    {sendingOtp ? MESSAGES.OTP_SENDING_BUTTON : MESSAGES.OTP_RESEND_BUTTON}
                  </button>
                </div>
                <input
                  id="login-otp"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  className={INPUT_CLASS}
                  value={otp}
                  onChange={(e) => {
                    setOtp(e.target.value);
                    if (otpError) setOtpError('');
                  }}
                  placeholder={MESSAGES.OTP_INPUT_PLACEHOLDER}
                  autoComplete="one-time-code"
                />
                {otpError ? (
                  <p className="text-xs text-red-500 mt-1" role="alert">
                    {otpError}
                  </p>
                ) : null}
              </div>

              <button
                type="submit"
                disabled={verifyingOtp}
                className="w-full h-[44px] rounded-[10px] bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-white text-sm font-semibold disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer transition-colors"
              >
                {verifyingOtp ? MESSAGES.OTP_VERIFYING_BUTTON : MESSAGES.OTP_VERIFY_BUTTON}
              </button>
            </>
          )}
        </form>

        <div className="my-5 flex items-center gap-3">
          <div className="h-px flex-1 bg-[var(--border-color)]" />
          <span className="text-xs font-medium text-[var(--text-muted)]">
            {MESSAGES.OTP_OR_DIVIDER}
          </span>
          <div className="h-px flex-1 bg-[var(--border-color)]" />
        </div>

        <button
          type="button"
          onClick={handleOpenGoogleAuth}
          disabled={googleLoading}
          className="w-full h-[44px] rounded-[10px] border border-[var(--border-color)] bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] text-sm font-medium flex items-center justify-center gap-2.5 disabled:opacity-50 cursor-pointer transition-colors"
        >
          <GoogleIcon />
          <span>{googleLoading ? MESSAGES.GOOGLE_SIGNING_IN : MESSAGES.OTP_GOOGLE_BUTTON}</span>
        </button>

        {otpMode !== 'whatsapp' ? (
          <div className="mt-4 text-center">
            {otpSent && fallbackCountdown > 0 ? (
              <p className="text-xs text-[var(--text-muted)]">
                {MESSAGES.OTP_WHATSAPP_FALLBACK_WAIT} {fallbackCountdown}s
              </p>
            ) : (
              <button
                type="button"
                onClick={() => requestOtp('whatsapp')}
                disabled={sendingOtp}
                className="text-xs font-medium text-[var(--primary)] hover:underline disabled:opacity-50 cursor-pointer"
              >
                {MESSAGES.OTP_WHATSAPP_FALLBACK_BTN}
              </button>
            )}
          </div>
        ) : null}

        <div id="recaptcha-container" />

        {demoLoginEnabled ? (
          <div className="mt-5 pt-4 border-t border-[var(--border-color)]">
            <div className="flex items-center justify-between gap-2 mb-2.5">
              <span className="text-xs font-semibold text-[var(--text-secondary)]">
                {MESSAGES.DEMO_LOGIN_TITLE}
              </span>
              <span className="text-[11px] text-[var(--text-muted)]">
                One-click role preview
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {DEMO_ROLES.map((item) => {
                const isBusy = demoLoadingRole === item.role;
                return (
                  <button
                    key={item.role}
                    type="button"
                    onClick={() => handleDemoLogin(item.role)}
                    disabled={Boolean(demoLoadingRole)}
                    className="px-3 py-2 rounded-[10px] border border-[var(--border-color)] bg-[var(--bg-surface)] hover:border-[var(--primary)] hover:bg-[var(--bg-hover)] text-left disabled:opacity-50 cursor-pointer transition-colors"
                  >
                    <div className="text-xs font-semibold text-[var(--text-primary)]">
                      {isBusy ? 'Signing in...' : item.role}
                    </div>
                    <div className="text-[11px] text-[var(--text-muted)] truncate">
                      {item.name}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}

        <p className="mt-5 text-center text-xs text-[var(--text-muted)]">
          {MESSAGES.OTP_NO_SIGNUP_NOTE}{' '}
          <a href="/book-demo" className="text-[var(--primary)] font-medium hover:underline">
            {MESSAGES.OTP_BOOK_DEMO_LINK}
          </a>
        </p>
      </div>

      {googleModalOpen ? (
        <div
          className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="google-modal-title"
        >
          <div className="w-full max-w-sm bg-[var(--bg-card)] rounded-2xl border border-[var(--border-color)] shadow-lg p-6">
            <div className="flex items-center gap-2.5 mb-2">
              <GoogleIcon />
              <h2
                id="google-modal-title"
                className="text-base font-bold text-[var(--text-primary)]"
              >
                {MESSAGES.GOOGLE_MODAL_TITLE}
              </h2>
            </div>
            <p className="text-xs text-[var(--text-muted)] mb-4">
              {MESSAGES.GOOGLE_MODAL_SUBTITLE}
            </p>
            <form onSubmit={submitGoogleAuth} className="space-y-3.5" noValidate>
              <div>
                <label
                  htmlFor="google-email"
                  className="block text-xs font-medium text-[var(--text-secondary)] mb-1"
                >
                  {MESSAGES.GOOGLE_EMAIL_LABEL} <span className="text-red-500">*</span>
                </label>
                <input
                  id="google-email"
                  type="email"
                  className={INPUT_CLASS}
                  value={googleEmail}
                  onChange={(e) => {
                    setGoogleEmail(e.target.value);
                    if (googleEmailError) setGoogleEmailError('');
                  }}
                  placeholder={MESSAGES.GOOGLE_EMAIL_PLACEHOLDER}
                  autoFocus
                />
                {googleEmailError ? (
                  <p className="text-xs text-red-500 mt-1" role="alert">
                    {googleEmailError}
                  </p>
                ) : null}
              </div>

              <div>
                <label
                  htmlFor="google-name"
                  className="block text-xs font-medium text-[var(--text-secondary)] mb-1"
                >
                  {MESSAGES.GOOGLE_NAME_LABEL}
                </label>
                <input
                  id="google-name"
                  type="text"
                  className={INPUT_CLASS}
                  value={googleName}
                  onChange={(e) => setGoogleName(e.target.value)}
                  placeholder={MESSAGES.GOOGLE_NAME_PLACEHOLDER}
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setGoogleModalOpen(false)}
                  className="h-[40px] px-4 rounded-[10px] border border-[var(--border-color)] text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] cursor-pointer"
                >
                  {MESSAGES.BTN_CANCEL}
                </button>
                <button
                  type="submit"
                  disabled={googleLoading}
                  className="h-[40px] px-4 rounded-[10px] bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-white text-sm font-semibold disabled:opacity-50 cursor-pointer"
                >
                  {googleLoading ? MESSAGES.GOOGLE_SIGNING_IN : MESSAGES.GOOGLE_ALLOW_BUTTON}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {pendingGoogleProfile ? (
        <div
          className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="google-mobile-title"
        >
          <div className="w-full max-w-sm bg-[var(--bg-card)] rounded-2xl border border-[var(--border-color)] shadow-lg p-6">
            <h2
              id="google-mobile-title"
              className="text-base font-bold text-[var(--text-primary)] mb-1"
            >
              {MESSAGES.GOOGLE_MOBILE_TITLE}
            </h2>
            <p className="text-xs text-[var(--text-muted)] mb-4">
              {MESSAGES.GOOGLE_MOBILE_SUBTITLE}
            </p>
            <form onSubmit={submitGoogleMobile} className="space-y-4" noValidate>
              <div>
                <label
                  htmlFor="google-mobile-input"
                  className="block text-xs font-medium text-[var(--text-secondary)] mb-1"
                >
                  {MESSAGES.OTP_MOBILE_LABEL} <span className="text-red-500">*</span>
                </label>
                <input
                  id="google-mobile-input"
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  className={INPUT_CLASS}
                  value={googleMobile}
                  onChange={(e) => {
                    setGoogleMobile(e.target.value);
                    if (googleMobileError) setGoogleMobileError('');
                  }}
                  placeholder={MESSAGES.OTP_MOBILE_PLACEHOLDER}
                  autoFocus
                />
                {googleMobileError ? (
                  <p className="text-xs text-red-500 mt-1" role="alert">
                    {googleMobileError}
                  </p>
                ) : null}
              </div>

              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setPendingGoogleProfile(null)}
                  className="h-[40px] px-4 rounded-[10px] border border-[var(--border-color)] text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] cursor-pointer"
                >
                  {MESSAGES.BTN_CANCEL}
                </button>
                <button
                  type="submit"
                  disabled={googleLoading}
                  className="h-[40px] px-4 rounded-[10px] bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-white text-sm font-semibold disabled:opacity-50 cursor-pointer"
                >
                  {googleLoading
                    ? MESSAGES.GOOGLE_MOBILE_SAVING_BUTTON
                    : MESSAGES.GOOGLE_MOBILE_SAVE_BUTTON}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      <Toast
        open={toastState.open}
        title={toastState.title}
        subtitle={toastState.subtitle}
        tone={toastState.tone}
        onRetry={
          toastState.canRetry
            ? lastAction === 'verify'
              ? submitVerifyOtp
              : lastAction === 'google'
              ? submitGoogleAuth
              : lastAction === 'google-mobile'
              ? submitGoogleMobile
              : requestOtp
            : undefined
        }
        onClose={() => setToastState((prev) => ({ ...prev, open: false }))}
      />
    </div>
  );
}
