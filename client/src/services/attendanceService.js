import { MESSAGES } from '../constants/messages';
import { apiFetch, appendPaginationParams } from './api';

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
    return await apiFetch(url, options);
  } catch {
    const error = new Error(MESSAGES.SERVER_UNREACHABLE);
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

function buildReportQuery({ className = '', month = '', from = '', to = '', studentId = '', date = '' } = {}) {
  const params = new URLSearchParams();
  if (className && className.trim()) params.set('class', className.trim());
  if (month && month.trim()) params.set('month', month.trim());
  if (from && from.trim()) params.set('from', from.trim());
  if (to && to.trim()) params.set('to', to.trim());
  if (studentId && studentId.trim()) params.set('studentId', studentId.trim());
  if (date && date.trim()) params.set('date', date.trim());
  return params.toString();
}

export async function getReportSummary({ className = '', month = '', from = '', to = '' } = {}) {
  const query = buildReportQuery({ className, month, from, to });
  const url = query ? `${ATTENDANCE_API}/report/summary?${query}` : `${ATTENDANCE_API}/report/summary`;
  const res = await safeFetch(url, {
    method: 'GET',
    headers: getAuthHeaders(),
  });
  return parseResponse(res);
}

export async function getStudentWise({
  studentId = '',
  className = '',
  month = '',
  from = '',
  to = '',
} = {}) {
  const query = buildReportQuery({ studentId, className, month, from, to });
  const url = query
    ? `${ATTENDANCE_API}/report/student-wise?${query}`
    : `${ATTENDANCE_API}/report/student-wise`;
  const res = await safeFetch(url, {
    method: 'GET',
    headers: getAuthHeaders(),
  });
  return parseResponse(res);
}

export async function getClassWise({ className = '', month = '', from = '', to = '' } = {}) {
  const query = buildReportQuery({ className, month, from, to });
  const url = query
    ? `${ATTENDANCE_API}/report/class-wise?${query}`
    : `${ATTENDANCE_API}/report/class-wise`;
  const res = await safeFetch(url, {
    method: 'GET',
    headers: getAuthHeaders(),
  });
  return parseResponse(res);
}

export async function getDailyReport({ date = '', className = '' } = {}) {
  const query = buildReportQuery({ date, className });
  const url = query ? `${ATTENDANCE_API}/report/daily?${query}` : `${ATTENDANCE_API}/report/daily`;
  const res = await safeFetch(url, {
    method: 'GET',
    headers: getAuthHeaders(),
  });
  return parseResponse(res);
}

export async function getAbsent({ date = '', className = '', search = '', page, limit } = {}) {
  const params = new URLSearchParams();
  if (date && date.trim()) params.set('date', date.trim());
  if (className && className.trim()) params.set('class', className.trim());
  if (search && search.trim()) params.set('search', search.trim());
  appendPaginationParams(params, { page, limit });

  const query = params.toString();
  const url = query ? `${ATTENDANCE_API}/absent?${query}` : `${ATTENDANCE_API}/absent`;

  const res = await safeFetch(url, {
    method: 'GET',
    headers: getAuthHeaders(),
  });
  return parseResponse(res);
}

export async function applyLeave({ studentId, fromDate, toDate, reason, appliedBy } = {}) {
  const res = await safeFetch(`${ATTENDANCE_API}/leave`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify({ studentId, fromDate, toDate, reason, appliedBy }),
  });
  return parseResponse(res);
}

export async function getLeaves({ studentId = '', status = '', page, limit } = {}) {
  const params = new URLSearchParams();
  if (studentId && studentId.trim()) params.set('studentId', studentId.trim());
  if (status && status.trim()) params.set('status', status.trim());
  appendPaginationParams(params, { page, limit });

  const query = params.toString();
  const url = query ? `${ATTENDANCE_API}/leave?${query}` : `${ATTENDANCE_API}/leave`;

  const res = await safeFetch(url, {
    method: 'GET',
    headers: getAuthHeaders(),
  });
  return parseResponse(res);
}

export async function approveLeave(id, { approvedBy } = {}) {
  const res = await safeFetch(`${ATTENDANCE_API}/leave/${encodeURIComponent(id)}/approve`, {
    method: 'PUT',
    headers: getAuthHeaders(),
    body: JSON.stringify({ approvedBy }),
  });
  return parseResponse(res);
}

export async function rejectLeave(id, { reason, approvedBy } = {}) {
  const res = await safeFetch(`${ATTENDANCE_API}/leave/${encodeURIComponent(id)}/reject`, {
    method: 'PUT',
    headers: getAuthHeaders(),
    body: JSON.stringify({ reason, approvedBy }),
  });
  return parseResponse(res);
}

export async function getLedger(studentId, { page, limit } = {}) {
  const params = new URLSearchParams();
  if (studentId) params.set('studentId', String(studentId).trim());
  appendPaginationParams(params, { page, limit });
  const url = `${ATTENDANCE_API}/ledger?${params.toString()}`;
  const res = await safeFetch(url, {
    method: 'GET',
    headers: getAuthHeaders(),
  });
  return parseResponse(res);
}

export async function createCorrection({
  studentId,
  date,
  attendanceId,
  linkedAttendanceId,
  newStatus,
  reason,
  correctedBy,
} = {}) {
  const res = await safeFetch(`${ATTENDANCE_API}/correction`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify({
      studentId,
      date,
      attendanceId,
      linkedAttendanceId,
      newStatus,
      reason,
      correctedBy,
    }),
  });
  return parseResponse(res);
}

export async function getCorrectionHistory(studentId = '') {
  const params = new URLSearchParams();
  if (studentId && String(studentId).trim()) {
    params.set('studentId', String(studentId).trim());
  }
  const query = params.toString();
  const url = query
    ? `${ATTENDANCE_API}/correction/history?${query}`
    : `${ATTENDANCE_API}/correction/history`;
  const res = await safeFetch(url, {
    method: 'GET',
    headers: getAuthHeaders(),
  });
  return parseResponse(res);
}
