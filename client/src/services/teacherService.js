import api from './api';

export async function createTeacher(payload) {
  return api.post('/teachers', payload);
}

export async function getTeachers({ search = '', subject = '', status = '' } = {}) {
  const params = new URLSearchParams();
  if (search && search.trim()) params.set('search', search.trim());
  if (subject && subject.trim()) params.set('subject', subject.trim());
  if (status && status.trim()) params.set('status', status.trim());

  const query = params.toString();
  const url = query ? `/teachers?${query}` : '/teachers';
  return api.get(url);
}

export async function getTeacher(id) {
  return api.get(`/teachers/${encodeURIComponent(id)}`);
}

export async function updateTeacher(id, payload) {
  return api.put(`/teachers/${encodeURIComponent(id)}`, payload);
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

export async function getTeacherReport({ date = '', subject = '' } = {}) {
  const params = new URLSearchParams();
  if (date && String(date).trim()) params.set('date', String(date).trim());
  if (subject && String(subject).trim()) params.set('subject', String(subject).trim());

  const query = params.toString();
  const url = query
    ? `${TEACHERS_API}/report/summary?${query}`
    : `${TEACHERS_API}/report/summary`;

  const res = await safeFetch(url, {
    method: 'GET',
    headers: getAuthHeaders(),
  });
  return parseResponse(res);
}

export async function getTeacherLedger(teacherId) {
  const params = new URLSearchParams();
  if (teacherId) params.set('teacherId', String(teacherId).trim());

  const res = await safeFetch(`${TEACHERS_API}/ledger?${params.toString()}`, {
    method: 'GET',
    headers: getAuthHeaders(),
  });
  return parseResponse(res);
}

export async function createTeacherCorrection(payload) {
  const res = await safeFetch(`${TEACHERS_API}/correction`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(payload),
  });
  return parseResponse(res);
}

export async function getTeacherCorrectionHistory(teacherId = '') {
  const params = new URLSearchParams();
  if (teacherId && String(teacherId).trim()) {
    params.set('teacherId', String(teacherId).trim());
  }

  const query = params.toString();
  const url = query
    ? `${TEACHERS_API}/correction/history?${query}`
    : `${TEACHERS_API}/correction/history`;

  const res = await safeFetch(url, {
    method: 'GET',
    headers: getAuthHeaders(),
  });
  return parseResponse(res);
}
