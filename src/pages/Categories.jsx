import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import { fetchConsultants } from "../api/consultantsApi";
import "./PublicPages.css";

function Categories() {
  const [consultants, setConsultants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    fetchConsultants()
      .then((data) => {
        if (active) setConsultants(Array.isArray(data) ? data : []);
      })
      .catch((err) => {
        if (active) setError(err.message || "Failed to load categories");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const skillMap = new Map();
  for (const c of consultants) {
    const skills = Array.isArray(c.skills) ? c.skills : [];
    for (const rawSkill of skills) {
      const skill = String(rawSkill).trim();
      if (!skill) continue;
      if (!skillMap.has(skill)) {
        skillMap.set(skill, { name: skill, count: 0, avgRate: 0, totalRate: 0 });
      }
      const entry = skillMap.get(skill);
      entry.count += 1;
      entry.totalRate += Number(c.hourlyRate) || 0;
      entry.avgRate = Math.round(entry.totalRate / entry.count);
    }
  }

  const categories = Array.from(skillMap.values()).sort((a, b) => b.count - a.count);

  return (
    <>
      <Navbar />
      <header className="tc-page-hero">
        <div className="tc-page-hero-inner">
          <span className="tc-eyebrow">Technical Expertise</span>
          <h1>Browse Consultants by Category</h1>
          <p>
            Explore live skill categories powered directly by our verified MySQL consultant directory.
          </p>
        </div>
      </header>

      <main className="tc-container">
        {loading ? (
          <div className="tc-card" style={{ textAlign: "center" }}>
            <h3>Loading categories...</h3>
          </div>
        ) : error ? (
          <div className="tc-card" style={{ textAlign: "center" }}>
            <h3>Unable to load categories</h3>
            <p>{error}</p>
          </div>
        ) : (
          <div className="public-grid-3">
            {categories.map((cat) => (
              <Link
                key={cat.name}
                to={`/find-consultants?skill=${encodeURIComponent(cat.name)}`}
                className="category-tile"
              >
                <div className="category-tile-top">
                  <span className="category-icon">⚡</span>
                  <span className="tc-badge tc-badge-open">
                    {cat.count} {cat.count === 1 ? "Expert" : "Experts"}
                  </span>
                </div>
                <h3>{cat.name}</h3>
                <p>Average consultation rate: ${cat.avgRate}/hr</p>
                <span className="category-link-text">Explore experts →</span>
              </Link>
            ))}
          </div>
        )}
      </main>
      <Footer />
    </>
  );
}

export default Categories;
