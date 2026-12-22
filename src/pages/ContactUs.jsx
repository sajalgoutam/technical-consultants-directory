
import { Link } from "react-router-dom";
import { useState } from "react";
import "./ContactUs.css";

function ContactUs() {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    subject: "",
    message: ""
  });

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    alert("Thank you! Your message has been submitted.");

    setFormData({
      name: "",
      email: "",
      subject: "",
      message: ""
    });
  };

  return (
    <div className="contact-page">
      <div className="contact-container">

        <Link to="/" className="contact-back">
          ← Back to Home
        </Link>

        <div className="contact-heading">
          <span>GET IN TOUCH</span>
          <h1>Contact Us</h1>
          <p>Have a question? We'd love to hear from you.</p>
        </div>

        <div className="contact-content">

          <div className="contact-info">
            <h2>Let's Talk</h2>
            <p>Connect with the TechConsult team.</p>

            <div className="contact-detail">
              📍 Nagpur, Maharashtra, India
            </div>

            <div className="contact-detail">
              ✉️ contact@techconsult.example
            </div>
          </div>

          <form className="contact-form" onSubmit={handleSubmit}>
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

            <input
              type="text"
              name="subject"
              placeholder="Subject"
              value={formData.subject}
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
            ></textarea>

            <button type="submit">
              Send Message →
            </button>
          </form>

        </div>
      </div>
    </div>
  );
}

export default ContactUs;
