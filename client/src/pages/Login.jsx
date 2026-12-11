import React, { useEffect, useState } from 'react';
import Toast from '../components/Toast';
import { MoonIcon, SunIcon } from '../components/Icons';
import { useTheme } from '../context/ThemeContext';
import { MESSAGES } from '../constants/messages';
import api, {
  SERVER_ERROR_MSG,
  SESSION_EXPIRED_KEY,
  SESSION_EXPIRED_MSG,
} from '../services/api';

const INPUT_CLASS =
  'w-full h-[44px] rounded-[10px] border border-[var(--border-color)] bg-[var(--bg-surface)] px-3.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:bg-[var(--bg-card)] focus:border-[var(--primary)] focus:ring-1 focus:ring-[var(--primary)]';

export default function Login() {
  const { isDark, toggleTheme } = useTheme();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [toastState, setToastState] = useState({
    open: false,
    title: '',
    subtitle: '',
    tone: 'warning',
    canRetry: false,
  });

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

  async function attemptLogin() {
    setFormError('');
    setSubmitting(true);
    try {
      const base = api.API_ORIGIN.replace(/\/$/, '');
      const res = await fetch(`${base}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: identifier.trim(),
          mobile: identifier.trim(),
          password,
        }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || (json && json.success === false)) {
        const msg =
          (json && json.error && json.error.message) ||
          (json && json.message) ||
          MESSAGES.AUTH_INVALID_CREDENTIALS;
        setFormError(msg);
        return;
      }

      const token = (json && json.data && json.data.token) || (json && json.token);
      if (token) {
        window.localStorage.setItem('token', token);
        window.location.href = '/';
        return;
      }
      setFormError(MESSAGES.AUTH_TOKEN_MISSING);
    } catch {
      setToastState({
        open: true,
        title: SERVER_ERROR_MSG,
        subtitle: MESSAGES.SERVER_RETRY_SUBTITLE,
        tone: 'error',
        canRetry: true,
      });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (submitting) return;

    const nextErrors = {};
    if (!identifier.trim()) {
      nextErrors.identifier = MESSAGES.AUTH_IDENTIFIER_REQUIRED;
    }
    if (!password) {
      nextErrors.password = MESSAGES.AUTH_PASSWORD_REQUIRED;
    }
    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      return;
    }

    setFieldErrors({});
    await attemptLogin();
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
            <p className="text-xs text-[var(--text-muted)]">Admin Portal Login</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div>
            <label
              htmlFor="login-identifier"
              className="block text-sm font-medium text-[var(--text-secondary)] mb-1"
            >
              Mobile / Email <span className="text-red-500">*</span>
            </label>
            <input
              id="login-identifier"
              type="text"
              className={INPUT_CLASS}
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder={MESSAGES.AUTH_IDENTIFIER_PLACEHOLDER}
              autoComplete="username"
            />
            {fieldErrors.identifier ? (
              <p className="text-xs text-red-500 mt-1" role="alert">
                {fieldErrors.identifier}
              </p>
            ) : null}
          </div>

          <div>
            <label
              htmlFor="login-password"
              className="block text-sm font-medium text-[var(--text-secondary)] mb-1"
            >
              Password <span className="text-red-500">*</span>
            </label>
            <input
              id="login-password"
              type="password"
              className={INPUT_CLASS}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={MESSAGES.AUTH_PASSWORD_PLACEHOLDER}
              autoComplete="current-password"
            />
            {fieldErrors.password ? (
              <p className="text-xs text-red-500 mt-1" role="alert">
                {fieldErrors.password}
              </p>
            ) : null}
          </div>

          {formError ? (
            <p className="text-xs text-red-500 font-medium" role="alert">
              {formError}
            </p>
          ) : null}

          <button
            type="submit"
            disabled={submitting}
            className="w-full h-[44px] rounded-[10px] bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-white text-sm font-semibold disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer transition-colors"
          >
            {submitting ? MESSAGES.AUTH_LOGGING_IN : MESSAGES.AUTH_LOGIN_BUTTON}
          </button>
        </form>
      </div>

      <Toast
        open={toastState.open}
        title={toastState.title}
        subtitle={toastState.subtitle}
        tone={toastState.tone}
        onRetry={toastState.canRetry ? attemptLogin : undefined}
        onClose={() => setToastState((prev) => ({ ...prev, open: false }))}
      />
    </div>
  );
}
