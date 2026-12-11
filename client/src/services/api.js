import { MESSAGES } from '../constants/messages';

const API_ORIGIN =
  (import.meta.env && import.meta.env.VITE_API_URL) || 'http://localhost:5000/api';

export const SESSION_EXPIRED_KEY = 'session_expired_toast';
export const SESSION_EXPIRED_MSG = MESSAGES.AUTH_SESSION_EXPIRED;
export const SERVER_ERROR_MSG = MESSAGES.SERVER_UNREACHABLE;

export function getDeviceId() {
  if (typeof window === 'undefined') return '';
  try {
    let deviceId = window.localStorage.getItem('device_id');
    if (!deviceId) {
      deviceId =
        window.crypto && typeof window.crypto.randomUUID === 'function'
          ? window.crypto.randomUUID()
          : `dev-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
      window.localStorage.setItem('device_id', deviceId);
    }
    return deviceId;
  } catch {
    return '';
  }
}

export function getAuthHeaders() {
  const token =
    typeof window !== 'undefined' ? window.localStorage.getItem('token') : '';
  const deviceId = getDeviceId();
  const headers = {
    'Content-Type': 'application/json',
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  if (deviceId) {
    headers['X-Device-Id'] = deviceId;
  }
  return headers;
}

const responseErrorInterceptors = [];
let activeRefreshPromise = null;

function handleUnauthorized(customMessage) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem('token');
    window.localStorage.removeItem('refreshToken');
    window.sessionStorage.setItem(SESSION_EXPIRED_KEY, customMessage || SESSION_EXPIRED_MSG);
  } catch {
    // Ignore storage access errors
  }
  if (window.location.pathname !== '/login') {
    window.location.href = '/login';
  }
}

async function trySilentRefresh() {
  if (typeof window === 'undefined') return null;
  let refreshToken = '';
  try {
    refreshToken = window.localStorage.getItem('refreshToken') || '';
  } catch {
    return null;
  }
  if (!refreshToken) return null;

  if (!activeRefreshPromise) {
    const base = API_ORIGIN.replace(/\/$/, '');
    const deviceId = getDeviceId();
    activeRefreshPromise = fetch(`${base}/auth/refresh`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(deviceId ? { 'X-Device-Id': deviceId } : {}),
      },
      body: JSON.stringify({ refreshToken, deviceId }),
    })
      .then(async (res) => {
        const json = await res.json().catch(() => null);
        if (!res.ok || !json || !json.data || !json.data.token) {
          return null;
        }
        try {
          window.localStorage.setItem('token', json.data.token);
          if (json.data.refreshToken) {
            window.localStorage.setItem('refreshToken', json.data.refreshToken);
          }
          if (json.data.user) {
            window.localStorage.setItem('user', JSON.stringify(json.data.user));
          }
        } catch {
          // Ignore storage errors
        }
        return json.data.token;
      })
      .catch(() => null)
      .finally(() => {
        activeRefreshPromise = null;
      });
  }

  return activeRefreshPromise;
}

responseErrorInterceptors.push((error) => {
  if (error && error.status === 401) {
    handleUnauthorized();
  }
  return Promise.reject(error);
});

async function runResponseErrorInterceptors(error) {
  let current = Promise.reject(error);
  for (const interceptor of responseErrorInterceptors) {
    current = current.catch(interceptor);
  }
  return current;
}

async function request(pathOrUrl, options = {}) {
  const base = API_ORIGIN.replace(/\/$/, '');
  const url = /^https?:\/\//i.test(pathOrUrl)
    ? pathOrUrl
    : `${base}${pathOrUrl.startsWith('/') ? pathOrUrl : `/${pathOrUrl}`}`;

  let res;
  try {
    res = await fetch(url, {
      ...options,
      headers: {
        ...getAuthHeaders(),
        ...(options.headers || {}),
      },
    });
  } catch {
    const netErr = new Error(SERVER_ERROR_MSG);
    netErr.code = 'NETWORK_ERROR';
    netErr.isNetworkError = true;
    return runResponseErrorInterceptors(netErr);
  }

  const json = await res.json().catch(() => null);
  const isAuthEndpoint =
    typeof pathOrUrl === 'string' &&
    /\/auth\/(refresh|firebase-verify|verify-otp|google|login)/.test(pathOrUrl);

  if (res.status === 401 && !options._retried && !isAuthEndpoint) {
    const newToken = await trySilentRefresh();
    if (newToken) {
      return request(pathOrUrl, {
        ...options,
        _retried: true,
        headers: {
          ...(options.headers || {}),
          Authorization: `Bearer ${newToken}`,
        },
      });
    }
    handleUnauthorized(MESSAGES.OTP_SESSION_EXPIRED_VERIFY);
    const expiredErr = new Error(MESSAGES.OTP_SESSION_EXPIRED_VERIFY);
    expiredErr.status = 401;
    expiredErr.code = 'REFRESH_TOKEN_EXPIRED';
    expiredErr.isAuthError = true;
    return Promise.reject(expiredErr);
  }

  if (!res.ok || (json && json.success === false)) {
    const message =
      (json && json.error && json.error.message) ||
      (json && json.message) ||
      `Request failed (${res.status})`;
    const err = new Error(message);
    err.status = res.status;
    err.code = json && json.error ? json.error.code : 'REQUEST_ERROR';
    err.isAuthError = res.status === 401;
    return runResponseErrorInterceptors(err);
  }

  return json;
}

export async function apiFetch(url, options = {}) {
  const res = await fetch(url, {
    ...options,
    headers: {
      ...getAuthHeaders(),
      ...(options.headers || {}),
    },
  });
  if (res.status === 401 && !options._retried) {
    const newToken = await trySilentRefresh();
    if (newToken) {
      return apiFetch(url, {
        ...options,
        _retried: true,
        headers: {
          ...(options.headers || {}),
          Authorization: `Bearer ${newToken}`,
        },
      });
    }
    handleUnauthorized(MESSAGES.OTP_SESSION_EXPIRED_VERIFY);
  }
  return res;
}

export const api = {
  API_ORIGIN,
  request,
  get: (url, options = {}) => request(url, { ...options, method: 'GET' }),
  post: (url, body, options = {}) =>
    request(url, {
      ...options,
      method: 'POST',
      body: body !== undefined ? JSON.stringify(body) : undefined,
    }),
  put: (url, body, options = {}) =>
    request(url, {
      ...options,
      method: 'PUT',
      body: body !== undefined ? JSON.stringify(body) : undefined,
    }),
  patch: (url, body, options = {}) =>
    request(url, {
      ...options,
      method: 'PATCH',
      body: body !== undefined ? JSON.stringify(body) : undefined,
    }),
  delete: (url, options = {}) => request(url, { ...options, method: 'DELETE' }),
  interceptors: {
    response: {
      use: (_onSuccess, onError) => {
        if (typeof onError === 'function') {
          responseErrorInterceptors.push(onError);
        }
      },
    },
  },
};

export function appendPaginationParams(params, { page, limit } = {}) {
  if (page !== undefined && page !== null && page !== '') {
    params.set('page', String(page));
  }
  if (limit !== undefined && limit !== null && limit !== '') {
    params.set('limit', String(limit));
  }
  return params;
}

export default api;
