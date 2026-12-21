
import { Link } from "react-router-dom";
import "./Membership.css";

const consultantPlans = [
  { name: "Basic", description: "For new consultants" },
  { name: "Standard", description: "For growing professionals" },
  { name: "Premium", description: "For experienced consultants" },
  { name: "Exclusive", description: "For top-level consultants" }
];

const clientPlans = [
  { name: "Basic", description: "For individuals and startups" },
  { name: "Standard", description: "For growing businesses" },
  { name: "Premium", description: "For active project owners" },
  { name: "Enterprise", description: "For larger organizations" }
];

function PlanSection({ title, plans }) {
  return (
    <section className="membership-section">
      <h2>{title}</h2>

      <div className="plans-grid">
        {plans.map((plan, index) => (
          <div className="plan-card" key={plan.name}>
            <span className="plan-number">
              PLAN 0{index + 1}
            </span>

            <h3>{plan.name}</h3>
            <p>{plan.description}</p>

            <h4>Custom Pricing</h4>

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
        <PlanSection
          title="Consultant Membership Plans"
          plans={consultantPlans}
        />

        <PlanSection
          title="Client Membership Plans"
          plans={clientPlans}
        />
      </main>
    </div>
  );
}

export default Membership;
