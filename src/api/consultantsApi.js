const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

async function handleResponse(res) {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed with status ${res.status}`);
  }
  return data;
}

export async function fetchConsultants() {
  const res = await fetch(`${API_BASE}/consultants`);
  return handleResponse(res);
}

export async function fetchConsultantById(id) {
  const res = await fetch(`${API_BASE}/consultants/${encodeURIComponent(id)}`);
  return handleResponse(res);
}

export async function createConsultant(consultant) {
  const res = await fetch(`${API_BASE}/consultants`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(consultant),
  });
  return handleResponse(res);
}

export async function updateConsultant(id, consultant) {
  const res = await fetch(`${API_BASE}/consultants/${encodeURIComponent(id)}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(consultant),
  });
  return handleResponse(res);
}

export async function deleteConsultant(id) {
  const res = await fetch(`${API_BASE}/consultants/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
  return handleResponse(res);
}

export async function registerClient(clientData) {
  const res = await fetch(`${API_BASE}/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(clientData),
  });
  return handleResponse(res);
}

export async function loginClient(credentials) {
  const res = await fetch(`${API_BASE}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(credentials),
  });
  return handleResponse(res);
}

export async function submitContactMessage(messageData) {
  const res = await fetch(`${API_BASE}/contact`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(messageData),
  });
  return handleResponse(res);
}

export async function submitConsultantInquiry(inquiryData) {
  const res = await fetch(`${API_BASE}/inquiries`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(inquiryData),
  });
  return handleResponse(res);
}

export async function fetchMembershipPlans() {
  const res = await fetch(`${API_BASE}/plans`);
  return handleResponse(res);
}

export async function fetchStats() {
  const res = await fetch(`${API_BASE}/stats`);
  return handleResponse(res);
}
