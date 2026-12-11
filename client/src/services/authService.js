import api from './api';

export async function createLead(payload) {
  return api.post('/leads', payload);
}

export async function getLeads(params = {}) {
  const query = new URLSearchParams();
  if (params.status && params.status !== 'All') {
    query.set('status', params.status);
  }
  if (params.search && params.search.trim()) {
    query.set('search', params.search.trim());
  }
  const qs = query.toString();
  return api.get(`/admin/leads${qs ? `?${qs}` : ''}`);
}

export async function updateLeadStatus(id, status) {
  return api.patch(`/admin/leads/${id}/status`, { status });
}

export async function createSchool(payload) {
  return api.post('/admin/schools', payload);
}

export async function getSchools() {
  return api.get('/admin/schools');
}
