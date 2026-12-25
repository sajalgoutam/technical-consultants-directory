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

export async function updateClientPlan(clientId, plan) {
  const res = await fetch(`${API_BASE}/clients/${encodeURIComponent(clientId)}/plan`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ plan }),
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

export async function fetchContactMessages() {
  const res = await fetch(`${API_BASE}/contact`);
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

export async function fetchConsultantReviews(consultantId) {
  const res = await fetch(`${API_BASE}/consultants/${encodeURIComponent(consultantId)}/reviews`);
  return handleResponse(res);
}

export async function createConsultantReview(consultantId, reviewData) {
  const res = await fetch(`${API_BASE}/consultants/${encodeURIComponent(consultantId)}/reviews`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(reviewData),
  });
  return handleResponse(res);
}

export async function fetchProjects() {
  const res = await fetch(`${API_BASE}/projects`);
  return handleResponse(res);
}

export async function createProject(projectData) {
  const res = await fetch(`${API_BASE}/projects`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(projectData),
  });
  return handleResponse(res);
}

export async function fetchBookings() {
  const res = await fetch(`${API_BASE}/bookings`);
  return handleResponse(res);
}

export async function createBooking(bookingData) {
  const res = await fetch(`${API_BASE}/bookings`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(bookingData),
  });
  return handleResponse(res);
}

export async function fetchCaseStudies() {
  const res = await fetch(`${API_BASE}/case-studies`);
  return handleResponse(res);
}

export async function fetchTestimonials() {
  const res = await fetch(`${API_BASE}/testimonials`);
  return handleResponse(res);
}
