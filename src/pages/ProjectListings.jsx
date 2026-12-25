import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import { fetchProjects } from "../api/consultantsApi";
import "./PublicPages.css";

function ProjectListings() {
  const [projects, setProjects] = useState([]);
  const [categoryFilter, setCategoryFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    fetchProjects()
      .then((data) => {
        if (active) setProjects(Array.isArray(data) ? data : []);
      })
      .catch((err) => {
        if (active) setError(err.message || "Unable to load projects.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const categories = Array.from(new Set(projects.map((p) => p.category))).sort();
  const visibleProjects = categoryFilter
    ? projects.filter((p) => p.category === categoryFilter)
    : projects;

  return (
    <>
      <Navbar />
      <header className="tc-page-hero">
        <div className="tc-page-hero-inner">
          <span className="tc-eyebrow">Active Opportunities</span>
          <h1>Open Client Project Listings</h1>
          <p>
            Discover live consulting engagements posted by businesses looking for technical expertise.
          </p>
          <div style={{ marginTop: "24px" }}>
            <Link to="/client-project-posting" className="tc-btn tc-btn-primary">
              + Post a New Project
            </Link>
          </div>
        </div>
      </header>

      <main className="tc-container">
        <div className="filter-pill-bar">
          <button
            type="button"
            className={!categoryFilter ? "active" : ""}
            onClick={() => setCategoryFilter("")}
          >
            All ({projects.length})
          </button>
          {categories.map((cat) => (
            <button
              type="button"
              key={cat}
              className={categoryFilter === cat ? "active" : ""}
              onClick={() => setCategoryFilter(cat)}
            >
              {cat}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="tc-card" style={{ textAlign: "center" }}>
            <h3>Loading project listings...</h3>
          </div>
        ) : error ? (
          <div className="tc-card" style={{ textAlign: "center" }}>
            <h3>Unable to load projects</h3>
            <p>{error}</p>
          </div>
        ) : visibleProjects.length === 0 ? (
          <div className="tc-card" style={{ textAlign: "center" }}>
            <h3>No projects found</h3>
            <p>Be the first to post a project in this category.</p>
          </div>
        ) : (
          <div className="public-grid-2">
            {visibleProjects.map((project) => (
              <article key={project.id} className="tc-card project-card">
                <div className="case-study-meta">
                  <span className="tc-badge tc-badge-available">
                    <span className="tc-status-dot" />
                    {project.status}
                  </span>
                  <span className="case-duration">{project.category}</span>
                </div>
                <h2>{project.title}</h2>
                <p className="case-client">
                  <strong>{project.company}</strong> · 📍 {project.location}
                </p>
                <p>{project.description}</p>
                <div className="chip-row">
                  {(project.skills || []).map((skill) => (
                    <span key={skill} className="skill-chip">
                      {skill}
                    </span>
                  ))}
                </div>
                <div className="project-card-foot">
                  <div>
                    <strong>{project.budget}</strong>
                    <small>Timeline: {project.timeline}</small>
                  </div>
                  <a href={`mailto:${project.contactEmail}`} className="tc-btn tc-btn-dark">
                    Apply / Contact
                  </a>
                </div>
              </article>
            ))}
          </div>
        )}
      </main>
      <Footer />
    </>
  );
}

export default ProjectListings;
