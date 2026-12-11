import { MESSAGES } from '../constants/messages';
import { apiFetch, appendPaginationParams } from './api';

const API_ORIGIN = (import.meta.env && import.meta.env.VITE_API_URL) || 'http://localhost:5000/api';
const API_BASE = API_ORIGIN.replace(/\/$/, '');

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
    return await apiFetch(url, options);
  } catch {
    throw new Error(MESSAGES.SERVER_UNREACHABLE);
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

export async function sendFeeReminder(studentId, payload = {}) {
  const res = await safeFetch(`${API_BASE}/fees/reminder/${encodeURIComponent(studentId)}`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(payload),
  });
  return parseResponse(res);
}

export async function sendBulkFeeReminder(payload = {}) {
  const res = await safeFetch(`${API_BASE}/fees/reminder/bulk`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(payload),
  });
  return parseResponse(res);
}

export async function getReminderHistory(studentId = '') {
  const params = new URLSearchParams();
  if (studentId && String(studentId).trim()) {
    params.set('studentId', String(studentId).trim());
  }
  const query = params.toString();
  const url = query
    ? `${API_BASE}/fees/reminder/history?${query}`
    : `${API_BASE}/fees/reminder/history`;
  const res = await safeFetch(url, {
    method: 'GET',
    headers: getAuthHeaders(),
  });
  return parseResponse(res);
}

export async function sendAlert(studentId, payload = {}) {
  const res = await safeFetch(`${API_BASE}/attendance/notify/${encodeURIComponent(studentId)}`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(payload),
  });
  return parseResponse(res);
}

export async function sendBulkAlert(payload = {}) {
  const res = await safeFetch(`${API_BASE}/attendance/notify/bulk`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(payload),
  });
  return parseResponse(res);
}

export async function getAlertHistory(studentId = '') {
  const params = new URLSearchParams();
  if (studentId && String(studentId).trim()) {
    params.set('studentId', String(studentId).trim());
  }
  const query = params.toString();
  const url = query
    ? `${API_BASE}/attendance/notify/history?${query}`
    : `${API_BASE}/attendance/notify/history`;
  const res = await safeFetch(url, {
    method: 'GET',
    headers: getAuthHeaders(),
  });
  return parseResponse(res);
}

export async function sendResultNotify(examId, studentId, payload = {}) {
  const res = await safeFetch(
    `${API_BASE}/exams/${encodeURIComponent(examId)}/notify/${encodeURIComponent(studentId)}`,
    {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload),
    }
  );
  return parseResponse(res);
}

export async function sendBulkResultNotify(examId, payload = {}) {
  const res = await safeFetch(`${API_BASE}/exams/${encodeURIComponent(examId)}/notify/bulk`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(payload),
  });
  return parseResponse(res);
}

export async function getResultNotifyHistory(examId, studentId = '') {
  const params = new URLSearchParams();
  if (studentId && String(studentId).trim()) {
    params.set('studentId', String(studentId).trim());
  }
  const query = params.toString();
  const base = `${API_BASE}/exams/${encodeURIComponent(examId)}/notify/history`;
  const url = query ? `${base}?${query}` : base;
  const res = await safeFetch(url, {
    method: 'GET',
    headers: getAuthHeaders(),
  });
  return parseResponse(res);
}

export async function notifyNotice(noticeId, payload = {}) {
  const res = await safeFetch(`${API_BASE}/notices/${encodeURIComponent(noticeId)}/notify`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(payload),
  });
  return parseResponse(res);
}

export async function notifyHomework(homeworkId, payload = {}) {
  const res = await safeFetch(`${API_BASE}/homework/${encodeURIComponent(homeworkId)}/notify`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(payload),
  });
  return parseResponse(res);
}

export async function getDashboardNotifyHistory({ type = '', refId = '' } = {}) {
  const params = new URLSearchParams();
  if (type && String(type).trim()) params.set('type', String(type).trim());
  if (refId && String(refId).trim()) params.set('refId', String(refId).trim());
  const query = params.toString();
  const base = `${API_BASE}/notices/notify/history`;
  const url = query ? `${base}?${query}` : base;
  const res = await safeFetch(url, {
    method: 'GET',
    headers: getAuthHeaders(),
  });
  return parseResponse(res);
}

export async function getNotifyStudents({ className = '' } = {}) {
  const params = new URLSearchParams();
  if (className && String(className).trim()) params.set('className', String(className).trim());
  const query = params.toString();
  const base = `${API_BASE}/notices/notify/students`;
  const url = query ? `${base}?${query}` : base;
  const res = await safeFetch(url, {
    method: 'GET',
    headers: getAuthHeaders(),
  });
  return parseResponse(res);
}


// STORY-705: Unified Notification System (In-App + WhatsApp + SMS Fallback + FCM Token)
export async function getNotifications({ userId = '', studentId = '', channel = '', status = '', type = '', page, limit = 100 } = {}) {
  const params = new URLSearchParams();
  if (userId && String(userId).trim()) params.set('userId', String(userId).trim());
  if (studentId && String(studentId).trim()) params.set('studentId', String(studentId).trim());
  if (channel && String(channel).trim()) params.set('channel', String(channel).trim());
  if (status && String(status).trim()) params.set('status', String(status).trim());
  if (type && String(type).trim()) params.set('type', String(type).trim());
  appendPaginationParams(params, { page, limit });

  const query = params.toString();
  const url = query ? `${API_BASE}/notifications?${query}` : `${API_BASE}/notifications`;
  const res = await safeFetch(url, {
    method: 'GET',
    headers: getAuthHeaders(),
  });
  return parseResponse(res);
}

export async function markRead(payload = {}) {
  const body =
    typeof payload === 'string' ? { notificationId: payload } : payload;
  const res = await safeFetch(`${API_BASE}/notifications/mark-read`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(body),
  });
  const data = await parseResponse(res);
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('notifications:updated'));
  }
  return data;
}

export async function sendNotification(payload = {}) {
  const res = await safeFetch(`${API_BASE}/notifications/send`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(payload),
  });
  const data = await parseResponse(res);
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('notifications:updated'));
  }
  return data;
}

export async function sendWhatsApp(payload = {}) {
  const res = await safeFetch(`${API_BASE}/notifications/whatsapp`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(payload),
  });
  const data = await parseResponse(res);
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('notifications:updated'));
  }
  return data;
}

export async function saveFcmToken(payload = {}) {
  const normalized =
    typeof payload === 'string'
      ? { fcmToken: payload }
      : {
          ...payload,
          fcmToken: payload.fcmToken || payload.token || '',
        };
  const res = await safeFetch(`${API_BASE}/notifications/fcm-token`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(normalized),
  });
  return parseResponse(res);
}
