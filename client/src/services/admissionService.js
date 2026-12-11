import { apiFetch } from './api';

const API_ORIGIN = (import.meta.env && import.meta.env.VITE_API_URL) || 'http://localhost:5000/api';
const ADMISSIONS_API = `${API_ORIGIN.replace(/\/$/, '')}/admissions`;
const STUDENTS_API = `${API_ORIGIN.replace(/\/$/, '')}/students`;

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

export async function convertEnquiryToAdmission(enquiryId, payload) {
  const res = await apiFetch(`${ADMISSIONS_API}/from-enquiry/${encodeURIComponent(enquiryId)}`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(payload),
  });
  return parseResponse(res);
}

export async function getAdmissionById(id) {
  const res = await apiFetch(`${ADMISSIONS_API}/${encodeURIComponent(id)}`, {
    method: 'GET',
    headers: getAuthHeaders(),
  });
  return parseResponse(res);
}

export async function getStudents({ search = '' } = {}) {
  const params = new URLSearchParams();
  if (search && search.trim()) {
    params.set('search', search.trim());
  }
  const query = params.toString();
  const url = query ? `${STUDENTS_API}?${query}` : STUDENTS_API;

  const res = await apiFetch(url, {
    method: 'GET',
    headers: getAuthHeaders(),
  });
  return parseResponse(res);
}
