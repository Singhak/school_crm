import React, { useCallback, useEffect, useState } from 'react';
import Toast from './Toast';
import { MESSAGES } from '../constants/messages';
import { SERVER_ERROR_MSG, SESSION_EXPIRED_KEY, SESSION_EXPIRED_MSG } from '../services/api';
import { getMe } from '../services/authService';

export const ACCESS_DENIED_KEY = 'access_denied_toast';

export function getDashboardPathForRole(role) {
  const normalized = String(role || '').toLowerCase();
  if (normalized === 'superadmin') return '/admin';
  if (normalized === 'owner') return '/owner-dashboard';
  if (normalized === 'principal') return '/principal-dashboard';
  if (normalized === 'teacher') return '/teacher-dashboard';
  if (normalized === 'accountant') return '/accountant-dashboard';
  if (normalized === 'receptionist') return '/receptionist-dashboard';
  if (normalized === 'parent') return '/parent-dashboard';
  return '/dashboard';
}

function DashboardLoadingSkeleton() {
  return (
    <div
      className="min-h-screen bg-[var(--bg-app)] flex animate-pulse"
      aria-label="Loading workspace"
      role="status"
    >
      <div className="hidden md:flex w-[260px] shrink-0 bg-[var(--bg-card)] border-r border-[var(--border-color)] p-4 flex-col gap-4">
        <div className="h-10 rounded-xl bg-slate-200 dark:bg-slate-700" />
        <div className="space-y-2.5 mt-4">
          {[1, 2, 3, 4, 5, 6].map((item) => (
            <div key={item} className="h-10 rounded-full bg-slate-200 dark:bg-slate-700" />
          ))}
        </div>
      </div>

      <div className="flex-1 min-w-0 flex flex-col">
        <div className="h-16 bg-[var(--bg-card)] border-b border-[var(--border-color)] px-6 flex items-center justify-between">
          <div className="h-6 w-40 rounded-lg bg-slate-200 dark:bg-slate-700" />
          <div className="flex items-center gap-3">
            <div className="h-9 w-48 rounded-full bg-slate-200 dark:bg-slate-700 hidden sm:block" />
            <div className="h-9 w-9 rounded-full bg-slate-200 dark:bg-slate-700" />
          </div>
        </div>

        <div className="p-6 max-w-[1280px] w-full mx-auto space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((card) => (
              <div
                key={card}
                className="h-28 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-4 space-y-3"
              >
                <div className="h-4 w-24 rounded bg-slate-200 dark:bg-slate-700" />
                <div className="h-7 w-16 rounded bg-slate-200 dark:bg-slate-700" />
              </div>
            ))}
          </div>
          <div className="h-72 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-5 space-y-4">
            <div className="h-5 w-44 rounded bg-slate-200 dark:bg-slate-700" />
            <div className="h-48 rounded-xl bg-slate-100 dark:bg-slate-800" />
          </div>
        </div>
      </div>
    </div>
  );
}

export default function ProtectedRoute({ allowedRoles = null, children }) {
  const [status, setStatus] = useState('loading');
  const [sessionData, setSessionData] = useState(null);
  const [toastOpen, setToastOpen] = useState(false);

  const redirectToLoginWithExpired = useCallback(() => {
    try {
      window.localStorage.removeItem('token');
      window.localStorage.removeItem('refreshToken');
      window.localStorage.removeItem('user');
      window.localStorage.removeItem('school');
      window.sessionStorage.setItem(SESSION_EXPIRED_KEY, SESSION_EXPIRED_MSG);
    } catch {
      // Ignore storage errors
    }
    window.location.replace('/login');
  }, []);

  const verifySession = useCallback(async () => {
    if (typeof window === 'undefined') return;
    const token = window.localStorage.getItem('token');
    if (!token) {
      redirectToLoginWithExpired();
      return;
    }

    setStatus('loading');
    setToastOpen(false);

    try {
      const res = await getMe();
      const data = (res && res.data) || {};
      const user = data.user;
      if (!user) {
        redirectToLoginWithExpired();
        return;
      }

      try {
        window.localStorage.setItem('user', JSON.stringify(user));
        if (data.school) {
          window.localStorage.setItem('school', JSON.stringify(data.school));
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

      if (Array.isArray(allowedRoles) && allowedRoles.length > 0) {
        const normalizedAllowed = allowedRoles.map((r) => String(r).toLowerCase());
        const userRole = String(user.role || data.role || '').toLowerCase();
        const extraRoles = Array.isArray(user.extraRoles || data.extraRoles)
          ? (user.extraRoles || data.extraRoles).map((r) => String(r).toLowerCase())
          : [];
        const effectiveRoles = [userRole, ...extraRoles].filter(Boolean);
        if (!effectiveRoles.some((r) => normalizedAllowed.includes(r))) {
          try {
            window.sessionStorage.setItem(ACCESS_DENIED_KEY, MESSAGES.AUTH_ACCESS_DENIED);
          } catch {
            // Ignore storage errors
          }
          window.location.replace(getDashboardPathForRole(user.role || data.role));
          return;
        }
      }

      setSessionData(data);
      setStatus('authorized');
    } catch (err) {
      if (err && err.isAuthError) {
        redirectToLoginWithExpired();
        return;
      }
      setStatus('error');
      setToastOpen(true);
    }
  }, [allowedRoles, redirectToLoginWithExpired]);

  useEffect(() => {
    verifySession();

    function handlePageShow(event) {
      const token = window.localStorage.getItem('token');
      if (!token) {
        redirectToLoginWithExpired();
        return;
      }
      if (event && event.persisted) {
        verifySession();
      }
    }

    window.addEventListener('pageshow', handlePageShow);
    return () => window.removeEventListener('pageshow', handlePageShow);
  }, [verifySession, redirectToLoginWithExpired]);

  if (status === 'loading') {
    return <DashboardLoadingSkeleton />;
  }

  if (status === 'error') {
    return (
      <>
        <DashboardLoadingSkeleton />
        <Toast
          open={toastOpen}
          title={SERVER_ERROR_MSG}
          subtitle={MESSAGES.SERVER_RETRY_SUBTITLE}
          tone="error"
          onRetry={verifySession}
          onClose={() => setToastOpen(false)}
        />
      </>
    );
  }

  if (status !== 'authorized') {
    return <DashboardLoadingSkeleton />;
  }

  return typeof children === 'function' ? children(sessionData) : children;
}
