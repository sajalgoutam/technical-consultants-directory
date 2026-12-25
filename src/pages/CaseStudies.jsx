import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import { fetchCaseStudies } from "../api/consultantsApi";
import "./PublicPages.css";

function CaseStudies() {
  const [studies, setStudies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    fetchCaseStudies()
      .then((data) => {
        if (active) setStudies(Array.isArray(data) ? data : []);
      })
      .catch((err) => {
        if (active) setError(err.message || "Unable to load case studies.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <>
      <Navbar />
      <header className="tc-page-hero">
        <div className="tc-page-hero-inner">
          <span className="tc-eyebrow">Proven Outcomes</span>
          <h1>Case Studies & Client Impact</h1>
          <p>
            See how businesses partner with TechConsult specialists to accelerate architecture, cloud, and product delivery.
          </p>
        </div>
      </header>

      <main className="tc-container">
        {loading ? (
          <div className="tc-card" style={{ textAlign: "center" }}>
            <h3>Loading case studies...</h3>
          </div>
        ) : error ? (
          <div className="tc-card" style={{ textAlign: "center" }}>
            <h3>Unable to load case studies</h3>
            <p>{error}</p>
          </div>
        ) : (
          <div className="public-grid-2">
            {studies.map((cs) => (
              <article key={cs.id} className="tc-card case-study-card">
                <div className="case-study-meta">
                  <span className="tc-badge tc-badge-open">{cs.category}</span>
                  <span className="case-duration">⏱ {cs.duration}</span>
                </div>
                <h2>{cs.title}</h2>
                <p className="case-client">Client: <strong>{cs.clientName}</strong></p>
                <p>{cs.summary}</p>
                <div className="case-impact-box">
                  <strong>{cs.impactMetric}</strong>
                  <span>Measured Outcome</span>
                </div>
                <div className="chip-row">
                  {(cs.techStack || []).map((tech) => (
                    <span key={tech} className="skill-chip">
                      {tech}
                    </span>
                  ))}
                </div>
              </article>
            ))}
          </div>
        )}

        <section className="cta-banner">
          <div>
            <h2>Ready to build your next success story?</h2>
            <p>Browse verified experts or post your project requirements in under 2 minutes.</p>
          </div>
          <div className="cta-banner-actions">
            <Link to="/find-consultants" className="tc-btn tc-btn-primary">
              Find Consultants
            </Link>
            <Link to="/client-project-posting" className="tc-btn tc-btn-secondary">
              Post a Project
            </Link>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}

export default CaseStudies;
