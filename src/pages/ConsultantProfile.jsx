import { useState, useEffect } from "react";
import { Link, useParams, useLocation } from "react-router-dom";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import {
  fetchConsultantById,
  fetchConsultantReviews,
  createConsultantReview,
  submitConsultantInquiry
} from "../api/consultantsApi";
import "./ConsultantProfile.css";

function getNextWeekSlots() {
  const days = [];
  const today = new Date();
  for (let i = 1; i <= 5; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() + i);
    days.push({
      iso: d.toISOString().split("T")[0],
      label: d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" }),
      slots: i % 2 === 0 ? ["10:00 AM", "02:30 PM", "05:00 PM"] : ["11:00 AM", "03:00 PM"]
    });
  }
  return days;
}

function getAvailabilityBadgeClass(status) {
  const s = String(status || "Available").toLowerCase();
  if (s.includes("busy")) return "tc-badge-busy";
  if (s.includes("open")) return "tc-badge-open";
  return "tc-badge-available";
}

function ConsultantProfile() {
  const { id } = useParams();
  const location = useLocation();

  const [consultant, setConsultant] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [showContactForm, setShowContactForm] = useState(location.hash === "#contact");
  const [isSending, setIsSending] = useState(false);

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    message: ""
  });

  const [reviewForm, setReviewForm] = useState({
    reviewerName: "",
    rating: 5,
    comment: ""
  });
  const [isPostingReview, setIsPostingReview] = useState(false);

  const [selectedDay, setSelectedDay] = useState("");
  const availabilityDays = getNextWeekSlots();

  useEffect(() => {
    let active = true;

    async function loadProfile() {
      setLoading(true);
      setError("");
      try {
        const [data, reviewRows] = await Promise.all([
          fetchConsultantById(id),
          fetchConsultantReviews(id).catch(() => [])
        ]);
        if (active) {
          setConsultant(data);
          setReviews(Array.isArray(reviewRows) ? reviewRows : []);
        }
      } catch (err) {
        console.error("Error loading consultant:", err);
        if (active) {
          setConsultant(null);
          setError(err.message || "Consultant not found");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadProfile();
    return () => {
      active = false;
    };
  }, [id]);

  const loggedInClient = (() => {
    try {
      const raw = localStorage.getItem("loggedInClient");
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  })();

  if (loading) {
    return (
      <>
        <Navbar />
        <div className="profile-not-found">
          <h2>Loading Consultant Profile...</h2>
          <p>Fetching details from MySQL.</p>
        </div>
        <Footer />
      </>
    );
  }

  if (!consultant) {
    return (
      <>
        <Navbar />
        <div className="profile-not-found">
          <h2>{error || "Consultant Not Found"}</h2>
          <Link to="/find-consultants" className="tc-btn tc-btn-primary">
            Back to Directory
          </Link>
        </div>
        <Footer />
      </>
    );
  }

  const skills = Array.isArray(consultant.skills) ? consultant.skills : [];
  const languages = Array.isArray(consultant.languages) && consultant.languages.length > 0
    ? consultant.languages
    : ["English", "Hindi"];
  const availability = consultant.availability || "Available";
  const isBookable = !availability.toLowerCase().includes("busy");

  const portfolioProjects = [
    {
      title: `${skills[0] || "Enterprise"} Architecture Modernization`,
      outcome: "Improved system uptime and deployment reliability across production environments.",
      stack: skills.slice(0, 3)
    },
    {
      title: `${consultant.title} Advisory Engagement`,
      outcome: "Delivered technical roadmap, code reviews, and hands-on sprint implementation.",
      stack: skills.slice(0, 2)
    }
  ];

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setIsSending(true);
      await submitConsultantInquiry({
        consultantId: consultant.id,
        name: formData.name,
        email: formData.email,
        message: formData.message
      });
      alert(`Thank you ${formData.name}! Your inquiry for ${consultant.name} has been saved.`);
      setFormData({ name: "", email: "", message: "" });
      setShowContactForm(false);
    } catch (err) {
      console.error("Inquiry submit error:", err);
      alert(err.message || "Failed to submit inquiry. Please try again.");
    } finally {
      setIsSending(false);
    }
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    try {
      setIsPostingReview(true);
      const result = await createConsultantReview(consultant.id, {
        reviewerName: reviewForm.reviewerName,
        rating: Number(reviewForm.rating),
        comment: reviewForm.comment
      });
      setReviews((prev) => [result.review, ...prev]);
      setConsultant((prev) => ({ ...prev, rating: result.averageRating }));
      setReviewForm({ reviewerName: "", rating: 5, comment: "" });
      alert("Thank you! Your review has been published.");
    } catch (err) {
      console.error("Review error:", err);
      alert(err.message || "Failed to post review.");
    } finally {
      setIsPostingReview(false);
    }
  };

  return (
    <>
      <Navbar />
      <div className="profile-page">
        <div className="profile-container">
          <Link to="/find-consultants" className="profile-back">
            ← Back to Consultants Directory
          </Link>

          <section className="profile-header">
            <div className="profile-photo-wrapper">
              {consultant.photo ? (
                <img
                  src={consultant.photo}
                  alt={consultant.name}
                  className="profile-photo"
                  onError={(e) => {
                    e.currentTarget.style.display = "none";
                  }}
                />
              ) : (
                <div className="profile-photo-fallback">
                  {consultant.name?.charAt(0).toUpperCase() || "?"}
                </div>
              )}
            </div>

            <div className="profile-main-info">
              <div className="profile-badge-row">
                <span className="profile-plan">{consultant.plan}</span>
                <span className={`tc-badge ${getAvailabilityBadgeClass(availability)}`}>
                  <span className="tc-status-dot" />
                  {availability}
                </span>
              </div>

              <h1>{consultant.name}</h1>
              <h3>{consultant.title}</h3>

              <div className="profile-meta">
                <span>📍 {consultant.location}</span>
                <span>🌐 {languages.join(", ")}</span>
                <span>⭐ {consultant.rating > 0 ? consultant.rating : "New"} ({reviews.length} reviews)</span>
                <span>💼 {consultant.experience} Experience</span>
              </div>
            </div>

            <div className="profile-rate">
              <h2>${consultant.hourlyRate}/hr</h2>
              <p>Consultation Fee</p>

              <div className="profile-rate-actions">
                {isBookable ? (
                  <Link
                    to={`/consultation-booking?consultantId=${consultant.id}${selectedDay ? `&date=${selectedDay}` : ""}`}
                    className="profile-book-btn"
                  >
                    Book Consultation
                  </Link>
                ) : (
                  <span className="profile-ineligible-note">Currently booked — send an inquiry</span>
                )}

                <button
                  type="button"
                  onClick={() => setShowContactForm(!showContactForm)}
                >
                  {showContactForm ? "Close Contact Form" : "Contact Consultant"}
                </button>
              </div>
            </div>
          </section>

          <div className="profile-layout-grid">
            <div className="profile-main-col">
              {showContactForm && (
                <section id="contact" className="profile-section contact-form-section">
                  <h2>Contact {consultant.name}</h2>
                  <p>Send a direct inquiry saved to the TechConsult database.</p>
                  <form onSubmit={handleSubmit} className="contact-form">
                    <input
                      type="text"
                      name="name"
                      placeholder="Your Name"
                      value={formData.name || loggedInClient?.fullName || ""}
                      onChange={handleChange}
                      required
                    />
                    <input
                      type="email"
                      name="email"
                      placeholder="Your Email"
                      value={formData.email || loggedInClient?.email || ""}
                      onChange={handleChange}
                      required
                    />
                    <textarea
                      name="message"
                      placeholder="Describe your project goals, timeline, and budget..."
                      value={formData.message}
                      onChange={handleChange}
                      rows="4"
                      required
                    />
                    <button type="submit" disabled={isSending}>
                      {isSending ? "Submitting..." : "Send Inquiry →"}
                    </button>
                  </form>
                </section>
              )}

              <section className="profile-section">
                <h2>Professional Introduction</h2>
                <p>
                  {consultant.bio ||
                    `${consultant.name} is an experienced ${consultant.title} with ${consultant.experience} of industry experience delivering reliable software solutions.`}
                </p>
              </section>

              <section className="profile-section">
                <h2>Technical Skills & Stack</h2>
                <div className="profile-skills">
                  {skills.map((skill) => (
                    <span key={skill}>{skill}</span>
                  ))}
                </div>
              </section>

              <section className="profile-section">
                <h2>Portfolio & Completed Projects</h2>
                <div className="profile-portfolio-grid">
                  {portfolioProjects.map((item) => (
                    <div key={item.title} className="portfolio-card">
                      <h3>{item.title}</h3>
                      <p>{item.outcome}</p>
                      <div className="profile-skills">
                        {item.stack.map((tech) => (
                          <span key={tech}>{tech}</span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              <section className="profile-section">
                <h2>Reviews & Ratings ({reviews.length})</h2>

                {reviews.length > 0 ? (
                  <div className="reviews-list">
                    {reviews.map((rev) => (
                      <article key={rev.id} className="review-item">
                        <div className="review-head">
                          <strong>{rev.reviewerName}</strong>
                          <span className="review-stars">{"★".repeat(rev.rating)}{"☆".repeat(5 - rev.rating)}</span>
                        </div>
                        <p>{rev.comment}</p>
                      </article>
                    ))}
                  </div>
                ) : (
                  <p>No reviews yet. Be the first to review {consultant.name}.</p>
                )}

                <form className="review-form" onSubmit={handleReviewSubmit}>
                  <h3>Leave a Review</h3>
                  <div className="review-form-row">
                    <input
                      type="text"
                      placeholder="Your Name"
                      value={reviewForm.reviewerName}
                      onChange={(e) => setReviewForm({ ...reviewForm, reviewerName: e.target.value })}
                      required
                    />
                    <select
                      value={reviewForm.rating}
                      onChange={(e) => setReviewForm({ ...reviewForm, rating: Number(e.target.value) })}
                    >
                      <option value={5}>5 Stars — Excellent</option>
                      <option value={4}>4 Stars — Very Good</option>
                      <option value={3}>3 Stars — Good</option>
                      <option value={2}>2 Stars — Fair</option>
                      <option value={1}>1 Star — Needs Improvement</option>
                    </select>
                  </div>
                  <textarea
                    rows="3"
                    placeholder="Share your experience working with this consultant..."
                    value={reviewForm.comment}
                    onChange={(e) => setReviewForm({ ...reviewForm, comment: e.target.value })}
                    required
                  />
                  <button type="submit" className="tc-btn tc-btn-primary" disabled={isPostingReview}>
                    {isPostingReview ? "Publishing..." : "Submit Review"}
                  </button>
                </form>
              </section>
            </div>

            <aside className="profile-side-col">
              <section className="profile-section calendar-card">
                <h2>Availability Calendar</h2>
                <p>Select a preferred upcoming date to pre-fill booking.</p>
                <div className="calendar-days">
                  {availabilityDays.map((day) => (
                    <button
                      type="button"
                      key={day.iso}
                      className={`calendar-day-btn ${selectedDay === day.iso ? "selected" : ""}`}
                      onClick={() => setSelectedDay(day.iso)}
                    >
                      <strong>{day.label}</strong>
                      <span>{day.slots.join(" · ")}</span>
                    </button>
                  ))}
                </div>
                {isBookable ? (
                  <Link
                    to={`/consultation-booking?consultantId=${consultant.id}${selectedDay ? `&date=${selectedDay}` : ""}`}
                    className="tc-btn tc-btn-primary"
                    style={{ width: "100%", marginTop: "14px" }}
                  >
                    Continue to Booking →
                  </Link>
                ) : (
                  <button
                    type="button"
                    className="tc-btn tc-btn-secondary"
                    style={{ width: "100%", marginTop: "14px" }}
                    onClick={() => setShowContactForm(true)}
                  >
                    Request Waitlist
                  </button>
                )}
              </section>

              <section className="profile-section eligibility-card">
                <h2>Booking Eligibility</h2>
                <ul>
                  <li>✅ Verified {consultant.plan} consultant tier</li>
                  <li>✅ Direct inquiry available for all users</li>
                  <li>{loggedInClient ? "✅ Logged in — instant booking enabled" : "ℹ️ Login optional for consultation requests"}</li>
                  <li>{isBookable ? "✅ Accepting new projects this week" : "⏳ Currently marked Busy"}</li>
                </ul>
              </section>
            </aside>
          </div>
        </div>
      </div>
      <Footer />
    </>
  );
}

export default ConsultantProfile;
