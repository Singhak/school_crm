import api, { appendPaginationParams } from './api';

export async function getEnquiries({
  search = '',
  status = '',
  followup = '',
  filter = '',
  page,
  limit,
} = {}) {
  const params = new URLSearchParams();
  if (search && search.trim()) params.set('search', search.trim());
  if (status && status.trim()) params.set('status', status.trim());
  if (followup && followup.trim()) params.set('followup', followup.trim());
  if (filter && filter.trim()) params.set('filter', filter.trim());
  appendPaginationParams(params, { page, limit });

  const query = params.toString();
  const url = query ? `/enquiries?${query}` : '/enquiries';
  return api.get(url);
}

export async function getEnquiryById(id) {
  return api.get(`/enquiries/${encodeURIComponent(id)}`);
}

export async function createEnquiry(payload) {
  return api.post('/enquiries', payload);
}

export async function updateEnquiryFollowup(id, payload) {
  return api.patch(`/enquiries/${encodeURIComponent(id)}/followup`, payload);
}
