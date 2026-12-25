import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import { fetchStats, fetchBookings, fetchContactMessages, fetchProjects } from "../api/consultantsApi";
import "./PublicPages.css";

function ConsultantDashboard() {
  const [stats, setStats] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [messages, setMessages] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetchStats().catch(() => null),
      fetchBookings().catch(() => []),
      fetchContactMessages().catch(() => []),
      fetchProjects().catch(() => [])
    ])
      .then(([s, b, m, p]) => {
        if (!active) return;
        setStats(s);
        setBookings(Array.isArray(b) ? b : []);
        setMessages(Array.isArray(m) ? m : []);
        setProjects(Array.isArray(p) ? p : []);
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
          <span className="tc-eyebrow">Operations Overview</span>
          <h1>Directory Dashboard</h1>
          <p>Live metrics, scheduled consultation bookings, open projects, and contact messages directly from MySQL.</p>
        </div>
      </header>

      <main className="tc-container">
        {loading ? (
          <div className="tc-card" style={{ textAlign: "center" }}>
            <h3>Loading dashboard data...</h3>
          </div>
        ) : (
          <>
            <section className="public-grid-4" style={{ marginBottom: "32px" }}>
              <div className="tc-card">
                <small style={{ color: "#64748b" }}>Consultants</small>
                <h2 style={{ fontSize: "30px", color: "#0b1f3a" }}>{stats?.consultants ?? 0}</h2>
              </div>
              <div className="tc-card">
                <small style={{ color: "#64748b" }}>Registered Clients</small>
                <h2 style={{ fontSize: "30px", color: "#0b1f3a" }}>{stats?.clients ?? 0}</h2>
              </div>
              <div className="tc-card">
                <small style={{ color: "#64748b" }}>Bookings</small>
                <h2 style={{ fontSize: "30px", color: "#0b1f3a" }}>{bookings.length}</h2>
              </div>
              <div className="tc-card">
                <small style={{ color: "#64748b" }}>Open Projects</small>
                <h2 style={{ fontSize: "30px", color: "#0b1f3a" }}>{projects.length}</h2>
              </div>
            </section>

            <section className="tc-card" style={{ marginBottom: "24px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px", flexWrap: "wrap", gap: "10px" }}>
                <h2>Consultation Bookings ({bookings.length})</h2>
                <Link to="/consultation-booking" className="tc-btn tc-btn-primary">
                  + New Booking
                </Link>
              </div>
              {bookings.length === 0 ? (
                <p style={{ color: "#64748b" }}>No consultation bookings yet.</p>
              ) : (
                <div className="dash-table-wrap">
                  <table className="dash-table">
                    <thead>
                      <tr>
                        <th>ID</th>
                        <th>Consultant</th>
                        <th>Client</th>
                        <th>Date & Slot</th>
                        <th>Topic</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {bookings.map((b) => (
                        <tr key={b.id}>
                          <td>#{b.id}</td>
                          <td>{b.consultantName}</td>
                          <td>{b.clientName}</td>
                          <td>{String(b.bookingDate).slice(0, 10)} · {b.timeSlot}</td>
                          <td>{b.topic}</td>
                          <td><span className="tc-badge tc-badge-available">{b.status}</span></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            <section className="tc-card">
              <h2 style={{ marginBottom: "16px" }}>Contact Messages ({messages.length})</h2>
              {messages.length === 0 ? (
                <p style={{ color: "#64748b" }}>No contact messages yet.</p>
              ) : (
                <div className="dash-table-wrap">
                  <table className="dash-table">
                    <thead>
                      <tr>
                        <th>Name</th>
                        <th>Email</th>
                        <th>Subject</th>
                        <th>Message</th>
                      </tr>
                    </thead>
                    <tbody>
                      {messages.map((m) => (
                        <tr key={m.id}>
                          <td>{m.name}</td>
                          <td>{m.email}</td>
                          <td>{m.subject}</td>
                          <td>{m.message}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </>
        )}
      </main>
      <Footer />
    </>
  );
}

export default ConsultantDashboard;
