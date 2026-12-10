const API_ORIGIN = (import.meta.env && import.meta.env.VITE_API_URL) || 'http://localhost:5000/api';
const ATTENDANCE_API = `${API_ORIGIN.replace(/\/$/, '')}/attendance`;

function getAuthHeaders() {
  const token = typeof window !== 'undefined' ? window.localStorage.getItem('token') : '';
  const headers = {
    'Content-Type': 'application/json',
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

async function safeFetch(url, options) {
  try {
    return await fetch(url, options);
  } catch {
    const error = new Error('Server se connect nahi ho pa raha. Server chal raha hai? Check karo');
    error.code = 'NETWORK_ERROR';
    throw error;
  }
}

async function parseResponse(res) {
  const json = await res.json().catch(() => null);
  if (!res.ok || (json && json.success === false)) {
    const message =
      (json && json.error && json.error.message) ||
      (json && json.message) ||
      `Request failed (${res.status})`;
    const error = new Error(message);
    error.status = res.status;
    error.code = json && json.error ? json.error.code : 'REQUEST_ERROR';
    throw error;
  }
  return json;
}

export async function getClassList({ className = '' } = {}) {
  const params = new URLSearchParams();
  if (className && className.trim()) {
    params.set('class', className.trim());
  }
  const query = params.toString();
  const url = query ? `${ATTENDANCE_API}/class-list?${query}` : `${ATTENDANCE_API}/class-list`;

  const res = await safeFetch(url, {
    method: 'GET',
    headers: getAuthHeaders(),
  });
  return parseResponse(res);
}

export async function getAttendance({ className = '', date = '' } = {}) {
  const params = new URLSearchParams();
  if (className && className.trim()) params.set('class', className.trim());
  if (date && date.trim()) params.set('date', date.trim());

  const query = params.toString();
  const url = query ? `${ATTENDANCE_API}?${query}` : ATTENDANCE_API;

  const res = await safeFetch(url, {
    method: 'GET',
    headers: getAuthHeaders(),
  });
  return parseResponse(res);
}

export async function markAttendance({ className, date, records }) {
  const res = await safeFetch(`${ATTENDANCE_API}/mark`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify({ className, date, records }),
  });
  return parseResponse(res);
}
