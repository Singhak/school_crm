import api from './api';

export async function getOnboarding(token) {
  const qs = new URLSearchParams({ token: String(token || '') }).toString();
  return api.get(`/onboarding?${qs}`);
}

export async function sendOtp(token) {
  return api.post('/onboarding/send-otp', { token });
}

export async function verifyOtp(token, otp) {
  return api.post('/onboarding/verify-otp', { token, otp });
}

export async function saveStep1(payload) {
  return api.post('/onboarding/step1', payload);
}

export async function saveStep2(payload) {
  return api.post('/onboarding/step2', payload);
}

export async function saveStep3(payload) {
  return api.post('/onboarding/step3', payload);
}

export async function saveStep4(payload) {
  return api.post('/onboarding/step4', payload);
}

export async function getProgress(token) {
  const qs = new URLSearchParams({ token: String(token || '') }).toString();
  return api.get(`/onboarding/progress?${qs}`);
}
