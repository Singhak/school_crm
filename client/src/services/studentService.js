const API_ORIGIN = (import.meta.env && import.meta.env.VITE_API_URL) || 'http://localhost:5000/api';
const STUDENTS_API = `${API_ORIGIN.replace(/\/$/, '')}/students`;
const ADMISSIONS_API = `${API_ORIGIN.replace(/\/$/, '')}/admissions`;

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

export async function getStudents({ search = '', class_name = '', section = '', status = '' } = {}) {
  const params = new URLSearchParams();
  if (search && search.trim()) params.set('search', search.trim());
  if (class_name && class_name.trim()) params.set('class_name', class_name.trim());
  if (section && section.trim()) params.set('section', section.trim());
  if (status && status.trim()) params.set('status', status.trim());

  const query = params.toString();
  const url = query ? `${STUDENTS_API}?${query}` : STUDENTS_API;

  const res = await fetch(url, {
    method: 'GET',
    headers: getAuthHeaders(),
  });
  return parseResponse(res);
}

export async function getStudentById(id) {
  const res = await fetch(`${STUDENTS_API}/${encodeURIComponent(id)}`, {
    method: 'GET',
    headers: getAuthHeaders(),
  });
  return parseResponse(res);
}

export async function updateStudent(id, payload) {
  const res = await fetch(`${STUDENTS_API}/${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers: getAuthHeaders(),
    body: JSON.stringify(payload),
  });
  return parseResponse(res);
}

export async function getAdmissionSlip(admissionId) {
  const res = await fetch(`${ADMISSIONS_API}/${encodeURIComponent(admissionId)}/slip`, {
    method: 'GET',
    headers: getAuthHeaders(),
  });
  return parseResponse(res);
}
