import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import { fetchMembershipPlans, updateClientPlan } from "../api/consultantsApi";
import "./Membership.css";

function readClient() {
  try {
    const raw = localStorage.getItem("loggedInClient");
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function PlanSection({ title, subtitle, plans, billing, onSelect, activePlanName }) {
  return (
    <section className="membership-section">
      <div className="membership-section-head">
        <h2>{title}</h2>
        <p>{subtitle}</p>
      </div>

      <div className="plans-grid">
        {plans.map((plan) => {
          const price = billing === "yearly" ? plan.yearlyPrice : plan.monthlyPrice;
          const period = billing === "yearly" ? "/yr" : "/mo";
          const isCurrent = activePlanName && activePlanName.toLowerCase().includes(plan.name.toLowerCase());
          const features = Array.isArray(plan.features) ? plan.features : [];

          return (
            <div
              className={`plan-card ${plan.highlight ? "plan-card-featured" : ""}`}
              key={plan.id || plan.name}
            >
              {plan.highlight && <span className="plan-popular-tag">Most Popular</span>}
              <span className="plan-number">{plan.category.toUpperCase()}</span>

              <h3>{plan.name}</h3>
              <p className="plan-desc">{plan.description}</p>

              <div className="plan-price">
                {price === 0 ? (
                  <strong>Free</strong>
                ) : (
                  <>
                    <strong>${price}</strong>
                    <span>{period}</span>
                  </>
                )}
              </div>

              <ul className="plan-features">
                {features.map((feat) => (
                  <li key={feat}>✓ {feat}</li>
                ))}
              </ul>

              <button
                type="button"
                className={`plan-button ${isCurrent ? "plan-button-current" : ""}`}
                onClick={() => onSelect(plan)}
                disabled={isCurrent}
              >
                {isCurrent ? "Current Plan" : price === 0 ? "Get Started →" : `Upgrade to ${plan.name} →`}
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
}

function Membership() {
  const navigate = useNavigate();
  const [consultantPlans, setConsultantPlans] = useState([]);
  const [clientPlans, setClientPlans] = useState([]);
  const [billing, setBilling] = useState("monthly");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [client, setClient] = useState(readClient);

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

  const handlePlanSelect = async (plan) => {
    if (plan.category === "consultant") {
      navigate(`/add-consultant?plan=${encodeURIComponent(plan.name)}`);
      return;
    }

    if (!client) {
      navigate(`/register?plan=${encodeURIComponent(`Client ${plan.name}`)}`);
      return;
    }

    try {
      const updatedPlanLabel = plan.name === "Basic" ? "Client Free" : `Client ${plan.name}`;
      const updated = await updateClientPlan(client.id, updatedPlanLabel);
      localStorage.setItem("loggedInClient", JSON.stringify(updated));
      window.dispatchEvent(new Event("auth-change"));
      setClient(updated);
      alert(`Subscription updated to ${updatedPlanLabel} (${billing})!`);
    } catch (err) {
      console.error("Upgrade error:", err);
      alert(err.message || "Unable to upgrade plan.");
    }
  };

  const comparisonRows = [
    ["Public Profile / Browse Directory", "✓", "✓", "✓", "✓"],
    ["Verified Badge / Priority Support", "—", "✓", "✓", "✓"],
    ["Availability Calendar & Bookings", "—", "✓", "✓", "✓"],
    ["Featured Placement & Boost", "—", "—", "✓", "✓"],
    ["Dedicated Account Matching", "—", "—", "—", "✓"],
  ];

  return (
    <>
      <Navbar />
      <div className="membership-page">
        <header className="tc-page-hero">
          <div className="tc-page-hero-inner">
            <span className="tc-eyebrow">TechConsult Membership Pricing</span>
            <h1>Transparent Plans for Experts & Teams</h1>
            <p>
              Choose the plan that fits your growth stage. Switch between monthly and annual billing to save up to 17%.
            </p>

            <div className="billing-toggle" role="group" aria-label="Billing interval">
              <button
                type="button"
                className={billing === "monthly" ? "active" : ""}
                onClick={() => setBilling("monthly")}
              >
                Monthly
              </button>
              <button
                type="button"
                className={billing === "yearly" ? "active" : ""}
                onClick={() => setBilling("yearly")}
              >
                Yearly <span className="save-pill">Save 17%</span>
              </button>
            </div>
          </div>
        </header>

        <main className="membership-container">
          {loading ? (
            <section className="membership-section tc-card" style={{ textAlign: "center" }}>
              <h2>Loading membership plans from MySQL...</h2>
            </section>
          ) : error ? (
            <section className="membership-section tc-card" style={{ textAlign: "center" }}>
              <h2>Connection Error</h2>
              <p>{error}</p>
            </section>
          ) : (
            <>
              <PlanSection
                title="Consultant Membership Plans"
                subtitle="Showcase your expertise, win higher-value projects, and manage client bookings."
                plans={consultantPlans}
                billing={billing}
                onSelect={handlePlanSelect}
              />

              <PlanSection
                title="Client Membership Plans"
                subtitle="Post projects, shortlist vetted specialists, and scale your engineering capacity."
                plans={clientPlans}
                billing={billing}
                onSelect={handlePlanSelect}
                activePlanName={client?.plan}
              />

              <section className="membership-section comparison-section">
                <div className="membership-section-head">
                  <h2>Feature Comparison</h2>
                  <p>Quickly compare capabilities across all four tiers.</p>
                </div>

                <div className="comparison-table-wrap">
                  <table className="comparison-table">
                    <thead>
                      <tr>
                        <th>Feature</th>
                        <th>Basic</th>
                        <th>Standard</th>
                        <th>Premium</th>
                        <th>Exclusive / Enterprise</th>
                      </tr>
                    </thead>
                    <tbody>
                      {comparisonRows.map(([feature, t1, t2, t3, t4]) => (
                        <tr key={feature}>
                          <td>{feature}</td>
                          <td>{t1}</td>
                          <td>{t2}</td>
                          <td className="col-highlight">{t3}</td>
                          <td>{t4}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            </>
          )}
        </main>
      </div>
      <Footer />
    </>
  );
}

export default Membership;
