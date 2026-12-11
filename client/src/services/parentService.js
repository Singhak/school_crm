import api from './api';

export async function getParentChildren() {
  return api.get('/parent/children');
}

export async function getChildAttendance(studentId) {
  return api.get(`/parent/child/${encodeURIComponent(studentId)}/attendance`);
}

export async function getChildFees(studentId) {
  return api.get(`/parent/child/${encodeURIComponent(studentId)}/fees`);
}

export async function getChildHomework(studentId) {
  return api.get(`/parent/child/${encodeURIComponent(studentId)}/homework`);
}

export async function getChildNotices(studentId) {
  return api.get(`/parent/child/${encodeURIComponent(studentId)}/notices`);
}

export async function getChildResults(studentId) {
  return api.get(`/parent/child/${encodeURIComponent(studentId)}/results`);
}
