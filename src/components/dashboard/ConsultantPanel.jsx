import { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import {
  fetchConsultants,
  updateConsultant,
  fetchBookings,
  fetchConsultantReviews
} from "../../api/consultantsApi";
import {
  fetchLeads,
  purchaseLead,
  fetchPortfolio,
  createPortfolioItem,
  deletePortfolioItem,
  updateBookingStatus,
  updateWorkingHours,
  updateConsultantPlan,
  fetchPayments,
  createPayment,
  fetchDirectMessages,
  sendDirectMessage
} from "../../api/dashboardApi";
import {
  StatCard,
  StatusBanner,
  EmptyState,
  SearchInput,
  Pagination,
  ConfirmDialog,
  MembershipGate
} from "./DashboardWidgets";

function calcProfileCompletion(c) {
  if (!c) return 0;
  const checks = [
    Boolean(c.name),
    Boolean(c.title),
    Boolean(c.location),
    Boolean(c.experience),
    Number(c.hourlyRate) > 0,
    Array.isArray(c.skills) && c.skills.length > 0,
    Boolean(c.photo),
    Boolean(c.bio && c.bio.length > 20),
    Boolean(c.workingHours),
    Array.isArray(c.languages) && c.languages.length > 0
  ];
  return Math.round((checks.filter(Boolean).length / checks.length) * 100);
}

const PLAN_ORDER = ["Basic", "Standard", "Verified", "Premium", "Exclusive", "Exclusive Partner"];

export default function ConsultantPanel({ activeTab }) {
  const [consultants, setConsultants] = useState([]);
  const [selectedId, setSelectedId] = useState(1);
  const [leads, setLeads] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [portfolio, setPortfolio] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [payments, setPayments] = useState([]);
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState(null);
  const [leadSearch, setLeadSearch] = useState("");
  const [leadPage, setLeadPage] = useState(1);
  const [confirmState, setConfirmState] = useState({ open: false });

  const [profileForm, setProfileForm] = useState({
    name: "", title: "", location: "", experience: "", hourlyRate: "", skills: "", bio: "", availability: "Available", languages: ""
  });
  const [hoursForm, setHoursForm] = useState({ workingHours: "", availability: "Available" });
  const [portForm, setPortForm] = useState({ title: "", summary: "", techStack: "", projectUrl: "" });
  const [msgForm, setMsgForm] = useState({ recipientName: "MetricFlow HQ", subject: "", body: "" });

  const activeConsultant = consultants.find((c) => c.id === selectedId) || consultants[0] || null;

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [cList, lList, bList, pList, payList, mList] = await Promise.all([
        fetchConsultants(),
        fetchLeads(),
        fetchBookings(),
        fetchPortfolio(),
        fetchPayments(),
        fetchDirectMessages()
      ]);
      setConsultants(cList);
      setLeads(lList);
      setBookings(bList);
      setPortfolio(pList);
      setPayments(payList);
      setMessages(mList);

      const current = cList.find((c) => c.id === selectedId) || cList[0];
      if (current) {
        setSelectedId(current.id);
        setProfileForm({
          name: current.name || "",
          title: current.title || "",
          location: current.location || "",
          experience: current.experience || "",
          hourlyRate: String(current.hourlyRate ?? 0),
          skills: (current.skills || []).join(", "),
          bio: current.bio || "",
          availability: current.availability || "Available",
          languages: (current.languages || []).join(", ")
        });
        setHoursForm({ workingHours: current.workingHours || "", availability: current.availability || "Available" });
        const revs = await fetchConsultantReviews(current.id).catch(() => []);
        setReviews(Array.isArray(revs) ? revs : []);
      }
    } catch (err) {
      setNotice({ type: "error", message: err.message || "Failed to load consultant dashboard." });
    } finally {
      setLoading(false);
    }
  }, [selectedId]);

  useEffect(() => {
    const id = setTimeout(() => {
      void loadAll();
    }, 0);
    return () => clearTimeout(id);
  }, [loadAll]);

  const showSuccess = (message) => setNotice({ type: "success", message });
  const showError = (message) => setNotice({ type: "error", message });

  if (loading && consultants.length === 0) {
    return <div className="dash-card">Loading Consultant Dashboard...</div>;
  }

  if (!activeConsultant) {
    return <EmptyState message="No consultants found in MySQL. Add a consultant profile first." />;
  }

  const completion = calcProfileCompletion(activeConsultant);
  const myBookings = bookings.filter((b) => Number(b.consultantId) === activeConsultant.id);
  const myPortfolio = portfolio.filter((p) => Number(p.consultantId) === activeConsultant.id);
  const myPayments = payments.filter((p) => p.userRole === "consultant" && Number(p.userId) === activeConsultant.id);
  const availableLeads = leads.filter(
    (l) => l.status === "Available" && (l.title.toLowerCase().includes(leadSearch.toLowerCase()) || l.category.toLowerCase().includes(leadSearch.toLowerCase()))
  );
  const purchasedLeads = leads.filter((l) => Number(l.purchasedBy) === activeConsultant.id);

  const pageSize = 3;
  const totalLeadPages = Math.max(1, Math.ceil(availableLeads.length / pageSize));
  const pagedLeads = availableLeads.slice((leadPage - 1) * pageSize, leadPage * pageSize);

  const planIdx = PLAN_ORDER.indexOf(activeConsultant.plan);
  const isCalendarEligible = planIdx >= 1;
  const isUpgradeEligible = activeConsultant.plan !== "Exclusive Partner" && activeConsultant.plan !== "Exclusive";

  const handlePurchaseLead = async (leadId) => {
    try {
      const res = await purchaseLead(leadId, activeConsultant.id);
      showSuccess(`Lead purchased! New credit balance: ${res.newBalance}`);
      await loadAll();
    } catch (err) {
      showError(err.message);
    }
  };

  const handleBookingAction = async (bookingId, status) => {
    try {
      await updateBookingStatus(bookingId, status);
      showSuccess(`Booking #${bookingId} marked ${status}.`);
      await loadAll();
    } catch (err) {
      showError(err.message);
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    const skills = profileForm.skills.split(",").map((s) => s.trim()).filter(Boolean);
    const languages = profileForm.languages.split(",").map((s) => s.trim()).filter(Boolean);
    if (skills.length === 0) return showError("Please add at least one skill.");
    if (Number(profileForm.hourlyRate) < 0) return showError("Hourly rate cannot be negative.");

    try {
      await updateConsultant(activeConsultant.id, {
        ...activeConsultant,
        ...profileForm,
        hourlyRate: Number(profileForm.hourlyRate),
        skills,
        languages: languages.length ? languages : ["English"]
      });
      showSuccess("Consultant profile saved to MySQL!");
      await loadAll();
    } catch (err) {
      showError(err.message);
    }
  };

  const handleSaveHours = async (e) => {
    e.preventDefault();
    try {
      await updateWorkingHours(activeConsultant.id, hoursForm.workingHours, hoursForm.availability);
      showSuccess("Working hours & availability updated!");
      await loadAll();
    } catch (err) {
      showError(err.message);
    }
  };

  const handleAddPortfolio = async (e) => {
    e.preventDefault();
    if (!portForm.title.trim() || !portForm.summary.trim()) {
      return showError("Title and summary are required.");
    }
    try {
      await createPortfolioItem({
        consultantId: activeConsultant.id,
        title: portForm.title,
        summary: portForm.summary,
        techStack: portForm.techStack.split(",").map((s) => s.trim()).filter(Boolean),
        projectUrl: portForm.projectUrl
      });
      setPortForm({ title: "", summary: "", techStack: "", projectUrl: "" });
      showSuccess("Portfolio project submitted for admin approval!");
      await loadAll();
    } catch (err) {
      showError(err.message);
    }
  };

  const handleBuyCredits = async () => {
    try {
      await createPayment({
        userRole: "consultant",
        userId: activeConsultant.id,
        userName: activeConsultant.name,
        paymentType: "Lead Credits",
        description: "Purchased 5 Lead Credits Pack",
        amount: 25,
        addLeadCredits: 5
      });
      showSuccess("Added 5 lead credits to your account!");
      await loadAll();
    } catch (err) {
      showError(err.message);
    }
  };

  const handleRenewOrUpgrade = async (targetPlan, amount) => {
    try {
      await updateConsultantPlan(activeConsultant.id, targetPlan);
      await createPayment({
        userRole: "consultant",
        userId: activeConsultant.id,
        userName: activeConsultant.name,
        paymentType: "Subscription",
        description: `Plan switched/renewed to ${targetPlan}`,
        amount
      });
      showSuccess(`Subscription updated to ${targetPlan}!`);
      await loadAll();
    } catch (err) {
      showError(err.message);
    }
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!msgForm.subject.trim() || !msgForm.body.trim()) return showError("Subject and message are required.");
    try {
      await sendDirectMessage({
        senderRole: "consultant",
        senderName: activeConsultant.name,
        recipientRole: "client",
        recipientName: msgForm.recipientName,
        subject: msgForm.subject,
        body: msgForm.body
      });
      setMsgForm({ ...msgForm, subject: "", body: "" });
      showSuccess("Message sent!");
      await loadAll();
    } catch (err) {
      showError(err.message);
    }
  };

  return (
    <div>
      <div className="dash-header">
        <div>
          <h1>Consultant Dashboard</h1>
          <p>Active profile: <strong>{activeConsultant.name}</strong> · {activeConsultant.isVerified ? "✅ Verified" : "⏳ Pending Verification"}</p>
        </div>

        <select
          className="dash-search"
          style={{ maxWidth: "240px" }}
          aria-label="Switch consultant profile"
          value={activeConsultant.id}
          onChange={(e) => setSelectedId(Number(e.target.value))}
        >
          {consultants.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name} ({c.plan})
            </option>
          ))}
        </select>
      </div>

      <StatusBanner notice={notice} onClose={() => setNotice(null)} />

      {(activeTab === "overview" || activeTab === "billing") && (
        <div className="dash-kpi-grid">
          <StatCard label="Profile Completion" value={`${completion}%`} hint={completion === 100 ? "All fields complete" : "Add bio & skills"} />
          <StatCard label="Membership Plan" value={activeConsultant.plan} hint={isUpgradeEligible ? "Eligible for upgrade" : "Top Partner Tier"} />
          <StatCard label="Completed Projects" value={activeConsultant.completedProjects} hint="Admin-approved total" />
          <StatCard label="Lead Credit Balance" value={activeConsultant.leadBalance} hint="Click Leads to purchase" />
        </div>
      )}

      {activeTab === "overview" && (
        <>
          <div className="dash-card">
            <div className="dash-card-head">
              <h2>Profile Completion & Upgrade Eligibility</h2>
              <span className="tc-badge tc-badge-open">{activeConsultant.plan}</span>
            </div>
            <p style={{ fontSize: "14px", color: "#475569" }}>
              Your profile is <strong>{completion}% complete</strong>. Complete profiles rank higher in search results.
            </p>
            <div className="dash-progress-track">
              <div className="dash-progress-fill" style={{ width: `${completion}%` }} />
            </div>
            <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", marginTop: "16px" }}>
              <Link to={`/consultant/${activeConsultant.id}`} className="tc-btn tc-btn-secondary">
                View Public Profile
              </Link>
              {isUpgradeEligible && (
                <button type="button" className="tc-btn tc-btn-primary" onClick={() => handleRenewOrUpgrade("Premium", 59)}>
                  Upgrade to Premium ($59/mo)
                </button>
              )}
              <button type="button" className="tc-btn tc-btn-dark" onClick={handleBuyCredits}>
                + Buy 5 Lead Credits ($25)
              </button>
            </div>
          </div>

          <div className="dash-card">
            <div className="dash-card-head">
              <h2>Upcoming Appointments ({myBookings.length})</h2>
            </div>
            {myBookings.length === 0 ? (
              <EmptyState message="No consultation booking requests yet." />
            ) : (
              <div className="dash-table-wrap">
                <table className="dash-table">
                  <thead>
                    <tr><th>Client</th><th>Date & Slot</th><th>Topic</th><th>Status</th><th>Actions</th></tr>
                  </thead>
                  <tbody>
                    {myBookings.map((b) => (
                      <tr key={b.id}>
                        <td>{b.clientName}</td>
                        <td>{String(b.bookingDate).slice(0, 10)} · {b.timeSlot}</td>
                        <td>{b.topic}</td>
                        <td><span className="tc-badge tc-badge-available">{b.status}</span></td>
                        <td>
                          {b.status !== "Completed" && (
                            <button type="button" className="dash-btn-sm dash-btn-sm-success" onClick={() => handleBookingAction(b.id, "Completed")}>
                              Complete
                            </button>
                          )}
                          {b.status !== "Cancelled" && (
                            <button
                              type="button"
                              className="dash-btn-sm dash-btn-sm-danger"
                              onClick={() =>
                                setConfirmState({
                                  open: true,
                                  title: "Cancel Booking?",
                                  message: `Cancel consultation booking #${b.id} with ${b.clientName}?`,
                                  onConfirm: async () => {
                                    setConfirmState({ open: false });
                                    await handleBookingAction(b.id, "Cancelled");
                                  }
                                })
                              }
                            >
                              Cancel
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}

      {activeTab === "leads" && (
        <>
          <div className="dash-card">
            <div className="dash-card-head">
              <h2>New Available Leads ({availableLeads.length})</h2>
              <div style={{ display: "flex", gap: "10px", alignItems: "center", flexWrap: "wrap" }}>
                <SearchInput value={leadSearch} onChange={(v) => { setLeadSearch(v); setLeadPage(1); }} placeholder="Filter leads..." />
                <button type="button" className="dash-btn-sm dash-btn-sm-primary" style={{ padding: "9px 14px" }} onClick={handleBuyCredits}>
                  +5 Credits ($25)
                </button>
              </div>
            </div>
            {pagedLeads.length === 0 ? (
              <EmptyState message="No matching available leads right now." />
            ) : (
              <div className="dash-table-wrap">
                <table className="dash-table">
                  <thead>
                    <tr><th>Lead</th><th>Client</th><th>Budget</th><th>Credits</th><th>Action</th></tr>
                  </thead>
                  <tbody>
                    {pagedLeads.map((l) => (
                      <tr key={l.id}>
                        <td><strong>{l.title}</strong><br /><small style={{ color: "#64748b" }}>{l.category} · {l.location}</small></td>
                        <td>{l.clientName}</td>
                        <td>{l.budget}</td>
                        <td>{l.costCredits}</td>
                        <td>
                          <button type="button" className="dash-btn-sm dash-btn-sm-primary" onClick={() => handlePurchaseLead(l.id)}>
                            Purchase Lead
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <Pagination page={leadPage} totalPages={totalLeadPages} onPageChange={setLeadPage} />
          </div>

          <div className="dash-card">
            <h2>Purchased Leads ({purchasedLeads.length})</h2>
            {purchasedLeads.length === 0 ? (
              <EmptyState message="You haven't purchased any leads yet." />
            ) : (
              <div className="dash-table-wrap">
                <table className="dash-table">
                  <thead><tr><th>Title</th><th>Client</th><th>Budget</th><th>Purchased At</th></tr></thead>
                  <tbody>
                    {purchasedLeads.map((l) => (
                      <tr key={l.id}>
                        <td>{l.title}</td>
                        <td>{l.clientName}</td>
                        <td>{l.budget}</td>
                        <td>{l.purchasedAt ? String(l.purchasedAt).slice(0, 10) : "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}

      {activeTab === "bookings" && (
        <>
          <div className="dash-card">
            <h2>Calendar & Working Hours</h2>
            <MembershipGate
              allowed={isCalendarEligible}
              requiredPlan="Standard"
              message="Upgrade to Standard or higher to customize working hours and calendar availability."
            >
              <form className="dash-inline-form" onSubmit={handleSaveHours}>
                <input
                  value={hoursForm.workingHours}
                  onChange={(e) => setHoursForm({ ...hoursForm, workingHours: e.target.value })}
                  placeholder="Mon-Fri, 10:00 AM - 6:00 PM IST"
                  required
                />
                <select value={hoursForm.availability} onChange={(e) => setHoursForm({ ...hoursForm, availability: e.target.value })}>
                  <option value="Available">Available</option>
                  <option value="Open to Offers">Open to Offers</option>
                  <option value="Busy">Busy</option>
                </select>
                <div className="span-2">
                  <button type="submit" className="tc-btn tc-btn-primary">Save Working Hours</button>
                </div>
              </form>
            </MembershipGate>
          </div>

          <div className="dash-card">
            <h2>All Consultation Requests ({myBookings.length})</h2>
            {myBookings.length === 0 ? (
              <EmptyState message="No consultation requests yet." />
            ) : (
              <div className="dash-table-wrap">
                <table className="dash-table">
                  <thead><tr><th>Client</th><th>Email</th><th>Date & Slot</th><th>Topic</th><th>Status</th><th>Action</th></tr></thead>
                  <tbody>
                    {myBookings.map((b) => (
                      <tr key={b.id}>
                        <td>{b.clientName}</td>
                        <td>{b.clientEmail}</td>
                        <td>{String(b.bookingDate).slice(0, 10)} · {b.timeSlot}</td>
                        <td>{b.topic}</td>
                        <td>{b.status}</td>
                        <td>
                          <button type="button" className="dash-btn-sm dash-btn-sm-success" onClick={() => handleBookingAction(b.id, "Confirmed")}>Confirm</button>
                          <button type="button" className="dash-btn-sm dash-btn-sm-primary" onClick={() => handleBookingAction(b.id, "Completed")}>Done</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}

      {activeTab === "portfolio" && (
        <div className="dash-card">
          <h2>Portfolio Management</h2>
          <form className="dash-inline-form" onSubmit={handleAddPortfolio}>
            <input placeholder="Project Title" value={portForm.title} onChange={(e) => setPortForm({ ...portForm, title: e.target.value })} required />
            <input placeholder="Tech Stack (comma separated)" value={portForm.techStack} onChange={(e) => setPortForm({ ...portForm, techStack: e.target.value })} required />
            <input placeholder="Project URL (optional)" value={portForm.projectUrl} onChange={(e) => setPortForm({ ...portForm, projectUrl: e.target.value })} className="span-2" />
            <textarea rows="3" placeholder="Outcome & delivery summary..." value={portForm.summary} onChange={(e) => setPortForm({ ...portForm, summary: e.target.value })} className="span-2" required />
            <div className="span-2"><button type="submit" className="tc-btn tc-btn-primary">+ Submit Completed Project</button></div>
          </form>

          {myPortfolio.length === 0 ? (
            <EmptyState message="No portfolio items added yet." />
          ) : (
            <div className="dash-table-wrap">
              <table className="dash-table">
                <thead><tr><th>Project</th><th>Stack</th><th>Approval</th><th>Action</th></tr></thead>
                <tbody>
                  {myPortfolio.map((item) => (
                    <tr key={item.id}>
                      <td><strong>{item.title}</strong><br /><small style={{ color: "#64748b" }}>{item.summary}</small></td>
                      <td>{item.techStack.join(", ")}</td>
                      <td><span className={`tc-badge ${item.approvalStatus === "Approved" ? "tc-badge-available" : "tc-badge-busy"}`}>{item.approvalStatus}</span></td>
                      <td>
                        <button
                          type="button"
                          className="dash-btn-sm dash-btn-sm-danger"
                          onClick={() =>
                            setConfirmState({
                              open: true,
                              title: "Delete Portfolio Item?",
                              message: `Remove "${item.title}" permanently?`,
                              onConfirm: async () => {
                                setConfirmState({ open: false });
                                await deletePortfolioItem(item.id);
                                showSuccess("Portfolio item removed.");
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

      {activeTab === "messages" && (
        <div className="dash-card">
          <h2>Direct Messages</h2>
          <form className="dash-inline-form" onSubmit={handleSendMessage}>
            <input placeholder="Recipient Name" value={msgForm.recipientName} onChange={(e) => setMsgForm({ ...msgForm, recipientName: e.target.value })} required />
            <input placeholder="Subject" value={msgForm.subject} onChange={(e) => setMsgForm({ ...msgForm, subject: e.target.value })} required />
            <textarea rows="2" className="span-2" placeholder="Write your message..." value={msgForm.body} onChange={(e) => setMsgForm({ ...msgForm, body: e.target.value })} required />
            <div className="span-2"><button type="submit" className="tc-btn tc-btn-primary">Send Message</button></div>
          </form>

          {messages.length === 0 ? (
            <EmptyState message="No messages yet." />
          ) : (
            <div className="dash-table-wrap">
              <table className="dash-table">
                <thead><tr><th>From</th><th>To</th><th>Subject</th><th>Message</th></tr></thead>
                <tbody>
                  {messages.map((m) => (
                    <tr key={m.id}><td>{m.senderName}</td><td>{m.recipientName}</td><td>{m.subject}</td><td>{m.body}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {activeTab === "reviews" && (
        <div className="dash-card">
          <h2>Reviews & Ratings ({reviews.length})</h2>
          {reviews.length === 0 ? (
            <EmptyState message="No reviews yet for this consultant." />
          ) : (
            reviews.map((r) => (
              <div key={r.id} className="review-item" style={{ marginBottom: "12px" }}>
                <div className="review-head">
                  <strong>{r.reviewerName}</strong>
                  <span className="review-stars">{"★".repeat(r.rating)}{"☆".repeat(5 - r.rating)}</span>
                </div>
                <p>{r.comment}</p>
              </div>
            ))
          )}
        </div>
      )}

      {activeTab === "billing" && (
        <div className="dash-card">
          <div className="dash-card-head">
            <h2>Subscription Renewal & Payment History</h2>
            <button type="button" className="tc-btn tc-btn-primary" onClick={() => handleRenewOrUpgrade(activeConsultant.plan, 29)}>
              Renew {activeConsultant.plan} ($29)
            </button>
          </div>
          {myPayments.length === 0 ? (
            <EmptyState message="No payment transactions yet." />
          ) : (
            <div className="dash-table-wrap">
              <table className="dash-table">
                <thead><tr><th>Type</th><th>Description</th><th>Amount</th><th>Status</th></tr></thead>
                <tbody>
                  {myPayments.map((p) => (
                    <tr key={p.id}>
                      <td>{p.paymentType}</td>
                      <td>{p.description}</td>
                      <td>${p.amount.toFixed(2)}</td>
                      <td><span className="tc-badge tc-badge-available">{p.status}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {activeTab === "profile" && (
        <div className="dash-card">
          <h2>Edit Consultant Profile</h2>
          <form className="dash-inline-form" onSubmit={handleSaveProfile}>
            <input value={profileForm.name} onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })} placeholder="Full Name" required />
            <input value={profileForm.title} onChange={(e) => setProfileForm({ ...profileForm, title: e.target.value })} placeholder="Title" required />
            <input value={profileForm.location} onChange={(e) => setProfileForm({ ...profileForm, location: e.target.value })} placeholder="Location" required />
            <input value={profileForm.experience} onChange={(e) => setProfileForm({ ...profileForm, experience: e.target.value })} placeholder="Experience" required />
            <input type="number" min="0" value={profileForm.hourlyRate} onChange={(e) => setProfileForm({ ...profileForm, hourlyRate: e.target.value })} placeholder="Hourly Rate ($)" required />
            <input value={profileForm.languages} onChange={(e) => setProfileForm({ ...profileForm, languages: e.target.value })} placeholder="Languages (English, Hindi)" />
            <input className="span-2" value={profileForm.skills} onChange={(e) => setProfileForm({ ...profileForm, skills: e.target.value })} placeholder="Skills (comma separated)" required />
            <textarea className="span-2" rows="4" value={profileForm.bio} onChange={(e) => setProfileForm({ ...profileForm, bio: e.target.value })} placeholder="Professional bio..." />
            <div className="span-2"><button type="submit" className="tc-btn tc-btn-primary">Save Profile Changes</button></div>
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
