import api, { appendPaginationParams } from './api';

export async function createTeacher(payload) {
  return api.post('/teachers', payload);
}

export async function getTeachers({ search = '', subject = '', status = '', page, limit } = {}) {
  const params = new URLSearchParams();
  if (search && search.trim()) params.set('search', search.trim());
  if (subject && subject.trim()) params.set('subject', subject.trim());
  if (status && status.trim()) params.set('status', status.trim());
  appendPaginationParams(params, { page, limit });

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
  return api.post('/teachers/assign', payload);
}

export async function getAssigns({ teacherId = '', className = '', day = '', page, limit } = {}) {
  const params = new URLSearchParams();
  if (teacherId && teacherId.trim()) params.set('teacherId', teacherId.trim());
  if (className && className.trim()) params.set('class', className.trim());
  if (day && day.trim()) params.set('day', day.trim());
  appendPaginationParams(params, { page, limit });

  const query = params.toString();
  const url = query ? `/teachers/assign?${query}` : '/teachers/assign';
  return api.get(url);
}

export async function getTimetable({ className = '', day = '', teacherId = '' } = {}) {
  const params = new URLSearchParams();
  if (className && className.trim()) params.set('class', className.trim());
  if (day && day.trim()) params.set('day', day.trim());
  if (teacherId && teacherId.trim()) params.set('teacherId', teacherId.trim());

  const query = params.toString();
  const url = query ? `/teachers/timetable?${query}` : '/teachers/timetable';
  return api.get(url);
}

export async function updateAssign(id, payload) {
  return api.put(`/teachers/assign/${encodeURIComponent(id)}`, payload);
}

export async function deleteAssign(id) {
  return api.delete(`/teachers/assign/${encodeURIComponent(id)}`);
}

export async function applyTeacherLeave(payload) {
  return api.post('/teachers/leave', payload);
}

export async function getTeacherLeaves({ teacherId = '', status = '', page, limit } = {}) {
  const params = new URLSearchParams();
  if (teacherId && teacherId.trim()) params.set('teacherId', teacherId.trim());
  if (status && status.trim()) params.set('status', status.trim());
  appendPaginationParams(params, { page, limit });

  const query = params.toString();
  const url = query ? `/teachers/leave?${query}` : '/teachers/leave';
  return api.get(url);
}

export async function approveTeacherLeave(id, payload = {}) {
  return api.put(`/teachers/leave/${encodeURIComponent(id)}/approve`, payload);
}

export async function rejectTeacherLeave(id, payload) {
  return api.put(`/teachers/leave/${encodeURIComponent(id)}/reject`, payload);
}

export async function getTeacherReport({ date = '', subject = '' } = {}) {
  const params = new URLSearchParams();
  if (date && String(date).trim()) params.set('date', String(date).trim());
  if (subject && String(subject).trim()) params.set('subject', String(subject).trim());

  const query = params.toString();
  const url = query
    ? `/teachers/report/summary?${query}`
    : '/teachers/report/summary';
  return api.get(url);
}

export async function getTeacherLedger(teacherId, { page, limit } = {}) {
  const params = new URLSearchParams();
  if (teacherId) params.set('teacherId', String(teacherId).trim());
  appendPaginationParams(params, { page, limit });

  return api.get(`/teachers/ledger?${params.toString()}`);
}

export async function createTeacherCorrection(payload) {
  return api.post('/teachers/correction', payload);
}

export async function getTeacherCorrectionHistory(teacherId = '') {
  const params = new URLSearchParams();
  if (teacherId && String(teacherId).trim()) {
    params.set('teacherId', String(teacherId).trim());
  }

  const query = params.toString();
  const url = query
    ? `/teachers/correction/history?${query}`
    : '/teachers/correction/history';
  return api.get(url);
}
