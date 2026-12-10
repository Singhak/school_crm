const TOKEN_STORAGE_KEY = 'school_crm_token';
const TEN_DIGIT_REGEX = /^\d{10}$/;

const form = document.getElementById('enquiryForm');
const saveBtn = document.getElementById('saveBtn');
const resetBtn = document.getElementById('resetBtn');
const formAlert = document.getElementById('formAlert');
const listAlert = document.getElementById('listAlert');
const enquiryListBody = document.getElementById('enquiryListBody');
const searchInput = document.getElementById('searchInput');
const statusFilter = document.getElementById('statusFilter');
const authTokenInput = document.getElementById('authToken');
const saveTokenBtn = document.getElementById('saveTokenBtn');

function getAuthToken() {
  return localStorage.getItem(TOKEN_STORAGE_KEY) || '';
}

function showAlert(el, message, type) {
  el.textContent = message;
  el.className = `alert ${type === 'success' ? 'alert-success' : 'alert-error'}`;
}

function hideAlert(el) {
  el.textContent = '';
  el.className = 'alert hidden';
}

function formatDate(value) {
  if (!value) return '-';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '-';
  return d.toISOString().slice(0, 10);
}

function getTodayDateString() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function validateFormPayload(data) {
  if (!data.student_name) return 'Student Naam chahiye';
  if (!data.class_seeking) return 'Class Seeking chahiye';
  if (!data.parent_name) return 'Parent Naam chahiye';
  if (!data.mobile) return 'Mobile chahiye';
  if (!TEN_DIGIT_REGEX.test(data.mobile)) return 'Mobile 10 digit ka hona chahiye';
  if (data.whatsapp_no && !TEN_DIGIT_REGEX.test(data.whatsapp_no)) {
    return 'WhatsApp No 10 digit ka hona chahiye';
  }
  if (!data.source) return 'Source chahiye';
  if (!data.followup_date) return 'Follow-up Date chahiye';
  if (data.followup_date < getTodayDateString()) {
    return 'Follow-up Date aaj se pehle ki nahi ho sakti';
  }
  return null;
}

function renderEnquiries(items) {
  enquiryListBody.innerHTML = '';
  if (!Array.isArray(items) || items.length === 0) {
    const tr = document.createElement('tr');
    const td = document.createElement('td');
    td.colSpan = 7;
    td.className = 'empty-state';
    td.textContent = 'Koi enquiry nahi mili.';
    tr.appendChild(td);
    enquiryListBody.appendChild(tr);
    return;
  }

  for (const item of items) {
    const tr = document.createElement('tr');
    const cells = [
      item.student_name || '-',
      item.class_seeking || '-',
      item.parent_name || '-',
      item.mobile || '-',
      item.source || '-',
      formatDate(item.followup_date),
      item.status || 'new',
    ];
    for (const val of cells) {
      const td = document.createElement('td');
      td.textContent = val;
      tr.appendChild(td);
    }
    enquiryListBody.appendChild(tr);
  }
}

async function fetchEnquiries() {
  hideAlert(listAlert);
  const token = getAuthToken();
  if (!token) {
    renderEnquiries([]);
    return;
  }

  const params = new URLSearchParams();
  if (statusFilter.value) params.set('status', statusFilter.value);
  if (searchInput.value.trim()) params.set('search', searchInput.value.trim());

  try {
    const res = await fetch(`/api/enquiries?${params.toString()}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const body = await res.json();
    if (!res.ok || !body.success) {
      showAlert(listAlert, body.error?.message || 'List load nahi ho payi', 'error');
      return;
    }
    renderEnquiries(body.data);
  } catch (err) {
    showAlert(listAlert, 'Server se connect nahi ho paya', 'error');
  }
}

saveTokenBtn.addEventListener('click', () => {
  const token = authTokenInput.value.trim();
  if (token) {
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
  }
  fetchEnquiries();
});

resetBtn.addEventListener('click', () => {
  form.reset();
  hideAlert(formAlert);
  saveBtn.disabled = false;
});

searchInput.addEventListener('input', fetchEnquiries);
statusFilter.addEventListener('change', fetchEnquiries);

async function submitEnquiry(payload, token) {
  const res = await fetch('/api/enquiries', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });
  const body = await res.json();
  return { res, body };
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  hideAlert(formAlert);

  const formData = new FormData(form);
  const payload = Object.fromEntries(formData.entries());
  for (const key of Object.keys(payload)) {
    if (typeof payload[key] === 'string') payload[key] = payload[key].trim();
  }

  const validationError = validateFormPayload(payload);
  if (validationError) {
    showAlert(formAlert, validationError, 'error');
    return;
  }

  const token = getAuthToken();
  if (!token) {
    showAlert(formAlert, 'Login chahiye - upar Admin/Principal JWT token set karein', 'error');
    return;
  }

  // Guardrail: Save ke baad button disable hoga
  saveBtn.disabled = true;

  try {
    let { res, body } = await submitEnquiry(payload, token);

    if (res.status === 409 && body.error?.code === 'DUPLICATE_MOBILE_WARNING') {
      const proceed = window.confirm(body.error.message);
      if (!proceed) {
        showAlert(formAlert, body.error.message, 'error');
        saveBtn.disabled = false;
        return;
      }
      ({ res, body } = await submitEnquiry({ ...payload, confirm_duplicate: true }, token));
    }

    if (!res.ok || !body.success) {
      showAlert(formAlert, body.error?.message || 'Enquiry save nahi ho payi', 'error');
      saveBtn.disabled = false;
      return;
    }

    const msg = body.warning ? `${body.message} (Warning: ${body.warning})` : body.message || 'Enquiry save ho gayi';
    showAlert(formAlert, msg, 'success');
    form.reset();
    await fetchEnquiries();
  } catch (err) {
    showAlert(formAlert, 'Server se connect nahi ho paya', 'error');
    saveBtn.disabled = false;
  }
});

// Initialize
const followupDateInput = document.getElementById('followup_date');
if (followupDateInput) {
  followupDateInput.min = getTodayDateString();
}
authTokenInput.value = getAuthToken();
fetchEnquiries();
