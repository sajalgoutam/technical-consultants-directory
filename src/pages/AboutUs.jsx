import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import { fetchStats } from "../api/consultantsApi";
import "./PublicPages.css";

function AboutUs() {
  const [stats, setStats] = useState(null);

  useEffect(() => {
    fetchStats()
      .then(setStats)
      .catch(() => {});
  }, []);

  const pillars = [
    {
      icon: "🎯",
      title: "Verified Technical Depth",
      desc: "Every consultant profile highlights real stack expertise, experience, availability, and transparent hourly fees."
    },
    {
      icon: "⚡",
      title: "Faster Hiring Cycles",
      desc: "Filter experts by skill, location, budget, and availability to shortlist the right match in minutes."
    },
    {
      icon: "🔒",
      title: "Built on Real Data",
      desc: "Backed by MySQL storage with live bookings, inquiries, project postings, reviews, and plan management."
    },
    {
      icon: "🤝",
      title: "Built for Both Sides",
      desc: "Clients discover trusted partners effortlessly while consultants showcase portfolios and earn predictable bookings."
    }
  ];

  return (
    <>
      <Navbar />
      <header className="tc-page-hero">
        <div className="tc-page-hero-inner">
          <span className="tc-eyebrow">About TechConsult</span>
          <h1>Connecting Businesses With Verified Technical Experts</h1>
          <p>
            TechConsult is a modern B2B marketplace designed to remove friction between engineering teams and independent technical consultants.
          </p>
        </div>
      </header>

      <main className="tc-container">
        <section className="public-grid-4" style={{ marginBottom: "56px" }}>
          <div className="tc-card" style={{ textAlign: "center" }}>
            <strong style={{ fontSize: "34px", color: "#2563eb" }}>{stats ? stats.consultants : "—"}</strong>
            <p style={{ color: "#64748b", marginTop: "6px" }}>Technical Consultants</p>
          </div>
          <div className="tc-card" style={{ textAlign: "center" }}>
            <strong style={{ fontSize: "34px", color: "#2563eb" }}>{stats ? stats.skills : "—"}</strong>
            <p style={{ color: "#64748b", marginTop: "6px" }}>Core Skills & Stacks</p>
          </div>
          <div className="tc-card" style={{ textAlign: "center" }}>
            <strong style={{ fontSize: "34px", color: "#2563eb" }}>{stats ? stats.clients : "—"}</strong>
            <p style={{ color: "#64748b", marginTop: "6px" }}>Registered Clients</p>
          </div>
          <div className="tc-card" style={{ textAlign: "center" }}>
            <strong style={{ fontSize: "34px", color: "#2563eb" }}>{stats ? stats.inquiries : "—"}</strong>
            <p style={{ color: "#64748b", marginTop: "6px" }}>Active Inquiries</p>
          </div>
        </section>

        <section>
          <div className="tc-section-head">
            <span className="tc-eyebrow">Why TechConsult</span>
            <h2>Designed for Serious Technical Delivery</h2>
            <p>
              Whether you need a cloud architecture audit, backend microservices migration, or frontend modernization, TechConsult brings transparency and speed.
            </p>
          </div>

          <div className="public-grid-2">
            {pillars.map((item) => (
              <div key={item.title} className="tc-card">
                <span style={{ fontSize: "28px" }}>{item.icon}</span>
                <h3 style={{ margin: "12px 0 8px", color: "#0b1f3a" }}>{item.title}</h3>
                <p style={{ color: "#475569", fontSize: "14.5px", lineHeight: 1.65 }}>{item.desc}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="cta-banner">
          <div>
            <h2>Join the TechConsult Network</h2>
            <p>Start hiring verified experts or create your consultant profile today.</p>
          </div>
          <div className="cta-banner-actions">
            <Link to="/find-consultants" className="tc-btn tc-btn-primary">
              Explore Directory
            </Link>
            <Link to="/add-consultant" className="tc-btn tc-btn-secondary">
              Join as Consultant
            </Link>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}

export default AboutUs;
