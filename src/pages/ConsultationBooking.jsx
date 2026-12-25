import { useState, useEffect, useCallback } from "react";
import { useSearchParams, Link } from "react-router-dom";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import { fetchConsultants, fetchBookings, createBooking } from "../api/consultantsApi";
import { payBooking, rescheduleBooking, updateBookingStatus } from "../api/dashboardApi";
import { ConfirmDialog } from "../components/dashboard/DashboardWidgets";
import "./PublicPages.css";

function readClient() {
  try {
    const raw = localStorage.getItem("loggedInClient");
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export default function ConsultationBooking() {
  const [searchParams] = useSearchParams();
  const initialConsultantId = searchParams.get("consultantId") || "";
  const initialDate = searchParams.get("date") || "";
  const loggedInClient = readClient();

  const [consultants, setConsultants] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmation, setConfirmation] = useState(null);
  const [error, setError] = useState("");
  const [rescheduleTarget, setRescheduleTarget] = useState(null);
  const [rescheduleForm, setRescheduleForm] = useState({ bookingDate: "", timeSlot: "11:00 AM" });
  const [confirmCancel, setConfirmCancel] = useState(null);

  const [formData, setFormData] = useState({
    consultantId: initialConsultantId,
    clientName: loggedInClient?.fullName || "",
    clientEmail: loggedInClient?.email || "",
    bookingDate: initialDate,
    timeSlot: "11:00 AM",
    durationMinutes: 60,
    payNow: true,
    topic: "",
    notes: ""
  });

  const loadAll = useCallback(async () => {
    try {
      const [cList, bList] = await Promise.all([fetchConsultants(), fetchBookings()]);
      setConsultants(Array.isArray(cList) ? cList : []);
      setBookings(Array.isArray(bList) ? bList : []);
    } catch (err) {
      setError(err.message || "Unable to load booking data.");
    }
  }, []);

  useEffect(() => {
    const id = setTimeout(() => {
      void loadAll();
    }, 0);
    return () => clearTimeout(id);
  }, [loadAll]);

  const selectedConsultant = consultants.find((c) => String(c.id) === String(formData.consultantId));
  const calculatedFee = selectedConsultant
    ? Math.round(Number(selectedConsultant.hourlyRate) * (Number(formData.durationMinutes) / 60) * 100) / 100
    : 0;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    try {
      setIsSubmitting(true);
      const res = await createBooking({
        ...formData,
        paymentStatus: formData.payNow ? "Paid" : "Pending"
      });
      setConfirmation(res);
      setFormData((prev) => ({ ...prev, topic: "", notes: "" }));
      await loadAll();
    } catch (err) {
      setError(err.message || "Unable to book consultation.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRescheduleSubmit = async (e) => {
    e.preventDefault();
    if (!rescheduleTarget) return;
    try {
      await rescheduleBooking(rescheduleTarget.id, rescheduleForm.bookingDate, rescheduleForm.timeSlot);
      setRescheduleTarget(null);
      await loadAll();
    } catch (err) {
      setError(err.message || "Unable to reschedule.");
    }
  };

  return (
    <>
      <Navbar />
      <header className="tc-page-hero">
        <div className="tc-page-hero-inner">
          <span className="tc-eyebrow">1-on-1 Advisory</span>
          <h1>Book a Technical Consultation</h1>
          <p>Choose a 30-minute or 60-minute session, see live fees, pay securely, and manage or reschedule bookings anytime.</p>
        </div>
      </header>

      <main className="tc-container">
        {error && <div className="dash-banner dash-banner-error" role="alert"><span>{error}</span><button type="button" onClick={() => setError("")}>×</button></div>}

        <div className="tc-card form-page-card" style={{ marginBottom: "36px" }}>
          {confirmation ? (
            <div style={{ textAlign: "center", padding: "20px 0" }}>
              <span className="tc-badge tc-badge-available">Booking {confirmation.status}</span>
              <h2 style={{ margin: "14px 0 8px", color: "#0b1f3a" }}>Consultation Scheduled!</h2>
              <p style={{ color: "#475569", marginBottom: "10px" }}>
                Ref <strong>#{confirmation.id}</strong> · {confirmation.durationMinutes}-minute session with <strong>{confirmation.consultantName}</strong>
              </p>
              <p style={{ color: "#0b1f3a", fontWeight: 700, marginBottom: "22px" }}>
                Fee: ${Number(confirmation.feeAmount).toFixed(2)} · Payment Status:{" "}
                <span className={`tc-badge ${confirmation.paymentStatus === "Paid" ? "tc-badge-available" : "tc-badge-busy"}`}>
                  {confirmation.paymentStatus}
                </span>
              </p>
              <div style={{ display: "flex", gap: "12px", justifyContent: "center", flexWrap: "wrap" }}>
                <button type="button" className="tc-btn tc-btn-primary" onClick={() => setConfirmation(null)}>
                  Book Another Session
                </button>
                <Link to="/dashboard/client" className="tc-btn tc-btn-secondary">
                  View in Dashboard
                </Link>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit}>
              <div className="tc-form-group">
                <label htmlFor="bk-consultant">Select Consultant</label>
                <select
                  id="bk-consultant"
                  value={formData.consultantId}
                  onChange={(e) => setFormData({ ...formData, consultantId: e.target.value })}
                  required
                >
                  <option value="">Choose an expert...</option>
                  {consultants.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} — {c.title} (${c.hourlyRate}/hr · {c.availability})
                    </option>
                  ))}
                </select>
              </div>

              {selectedConsultant && (
                <div className="tc-card" style={{ background: "#eff6ff", borderColor: "#bfdbfe", marginBottom: "16px", padding: "14px 16px" }}>
                  <strong>{selectedConsultant.name}</strong> · <span className="tc-badge tc-badge-available">{selectedConsultant.availability}</span>
                  <p style={{ fontSize: "13px", color: "#334155", marginTop: "6px" }}>
                    Working Hours: {selectedConsultant.workingHours} · Languages: {(selectedConsultant.languages || []).join(", ")}
                  </p>
                </div>
              )}

              <div className="form-grid-2">
                <div className="tc-form-group">
                  <label>Session Duration</label>
                  <div style={{ display: "flex", gap: "10px" }}>
                    {[30, 60].map((mins) => (
                      <button
                        type="button"
                        key={mins}
                        className={`tc-btn ${Number(formData.durationMinutes) === mins ? "tc-btn-primary" : "tc-btn-secondary"}`}
                        style={{ flex: 1 }}
                        onClick={() => setFormData({ ...formData, durationMinutes: mins })}
                      >
                        {mins} min {selectedConsultant ? `($${(selectedConsultant.hourlyRate * mins / 60).toFixed(2)})` : ""}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="tc-form-group">
                  <label>Estimated Consultation Fee</label>
                  <div style={{ padding: "11px 14px", borderRadius: "9px", background: "#f8fafc", border: "1px solid #e2e8f0", fontWeight: 800, fontSize: "18px", color: "#0b1f3a" }}>
                    ${calculatedFee.toFixed(2)}
                  </div>
                </div>
              </div>

              <div className="form-grid-2">
                <div className="tc-form-group">
                  <label htmlFor="bk-name">Your Name</label>
                  <input id="bk-name" value={formData.clientName} onChange={(e) => setFormData({ ...formData, clientName: e.target.value })} required />
                </div>
                <div className="tc-form-group">
                  <label htmlFor="bk-email">Your Email</label>
                  <input id="bk-email" type="email" value={formData.clientEmail} onChange={(e) => setFormData({ ...formData, clientEmail: e.target.value })} required />
                </div>
              </div>

              <div className="form-grid-2">
                <div className="tc-form-group">
                  <label htmlFor="bk-date">Preferred Date</label>
                  <input id="bk-date" type="date" value={formData.bookingDate} onChange={(e) => setFormData({ ...formData, bookingDate: e.target.value })} required />
                </div>
                <div className="tc-form-group">
                  <label htmlFor="bk-slot">Time Slot</label>
                  <select id="bk-slot" value={formData.timeSlot} onChange={(e) => setFormData({ ...formData, timeSlot: e.target.value })}>
                    <option>10:00 AM</option>
                    <option>11:00 AM</option>
                    <option>02:30 PM</option>
                    <option>03:00 PM</option>
                    <option>05:00 PM</option>
                  </select>
                </div>
              </div>

              <div className="tc-form-group">
                <label htmlFor="bk-topic">Consultation Topic</label>
                <input id="bk-topic" value={formData.topic} onChange={(e) => setFormData({ ...formData, topic: e.target.value })} placeholder="e.g. Architecture Review, Code Audit" required />
              </div>

              <div className="tc-form-group">
                <label htmlFor="bk-notes">Notes (optional)</label>
                <textarea id="bk-notes" rows="3" value={formData.notes} onChange={(e) => setFormData({ ...formData, notes: e.target.value })} />
              </div>

              <label style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "18px", fontSize: "14px", color: "#334155" }}>
                <input type="checkbox" checked={formData.payNow} onChange={(e) => setFormData({ ...formData, payNow: e.target.checked })} />
                Mark payment as Paid now (records transaction in MySQL)
              </label>

              <button type="submit" className="tc-btn tc-btn-primary" style={{ width: "100%" }} disabled={isSubmitting}>
                {isSubmitting ? "Booking..." : `Confirm ${formData.durationMinutes}-Min Booking ($${calculatedFee.toFixed(2)})`}
              </button>
            </form>
          )}
        </div>

        <section className="tc-card">
          <h2 style={{ marginBottom: "16px" }}>Manage Bookings ({bookings.length})</h2>
          {bookings.length === 0 ? (
            <p style={{ color: "#64748b" }}>No bookings yet. Schedule your first session above.</p>
          ) : (
            <div className="dash-table-wrap">
              <table className="dash-table">
                <thead>
                  <tr><th>ID</th><th>Consultant</th><th>Date & Slot</th><th>Duration / Fee</th><th>Payment</th><th>Status</th><th>Actions</th></tr>
                </thead>
                <tbody>
                  {bookings.map((b) => (
                    <tr key={b.id}>
                      <td>#{b.id}</td>
                      <td>{b.consultantName}<br /><small style={{ color: "#64748b" }}>{b.topic}</small></td>
                      <td>{String(b.bookingDate).slice(0, 10)} · {b.timeSlot}</td>
                      <td>{b.durationMinutes} min · <strong>${Number(b.feeAmount).toFixed(2)}</strong></td>
                      <td><span className={`tc-badge ${b.paymentStatus === "Paid" ? "tc-badge-available" : "tc-badge-busy"}`}>{b.paymentStatus}</span></td>
                      <td>{b.status}</td>
                      <td>
                        {b.paymentStatus !== "Paid" && b.status !== "Cancelled" && (
                          <button type="button" className="dash-btn-sm dash-btn-sm-success" onClick={() => payBooking(b.id).then(loadAll).catch((e) => setError(e.message))}>
                            Pay Now
                          </button>
                        )}
                        {b.status !== "Cancelled" && (
                          <>
                            <button
                              type="button"
                              className="dash-btn-sm dash-btn-sm-primary"
                              onClick={() => {
                                setRescheduleTarget(b);
                                setRescheduleForm({ bookingDate: String(b.bookingDate).slice(0, 10), timeSlot: b.timeSlot });
                              }}
                            >
                              Reschedule
                            </button>
                            <button type="button" className="dash-btn-sm dash-btn-sm-danger" onClick={() => setConfirmCancel(b)}>
                              Cancel
                            </button>
                          </>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {rescheduleTarget && (
          <div className="dash-modal-backdrop" role="dialog" aria-modal="true">
            <form className="dash-modal" onSubmit={handleRescheduleSubmit}>
              <h3>Reschedule Booking #{rescheduleTarget.id}</h3>
              <div className="tc-form-group">
                <label>New Date</label>
                <input type="date" value={rescheduleForm.bookingDate} onChange={(e) => setRescheduleForm({ ...rescheduleForm, bookingDate: e.target.value })} required />
              </div>
              <div className="tc-form-group">
                <label>New Time Slot</label>
                <select value={rescheduleForm.timeSlot} onChange={(e) => setRescheduleForm({ ...rescheduleForm, timeSlot: e.target.value })}>
                  <option>10:00 AM</option>
                  <option>11:00 AM</option>
                  <option>02:30 PM</option>
                  <option>03:00 PM</option>
                  <option>05:00 PM</option>
                </select>
              </div>
              <div className="dash-modal-actions">
                <button type="button" className="tc-btn tc-btn-secondary" onClick={() => setRescheduleTarget(null)}>Cancel</button>
                <button type="submit" className="tc-btn tc-btn-primary">Save New Slot</button>
              </div>
            </form>
          </div>
        )}

        <ConfirmDialog
          open={Boolean(confirmCancel)}
          title="Cancel Consultation Booking?"
          message={confirmCancel ? `Cancel booking #${confirmCancel.id} with ${confirmCancel.consultantName}?` : ""}
          confirmLabel="Yes, Cancel"
          onConfirm={async () => {
            const target = confirmCancel;
            setConfirmCancel(null);
            await updateBookingStatus(target.id, "Cancelled").then(loadAll).catch((e) => setError(e.message));
          }}
          onCancel={() => setConfirmCancel(null)}
        />
      </main>
      <Footer />
    </>
  );
}
