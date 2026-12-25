
import { useState, useEffect } from "react";
import { Link, useParams } from "react-router-dom";
import {
  fetchConsultantById,
  submitConsultantInquiry
} from "../api/consultantsApi";
import "./ConsultantProfile.css";

function ConsultantProfile() {
  const { id } = useParams();

  const [consultant, setConsultant] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [showContactForm, setShowContactForm] = useState(false);
  const [isSending, setIsSending] = useState(false);

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    message: ""
  });

  useEffect(() => {
    let active = true;

    async function loadConsultant() {
      setLoading(true);
      setError("");
      try {
        const data = await fetchConsultantById(id);
        if (active) {
          setConsultant(data);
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

    loadConsultant();

    return () => {
      active = false;
    };
  }, [id]);

  if (loading) {
    return (
      <div className="profile-not-found">
        <h2>Loading Consultant Profile...</h2>
        <Link to="/">Back to Home</Link>
      </div>
    );
  }

  if (!consultant) {
    return (
      <div className="profile-not-found">
        <h2>{error || "Consultant Not Found"}</h2>
        <Link to="/">Back to Home</Link>
      </div>
    );
  }

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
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

      alert(
        `Thank you ${formData.name}! Your inquiry for ${consultant.name} has been saved.`
      );

      setFormData({
        name: "",
        email: "",
        message: ""
      });

      setShowContactForm(false);
    } catch (err) {
      console.error("Inquiry submit error:", err);
      alert(err.message || "Failed to submit inquiry. Please try again.");
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="profile-page">
      <div className="profile-container">

        <Link to="/" className="profile-back">
          ← Back to Consultants
        </Link>

        <section className="profile-header">

          <div className="profile-photo-wrapper">
            <img
              src={consultant.photo}
              alt={consultant.name}
              className="profile-photo"
              onError={(e) => {
                e.currentTarget.style.display = "none";
              }}
            />
          </div>

          <div className="profile-main-info">
            <span className="profile-plan">
              {consultant.plan}
            </span>

            <h1>{consultant.name}</h1>
            <h3>{consultant.title}</h3>

            <p>📍 {consultant.location}</p>

            <div className="profile-meta">
              <span>⭐ {consultant.rating} Rating</span>
              <span>💼 {consultant.experience} Experience</span>
            </div>
          </div>

          <div className="profile-rate">
            <h2>${consultant.hourlyRate}/hr</h2>
            <p>Hourly Rate</p>

            <button
              type="button"
              onClick={() =>
                setShowContactForm(!showContactForm)
              }
            >
              {showContactForm
                ? "Close Form"
                : "Contact Consultant"}
            </button>
          </div>

        </section>

        {showContactForm && (
          <section className="profile-section contact-form-section">

            <h2>Contact {consultant.name}</h2>

            <form
              onSubmit={handleSubmit}
              className="contact-form"
            >
              <input
                type="text"
                name="name"
                placeholder="Your Name"
                value={formData.name}
                onChange={handleChange}
                required
              />

              <input
                type="email"
                name="email"
                placeholder="Your Email"
                value={formData.email}
                onChange={handleChange}
                required
              />

              <textarea
                name="message"
                placeholder="Write your message..."
                value={formData.message}
                onChange={handleChange}
                rows="5"
                required
              />

              <button type="submit" disabled={isSending}>
                {isSending ? "Submitting..." : "Submit Request"}
              </button>
            </form>

          </section>
        )}

        <section className="profile-section">
          <h2>About Consultant</h2>

          <p>
            {consultant.name} is a {consultant.title}.
            Explore the technical skills and experience
            listed in this sample consultant profile.
          </p>
        </section>

        <section className="profile-section">
          <h2>Technical Skills</h2>

          <div className="profile-skills">
            {(consultant.skills || []).map((skill) => (
              <span key={skill}>{skill}</span>
            ))}
          </div>
        </section>

        <section className="profile-section">
          <h2>Professional Experience</h2>

          <p>Experience: {consultant.experience}</p>
          <p>Specialization: {consultant.title}</p>
        </section>

      </div>
    </div>
  );
}

export default ConsultantProfile;
