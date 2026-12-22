
import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import consultants from "../data/consultants";
import "./ConsultantProfile.css";

function ConsultantProfile() {
  const { id } = useParams();

  const [consultantList] = useState(() => {
    try {
      const saved = localStorage.getItem("consultants");
      return saved ? JSON.parse(saved) : consultants;
    } catch (error) {
      console.error("Error loading consultants:", error);
      return consultants;
    }
  });

  const [showContactForm, setShowContactForm] = useState(false);

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    message: ""
  });

  const consultant = consultantList.find(
    (item) => String(item.id) === String(id)
  );

  if (!consultant) {
    return (
      <div className="profile-not-found">
        <h2>Consultant Not Found</h2>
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

  const handleSubmit = (e) => {
    e.preventDefault();

    alert(
      `Thank you ${formData.name}! Your contact request for ${consultant.name} has been recorded in this demo.`
    );

    setFormData({
      name: "",
      email: "",
      message: ""
    });

    setShowContactForm(false);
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

              <button type="submit">
                Submit Request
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
