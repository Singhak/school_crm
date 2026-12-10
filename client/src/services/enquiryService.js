const API_ORIGIN = (import.meta.env && import.meta.env.VITE_API_URL) || 'http://localhost:5000/api';
const API_BASE = `${API_ORIGIN.replace(/\/$/, '')}/enquiries`;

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

export async function getEnquiries({ search = '', status = '', followup = '' } = {}) {
  const params = new URLSearchParams();
  if (search && search.trim()) params.set('search', search.trim());
  if (status && status.trim()) params.set('status', status.trim());
  if (followup && followup.trim()) params.set('followup', followup.trim());

  const query = params.toString();
  const url = query ? `${API_BASE}?${query}` : API_BASE;

  const res = await fetch(url, {
    method: 'GET',
    headers: getAuthHeaders(),
  });
  return parseResponse(res);
}

export async function getEnquiryById(id) {
  const res = await fetch(`${API_BASE}/${encodeURIComponent(id)}`, {
    method: 'GET',
    headers: getAuthHeaders(),
  });
  return parseResponse(res);
}

export async function updateEnquiryFollowup(id, payload) {
  const res = await fetch(`${API_BASE}/${encodeURIComponent(id)}/followup`, {
    method: 'PATCH',
    headers: getAuthHeaders(),
    body: JSON.stringify(payload),
  });
  return parseResponse(res);
}
