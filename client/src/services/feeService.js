import { MESSAGES } from '../constants/messages';
import { apiFetch, appendPaginationParams } from './api';

const API_ORIGIN = (import.meta.env && import.meta.env.VITE_API_URL) || 'http://localhost:5000/api';
const FEE_STRUCTURE_API = `${API_ORIGIN.replace(/\/$/, '')}/fees/structure`;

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

export async function createFeeStructure(payload) {
  const res = await safeFetch(FEE_STRUCTURE_API, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(payload),
  });
  return parseResponse(res);
}

export async function getFeeStructures({ className = '', academicYear = '', page, limit } = {}) {
  const params = new URLSearchParams();
  if (className && className.trim()) {
    params.set('class', className.trim());
  }
  if (academicYear && academicYear.trim()) {
    params.set('year', academicYear.trim());
  }
  appendPaginationParams(params, { page, limit });
  const query = params.toString();
  const url = query ? `${FEE_STRUCTURE_API}?${query}` : FEE_STRUCTURE_API;

  const res = await safeFetch(url, {
    method: 'GET',
    headers: getAuthHeaders(),
  });
  return parseResponse(res);
}

export async function getFeeStructureById(id) {
  const res = await safeFetch(`${FEE_STRUCTURE_API}/${encodeURIComponent(id)}`, {
    method: 'GET',
    headers: getAuthHeaders(),
  });
  return parseResponse(res);
}

export async function updateFeeStructure(id, payload) {
  const res = await safeFetch(`${FEE_STRUCTURE_API}/${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers: getAuthHeaders(),
    body: JSON.stringify(payload),
  });
  return parseResponse(res);
}

const API_BASE = API_ORIGIN.replace(/\/$/, '');

export async function getStudentFees(studentId) {
  const res = await safeFetch(`${API_BASE}/students/${encodeURIComponent(studentId)}/fees`, {
    method: 'GET',
    headers: getAuthHeaders(),
  });
  return parseResponse(res);
}

export async function collectFee(payload) {
  const res = await safeFetch(`${API_BASE}/fees/collect`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(payload),
  });
  return parseResponse(res);
}

export async function getReceiptById(id) {
  const res = await safeFetch(`${API_BASE}/fees/receipt/${encodeURIComponent(id)}`, {
    method: 'GET',
    headers: getAuthHeaders(),
  });
  return parseResponse(res);
}

export async function getFeePayments(studentId = '', { page, limit } = {}) {
  const params = new URLSearchParams();
  if (studentId && String(studentId).trim()) {
    params.set('studentId', String(studentId).trim());
  }
  appendPaginationParams(params, { page, limit });
  const query = params.toString();
  const url = query ? `${API_BASE}/fees/payments?${query}` : `${API_BASE}/fees/payments`;
  const res = await safeFetch(url, {
    method: 'GET',
    headers: getAuthHeaders(),
  });
  return parseResponse(res);
}

export async function getDueFees({ className = '', minDue = '', search = '', page, limit } = {}) {
  const params = new URLSearchParams();
  if (className && String(className).trim()) {
    params.set('class', String(className).trim());
  }
  if (minDue !== '' && minDue !== null && minDue !== undefined) {
    params.set('minDue', String(minDue).trim());
  }
  if (search && String(search).trim()) {
    params.set('search', String(search).trim());
  }
  appendPaginationParams(params, { page, limit });
  const query = params.toString();
  const url = query ? `${API_BASE}/fees/due?${query}` : `${API_BASE}/fees/due`;
  const res = await safeFetch(url, {
    method: 'GET',
    headers: getAuthHeaders(),
  });
  return parseResponse(res);
}

function buildDateRangeQuery({ from = '', to = '' } = {}) {
  const params = new URLSearchParams();
  if (from && String(from).trim()) {
    params.set('from', String(from).trim());
  }
  if (to && String(to).trim()) {
    params.set('to', String(to).trim());
  }
  const query = params.toString();
  return query ? `?${query}` : '';
}

export async function getFeeReportSummary({ from = '', to = '' } = {}) {
  const res = await safeFetch(`${API_BASE}/fees/report/summary${buildDateRangeQuery({ from, to })}`, {
    method: 'GET',
    headers: getAuthHeaders(),
  });
  return parseResponse(res);
}

export async function getDailyFeeReport(date = '') {
  const params = new URLSearchParams();
  if (date && String(date).trim()) {
    params.set('date', String(date).trim());
  }
  const query = params.toString();
  const url = query ? `${API_BASE}/fees/report/daily?${query}` : `${API_BASE}/fees/report/daily`;
  const res = await safeFetch(url, {
    method: 'GET',
    headers: getAuthHeaders(),
  });
  return parseResponse(res);
}

export async function getClassWiseFeeReport({ from = '', to = '' } = {}) {
  const res = await safeFetch(`${API_BASE}/fees/report/class-wise${buildDateRangeQuery({ from, to })}`, {
    method: 'GET',
    headers: getAuthHeaders(),
  });
  return parseResponse(res);
}

export async function getModeWiseFeeReport({ from = '', to = '' } = {}) {
  const res = await safeFetch(`${API_BASE}/fees/report/mode-wise${buildDateRangeQuery({ from, to })}`, {
    method: 'GET',
    headers: getAuthHeaders(),
  });
  return parseResponse(res);
}

export async function getLedger(studentId, { page, limit } = {}) {
  const params = new URLSearchParams();
  appendPaginationParams(params, { page, limit });
  const query = params.toString();
  const baseUrl = `${API_BASE}/students/${encodeURIComponent(studentId)}/fees/ledger`;
  const res = await safeFetch(
    query ? `${baseUrl}?${query}` : baseUrl,
    {
      method: 'GET',
      headers: getAuthHeaders(),
    }
  );
  return parseResponse(res);
}

export async function getReceipt(id) {
  return getReceiptById(id);
}

export async function createCorrection(payload) {
  const res = await safeFetch(`${API_BASE}/fees/correction`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(payload),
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
    ? `${API_BASE}/fees/correction/history?${query}`
    : `${API_BASE}/fees/correction/history`;
  const res = await safeFetch(url, {
    method: 'GET',
    headers: getAuthHeaders(),
  });
  return parseResponse(res);
}
