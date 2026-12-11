import { MESSAGES } from '../constants/messages';
import { apiFetch, appendPaginationParams } from './api';

const API_ORIGIN = (import.meta.env && import.meta.env.VITE_API_URL) || 'http://localhost:5000/api';
const DASHBOARD_API = `${API_ORIGIN.replace(/\/$/, '')}/dashboard`;
const NOTICES_API = `${API_ORIGIN.replace(/\/$/, '')}/notices`;
const HOMEWORK_API = `${API_ORIGIN.replace(/\/$/, '')}/homework`;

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
    return await apiFetch(url, options);
  } catch {
    throw new Error(MESSAGES.SERVER_UNREACHABLE);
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

export async function createNotice(payload) {
  const res = await safeFetch(NOTICES_API, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(payload || {}),
  });
  return parseResponse(res);
}

export async function getNotices({ className = '', priority = '', status = '', page, limit } = {}) {
  const params = new URLSearchParams();
  if (className && String(className).trim()) params.set('class', String(className).trim());
  if (priority && String(priority).trim()) params.set('priority', String(priority).trim());
  if (status && String(status).trim()) params.set('status', String(status).trim());
  appendPaginationParams(params, { page, limit });

  const query = params.toString();
  const url = query ? `${NOTICES_API}?${query}` : NOTICES_API;
  const res = await safeFetch(url, {
    method: 'GET',
    headers: getAuthHeaders(),
  });
  return parseResponse(res);
}

export async function getNotice(id) {
  const url = `${NOTICES_API}/${encodeURIComponent(id)}`;
  const res = await safeFetch(url, {
    method: 'GET',
    headers: getAuthHeaders(),
  });
  return parseResponse(res);
}

export async function updateNotice(id, payload) {
  const url = `${NOTICES_API}/${encodeURIComponent(id)}`;
  const res = await safeFetch(url, {
    method: 'PUT',
    headers: getAuthHeaders(),
    body: JSON.stringify(payload || {}),
  });
  return parseResponse(res);
}

export async function createHomework(payload) {
  const res = await safeFetch(HOMEWORK_API, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(payload || {}),
  });
  return parseResponse(res);
}

export async function getHomework({ className = '', subject = '', status = '', search = '', page, limit } = {}) {
  const params = new URLSearchParams();
  if (className && String(className).trim()) params.set('class', String(className).trim());
  if (subject && String(subject).trim()) params.set('subject', String(subject).trim());
  if (status && String(status).trim()) params.set('status', String(status).trim());
  if (search && String(search).trim()) params.set('search', String(search).trim());
  appendPaginationParams(params, { page, limit });

  const query = params.toString();
  const url = query ? `${HOMEWORK_API}?${query}` : HOMEWORK_API;
  const res = await safeFetch(url, {
    method: 'GET',
    headers: getAuthHeaders(),
  });
  return parseResponse(res);
}

export async function getHomeworkById(id) {
  const url = `${HOMEWORK_API}/${encodeURIComponent(id)}`;
  const res = await safeFetch(url, {
    method: 'GET',
    headers: getAuthHeaders(),
  });
  return parseResponse(res);
}

export async function updateHomework(id, payload) {
  const url = `${HOMEWORK_API}/${encodeURIComponent(id)}`;
  const res = await safeFetch(url, {
    method: 'PUT',
    headers: getAuthHeaders(),
    body: JSON.stringify(payload || {}),
  });
  return parseResponse(res);
}

export async function submitHomework(homeworkId, payload) {
  const url = `${HOMEWORK_API}/${encodeURIComponent(homeworkId)}/submit`;
  const res = await safeFetch(url, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(payload || {}),
  });
  return parseResponse(res);
}

export async function getSubmissions(homeworkId, { studentId = '', page, limit } = {}) {
  const params = new URLSearchParams();
  if (studentId && String(studentId).trim()) {
    params.set('studentId', String(studentId).trim());
  }
  appendPaginationParams(params, { page, limit });
  const query = params.toString();
  const base = `${HOMEWORK_API}/${encodeURIComponent(homeworkId)}/submissions`;
  const url = query ? `${base}?${query}` : base;
  const res = await safeFetch(url, {
    method: 'GET',
    headers: getAuthHeaders(),
  });
  return parseResponse(res);
}

export async function checkSubmission(submissionId, payload) {
  const url = `${HOMEWORK_API}/submission/${encodeURIComponent(submissionId)}/check`;
  const res = await safeFetch(url, {
    method: 'PUT',
    headers: getAuthHeaders(),
    body: JSON.stringify(payload || {}),
  });
  return parseResponse(res);
}

export async function updateSubmission(submissionId, payload) {
  const url = `${HOMEWORK_API}/submission/${encodeURIComponent(submissionId)}`;
  const res = await safeFetch(url, {
    method: 'PUT',
    headers: getAuthHeaders(),
    body: JSON.stringify(payload || {}),
  });
  return parseResponse(res);
}

export async function correctNotice(payload) {
  const url = `${NOTICES_API}/correction`;
  const res = await safeFetch(url, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(payload || {}),
  });
  return parseResponse(res);
}

export async function correctHomework(payload) {
  const url = `${HOMEWORK_API}/correction`;
  const res = await safeFetch(url, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(payload || {}),
  });
  return parseResponse(res);
}

export async function getCorrectionHistory({ refId = '', type = '' } = {}) {
  const params = new URLSearchParams();
  if (refId && String(refId).trim()) params.set('refId', String(refId).trim());
  if (type && String(type).trim()) params.set('type', String(type).trim());
  const query = params.toString();
  const base = `${NOTICES_API}/correction/history`;
  const url = query ? `${base}?${query}` : base;
  const res = await safeFetch(url, {
    method: 'GET',
    headers: getAuthHeaders(),
  });
  return parseResponse(res);
}
