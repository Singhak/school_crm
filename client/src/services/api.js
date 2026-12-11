import { MESSAGES } from '../constants/messages';

const API_ORIGIN =
  (import.meta.env && import.meta.env.VITE_API_URL) || 'http://localhost:5000/api';

export const SESSION_EXPIRED_KEY = 'session_expired_toast';
export const SESSION_EXPIRED_MSG = MESSAGES.AUTH_SESSION_EXPIRED;
export const SERVER_ERROR_MSG = MESSAGES.SERVER_UNREACHABLE;

export function getAuthHeaders() {
  const token =
    typeof window !== 'undefined' ? window.localStorage.getItem('token') : '';
  const headers = {
    'Content-Type': 'application/json',
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

const responseErrorInterceptors = [];

function handleUnauthorized() {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem('token');
    window.sessionStorage.setItem(SESSION_EXPIRED_KEY, SESSION_EXPIRED_MSG);
  } catch {
    // Ignore storage access errors
  }
  if (window.location.pathname !== '/login') {
    window.location.href = '/login';
  }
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

export default api;
