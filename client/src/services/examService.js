import { MESSAGES } from '../constants/messages';
import { apiFetch, appendPaginationParams } from './api';

const API_ORIGIN = (import.meta.env && import.meta.env.VITE_API_URL) || 'http://localhost:5000/api';
const EXAMS_API = `${API_ORIGIN.replace(/\/$/, '')}/exams`;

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

export async function createExam(payload) {
  const res = await safeFetch(EXAMS_API, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(payload),
  });
  return parseResponse(res);
}

export async function getExams({ className = '', academicYear = '', search = '', page, limit } = {}) {
  const params = new URLSearchParams();
  if (className && String(className).trim()) {
    params.set('class', String(className).trim());
  }
  if (academicYear && String(academicYear).trim()) {
    params.set('year', String(academicYear).trim());
  }
  if (search && String(search).trim()) {
    params.set('search', String(search).trim());
  }
  appendPaginationParams(params, { page, limit });
  const query = params.toString();
  const url = query ? `${EXAMS_API}?${query}` : EXAMS_API;

  const res = await safeFetch(url, {
    method: 'GET',
    headers: getAuthHeaders(),
  });
  return parseResponse(res);
}

export async function getExam(id) {
  const res = await safeFetch(`${EXAMS_API}/${encodeURIComponent(id)}`, {
    method: 'GET',
    headers: getAuthHeaders(),
  });
  return parseResponse(res);
}

export async function updateExam(id, payload) {
  const res = await safeFetch(`${EXAMS_API}/${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers: getAuthHeaders(),
    body: JSON.stringify(payload),
  });
  return parseResponse(res);
}

export async function getMarks(examId, studentId = '') {
  const params = new URLSearchParams();
  if (studentId && String(studentId).trim()) {
    params.set('studentId', String(studentId).trim());
  }
  const query = params.toString();
  const base = `${EXAMS_API}/${encodeURIComponent(examId)}/marks`;
  const url = query ? `${base}?${query}` : base;

  const res = await safeFetch(url, {
    method: 'GET',
    headers: getAuthHeaders(),
  });
  return parseResponse(res);
}

export async function saveMarks(examId, payload) {
  const res = await safeFetch(`${EXAMS_API}/${encodeURIComponent(examId)}/marks`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(payload),
  });
  return parseResponse(res);
}

export async function getResult(examId, studentId = '') {
  const trimmedStudentId = studentId ? String(studentId).trim() : '';
  const url = trimmedStudentId
    ? `${EXAMS_API}/${encodeURIComponent(examId)}/result?studentId=${encodeURIComponent(trimmedStudentId)}`
    : `${EXAMS_API}/${encodeURIComponent(examId)}/result/class-wise`;

  const res = await safeFetch(url, {
    method: 'GET',
    headers: getAuthHeaders(),
  });
  return parseResponse(res);
}

export async function getReportCard(examId, studentId) {
  const res = await safeFetch(
    `${EXAMS_API}/${encodeURIComponent(examId)}/report-card/${encodeURIComponent(studentId)}`,
    {
      method: 'GET',
      headers: getAuthHeaders(),
    }
  );
  return parseResponse(res);
}

export async function publishResult(examId) {
  const res = await safeFetch(`${EXAMS_API}/${encodeURIComponent(examId)}/publish`, {
    method: 'POST',
    headers: getAuthHeaders(),
  });
  return parseResponse(res);
}

export async function getAnalysis(examId) {
  const res = await safeFetch(`${EXAMS_API}/${encodeURIComponent(examId)}/analysis`, {
    method: 'GET',
    headers: getAuthHeaders(),
  });
  return parseResponse(res);
}

export async function getMarksLedger({ studentId = '', examId = '', page, limit } = {}) {
  const params = new URLSearchParams();
  if (studentId && String(studentId).trim()) {
    params.set('studentId', String(studentId).trim());
  }
  if (examId && String(examId).trim()) {
    params.set('examId', String(examId).trim());
  }
  appendPaginationParams(params, { page, limit });
  const query = params.toString();
  const url = query ? `${EXAMS_API}/marks/ledger?${query}` : `${EXAMS_API}/marks/ledger`;

  const res = await safeFetch(url, {
    method: 'GET',
    headers: getAuthHeaders(),
  });
  return parseResponse(res);
}

export async function createMarksCorrection(payload) {
  const res = await safeFetch(`${EXAMS_API}/marks/correction`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(payload),
  });
  return parseResponse(res);
}
