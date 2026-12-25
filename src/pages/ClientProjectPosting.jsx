import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import { createProject } from "../api/consultantsApi";
import "./PublicPages.css";

function ClientProjectPosting() {
  const navigate = useNavigate();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const loggedInClient = (() => {
    try {
      const raw = localStorage.getItem("loggedInClient");
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  })();

  const [formData, setFormData] = useState({
    title: "",
    company: "",
    category: "Java",
    skills: "",
    budget: "$3,000 - $5,000",
    timeline: "4 Weeks",
    location: "Remote",
    contactEmail: loggedInClient?.email || "",
    description: ""
  });

  const handleChange = (e) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const skillsList = formData.skills
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    if (skillsList.length === 0) {
      alert("Please enter at least one required skill.");
      return;
    }

    try {
      setIsSubmitting(true);
      await createProject({ ...formData, skills: skillsList });
      alert("Project posted successfully!");
      navigate("/projects");
    } catch (err) {
      alert(err.message || "Failed to post project.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <Navbar />
      <header className="tc-page-hero">
        <div className="tc-page-hero-inner">
          <span className="tc-eyebrow">Hire Faster</span>
          <h1>Post a Client Project</h1>
          <p>
            Describe your goals, stack, budget, and timeline to attract qualified technical consultants.
          </p>
        </div>
      </header>

      <main className="tc-container">
        <div className="tc-card form-page-card">
          <div style={{ marginBottom: "20px" }}>
            <Link to="/projects" style={{ color: "#2563eb", textDecoration: "none", fontWeight: 600, fontSize: "14px" }}>
              ← Back to Project Listings
            </Link>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="tc-form-group">
              <label htmlFor="proj-title">Project Title</label>
              <input
                id="proj-title"
                name="title"
                value={formData.title}
                onChange={handleChange}
                placeholder="e.g. Build REST API for Inventory Platform"
                required
              />
            </div>

            <div className="form-grid-2">
              <div className="tc-form-group">
                <label htmlFor="proj-company">Company / Organization</label>
                <input
                  id="proj-company"
                  name="company"
                  value={formData.company}
                  onChange={handleChange}
                  placeholder="Acme Technologies"
                  required
                />
              </div>
              <div className="tc-form-group">
                <label htmlFor="proj-category">Category</label>
                <select id="proj-category" name="category" value={formData.category} onChange={handleChange}>
                  <option>Java</option>
                  <option>Python</option>
                  <option>React</option>
                  <option>Cloud</option>
                  <option>DevOps</option>
                  <option>Data & AI</option>
                </select>
              </div>
            </div>

            <div className="tc-form-group">
              <label htmlFor="proj-skills">Required Skills (comma separated)</label>
              <input
                id="proj-skills"
                name="skills"
                value={formData.skills}
                onChange={handleChange}
                placeholder="Java, Spring Boot, MySQL"
                required
              />
            </div>

            <div className="form-grid-2">
              <div className="tc-form-group">
                <label htmlFor="proj-budget">Budget Range</label>
                <input
                  id="proj-budget"
                  name="budget"
                  value={formData.budget}
                  onChange={handleChange}
                  placeholder="$3,000 - $5,000"
                  required
                />
              </div>
              <div className="tc-form-group">
                <label htmlFor="proj-timeline">Expected Timeline</label>
                <input
                  id="proj-timeline"
                  name="timeline"
                  value={formData.timeline}
                  onChange={handleChange}
                  placeholder="4 Weeks"
                  required
                />
              </div>
            </div>

            <div className="form-grid-2">
              <div className="tc-form-group">
                <label htmlFor="proj-location">Location / Mode</label>
                <input
                  id="proj-location"
                  name="location"
                  value={formData.location}
                  onChange={handleChange}
                  placeholder="Remote / Pune"
                  required
                />
              </div>
              <div className="tc-form-group">
                <label htmlFor="proj-email">Contact Email</label>
                <input
                  id="proj-email"
                  type="email"
                  name="contactEmail"
                  value={formData.contactEmail}
                  onChange={handleChange}
                  placeholder="hiring@company.com"
                  required
                />
              </div>
            </div>

            <div className="tc-form-group">
              <label htmlFor="proj-desc">Project Description</label>
              <textarea
                id="proj-desc"
                name="description"
                rows="5"
                value={formData.description}
                onChange={handleChange}
                placeholder="Outline scope, deliverables, and technical expectations..."
                required
              />
            </div>

            <button type="submit" className="tc-btn tc-btn-primary" style={{ width: "100%" }} disabled={isSubmitting}>
              {isSubmitting ? "Publishing..." : "Publish Project Listing →"}
            </button>
          </form>
        </div>
      </main>
      <Footer />
    </>
  );
}

export default ClientProjectPosting;
