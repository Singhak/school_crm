import api, { appendPaginationParams } from './api';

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
  appendPaginationParams(query, { page: params.page, limit: params.limit });
  const qs = query.toString();
  return api.get(`/admin/leads${qs ? `?${qs}` : ''}`);
}

export async function updateLeadStatus(id, status) {
  return api.patch(`/admin/leads/${id}/status`, { status });
}

export async function createSchool(payload) {
  return api.post('/admin/schools', payload);
}

export async function getSchools(params = {}) {
  const query = new URLSearchParams();
  appendPaginationParams(query, { page: params.page, limit: params.limit });
  const qs = query.toString();
  return api.get(`/admin/schools${qs ? `?${qs}` : ''}`);
}

export async function sendOtp(mobile) {
  return api.post('/auth/send-otp', { mobile });
}

export async function verifyOtp(mobile, otp) {
  return api.post('/auth/verify-otp', { mobile, otp });
}

export async function demoLogin(role) {
  return api.post('/auth/demo-login', { role });
}

export async function getDemoStatus() {
  return api.get('/auth/demo-status');
}

export async function demoSwitchRole(role) {
  return api.post('/auth/demo-switch-role', { role });
}

export async function googleLogin(payload) {
  return api.post('/auth/google', payload);
}

export async function firebaseVerify(idToken, extra = {}) {
  return api.post('/auth/firebase-verify', { idToken, ...extra });
}

export async function refreshSession(refreshToken, deviceId = '') {
  return api.post('/auth/refresh', { refreshToken, deviceId });
}

export async function saveFCMToken(fcmToken) {
  return api.post('/notifications/fcm-token', { fcmToken });
}

export async function getMe() {
  return api.get('/auth/me');
}

export async function getSession() {
  return api.get('/auth/session');
}

export async function getOwnerSummary() {
  return api.get('/owner/summary');
}

export async function getPrincipalSummary() {
  return api.get('/principal/summary');
}

export async function getAccountantSummary() {
  return api.get('/accountant/summary');
}

export async function getReceptionistSummary() {
  return api.get('/receptionist/summary');
}

export async function migrateRole(payload) {
  return api.post('/admin/migrate-role', payload);
}

export async function getCreatableRoles() {
  return api.get('/auth/roles');
}

export async function getUsers(params = {}) {
  const query = new URLSearchParams();
  if (params.role && params.role !== 'All') {
    query.set('role', params.role);
  }
  if (params.search && params.search.trim()) {
    query.set('search', params.search.trim());
  }
  appendPaginationParams(query, { page: params.page, limit: params.limit });
  const qs = query.toString();
  return api.get(`/users${qs ? `?${qs}` : ''}`);
}

export async function getUserById(id) {
  return api.get(`/users/${id}`);
}

export async function updateUserExtraRoles(id, extraRoles) {
  return api.post(`/users/${id}/extra-roles`, { extraRoles });
}

export async function removeUserExtraRole(id, role) {
  return api.delete(`/users/${id}/extra-roles/${encodeURIComponent(role)}`);
}

export async function logout() {
  try {
    const refreshToken =
      typeof window !== 'undefined' ? window.localStorage.getItem('refreshToken') : '';
    await api.post('/auth/logout', refreshToken ? { refreshToken } : {});
  } catch {
    // Proceed with client-side session cleanup even if request fails
  } finally {
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.removeItem('token');
        window.localStorage.removeItem('refreshToken');
        window.localStorage.removeItem('user');
        window.localStorage.removeItem('school');
        window.localStorage.removeItem('onboarding_token');
      } catch {
        // Ignore storage errors
      }
    }
  }
}
