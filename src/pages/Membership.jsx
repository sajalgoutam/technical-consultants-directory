
import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { fetchMembershipPlans } from "../api/consultantsApi";
import "./Membership.css";

function PlanSection({ title, plans }) {
  return (
    <section className="membership-section">
      <h2>{title}</h2>

      <div className="plans-grid">
        {plans.map((plan, index) => (
          <div className="plan-card" key={plan.id || plan.name}>
            <span className="plan-number">
              PLAN 0{index + 1}
            </span>

            <h3>{plan.name}</h3>
            <p>{plan.description}</p>

            <h4>{plan.priceLabel || "Custom Pricing"}</h4>

            <Link to="/register" className="plan-button">
              Get Started →
            </Link>
          </div>
        ))}
      </div>
    </section>
  );
}

function Membership() {
  const [consultantPlans, setConsultantPlans] = useState([]);
  const [clientPlans, setClientPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadPlans() {
      setLoading(true);
      setError("");
      try {
        const data = await fetchMembershipPlans();
        if (active) {
          setConsultantPlans(data.consultantPlans || []);
          setClientPlans(data.clientPlans || []);
        }
      } catch (err) {
        console.error("Error loading membership plans:", err);
        if (active) {
          setError("Unable to load membership plans. Please make sure the backend server is running.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadPlans();

    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="membership-page">
      <header className="membership-hero">
        <Link to="/" className="membership-back">
          ← Back to Home
        </Link>

        <span>TECHCONSULT MEMBERSHIP</span>
        <h1>Choose Your Membership Plan</h1>
        <p>
          Find the right membership for your professional
          or business journey.
        </p>
      </header>

      <main className="membership-container">
        {loading ? (
          <section className="membership-section">
            <h2>Loading membership plans...</h2>
          </section>
        ) : error ? (
          <section className="membership-section">
            <h2>Connection Error</h2>
            <p>{error}</p>
          </section>
        ) : (
          <>
            <PlanSection
              title="Consultant Membership Plans"
              plans={consultantPlans}
            />

            <PlanSection
              title="Client Membership Plans"
              plans={clientPlans}
            />
          </>
        )}
      </main>
    </div>
  );
}

export default Membership;
