import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import ConsultantPanel from "../components/dashboard/ConsultantPanel";
import ClientPanel from "../components/dashboard/ClientPanel";
import AdminPanel from "../components/dashboard/AdminPanel";
import "../components/dashboard/DashboardLayout.css";

const ROLE_TABS = {
  consultant: [
    { id: "overview", label: "📊 Overview" },
    { id: "leads", label: "🎯 Leads & Credits" },
    { id: "bookings", label: "📅 Bookings & Hours" },
    { id: "portfolio", label: "🗂 Portfolio" },
    { id: "messages", label: "💬 Messages" },
    { id: "reviews", label: "⭐ Reviews" },
    { id: "billing", label: "💳 Subscription & Billing" },
    { id: "profile", label: "✏️ Edit Profile" }
  ],
  client: [
    { id: "overview", label: "🏢 Company & Plan" },
    { id: "saved", label: "❤️ Saved & History" },
    { id: "matcher", label: "🤖 AI & Get Matched" },
    { id: "projects", label: "📋 Posted Projects" },
    { id: "bookings", label: "📅 Bookings & Payments" },
    { id: "messages", label: "💬 Conversations" },
    { id: "reviews", label: "⭐ Submit Review" }
  ],
  admin: [
    { id: "overview", label: "📈 Stats & Revenue" },
    { id: "verifications", label: "✅ Verifications & Featured" },
    { id: "operations", label: "⚙️ Leads, Projects & Bookings" },
    { id: "disputes", label: "⚖️ Disputes" },
    { id: "content", label: "🖼 Banners & Case Studies" }
  ]
};

function ConsultantDashboard() {
  const { role: routeRole } = useParams();
  const navigate = useNavigate();

  const validRoles = ["consultant", "client", "admin"];
  const activeRole = validRoles.includes(routeRole) ? routeRole : "consultant";
  const [activeTab, setActiveTab] = useState("overview");

  const tabs = ROLE_TABS[activeRole];
  const currentTab = tabs.some((t) => t.id === activeTab) ? activeTab : "overview";

  const handleRoleChange = (nextRole) => {
    setActiveTab("overview");
    navigate(`/dashboard/${nextRole}`);
  };

  return (
    <>
      <Navbar />
      <div className="dash-shell">
        <aside className="dash-sidebar">
          <div className="dash-role-switcher">
            <small>Workspace Role</small>
            <button
              type="button"
              className={`dash-role-btn ${activeRole === "consultant" ? "active" : ""}`}
              onClick={() => handleRoleChange("consultant")}
            >
              👨‍💻 Consultant Dashboard
            </button>
            <button
              type="button"
              className={`dash-role-btn ${activeRole === "client" ? "active" : ""}`}
              onClick={() => handleRoleChange("client")}
            >
              🏢 Client Dashboard
            </button>
            <button
              type="button"
              className={`dash-role-btn ${activeRole === "admin" ? "active" : ""}`}
              onClick={() => handleRoleChange("admin")}
            >
              🛡️ Admin Dashboard
            </button>
          </div>

          <nav className="dash-nav-list" aria-label="Dashboard sections">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                className={`dash-nav-btn ${currentTab === tab.id ? "active" : ""}`}
                onClick={() => setActiveTab(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </nav>
        </aside>

        <main className="dash-main">
          {activeRole === "consultant" && <ConsultantPanel activeTab={currentTab} />}
          {activeRole === "client" && <ClientPanel activeTab={currentTab} />}
          {activeRole === "admin" && <AdminPanel activeTab={currentTab} />}
        </main>
      </div>
      <Footer />
    </>
  );
}

export default ConsultantDashboard;
