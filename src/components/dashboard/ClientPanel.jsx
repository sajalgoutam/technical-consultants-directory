import { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import {
  fetchConsultants,
  fetchProjects,
  fetchBookings,
  createConsultantReview,
  updateClientPlan
} from "../../api/consultantsApi";
import {
  fetchClients,
  updateClientProfile,
  fetchSavedConsultants,
  saveConsultant,
  unsaveConsultant,
  fetchSearchHistory,
  addSearchHistory,
  fetchMatchRequests,
  createMatchRequest,
  fetchDirectMessages,
  sendDirectMessage,
  fetchPayments,
  createPayment,
  updateProjectStatus,
  deleteProject
} from "../../api/dashboardApi";
import {
  StatCard,
  StatusBanner,
  EmptyState,
  ConfirmDialog
} from "./DashboardWidgets";

function readLoggedInClient() {
  try {
    const raw = localStorage.getItem("loggedInClient");
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export default function ClientPanel({ activeTab }) {
  const [storedClient, setStoredClient] = useState(readLoggedInClient);
  const [clients, setClients] = useState([]);
  const [consultants, setConsultants] = useState([]);
  const [saved, setSaved] = useState([]);
  const [history, setHistory] = useState([]);
  const [projects, setProjects] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [payments, setPayments] = useState([]);
  const [matches, setMatches] = useState([]);
  const [messages, setMessages] = useState([]);
  const [notice, setNotice] = useState(null);
  const [confirmState, setConfirmState] = useState({ open: false });

  const [companyForm, setCompanyForm] = useState({ fullName: "", mobile: "", companyName: "", industry: "" });
  const [searchInput, setSearchInput] = useState("");
  const [matchForm, setMatchForm] = useState({ skills: "", budget: "$3,000 - $5,000", timeline: "4 Weeks", notes: "" });
  const [msgForm, setMsgForm] = useState({ recipientName: "Rahul Sharma", subject: "", body: "" });
  const [reviewForm, setReviewForm] = useState({ consultantId: "", rating: 5, comment: "" });

  const [chatInput, setChatInput] = useState("");
  const [chatMessages, setChatMessages] = useState([
    { role: "bot", text: "Hi! Tell me a skill or budget (e.g. 'Java under $40' or 'AWS') and I'll recommend matching experts from MySQL." }
  ]);

  const activeClient = storedClient || clients[0] || { id: 0, fullName: "Guest Client", plan: "Client Free", isVerified: false };
  const activeClientId = Number(activeClient.id) || 0;

  const loadAll = useCallback(async () => {
    try {
      const [clList, cList, sList, hList, pList, bList, payList, mrList, mList] = await Promise.all([
        fetchClients().catch(() => []),
        fetchConsultants(),
        fetchSavedConsultants(activeClientId),
        fetchSearchHistory(activeClientId),
        fetchProjects(),
        fetchBookings(),
        fetchPayments(),
        fetchMatchRequests(),
        fetchDirectMessages()
      ]);
      setClients(clList);
      setConsultants(cList);
      setSaved(sList);
      setHistory(hList);
      setProjects(pList);
      setBookings(bList);
      setPayments(payList);
      setMatches(mrList);
      setMessages(mList);

      const current = clList.find((c) => c.id === activeClientId) || storedClient;
      if (current) {
        setCompanyForm({
          fullName: current.fullName || "",
          mobile: current.mobile || "",
          companyName: current.companyName || "",
          industry: current.industry || ""
        });
      }
    } catch (err) {
      setNotice({ type: "error", message: err.message });
    }
  }, [activeClientId, storedClient]);

  useEffect(() => {
    const id = setTimeout(() => {
      void loadAll();
    }, 0);
    return () => clearTimeout(id);
  }, [loadAll]);

  const showSuccess = (message) => setNotice({ type: "success", message });
  const showError = (message) => setNotice({ type: "error", message });

  const handleSaveCompany = async (e) => {
    e.preventDefault();
    if (!activeClientId) return showError("Please login with a registered client account to update company profile.");
    try {
      const updated = await updateClientProfile(activeClientId, companyForm);
      localStorage.setItem("loggedInClient", JSON.stringify(updated));
      window.dispatchEvent(new Event("auth-change"));
      setStoredClient(updated);
      showSuccess("Company profile updated in MySQL!");
      await loadAll();
    } catch (err) {
      showError(err.message);
    }
  };

  const handleLogSearch = async (e) => {
    e.preventDefault();
    if (!searchInput.trim()) return;
    try {
      await addSearchHistory(activeClientId, searchInput.trim());
      setSearchInput("");
      showSuccess("Search saved to history.");
      await loadAll();
    } catch (err) {
      showError(err.message);
    }
  };

  const handleToggleSave = async (consultantId) => {
    const isSaved = saved.some((s) => Number(s.id) === Number(consultantId));
    try {
      if (isSaved) {
        await unsaveConsultant(activeClientId, consultantId);
        showSuccess("Removed from saved consultants.");
      } else {
        await saveConsultant(activeClientId, consultantId);
        showSuccess("Consultant saved to shortlist!");
      }
      await loadAll();
    } catch (err) {
      showError(err.message);
    }
  };

  const handleMatchSubmit = async (e) => {
    e.preventDefault();
    try {
      await createMatchRequest({
        clientId: activeClientId,
        clientName: activeClient.fullName,
        ...matchForm
      });
      setMatchForm({ skills: "", budget: "$3,000 - $5,000", timeline: "4 Weeks", notes: "" });
      showSuccess("Get Matched request submitted!");
      await loadAll();
    } catch (err) {
      showError(err.message);
    }
  };

  const handleSendChat = (e) => {
    e.preventDefault();
    const prompt = chatInput.trim();
    if (!prompt) return;
    const lower = prompt.toLowerCase();
    const priceMatch = lower.match(/\$?(\d+)/);
    const maxPrice = priceMatch ? Number(priceMatch[1]) : null;

    const hits = consultants.filter((c) => {
      const text = `${c.name} ${c.title} ${(c.skills || []).join(" ")}`.toLowerCase();
      const words = lower.split(/\s+/).filter((w) => w.length > 2 && !["under", "below", "find", "need", "for"].includes(w));
      const skillHit = words.length === 0 || words.some((w) => text.includes(w));
      const priceHit = !maxPrice || Number(c.hourlyRate) <= maxPrice;
      return skillHit && priceHit;
    });

    const reply =
      hits.length > 0
        ? `Found ${hits.length} match(es): ${hits.slice(0, 3).map((h) => `${h.name} ($${h.hourlyRate}/hr, ${h.title})`).join(" • ")}`
        : "No exact match found. Try keywords like Java, React, Python, or AWS.";

    setChatMessages((prev) => [...prev, { role: "user", text: prompt }, { role: "bot", text: reply }]);
    setChatInput("");
  };

  const handleUpgradeClient = async (targetPlan, amount) => {
    if (!activeClientId) return showError("Please login first to upgrade your client membership.");
    try {
      const updated = await updateClientPlan(activeClientId, targetPlan);
      await createPayment({
        userRole: "client",
        userId: activeClientId,
        userName: activeClient.fullName,
        paymentType: "Subscription",
        description: `Client plan upgraded to ${targetPlan}`,
        amount
      });
      localStorage.setItem("loggedInClient", JSON.stringify(updated));
      window.dispatchEvent(new Event("auth-change"));
      setStoredClient(updated);
      showSuccess(`Upgraded to ${targetPlan}!`);
      await loadAll();
    } catch (err) {
      showError(err.message);
    }
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!reviewForm.consultantId) return showError("Select a consultant to review.");
    try {
      await createConsultantReview(reviewForm.consultantId, {
        reviewerName: activeClient.fullName,
        rating: Number(reviewForm.rating),
        comment: reviewForm.comment
      });
      setReviewForm({ consultantId: "", rating: 5, comment: "" });
      showSuccess("Review published and consultant rating recalculated!");
      await loadAll();
    } catch (err) {
      showError(err.message);
    }
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    try {
      await sendDirectMessage({
        senderRole: "client",
        senderName: activeClient.fullName,
        recipientRole: "consultant",
        recipientName: msgForm.recipientName,
        subject: msgForm.subject,
        body: msgForm.body
      });
      setMsgForm({ ...msgForm, subject: "", body: "" });
      showSuccess("Message sent to consultant!");
      await loadAll();
    } catch (err) {
      showError(err.message);
    }
  };

  const bookingPayments = payments.filter((p) => p.userRole === "client");

  return (
    <div>
      <div className="dash-header">
        <div>
          <h1>Client Dashboard</h1>
          <p>
            Welcome, <strong>{activeClient.fullName}</strong> · Plan: <strong>{activeClient.plan}</strong> ·{" "}
            {activeClient.isVerified ? "✅ Verified Company" : "⏳ Verification Pending"}
          </p>
        </div>
        <Link to="/client-project-posting" className="tc-btn tc-btn-primary">
          + Post Project
        </Link>
      </div>

      <StatusBanner notice={notice} onClose={() => setNotice(null)} />

      <div className="dash-kpi-grid">
        <StatCard label="Saved Consultants" value={saved.length} hint="Shortlisted experts" />
        <StatCard label="Posted Projects" value={projects.length} hint="Live engagements" />
        <StatCard label="Consultation Bookings" value={bookings.length} hint="Scheduled calls" />
        <StatCard label="Get Matched Requests" value={matches.length} hint="Concierge matching" />
      </div>

      {activeTab === "overview" && (
        <>
          <div className="dash-card">
            <h2>Company Profile & Verification</h2>
            <form className="dash-inline-form" onSubmit={handleSaveCompany}>
              <input value={companyForm.fullName} onChange={(e) => setCompanyForm({ ...companyForm, fullName: e.target.value })} placeholder="Contact Name" required />
              <input value={companyForm.mobile} onChange={(e) => setCompanyForm({ ...companyForm, mobile: e.target.value })} placeholder="Mobile" />
              <input value={companyForm.companyName} onChange={(e) => setCompanyForm({ ...companyForm, companyName: e.target.value })} placeholder="Company Name" />
              <input value={companyForm.industry} onChange={(e) => setCompanyForm({ ...companyForm, industry: e.target.value })} placeholder="Industry (e.g. FinTech, SaaS)" />
              <div className="span-2">
                <button type="submit" className="tc-btn tc-btn-primary">Save Company Profile</button>
              </div>
            </form>
          </div>

          <div className="dash-card">
            <div className="dash-card-head">
              <h2>Membership Upgrade & Renewal</h2>
              <span className="tc-badge tc-badge-open">{activeClient.plan}</span>
            </div>
            <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
              <button type="button" className="tc-btn tc-btn-secondary" onClick={() => handleUpgradeClient("Client Standard", 49)}>Standard ($49/mo)</button>
              <button type="button" className="tc-btn tc-btn-primary" onClick={() => handleUpgradeClient("Client Premium", 99)}>Premium ($99/mo)</button>
              <button type="button" className="tc-btn tc-btn-dark" onClick={() => handleUpgradeClient("Client Enterprise", 249)}>Enterprise ($249/mo)</button>
            </div>
          </div>
        </>
      )}

      {activeTab === "saved" && (
        <>
          <div className="dash-card">
            <h2>Consultant Search History</h2>
            <form style={{ display: "flex", gap: "10px", marginBottom: "14px", flexWrap: "wrap" }} onSubmit={handleLogSearch}>
              <input className="dash-search" value={searchInput} onChange={(e) => setSearchInput(e.target.value)} placeholder="Search & save query (e.g. AWS Architect)..." />
              <button type="submit" className="tc-btn tc-btn-primary">Log Search</button>
            </form>
            {history.length === 0 ? (
              <EmptyState message="No search history logged yet." />
            ) : (
              <div className="chip-row">
                {history.map((h) => (
                  <Link key={h.id} to={`/find-consultants?skill=${encodeURIComponent(h.queryText)}`} className="skill-chip">
                    ⌕ {h.queryText}
                  </Link>
                ))}
              </div>
            )}
          </div>

          <div className="dash-card">
            <h2>Shortlist & Save Consultants</h2>
            <div className="dash-table-wrap">
              <table className="dash-table">
                <thead><tr><th>Consultant</th><th>Title</th><th>Rate</th><th>Action</th></tr></thead>
                <tbody>
                  {consultants.map((c) => {
                    const isSaved = saved.some((s) => Number(s.id) === Number(c.id));
                    return (
                      <tr key={c.id}>
                        <td><Link to={`/consultant/${c.id}`}>{c.name}</Link></td>
                        <td>{c.title}</td>
                        <td>${c.hourlyRate}/hr</td>
                        <td>
                          <button type="button" className={`dash-btn-sm ${isSaved ? "dash-btn-sm-danger" : "dash-btn-sm-primary"}`} onClick={() => handleToggleSave(c.id)}>
                            {isSaved ? "Remove" : "Save"}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {activeTab === "matcher" && (
        <>
          <div className="dash-card">
            <h2>AI Consultant Matcher Assistant</h2>
            <div className="dash-chat-box">
              {chatMessages.map((m, idx) => (
                <div key={idx} className={`dash-chat-msg ${m.role === "user" ? "dash-chat-user" : "dash-chat-bot"}`}>
                  {m.text}
                </div>
              ))}
            </div>
            <form style={{ display: "flex", gap: "10px" }} onSubmit={handleSendChat}>
              <input className="dash-search" style={{ maxWidth: "none", flex: 1 }} value={chatInput} onChange={(e) => setChatInput(e.target.value)} placeholder="Ask: Find React developer under $40..." />
              <button type="submit" className="tc-btn tc-btn-primary">Ask AI</button>
            </form>
          </div>

          <div className="dash-card">
            <h2>Get Matched Requests ({matches.length})</h2>
            <form className="dash-inline-form" onSubmit={handleMatchSubmit}>
              <input placeholder="Required Skills" value={matchForm.skills} onChange={(e) => setMatchForm({ ...matchForm, skills: e.target.value })} required />
              <input placeholder="Budget" value={matchForm.budget} onChange={(e) => setMatchForm({ ...matchForm, budget: e.target.value })} required />
              <input placeholder="Timeline" value={matchForm.timeline} onChange={(e) => setMatchForm({ ...matchForm, timeline: e.target.value })} required />
              <input placeholder="Notes" value={matchForm.notes} onChange={(e) => setMatchForm({ ...matchForm, notes: e.target.value })} />
              <div className="span-2"><button type="submit" className="tc-btn tc-btn-primary">Submit Match Request</button></div>
            </form>
            {matches.length > 0 && (
              <div className="dash-table-wrap">
                <table className="dash-table">
                  <thead><tr><th>Skills</th><th>Budget</th><th>Timeline</th><th>Status</th></tr></thead>
                  <tbody>{matches.map((m) => <tr key={m.id}><td>{m.skills}</td><td>{m.budget}</td><td>{m.timeline}</td><td>{m.status}</td></tr>)}</tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}

      {activeTab === "projects" && (
        <div className="dash-card">
          <div className="dash-card-head">
            <h2>Posted Projects & Applicants ({projects.length})</h2>
            <Link to="/client-project-posting" className="tc-btn tc-btn-primary">+ Post New</Link>
          </div>
          {projects.length === 0 ? (
            <EmptyState message="No posted projects yet." />
          ) : (
            <div className="dash-table-wrap">
              <table className="dash-table">
                <thead><tr><th>Project</th><th>Budget</th><th>Status</th><th>Actions</th></tr></thead>
                <tbody>
                  {projects.map((p) => (
                    <tr key={p.id}>
                      <td><strong>{p.title}</strong><br /><small>{p.company}</small></td>
                      <td>{p.budget}</td>
                      <td><span className="tc-badge tc-badge-open">{p.status}</span></td>
                      <td>
                        <button type="button" className="dash-btn-sm dash-btn-sm-success" onClick={async () => { await updateProjectStatus(p.id, "Completed"); showSuccess("Project marked Completed."); await loadAll(); }}>Complete</button>
                        <button
                          type="button"
                          className="dash-btn-sm dash-btn-sm-danger"
                          onClick={() =>
                            setConfirmState({
                              open: true,
                              title: "Delete Project?",
                              message: `Delete "${p.title}" permanently?`,
                              onConfirm: async () => {
                                setConfirmState({ open: false });
                                await deleteProject(p.id);
                                showSuccess("Project deleted.");
                                await loadAll();
                              }
                            })
                          }
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {activeTab === "bookings" && (
        <>
          <div className="dash-card">
            <div className="dash-card-head">
              <h2>Consultation Bookings ({bookings.length})</h2>
              <Link to="/consultation-booking" className="tc-btn tc-btn-primary">+ Book Session</Link>
            </div>
            {bookings.length === 0 ? (
              <EmptyState message="No bookings yet." />
            ) : (
              <div className="dash-table-wrap">
                <table className="dash-table">
                  <thead><tr><th>Consultant</th><th>Date & Slot</th><th>Topic</th><th>Status</th></tr></thead>
                  <tbody>
                    {bookings.map((b) => (
                      <tr key={b.id}><td>{b.consultantName}</td><td>{String(b.bookingDate).slice(0, 10)} · {b.timeSlot}</td><td>{b.topic}</td><td>{b.status}</td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="dash-card">
            <h2>Booking & Subscription Payment History</h2>
            {bookingPayments.length === 0 ? (
              <EmptyState message="No client payments yet." />
            ) : (
              <div className="dash-table-wrap">
                <table className="dash-table">
                  <thead><tr><th>Type</th><th>Description</th><th>Amount</th><th>Status</th></tr></thead>
                  <tbody>
                    {bookingPayments.map((p) => (
                      <tr key={p.id}><td>{p.paymentType}</td><td>{p.description}</td><td>${p.amount.toFixed(2)}</td><td>{p.status}</td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}

      {activeTab === "messages" && (
        <div className="dash-card">
          <h2>Consultant Conversations</h2>
          <form className="dash-inline-form" onSubmit={handleSendMessage}>
            <select value={msgForm.recipientName} onChange={(e) => setMsgForm({ ...msgForm, recipientName: e.target.value })}>
              {consultants.map((c) => <option key={c.id} value={c.name}>{c.name}</option>)}
            </select>
            <input placeholder="Subject" value={msgForm.subject} onChange={(e) => setMsgForm({ ...msgForm, subject: e.target.value })} required />
            <textarea rows="2" className="span-2" placeholder="Message..." value={msgForm.body} onChange={(e) => setMsgForm({ ...msgForm, body: e.target.value })} required />
            <div className="span-2"><button type="submit" className="tc-btn tc-btn-primary">Send Message</button></div>
          </form>
          {messages.map((m) => (
            <div key={m.id} className="review-item" style={{ marginBottom: "10px" }}>
              <strong>{m.senderName} → {m.recipientName}</strong> · <small>{m.subject}</small>
              <p>{m.body}</p>
            </div>
          ))}
        </div>
      )}

      {activeTab === "reviews" && (
        <div className="dash-card">
          <h2>Review Completed Engagements</h2>
          <form className="dash-inline-form" onSubmit={handleReviewSubmit}>
            <select value={reviewForm.consultantId} onChange={(e) => setReviewForm({ ...reviewForm, consultantId: e.target.value })} required>
              <option value="">Select Consultant...</option>
              {consultants.map((c) => <option key={c.id} value={c.id}>{c.name} — {c.title}</option>)}
            </select>
            <select value={reviewForm.rating} onChange={(e) => setReviewForm({ ...reviewForm, rating: Number(e.target.value) })}>
              <option value={5}>5 Stars</option>
              <option value={4}>4 Stars</option>
              <option value={3}>3 Stars</option>
              <option value={2}>2 Stars</option>
              <option value={1}>1 Star</option>
            </select>
            <textarea className="span-2" rows="3" placeholder="Write your review..." value={reviewForm.comment} onChange={(e) => setReviewForm({ ...reviewForm, comment: e.target.value })} required />
            <div className="span-2"><button type="submit" className="tc-btn tc-btn-primary">Submit Review</button></div>
          </form>
        </div>
      )}

      <ConfirmDialog
        open={confirmState.open}
        title={confirmState.title}
        message={confirmState.message}
        onConfirm={confirmState.onConfirm}
        onCancel={() => setConfirmState({ open: false })}
      />
    </div>
  );
}
