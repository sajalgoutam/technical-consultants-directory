import { useState } from "react";
import { Link } from "react-router-dom";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import { fetchMatchRecommendations, createMatchRequest } from "../api/dashboardApi";
import "./PublicPages.css";

function readClient() {
  try {
    const raw = localStorage.getItem("loggedInClient");
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export default function GetMatched() {
  const client = readClient();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [submittedId, setSubmittedId] = useState(null);
  const [matchResult, setMatchResult] = useState(null);

  const [form, setForm] = useState({
    projectTitle: "",
    skills: "",
    budgetBracket: "$25-$50",
    timeline: "4 Weeks",
    language: "English",
    location: "",
    availability: "Available",
    description: "",
    clientName: client?.fullName || ""
  });

  const isEnterprise = String(client?.plan || "").toLowerCase().includes("enterprise");

  const nextStep = () => {
    setError("");
    if (step === 1 && (!form.projectTitle.trim() || !form.description.trim())) {
      setError("Please enter both a project title and description.");
      return;
    }
    if (step === 2 && !form.skills.trim()) {
      setError("Please enter at least one required skill.");
      return;
    }
    setStep((s) => Math.min(4, s + 1));
  };

  const handleFindMatches = async () => {
    setError("");
    setLoading(true);
    try {
      const res = await fetchMatchRecommendations({
        skills: form.skills.split(",").map((s) => s.trim()).filter(Boolean),
        language: form.language,
        location: form.location,
        availability: form.availability,
        budgetBracket: form.budgetBracket,
        description: `${form.projectTitle} ${form.description}`,
        clientPlan: client?.plan || "Client Free"
      });
      setMatchResult(res);
      setStep(4);
    } catch (err) {
      setError(err.message || "Unable to fetch matches.");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitRequest = async () => {
    setError("");
    setSubmitting(true);
    try {
      const res = await createMatchRequest({
        clientId: client?.id || 0,
        clientName: form.clientName || client?.fullName || "Client",
        skills: form.skills,
        budget: form.budgetBracket,
        timeline: form.timeline,
        notes: `${form.projectTitle} | Language: ${form.language} | Location: ${form.location || "Any"} | ${form.description}`
      });
      setSubmittedId(res.id);
    } catch (err) {
      setError(err.message || "Unable to submit match request.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <Navbar />
      <header className="tc-page-hero">
        <div className="tc-page-hero-inner">
          <span className="tc-eyebrow">Smart Concierge Matching</span>
          <h1>Get Matched With Top Consultants</h1>
          <p>
            Tell us about your project.{" "}
            {isEnterprise
              ? "As an Enterprise client, you receive up to 5 tailored matches."
              : "You receive up to 3 tailored matches (upgrade to Enterprise for up to 5)."}
          </p>
        </div>
      </header>

      <main className="tc-container">
        <div className="tc-card form-page-card" style={{ maxWidth: "880px" }}>
          <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", marginBottom: "24px" }} role="progressbar" aria-valuenow={step} aria-valuemin={1} aria-valuemax={4}>
            {[
              [1, "1. Requirements"],
              [2, "2. Skills & Preferences"],
              [3, "3. Budget & Review"],
              [4, "4. Matched Experts"]
            ].map(([n, label]) => (
              <span
                key={n}
                className={`tc-badge ${step === n ? "tc-badge-open" : step > n ? "tc-badge-available" : ""}`}
                style={{ padding: "7px 14px", border: step < n ? "1px solid #cbd5e1" : "none" }}
              >
                {label}
              </span>
            ))}
          </div>

          {error && (
            <div className="dash-banner dash-banner-error" role="alert">
              <span>{error}</span>
            </div>
          )}

          {step === 1 && (
            <div>
              <h2 style={{ marginBottom: "16px" }}>Step 1: Project Requirements</h2>
              <div className="tc-form-group">
                <label htmlFor="gm-name">Your Name</label>
                <input id="gm-name" value={form.clientName} onChange={(e) => setForm({ ...form, clientName: e.target.value })} placeholder="Full name or company" />
              </div>
              <div className="tc-form-group">
                <label htmlFor="gm-title">Project Title</label>
                <input id="gm-title" value={form.projectTitle} onChange={(e) => setForm({ ...form, projectTitle: e.target.value })} placeholder="e.g. Cloud Migration & DevOps Audit" required />
              </div>
              <div className="tc-form-group">
                <label htmlFor="gm-desc">Project Description</label>
                <textarea id="gm-desc" rows="4" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Describe deliverables, goals, and existing tech stack..." required />
              </div>
              <button type="button" className="tc-btn tc-btn-primary" onClick={nextStep}>
                Next: Skills & Preferences →
              </button>
            </div>
          )}

          {step === 2 && (
            <div>
              <h2 style={{ marginBottom: "16px" }}>Step 2: Skills & Preferences</h2>
              <div className="tc-form-group">
                <label htmlFor="gm-skills">Required Technical Skills (comma separated)</label>
                <input id="gm-skills" value={form.skills} onChange={(e) => setForm({ ...form, skills: e.target.value })} placeholder="e.g. Java, Spring Boot, AWS, React" required />
              </div>
              <div className="form-grid-2">
                <div className="tc-form-group">
                  <label htmlFor="gm-lang">Preferred Language</label>
                  <select id="gm-lang" value={form.language} onChange={(e) => setForm({ ...form, language: e.target.value })}>
                    <option>English</option>
                    <option>Hindi</option>
                    <option>Marathi</option>
                  </select>
                </div>
                <div className="tc-form-group">
                  <label htmlFor="gm-avail">Required Availability</label>
                  <select id="gm-avail" value={form.availability} onChange={(e) => setForm({ ...form, availability: e.target.value })}>
                    <option value="Available">Available</option>
                    <option value="Open to Offers">Open to Offers</option>
                    <option value="">Any Availability</option>
                  </select>
                </div>
              </div>
              <div className="tc-form-group">
                <label htmlFor="gm-loc">Preferred Location (optional)</label>
                <input id="gm-loc" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} placeholder="e.g. Pune, Bangalore, Nagpur, or leave blank" />
              </div>
              <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
                <button type="button" className="tc-btn tc-btn-secondary" onClick={() => setStep(1)}>← Back</button>
                <button type="button" className="tc-btn tc-btn-primary" onClick={nextStep}>Next: Budget & Review →</button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div>
              <h2 style={{ marginBottom: "16px" }}>Step 3: Budget & Review</h2>
              <div className="form-grid-2">
                <div className="tc-form-group">
                  <label htmlFor="gm-budget">Hourly Budget Bracket</label>
                  <select id="gm-budget" value={form.budgetBracket} onChange={(e) => setForm({ ...form, budgetBracket: e.target.value })}>
                    <option value="Under $25">Under $25/hr</option>
                    <option value="$25-$50">$25 - $50/hr</option>
                    <option value="$50-$100">$50 - $100/hr</option>
                    <option value="$100-$200">$100 - $200/hr</option>
                    <option value="$200+">$200+/hr</option>
                  </select>
                </div>
                <div className="tc-form-group">
                  <label htmlFor="gm-time">Target Timeline</label>
                  <input id="gm-time" value={form.timeline} onChange={(e) => setForm({ ...form, timeline: e.target.value })} placeholder="4 Weeks" />
                </div>
              </div>

              <div className="tc-card" style={{ background: "#f8fafc", marginBottom: "18px" }}>
                <p><strong>Project:</strong> {form.projectTitle}</p>
                <p><strong>Skills:</strong> {form.skills}</p>
                <p><strong>Language:</strong> {form.language} · <strong>Availability:</strong> {form.availability || "Any"}</p>
                <p><strong>Match Tier Limit:</strong> Up to {isEnterprise ? 5 : 3} consultants ({client?.plan || "Client Free"})</p>
              </div>

              <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
                <button type="button" className="tc-btn tc-btn-secondary" onClick={() => setStep(2)}>← Back</button>
                <button type="button" className="tc-btn tc-btn-primary" onClick={handleFindMatches} disabled={loading}>
                  {loading ? "Matching against MySQL..." : "Find My Matches →"}
                </button>
              </div>
            </div>
          )}

          {step === 4 && matchResult && (
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px", marginBottom: "16px" }}>
                <h2>Top {matchResult.matches.length} Matched Consultants</h2>
                <span className="tc-badge tc-badge-open">
                  {matchResult.isEnterprise ? "Enterprise (up to 5)" : "Standard Tier (up to 3)"}
                </span>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: "14px", marginBottom: "22px" }}>
                {matchResult.matches.map((m) => (
                  <article key={m.id} className="tc-card" style={{ background: "#f8fafc" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "12px" }}>
                      <div>
                        <span className="tc-badge tc-badge-available">{m.matchScore}% Match</span>
                        <h3 style={{ marginTop: "8px", color: "#0b1f3a" }}>{m.name} — {m.title}</h3>
                        <p style={{ color: "#475569", fontSize: "13.5px" }}>
                          📍 {m.location} · 🌐 {m.languages.join(", ")} · ⭐ {m.rating} · <strong>${m.hourlyRate}/hr</strong>
                        </p>
                      </div>
                      <div style={{ display: "flex", gap: "8px" }}>
                        <Link to={`/consultant/${m.id}`} className="tc-btn tc-btn-secondary" style={{ padding: "8px 12px" }}>
                          Profile
                        </Link>
                        <Link to={`/consultation-booking?consultantId=${m.id}`} className="tc-btn tc-btn-primary" style={{ padding: "8px 12px" }}>
                          Book
                        </Link>
                      </div>
                    </div>
                    <ul style={{ marginTop: "10px", paddingLeft: "18px", fontSize: "13px", color: "#334155" }}>
                      {m.reasons.map((reason) => (
                        <li key={reason}>{reason}</li>
                      ))}
                    </ul>
                  </article>
                ))}
              </div>

              {!matchResult.isEnterprise && (
                <div className="dash-gate" style={{ marginBottom: "18px" }}>
                  <span>Want up to <strong>5 matched consultants</strong> per request? Upgrade to Enterprise.</span>
                  <Link to="/membership" className="tc-btn tc-btn-primary" style={{ padding: "8px 14px" }}>View Enterprise</Link>
                </div>
              )}

              {submittedId ? (
                <div className="dash-banner dash-banner-success">
                  <span>✅ Matching request #{submittedId} saved! Our team and matched experts can now respond.</span>
                  <Link to="/dashboard/client" className="tc-btn tc-btn-dark" style={{ padding: "6px 12px" }}>Open Dashboard</Link>
                </div>
              ) : (
                <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
                  <button type="button" className="tc-btn tc-btn-secondary" onClick={() => setStep(3)}>← Adjust Criteria</button>
                  <button type="button" className="tc-btn tc-btn-primary" onClick={handleSubmitRequest} disabled={submitting}>
                    {submitting ? "Submitting..." : "Submit Matching Request →"}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </main>
      <Footer />
    </>
  );
}
