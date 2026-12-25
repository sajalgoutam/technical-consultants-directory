const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

async function req(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { "Content-Type": "application/json", ...(options.headers || {}) },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}

// Leads
export const fetchLeads = () => req("/leads");
export const createLead = (payload) => req("/leads", { method: "POST", body: JSON.stringify(payload) });
export const purchaseLead = (leadId, consultantId) => req(`/leads/${leadId}/purchase`, { method: "POST", body: JSON.stringify({ consultantId }) });
export const deleteLead = (leadId) => req(`/leads/${leadId}`, { method: "DELETE" });

// Payments
export const fetchPayments = () => req("/payments");
export const createPayment = (payload) => req("/payments", { method: "POST", body: JSON.stringify(payload) });

// Portfolio
export const fetchPortfolio = (consultantId) => req(consultantId ? `/portfolio?consultantId=${consultantId}` : "/portfolio");
export const createPortfolioItem = (payload) => req("/portfolio", { method: "POST", body: JSON.stringify(payload) });
export const updatePortfolioStatus = (id, approvalStatus) => req(`/portfolio/${id}/status`, { method: "PUT", body: JSON.stringify({ approvalStatus }) });
export const deletePortfolioItem = (id) => req(`/portfolio/${id}`, { method: "DELETE" });

// Bookings & Projects
export const updateBookingStatus = (id, status) => req(`/bookings/${id}/status`, { method: "PUT", body: JSON.stringify({ status }) });
export const rescheduleBooking = (id, bookingDate, timeSlot) => req(`/bookings/${id}/reschedule`, { method: "PUT", body: JSON.stringify({ bookingDate, timeSlot }) });
export const payBooking = (id) => req(`/bookings/${id}/payment`, { method: "PUT" });
export const deleteBooking = (id) => req(`/bookings/${id}`, { method: "DELETE" });
export const updateProjectStatus = (id, status) => req(`/projects/${id}/status`, { method: "PUT", body: JSON.stringify({ status }) });
export const deleteProject = (id) => req(`/projects/${id}`, { method: "DELETE" });

// Consultant verification, hours & plan
export const verifyConsultant = (id, isVerified) => req(`/consultants/${id}/verify`, { method: "PUT", body: JSON.stringify({ isVerified }) });
export const updateWorkingHours = (id, workingHours, availability) => req(`/consultants/${id}/working-hours`, { method: "PUT", body: JSON.stringify({ workingHours, availability }) });
export const updateConsultantPlan = (id, plan) => req(`/consultants/${id}/plan`, { method: "PUT", body: JSON.stringify({ plan }) });

// Clients
export const fetchClients = () => req("/clients");
export const updateClientProfile = (id, payload) => req(`/clients/${id}/profile`, { method: "PUT", body: JSON.stringify(payload) });
export const verifyClient = (id, isVerified) => req(`/clients/${id}/verify`, { method: "PUT", body: JSON.stringify({ isVerified }) });

// Saved consultants & Search history
export const fetchSavedConsultants = (clientId = 0) => req(`/saved-consultants?clientId=${clientId}`);
export const saveConsultant = (clientId, consultantId) => req("/saved-consultants", { method: "POST", body: JSON.stringify({ clientId, consultantId }) });
export const unsaveConsultant = (clientId, consultantId) => req(`/saved-consultants/${consultantId}?clientId=${clientId}`, { method: "DELETE" });
export const fetchSearchHistory = (clientId = 0) => req(`/search-history?clientId=${clientId}`);
export const addSearchHistory = (clientId, queryText) => req("/search-history", { method: "POST", body: JSON.stringify({ clientId, queryText }) });

// Match requests
export const fetchMatchRequests = () => req("/match-requests");
export const createMatchRequest = (payload) => req("/match-requests", { method: "POST", body: JSON.stringify(payload) });

// Direct messages
export const fetchDirectMessages = () => req("/messages");
export const sendDirectMessage = (payload) => req("/messages", { method: "POST", body: JSON.stringify(payload) });
export const markMessagesRead = (peerName) => req("/messages/read", { method: "PUT", body: JSON.stringify({ peerName }) });

// Match recommendations & AI Assistant
export const fetchMatchRecommendations = (payload) => req("/match-recommendations", { method: "POST", body: JSON.stringify(payload) });
export const askAssistant = (message, clientName) => req("/assistant/chat", { method: "POST", body: JSON.stringify({ message, clientName }) });

// Disputes
export const fetchDisputes = () => req("/disputes");
export const createDispute = (payload) => req("/disputes", { method: "POST", body: JSON.stringify(payload) });
export const updateDispute = (id, payload) => req(`/disputes/${id}`, { method: "PUT", body: JSON.stringify(payload) });

// Banners
export const fetchBanners = () => req("/banners");
export const createBanner = (payload) => req("/banners", { method: "POST", body: JSON.stringify(payload) });
export const toggleBanner = (id) => req(`/banners/${id}/toggle`, { method: "PUT" });
export const deleteBanner = (id) => req(`/banners/${id}`, { method: "DELETE" });

// Case studies admin
export const createCaseStudy = (payload) => req("/case-studies", { method: "POST", body: JSON.stringify(payload) });
export const deleteCaseStudy = (id) => req(`/case-studies/${id}`, { method: "DELETE" });

// Admin summary
export const fetchAdminSummary = () => req("/admin/summary");
