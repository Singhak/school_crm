import api, { appendPaginationParams } from './api';

export async function getStudents({
  search = '',
  class_name = '',
  section = '',
  status = '',
  page,
  limit,
} = {}) {
  const params = new URLSearchParams();
  if (search && search.trim()) params.set('search', search.trim());
  if (class_name && class_name.trim()) params.set('class_name', class_name.trim());
  if (section && section.trim()) params.set('section', section.trim());
  if (status && status.trim()) params.set('status', status.trim());
  appendPaginationParams(params, { page, limit });

  const query = params.toString();
  const url = query ? `/students?${query}` : '/students';
  return api.get(url);
}

export async function getStudentById(id) {
  return api.get(`/students/${encodeURIComponent(id)}`);
}

export async function createStudent(payload) {
  return api.post('/students', payload);
}

export async function bulkCreateStudents(students) {
  return api.post('/students/bulk', { students });
}

export async function updateStudent(id, payload) {
  return api.put(`/students/${encodeURIComponent(id)}`, payload);
}

export async function getAdmissionSlip(admissionId) {
  return api.get(`/admissions/${encodeURIComponent(admissionId)}/slip`);
}
