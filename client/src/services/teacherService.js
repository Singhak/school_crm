const API_ORIGIN = (import.meta.env && import.meta.env.VITE_API_URL) || 'http://localhost:5000/api';
const TEACHERS_API = `${API_ORIGIN.replace(/\/$/, '')}/teachers`;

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

export async function createTeacher(payload) {
  const res = await safeFetch(TEACHERS_API, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(payload),
  });
  return parseResponse(res);
}

export async function getTeachers({ search = '', subject = '', status = '' } = {}) {
  const params = new URLSearchParams();
  if (search && search.trim()) params.set('search', search.trim());
  if (subject && subject.trim()) params.set('subject', subject.trim());
  if (status && status.trim()) params.set('status', status.trim());

  const query = params.toString();
  const url = query ? `${TEACHERS_API}?${query}` : TEACHERS_API;

  const res = await safeFetch(url, {
    method: 'GET',
    headers: getAuthHeaders(),
  });
  return parseResponse(res);
}

export async function getTeacher(id) {
  const res = await safeFetch(`${TEACHERS_API}/${encodeURIComponent(id)}`, {
    method: 'GET',
    headers: getAuthHeaders(),
  });
  return parseResponse(res);
}

export async function updateTeacher(id, payload) {
  const res = await safeFetch(`${TEACHERS_API}/${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers: getAuthHeaders(),
    body: JSON.stringify(payload),
  });
  return parseResponse(res);
}

export async function assignTeacher(payload) {
  const res = await safeFetch(`${TEACHERS_API}/assign`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(payload),
  });
  return parseResponse(res);
}

export async function getAssigns({ teacherId = '', className = '', day = '' } = {}) {
  const params = new URLSearchParams();
  if (teacherId && teacherId.trim()) params.set('teacherId', teacherId.trim());
  if (className && className.trim()) params.set('class', className.trim());
  if (day && day.trim()) params.set('day', day.trim());

  const query = params.toString();
  const url = query ? `${TEACHERS_API}/assign?${query}` : `${TEACHERS_API}/assign`;

  const res = await safeFetch(url, {
    method: 'GET',
    headers: getAuthHeaders(),
  });
  return parseResponse(res);
}

export async function getTimetable({ className = '', day = '', teacherId = '' } = {}) {
  const params = new URLSearchParams();
  if (className && className.trim()) params.set('class', className.trim());
  if (day && day.trim()) params.set('day', day.trim());
  if (teacherId && teacherId.trim()) params.set('teacherId', teacherId.trim());

  const query = params.toString();
  const url = query ? `${TEACHERS_API}/timetable?${query}` : `${TEACHERS_API}/timetable`;

  const res = await safeFetch(url, {
    method: 'GET',
    headers: getAuthHeaders(),
  });
  return parseResponse(res);
}

export async function deleteAssign(id) {
  const res = await safeFetch(`${TEACHERS_API}/assign/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: getAuthHeaders(),
  });
  return parseResponse(res);
}

export async function applyTeacherLeave(payload) {
  const res = await safeFetch(`${TEACHERS_API}/leave`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(payload),
  });
  return parseResponse(res);
}

export async function getTeacherLeaves({ teacherId = '', status = '' } = {}) {
  const params = new URLSearchParams();
  if (teacherId && teacherId.trim()) params.set('teacherId', teacherId.trim());
  if (status && status.trim()) params.set('status', status.trim());

  const query = params.toString();
  const url = query ? `${TEACHERS_API}/leave?${query}` : `${TEACHERS_API}/leave`;

  const res = await safeFetch(url, {
    method: 'GET',
    headers: getAuthHeaders(),
  });
  return parseResponse(res);
}

export async function approveTeacherLeave(id, payload = {}) {
  const res = await safeFetch(`${TEACHERS_API}/leave/${encodeURIComponent(id)}/approve`, {
    method: 'PUT',
    headers: getAuthHeaders(),
    body: JSON.stringify(payload),
  });
  return parseResponse(res);
}

export async function rejectTeacherLeave(id, payload) {
  const res = await safeFetch(`${TEACHERS_API}/leave/${encodeURIComponent(id)}/reject`, {
    method: 'PUT',
    headers: getAuthHeaders(),
    body: JSON.stringify(payload),
  });
  return parseResponse(res);
}
