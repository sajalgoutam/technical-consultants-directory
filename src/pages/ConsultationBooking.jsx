import { useState, useEffect } from "react";
import { useSearchParams, Link } from "react-router-dom";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import { fetchConsultants, createBooking } from "../api/consultantsApi";
import "./PublicPages.css";

function ConsultationBooking() {
  const [searchParams] = useSearchParams();
  const initialConsultantId = searchParams.get("consultantId") || "";
  const initialDate = searchParams.get("date") || "";

  const [consultants, setConsultants] = useState([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmation, setConfirmation] = useState(null);

  const loggedInClient = (() => {
    try {
      const raw = localStorage.getItem("loggedInClient");
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  })();

  const [formData, setFormData] = useState({
    consultantId: initialConsultantId,
    clientName: loggedInClient?.fullName || "",
    clientEmail: loggedInClient?.email || "",
    bookingDate: initialDate,
    timeSlot: "11:00 AM",
    topic: "",
    notes: ""
  });

  useEffect(() => {
    fetchConsultants()
      .then((data) => setConsultants(Array.isArray(data) ? data : []))
      .catch(() => {});
  }, []);

  const handleChange = (e) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setIsSubmitting(true);
      const res = await createBooking(formData);
      setConfirmation(res);
      setFormData((prev) => ({ ...prev, topic: "", notes: "" }));
    } catch (err) {
      alert(err.message || "Unable to book consultation.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <Navbar />
      <header className="tc-page-hero">
        <div className="tc-page-hero-inner">
          <span className="tc-eyebrow">1-on-1 Advisory</span>
          <h1>Book a Technical Consultation</h1>
          <p>
            Reserve a focused session with your selected expert to discuss architecture, project scoping, or delivery timelines.
          </p>
        </div>
      </header>

      <main className="tc-container">
        <div className="tc-card form-page-card">
          {confirmation ? (
            <div style={{ textAlign: "center", padding: "24px 0" }}>
              <span className="tc-badge tc-badge-available">Booking {confirmation.status}</span>
              <h2 style={{ margin: "16px 0 8px", color: "#0b1f3a" }}>Consultation Scheduled!</h2>
              <p style={{ color: "#475569", marginBottom: "22px" }}>
                Your booking reference is <strong>#{confirmation.id}</strong> and has been saved to MySQL.
              </p>
              <div style={{ display: "flex", gap: "12px", justifyContent: "center", flexWrap: "wrap" }}>
                <Link to="/dashboard" className="tc-btn tc-btn-primary">
                  View in Dashboard
                </Link>
                <button
                  type="button"
                  className="tc-btn tc-btn-secondary"
                  onClick={() => setConfirmation(null)}
                >
                  Book Another Session
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit}>
              <div className="tc-form-group">
                <label htmlFor="booking-consultant">Select Consultant</label>
                <select
                  id="booking-consultant"
                  name="consultantId"
                  value={formData.consultantId}
                  onChange={handleChange}
                  required
                >
                  <option value="">Choose an expert...</option>
                  {consultants.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} — {c.title} (${c.hourlyRate}/hr)
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-grid-2">
                <div className="tc-form-group">
                  <label htmlFor="booking-name">Your Name</label>
                  <input
                    id="booking-name"
                    name="clientName"
                    value={formData.clientName}
                    onChange={handleChange}
                    placeholder="Full name"
                    required
                  />
                </div>
                <div className="tc-form-group">
                  <label htmlFor="booking-email">Your Email</label>
                  <input
                    id="booking-email"
                    type="email"
                    name="clientEmail"
                    value={formData.clientEmail}
                    onChange={handleChange}
                    placeholder="you@company.com"
                    required
                  />
                </div>
              </div>

              <div className="form-grid-2">
                <div className="tc-form-group">
                  <label htmlFor="booking-date">Preferred Date</label>
                  <input
                    id="booking-date"
                    type="date"
                    name="bookingDate"
                    value={formData.bookingDate}
                    onChange={handleChange}
                    required
                  />
                </div>
                <div className="tc-form-group">
                  <label htmlFor="booking-slot">Time Slot</label>
                  <select
                    id="booking-slot"
                    name="timeSlot"
                    value={formData.timeSlot}
                    onChange={handleChange}
                  >
                    <option>10:00 AM</option>
                    <option>11:00 AM</option>
                    <option>02:30 PM</option>
                    <option>03:00 PM</option>
                    <option>05:00 PM</option>
                  </select>
                </div>
              </div>

              <div className="tc-form-group">
                <label htmlFor="booking-topic">Consultation Topic</label>
                <input
                  id="booking-topic"
                  name="topic"
                  value={formData.topic}
                  onChange={handleChange}
                  placeholder="e.g. AWS Architecture Review, Spring Boot Performance Audit"
                  required
                />
              </div>

              <div className="tc-form-group">
                <label htmlFor="booking-notes">Additional Notes (optional)</label>
                <textarea
                  id="booking-notes"
                  name="notes"
                  rows="4"
                  value={formData.notes}
                  onChange={handleChange}
                  placeholder="Share repo links, stack context, or key questions..."
                />
              </div>

              <button type="submit" className="tc-btn tc-btn-primary" style={{ width: "100%" }} disabled={isSubmitting}>
                {isSubmitting ? "Booking..." : "Confirm Consultation Booking →"}
              </button>
            </form>
          )}
        </div>
      </main>
      <Footer />
    </>
  );
}

export default ConsultationBooking;
