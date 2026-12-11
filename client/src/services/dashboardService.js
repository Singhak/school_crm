const API_ORIGIN = (import.meta.env && import.meta.env.VITE_API_URL) || 'http://localhost:5000/api';
const DASHBOARD_API = `${API_ORIGIN.replace(/\/$/, '')}/dashboard`;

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
    throw new Error('Server se connect nahi ho pa raha. Server chal raha hai? Check karo');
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

export async function getDashboardSummary({ date = '', range = '', days = '' } = {}) {
  const params = new URLSearchParams();
  if (date && String(date).trim()) params.set('date', String(date).trim());
  if (range && String(range).trim()) params.set('range', String(range).trim());
  if (days !== '' && days !== null && days !== undefined) params.set('days', String(days));

  const query = params.toString();
  const url = query ? `${DASHBOARD_API}/summary?${query}` : `${DASHBOARD_API}/summary`;
  const res = await safeFetch(url, {
    method: 'GET',
    headers: getAuthHeaders(),
  });
  return parseResponse(res);
}

export async function getRecent({ limit = 5 } = {}) {
  const params = new URLSearchParams();
  params.set('limit', String(limit));
  const url = `${DASHBOARD_API}/recent?${params.toString()}`;
  const res = await safeFetch(url, {
    method: 'GET',
    headers: getAuthHeaders(),
  });
  return parseResponse(res);
}

export async function getCharts({ days = 7, date = '' } = {}) {
  const params = new URLSearchParams();
  params.set('days', String(days));
  if (date && String(date).trim()) params.set('date', String(date).trim());
  const url = `${DASHBOARD_API}/charts?${params.toString()}`;
  const res = await safeFetch(url, {
    method: 'GET',
    headers: getAuthHeaders(),
  });
  return parseResponse(res);
}
