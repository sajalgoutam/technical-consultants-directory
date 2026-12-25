import { useState, useEffect, useCallback } from "react";
import {
  fetchConsultants,
  fetchProjects,
  fetchBookings,
  fetchCaseStudies
} from "../../api/consultantsApi";
import {
  fetchAdminSummary,
  fetchClients,
  fetchPayments,
  fetchPortfolio,
  updatePortfolioStatus,
  verifyConsultant,
  verifyClient,
  updateConsultantPlan,
  fetchLeads,
  createLead,
  deleteLead,
  updateProjectStatus,
  deleteProject,
  updateBookingStatus,
  deleteBooking,
  fetchDisputes,
  updateDispute,
  fetchBanners,
  createBanner,
  toggleBanner,
  deleteBanner,
  createCaseStudy,
  deleteCaseStudy
} from "../../api/dashboardApi";
import {
  StatCard,
  StatusBanner,
  EmptyState,
  ConfirmDialog
} from "./DashboardWidgets";

export default function AdminPanel({ activeTab }) {
  const [summary, setSummary] = useState(null);
  const [consultants, setConsultants] = useState([]);
  const [clients, setClients] = useState([]);
  const [payments, setPayments] = useState([]);
  const [portfolio, setPortfolio] = useState([]);
  const [leads, setLeads] = useState([]);
  const [projects, setProjects] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [disputes, setDisputes] = useState([]);
  const [banners, setBanners] = useState([]);
  const [caseStudies, setCaseStudies] = useState([]);
  const [notice, setNotice] = useState(null);
  const [confirmState, setConfirmState] = useState({ open: false });

  const [leadForm, setLeadForm] = useState({ title: "", clientName: "", category: "React", budget: "$2,500", location: "Remote", description: "", costCredits: 2 });
  const [bannerForm, setBannerForm] = useState({ title: "", subtitle: "", ctaLabel: "Explore Now", ctaLink: "/find-consultants" });
  const [csForm, setCsForm] = useState({ title: "", clientName: "", category: "Cloud", summary: "", impactMetric: "", duration: "4 Weeks", techStack: "AWS, DevOps" });

  const loadAll = useCallback(async () => {
    try {
      const [sum, cList, clList, payList, pList, lList, prList, bList, dList, bnList, csList] = await Promise.all([
        fetchAdminSummary(),
        fetchConsultants(),
        fetchClients(),
        fetchPayments(),
        fetchPortfolio(),
        fetchLeads(),
        fetchProjects(),
        fetchBookings(),
        fetchDisputes(),
        fetchBanners(),
        fetchCaseStudies()
      ]);
      setSummary(sum);
      setConsultants(cList);
      setClients(clList);
      setPayments(payList);
      setPortfolio(pList);
      setLeads(lList);
      setProjects(prList);
      setBookings(bList);
      setDisputes(dList);
      setBanners(bnList);
      setCaseStudies(csList);
    } catch (err) {
      setNotice({ type: "error", message: err.message });
    }
  }, []);

  useEffect(() => {
    const id = setTimeout(() => {
      void loadAll();
    }, 0);
    return () => clearTimeout(id);
  }, [loadAll]);

  const ok = (message) => setNotice({ type: "success", message });
  const fail = (message) => setNotice({ type: "error", message });

  const runAction = async (fn, msg) => {
    try {
      await fn();
      ok(msg);
      await loadAll();
    } catch (err) {
      fail(err.message);
    }
  };

  return (
    <div>
      <div className="dash-header">
        <div>
          <h1>Admin Operations Console</h1>
          <p>Verify experts & companies, approve projects, manage leads, disputes, featured spots, banners, and CMS content.</p>
        </div>
      </div>

      <StatusBanner notice={notice} onClose={() => setNotice(null)} />

      <div className="dash-kpi-grid">
        <StatCard label="Total Consultants" value={summary?.totalConsultants ?? 0} hint={`${summary?.pendingConsultantVerifications ?? 0} pending verify`} />
        <StatCard label="Total Clients" value={summary?.totalClients ?? 0} hint={`${summary?.pendingCompanyVerifications ?? 0} pending verify`} />
        <StatCard label="Total Revenue" value={`$${(summary?.totalRevenue ?? 0).toFixed(2)}`} hint={`${payments.length} transactions`} />
        <StatCard label="Open Disputes" value={summary?.openDisputes ?? 0} hint={`${summary?.pendingPortfolioApprovals ?? 0} portfolio pending`} />
      </div>

      {activeTab === "overview" && (
        <>
          <div className="dash-card">
            <h2>Membership Statistics</h2>
            <div className="chip-row">
              {(summary?.planBreakdown || []).map((row) => (
                <span key={row.plan} className="tc-badge tc-badge-open" style={{ padding: "8px 14px", fontSize: "13px" }}>
                  {row.plan}: <strong>{row.count}</strong>
                </span>
              ))}
            </div>
          </div>

          <div className="dash-card">
            <h2>Revenue & Payment History ({payments.length})</h2>
            <div className="dash-table-wrap">
              <table className="dash-table">
                <thead><tr><th>User</th><th>Role</th><th>Type</th><th>Description</th><th>Amount</th><th>Status</th></tr></thead>
                <tbody>
                  {payments.map((p) => (
                    <tr key={p.id}><td>{p.userName}</td><td>{p.userRole}</td><td>{p.paymentType}</td><td>{p.description}</td><td>${p.amount.toFixed(2)}</td><td><span className="tc-badge tc-badge-available">{p.status}</span></td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {activeTab === "verifications" && (
        <>
          <div className="dash-card">
            <h2>Consultant Verification & Featured Spotlight</h2>
            <div className="dash-table-wrap">
              <table className="dash-table">
                <thead><tr><th>Consultant</th><th>Plan</th><th>Verified</th><th>Actions</th></tr></thead>
                <tbody>
                  {consultants.map((c) => {
                    const isFeatured = c.plan === "Exclusive Partner";
                    return (
                      <tr key={c.id}>
                        <td><strong>{c.name}</strong><br /><small>{c.title}</small></td>
                        <td>{c.plan}</td>
                        <td><span className={`tc-badge ${c.isVerified ? "tc-badge-available" : "tc-badge-busy"}`}>{c.isVerified ? "Verified" : "Pending"}</span></td>
                        <td>
                          <button type="button" className="dash-btn-sm dash-btn-sm-success" onClick={() => runAction(() => verifyConsultant(c.id, !c.isVerified), c.isVerified ? "Verification revoked." : "Consultant verified!")}>
                            {c.isVerified ? "Revoke" : "Verify"}
                          </button>
                          <button type="button" className="dash-btn-sm dash-btn-sm-primary" onClick={() => runAction(() => updateConsultantPlan(c.id, isFeatured ? "Premium" : "Exclusive Partner"), isFeatured ? "Removed from Featured." : "Added to Homepage Featured!")}>
                            {isFeatured ? "Unfeature" : "Feature"}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className="dash-card">
            <h2>Company Verification ({clients.length})</h2>
            {clients.length === 0 ? <EmptyState message="No registered clients yet." /> : (
              <div className="dash-table-wrap">
                <table className="dash-table">
                  <thead><tr><th>Name</th><th>Email</th><th>Plan</th><th>Status</th><th>Action</th></tr></thead>
                  <tbody>
                    {clients.map((cl) => (
                      <tr key={cl.id}>
                        <td>{cl.fullName} {cl.companyName && `(${cl.companyName})`}</td>
                        <td>{cl.email}</td>
                        <td>{cl.plan}</td>
                        <td><span className={`tc-badge ${cl.isVerified ? "tc-badge-available" : "tc-badge-busy"}`}>{cl.isVerified ? "Verified" : "Pending"}</span></td>
                        <td>
                          <button type="button" className="dash-btn-sm dash-btn-sm-success" onClick={() => runAction(() => verifyClient(cl.id, !cl.isVerified), "Company verification updated.")}>
                            {cl.isVerified ? "Revoke" : "Verify"}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="dash-card">
            <h2>Consultant Completed-Project Approvals ({portfolio.length})</h2>
            <div className="dash-table-wrap">
              <table className="dash-table">
                <thead><tr><th>Consultant</th><th>Project</th><th>Status</th><th>Actions</th></tr></thead>
                <tbody>
                  {portfolio.map((item) => (
                    <tr key={item.id}>
                      <td>{item.consultantName}</td>
                      <td><strong>{item.title}</strong></td>
                      <td>{item.approvalStatus}</td>
                      <td>
                        <button type="button" className="dash-btn-sm dash-btn-sm-success" onClick={() => runAction(() => updatePortfolioStatus(item.id, "Approved"), "Project approved & counter incremented!")}>Approve</button>
                        <button type="button" className="dash-btn-sm dash-btn-sm-danger" onClick={() => runAction(() => updatePortfolioStatus(item.id, "Rejected"), "Project rejected.")}>Reject</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {activeTab === "operations" && (
        <>
          <div className="dash-card">
            <h2>Lead Management ({leads.length})</h2>
            <form className="dash-inline-form" onSubmit={(e) => { e.preventDefault(); runAction(() => createLead(leadForm), "New lead published!").then(() => setLeadForm({ title: "", clientName: "", category: "React", budget: "$2,500", location: "Remote", description: "", costCredits: 2 })); }}>
              <input placeholder="Lead Title" value={leadForm.title} onChange={(e) => setLeadForm({ ...leadForm, title: e.target.value })} required />
              <input placeholder="Client Name" value={leadForm.clientName} onChange={(e) => setLeadForm({ ...leadForm, clientName: e.target.value })} required />
              <input placeholder="Category" value={leadForm.category} onChange={(e) => setLeadForm({ ...leadForm, category: e.target.value })} required />
              <input placeholder="Budget" value={leadForm.budget} onChange={(e) => setLeadForm({ ...leadForm, budget: e.target.value })} required />
              <textarea className="span-2" rows="2" placeholder="Description" value={leadForm.description} onChange={(e) => setLeadForm({ ...leadForm, description: e.target.value })} required />
              <div className="span-2"><button type="submit" className="tc-btn tc-btn-primary">+ Create Lead</button></div>
            </form>
            <div className="dash-table-wrap">
              <table className="dash-table">
                <thead><tr><th>Title</th><th>Client</th><th>Status</th><th>Action</th></tr></thead>
                <tbody>
                  {leads.map((l) => (
                    <tr key={l.id}>
                      <td>{l.title}</td><td>{l.clientName}</td><td>{l.status}</td>
                      <td>
                        <button type="button" className="dash-btn-sm dash-btn-sm-danger" onClick={() => setConfirmState({ open: true, title: "Delete Lead?", message: `Delete "${l.title}"?`, onConfirm: () => { setConfirmState({ open: false }); runAction(() => deleteLead(l.id), "Lead deleted."); } })}>Delete</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="dash-card">
            <h2>Project & Booking Management</h2>
            <div className="dash-table-wrap" style={{ marginBottom: "18px" }}>
              <table className="dash-table">
                <thead><tr><th>Project</th><th>Status</th><th>Actions</th></tr></thead>
                <tbody>
                  {projects.map((p) => (
                    <tr key={p.id}>
                      <td>{p.title} ({p.company})</td><td>{p.status}</td>
                      <td>
                        <button type="button" className="dash-btn-sm dash-btn-sm-success" onClick={() => runAction(() => updateProjectStatus(p.id, "Closed"), "Project closed.")}>Close</button>
                        <button type="button" className="dash-btn-sm dash-btn-sm-danger" onClick={() => runAction(() => deleteProject(p.id), "Project deleted.")}>Delete</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="dash-table-wrap">
              <table className="dash-table">
                <thead><tr><th>Booking</th><th>Consultant</th><th>Status</th><th>Actions</th></tr></thead>
                <tbody>
                  {bookings.map((b) => (
                    <tr key={b.id}>
                      <td>{b.topic} ({b.clientName})</td><td>{b.consultantName}</td><td>{b.status}</td>
                      <td>
                        <button type="button" className="dash-btn-sm dash-btn-sm-primary" onClick={() => runAction(() => updateBookingStatus(b.id, "Completed"), "Booking completed.")}>Complete</button>
                        <button type="button" className="dash-btn-sm dash-btn-sm-danger" onClick={() => runAction(() => deleteBooking(b.id), "Booking deleted.")}>Delete</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {activeTab === "disputes" && (
        <div className="dash-card">
          <h2>Dispute & Complaint Management ({disputes.length})</h2>
          {disputes.length === 0 ? <EmptyState message="No disputes logged." /> : (
            <div className="dash-table-wrap">
              <table className="dash-table">
                <thead><tr><th>Raised By</th><th>Subject</th><th>Status</th><th>Actions</th></tr></thead>
                <tbody>
                  {disputes.map((d) => (
                    <tr key={d.id}>
                      <td>{d.raisedBy} ({d.role})</td>
                      <td><strong>{d.subject}</strong><br /><small>{d.description}</small></td>
                      <td><span className={`tc-badge ${d.status === "Resolved" ? "tc-badge-available" : "tc-badge-busy"}`}>{d.status}</span></td>
                      <td>
                        <button type="button" className="dash-btn-sm dash-btn-sm-primary" onClick={() => runAction(() => updateDispute(d.id, { status: "In Review", resolutionNote: "Under admin review" }), "Marked In Review.")}>Review</button>
                        <button type="button" className="dash-btn-sm dash-btn-sm-success" onClick={() => runAction(() => updateDispute(d.id, { status: "Resolved", resolutionNote: "Resolved by Admin" }), "Dispute resolved!")}>Resolve</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {activeTab === "content" && (
        <>
          <div className="dash-card">
            <h2>Banner Advertisements ({banners.length})</h2>
            <form className="dash-inline-form" onSubmit={(e) => { e.preventDefault(); runAction(() => createBanner(bannerForm), "Banner published!").then(() => setBannerForm({ title: "", subtitle: "", ctaLabel: "Explore Now", ctaLink: "/find-consultants" })); }}>
              <input placeholder="Banner Title" value={bannerForm.title} onChange={(e) => setBannerForm({ ...bannerForm, title: e.target.value })} required />
              <input placeholder="CTA Label" value={bannerForm.ctaLabel} onChange={(e) => setBannerForm({ ...bannerForm, ctaLabel: e.target.value })} required />
              <input className="span-2" placeholder="Subtitle" value={bannerForm.subtitle} onChange={(e) => setBannerForm({ ...bannerForm, subtitle: e.target.value })} required />
              <div className="span-2"><button type="submit" className="tc-btn tc-btn-primary">+ Add Banner</button></div>
            </form>
            <div className="dash-table-wrap">
              <table className="dash-table">
                <thead><tr><th>Title</th><th>Active</th><th>Actions</th></tr></thead>
                <tbody>
                  {banners.map((b) => (
                    <tr key={b.id}>
                      <td><strong>{b.title}</strong><br /><small>{b.subtitle}</small></td>
                      <td>{b.isActive ? "Active" : "Paused"}</td>
                      <td>
                        <button type="button" className="dash-btn-sm dash-btn-sm-primary" onClick={() => runAction(() => toggleBanner(b.id), "Banner toggled.")}>{b.isActive ? "Pause" : "Activate"}</button>
                        <button type="button" className="dash-btn-sm dash-btn-sm-danger" onClick={() => runAction(() => deleteBanner(b.id), "Banner deleted.")}>Delete</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="dash-card">
            <h2>Case Studies CMS ({caseStudies.length})</h2>
            <form className="dash-inline-form" onSubmit={(e) => { e.preventDefault(); runAction(() => createCaseStudy(csForm), "Case study published!").then(() => setCsForm({ title: "", clientName: "", category: "Cloud", summary: "", impactMetric: "", duration: "4 Weeks", techStack: "AWS, DevOps" })); }}>
              <input placeholder="Title" value={csForm.title} onChange={(e) => setCsForm({ ...csForm, title: e.target.value })} required />
              <input placeholder="Client Name" value={csForm.clientName} onChange={(e) => setCsForm({ ...csForm, clientName: e.target.value })} required />
              <input placeholder="Category" value={csForm.category} onChange={(e) => setCsForm({ ...csForm, category: e.target.value })} required />
              <input placeholder="Impact Metric (e.g. 30% Faster)" value={csForm.impactMetric} onChange={(e) => setCsForm({ ...csForm, impactMetric: e.target.value })} required />
              <textarea className="span-2" rows="2" placeholder="Summary" value={csForm.summary} onChange={(e) => setCsForm({ ...csForm, summary: e.target.value })} required />
              <div className="span-2"><button type="submit" className="tc-btn tc-btn-primary">+ Publish Case Study</button></div>
            </form>
            <div className="dash-table-wrap">
              <table className="dash-table">
                <thead><tr><th>Title</th><th>Client</th><th>Metric</th><th>Action</th></tr></thead>
                <tbody>
                  {caseStudies.map((cs) => (
                    <tr key={cs.id}>
                      <td>{cs.title}</td><td>{cs.clientName}</td><td>{cs.impactMetric}</td>
                      <td>
                        <button type="button" className="dash-btn-sm dash-btn-sm-danger" onClick={() => setConfirmState({ open: true, title: "Delete Case Study?", message: `Delete "${cs.title}"?`, onConfirm: () => { setConfirmState({ open: false }); runAction(() => deleteCaseStudy(cs.id), "Case study deleted."); } })}>Delete</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      <ConfirmDialog
        open={confirmState.open}
        title={confirmState.title}
        message={confirmState.message}
        onConfirm={confirmState.onConfirm}
        onCancel={() => setConfirmState({ open: false })}
      />
    </div>
  );
}
