import express from "express";
import { pool } from "./db.js";

const router = express.Router();

function parseArr(value) {
  if (Array.isArray(value)) return value;
  if (typeof value === "string") {
    try {
      const parsed = JSON.parse(value);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return value.split(",").map((v) => v.trim()).filter(Boolean);
    }
  }
  return [];
}

/* ---------- LEADS ---------- */
router.get("/leads", async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT * FROM leads ORDER BY created_at DESC");
    res.json(
      rows.map((l) => ({
        id: l.id,
        title: l.title,
        clientName: l.client_name,
        category: l.category,
        budget: l.budget,
        location: l.location,
        description: l.description,
        costCredits: Number(l.cost_credits),
        status: l.status,
        purchasedBy: l.purchased_by,
        purchasedAt: l.purchased_at,
        createdAt: l.created_at,
      }))
    );
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post("/leads", async (req, res) => {
  const { title, clientName, category, budget, location = "Remote", description, costCredits = 2 } = req.body;
  if (!title || !clientName || !category || !budget || !description) {
    return res.status(400).json({ error: "Please provide all required lead fields" });
  }
  try {
    const [result] = await pool.query(
      "INSERT INTO leads (title, client_name, category, budget, location, description, cost_credits, status) VALUES (?, ?, ?, ?, ?, ?, ?, 'Available')",
      [title.trim(), clientName.trim(), category.trim(), budget.trim(), location.trim(), description.trim(), Math.max(1, Number(costCredits) || 2)]
    );
    res.status(201).json({ id: result.insertId, message: "Lead created" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post("/leads/:id/purchase", async (req, res) => {
  const leadId = Number(req.params.id);
  const consultantId = Number(req.body.consultantId);
  if (!leadId || !consultantId) {
    return res.status(400).json({ error: "Lead ID and Consultant ID are required" });
  }
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [[lead]] = await conn.query("SELECT * FROM leads WHERE id = ? FOR UPDATE", [leadId]);
    if (!lead) throw Object.assign(new Error("Lead not found"), { status: 404 });
    if (lead.status !== "Available") throw Object.assign(new Error("Lead already purchased"), { status: 409 });

    const [[consultant]] = await conn.query("SELECT id, name, lead_balance FROM consultants WHERE id = ? FOR UPDATE", [consultantId]);
    if (!consultant) throw Object.assign(new Error("Consultant not found"), { status: 404 });
    if (Number(consultant.lead_balance) < Number(lead.cost_credits)) {
      throw Object.assign(new Error(`Insufficient lead credits. Need ${lead.cost_credits}, have ${consultant.lead_balance}.`), { status: 400 });
    }

    const newBalance = Number(consultant.lead_balance) - Number(lead.cost_credits);
    await conn.query("UPDATE consultants SET lead_balance = ? WHERE id = ?", [newBalance, consultantId]);
    await conn.query("UPDATE leads SET status = 'Purchased', purchased_by = ?, purchased_at = NOW() WHERE id = ?", [consultantId, leadId]);
    await conn.query(
      "INSERT INTO payments (user_role, user_id, user_name, payment_type, description, amount, status) VALUES ('consultant', ?, ?, 'Lead Purchase', ?, ?, 'Paid')",
      [consultantId, consultant.name, `Purchased lead: ${lead.title}`, Number(lead.cost_credits) * 5]
    );
    await conn.commit();
    res.json({ message: "Lead purchased successfully", newBalance });
  } catch (err) {
    await conn.rollback();
    res.status(err.status || 500).json({ error: err.message });
  } finally {
    conn.release();
  }
});

router.delete("/leads/:id", async (req, res) => {
  try {
    await pool.query("DELETE FROM leads WHERE id = ?", [Number(req.params.id)]);
    res.json({ message: "Lead deleted" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/* ---------- PAYMENTS & CREDITS ---------- */
router.get("/payments", async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT * FROM payments ORDER BY created_at DESC");
    res.json(
      rows.map((p) => ({
        id: p.id,
        userRole: p.user_role,
        userId: p.user_id,
        userName: p.user_name,
        paymentType: p.payment_type,
        description: p.description,
        amount: Number(p.amount),
        status: p.status,
        createdAt: p.created_at,
      }))
    );
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post("/payments", async (req, res) => {
  const { userRole = "consultant", userId = 1, userName = "User", paymentType = "Subscription", description, amount = 0, addLeadCredits = 0 } = req.body;
  if (!description || Number(amount) < 0) {
    return res.status(400).json({ error: "Description and valid amount required" });
  }
  try {
    const [result] = await pool.query(
      "INSERT INTO payments (user_role, user_id, user_name, payment_type, description, amount, status) VALUES (?, ?, ?, ?, ?, ?, 'Paid')",
      [userRole, Number(userId), String(userName).trim(), paymentType, String(description).trim(), Number(amount)]
    );
    if (addLeadCredits > 0 && userRole === "consultant") {
      await pool.query("UPDATE consultants SET lead_balance = lead_balance + ? WHERE id = ?", [Number(addLeadCredits), Number(userId)]);
    }
    res.status(201).json({ id: result.insertId, message: "Payment recorded" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/* ---------- PORTFOLIO ---------- */
router.get("/portfolio", async (req, res) => {
  const consultantId = req.query.consultantId ? Number(req.query.consultantId) : null;
  try {
    const sql = consultantId
      ? "SELECT p.*, c.name AS consultant_name FROM portfolio_items p JOIN consultants c ON c.id = p.consultant_id WHERE p.consultant_id = ? ORDER BY p.created_at DESC"
      : "SELECT p.*, c.name AS consultant_name FROM portfolio_items p JOIN consultants c ON c.id = p.consultant_id ORDER BY p.created_at DESC";
    const [rows] = await pool.query(sql, consultantId ? [consultantId] : []);
    res.json(
      rows.map((item) => ({
        id: item.id,
        consultantId: item.consultant_id,
        consultantName: item.consultant_name,
        title: item.title,
        summary: item.summary,
        techStack: parseArr(item.tech_stack),
        projectUrl: item.project_url || "",
        approvalStatus: item.approval_status,
        createdAt: item.created_at,
      }))
    );
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post("/portfolio", async (req, res) => {
  const { consultantId, title, summary, techStack, projectUrl = "" } = req.body;
  const parsedStack = parseArr(techStack);
  if (!consultantId || !title || !summary || parsedStack.length === 0) {
    return res.status(400).json({ error: "Consultant, title, summary, and tech stack are required" });
  }
  try {
    const [result] = await pool.query(
      "INSERT INTO portfolio_items (consultant_id, title, summary, tech_stack, project_url, approval_status) VALUES (?, ?, ?, ?, ?, 'Pending')",
      [Number(consultantId), title.trim(), summary.trim(), JSON.stringify(parsedStack), projectUrl.trim()]
    );
    res.status(201).json({ id: result.insertId, message: "Portfolio project added (pending admin approval)" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put("/portfolio/:id/status", async (req, res) => {
  const { approvalStatus } = req.body;
  if (!["Approved", "Rejected", "Pending"].includes(approvalStatus)) {
    return res.status(400).json({ error: "Invalid approval status" });
  }
  try {
    const id = Number(req.params.id);
    const [[item]] = await pool.query("SELECT consultant_id, approval_status FROM portfolio_items WHERE id = ?", [id]);
    if (!item) return res.status(404).json({ error: "Portfolio item not found" });
    await pool.query("UPDATE portfolio_items SET approval_status = ? WHERE id = ?", [approvalStatus, id]);
    if (approvalStatus === "Approved" && item.approval_status !== "Approved") {
      await pool.query("UPDATE consultants SET completed_projects = completed_projects + 1 WHERE id = ?", [item.consultant_id]);
    }
    res.json({ message: `Portfolio item ${approvalStatus}` });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete("/portfolio/:id", async (req, res) => {
  try {
    await pool.query("DELETE FROM portfolio_items WHERE id = ?", [Number(req.params.id)]);
    res.json({ message: "Portfolio item deleted" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/* ---------- BOOKING & PROJECT STATUS ---------- */
router.put("/bookings/:id/status", async (req, res) => {
  const { status } = req.body;
  if (!["Pending", "Confirmed", "Completed", "Cancelled"].includes(status)) {
    return res.status(400).json({ error: "Invalid booking status" });
  }
  try {
    await pool.query("UPDATE bookings SET status = ? WHERE id = ?", [status, Number(req.params.id)]);
    res.json({ message: `Booking marked ${status}` });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete("/bookings/:id", async (req, res) => {
  try {
    await pool.query("DELETE FROM bookings WHERE id = ?", [Number(req.params.id)]);
    res.json({ message: "Booking deleted" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put("/projects/:id/status", async (req, res) => {
  const { status } = req.body;
  if (!["Open", "In Progress", "Completed", "Closed"].includes(status)) {
    return res.status(400).json({ error: "Invalid project status" });
  }
  try {
    await pool.query("UPDATE projects SET status = ? WHERE id = ?", [status, Number(req.params.id)]);
    res.json({ message: `Project marked ${status}` });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete("/projects/:id", async (req, res) => {
  try {
    await pool.query("DELETE FROM projects WHERE id = ?", [Number(req.params.id)]);
    res.json({ message: "Project deleted" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/* ---------- CONSULTANT VERIFICATION & HOURS ---------- */
router.put("/consultants/:id/verify", async (req, res) => {
  const { isVerified } = req.body;
  try {
    await pool.query("UPDATE consultants SET is_verified = ? WHERE id = ?", [isVerified ? 1 : 0, Number(req.params.id)]);
    res.json({ message: isVerified ? "Consultant verified" : "Verification revoked" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put("/consultants/:id/working-hours", async (req, res) => {
  const { workingHours, availability } = req.body;
  try {
    await pool.query(
      "UPDATE consultants SET working_hours = ?, availability = ? WHERE id = ?",
      [String(workingHours || "").trim(), String(availability || "Available").trim(), Number(req.params.id)]
    );
    res.json({ message: "Working hours updated" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put("/consultants/:id/plan", async (req, res) => {
  const { plan } = req.body;
  try {
    await pool.query("UPDATE consultants SET plan = ? WHERE id = ?", [String(plan || "Standard").trim(), Number(req.params.id)]);
    res.json({ message: `Consultant plan updated to ${plan}` });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/* ---------- CLIENTS (LIST / PROFILE / VERIFY) ---------- */
router.get("/clients", async (req, res) => {
  try {
    const [rows] = await pool.query(
      "SELECT id, full_name, email, mobile, plan, company_name, industry, is_verified, created_at FROM clients ORDER BY created_at DESC"
    );
    res.json(
      rows.map((c) => ({
        id: c.id,
        fullName: c.full_name,
        email: c.email,
        mobile: c.mobile,
        plan: c.plan,
        companyName: c.company_name || "",
        industry: c.industry || "",
        isVerified: Boolean(c.is_verified),
        createdAt: c.created_at,
      }))
    );
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put("/clients/:id/profile", async (req, res) => {
  const { fullName, mobile, companyName, industry } = req.body;
  if (!fullName) return res.status(400).json({ error: "Full name is required" });
  try {
    const id = Number(req.params.id);
    await pool.query(
      "UPDATE clients SET full_name = ?, mobile = ?, company_name = ?, industry = ? WHERE id = ?",
      [String(fullName).trim(), String(mobile || "").trim(), String(companyName || "").trim(), String(industry || "").trim(), id]
    );
    const [[c]] = await pool.query(
      "SELECT id, full_name, email, mobile, plan, company_name, industry, is_verified FROM clients WHERE id = ?",
      [id]
    );
    res.json({
      id: c.id,
      fullName: c.full_name,
      email: c.email,
      mobile: c.mobile,
      plan: c.plan,
      companyName: c.company_name || "",
      industry: c.industry || "",
      isVerified: Boolean(c.is_verified),
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put("/clients/:id/verify", async (req, res) => {
  try {
    await pool.query("UPDATE clients SET is_verified = ? WHERE id = ?", [req.body.isVerified ? 1 : 0, Number(req.params.id)]);
    res.json({ message: req.body.isVerified ? "Company verified" : "Verification revoked" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/* ---------- SAVED CONSULTANTS ---------- */
router.get("/saved-consultants", async (req, res) => {
  const clientId = Number(req.query.clientId || 0);
  try {
    const [rows] = await pool.query(
      `SELECT s.id AS saved_id, c.id, c.name, c.title, c.location, c.hourly_rate, c.plan, c.rating, c.availability
       FROM saved_consultants s
       JOIN consultants c ON c.id = s.consultant_id
       WHERE s.client_id = ?
       ORDER BY s.created_at DESC`,
      [clientId]
    );
    res.json(rows.map((r) => ({ savedId: r.saved_id, id: r.id, name: r.name, title: r.title, location: r.location, hourlyRate: Number(r.hourly_rate), plan: r.plan, rating: Number(r.rating), availability: r.availability })));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post("/saved-consultants", async (req, res) => {
  const clientId = Number(req.body.clientId || 0);
  const consultantId = Number(req.body.consultantId);
  if (!consultantId) return res.status(400).json({ error: "Consultant ID required" });
  try {
    await pool.query("INSERT IGNORE INTO saved_consultants (client_id, consultant_id) VALUES (?, ?)", [clientId, consultantId]);
    res.status(201).json({ message: "Consultant saved" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete("/saved-consultants/:consultantId", async (req, res) => {
  const clientId = Number(req.query.clientId || 0);
  try {
    await pool.query("DELETE FROM saved_consultants WHERE client_id = ? AND consultant_id = ?", [clientId, Number(req.params.consultantId)]);
    res.json({ message: "Removed from saved consultants" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/* ---------- SEARCH HISTORY ---------- */
router.get("/search-history", async (req, res) => {
  const clientId = Number(req.query.clientId || 0);
  try {
    const [rows] = await pool.query("SELECT * FROM search_history WHERE client_id = ? ORDER BY created_at DESC LIMIT 20", [clientId]);
    res.json(rows.map((r) => ({ id: r.id, queryText: r.query_text, createdAt: r.created_at })));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post("/search-history", async (req, res) => {
  const queryText = String(req.body.queryText || "").trim();
  const clientId = Number(req.body.clientId || 0);
  if (!queryText) return res.status(400).json({ error: "Search query required" });
  try {
    const [result] = await pool.query("INSERT INTO search_history (client_id, query_text) VALUES (?, ?)", [clientId, queryText]);
    res.status(201).json({ id: result.insertId });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/* ---------- GET MATCHED REQUESTS ---------- */
router.get("/match-requests", async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT * FROM match_requests ORDER BY created_at DESC");
    res.json(rows.map((r) => ({ id: r.id, clientId: r.client_id, clientName: r.client_name, skills: r.skills, budget: r.budget, timeline: r.timeline, notes: r.notes || "", status: r.status, createdAt: r.created_at })));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post("/match-requests", async (req, res) => {
  const { clientId = 0, clientName = "Client", skills, budget, timeline, notes = "" } = req.body;
  if (!skills || !budget || !timeline) {
    return res.status(400).json({ error: "Skills, budget, and timeline are required" });
  }
  try {
    const [result] = await pool.query(
      "INSERT INTO match_requests (client_id, client_name, skills, budget, timeline, notes, status) VALUES (?, ?, ?, ?, ?, ?, 'Open')",
      [Number(clientId), String(clientName).trim(), String(skills).trim(), String(budget).trim(), String(timeline).trim(), String(notes).trim()]
    );
    res.status(201).json({ id: result.insertId, message: "Match request submitted" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/* ---------- DIRECT MESSAGES ---------- */
router.get("/messages", async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT * FROM direct_messages ORDER BY created_at ASC");
    res.json(
      rows.map((m) => ({
        id: m.id,
        senderRole: m.sender_role,
        senderName: m.sender_name,
        recipientRole: m.recipient_role,
        recipientName: m.recipient_name,
        subject: m.subject,
        body: m.body,
        isRead: Boolean(m.is_read),
        createdAt: m.created_at,
      }))
    );
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post("/messages", async (req, res) => {
  const { senderRole = "client", senderName, recipientRole = "consultant", recipientName, subject, body } = req.body;
  if (!senderName || !recipientName || !subject || !body) {
    return res.status(400).json({ error: "Sender, recipient, subject, and message body are required" });
  }
  try {
    const [result] = await pool.query(
      "INSERT INTO direct_messages (sender_role, sender_name, recipient_role, recipient_name, subject, body, is_read) VALUES (?, ?, ?, ?, ?, ?, 0)",
      [senderRole, senderName.trim(), recipientRole, recipientName.trim(), subject.trim(), body.trim()]
    );
    res.status(201).json({ id: result.insertId, message: "Message sent" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put("/messages/read", async (req, res) => {
  const { peerName } = req.body;
  try {
    if (peerName) {
      await pool.query("UPDATE direct_messages SET is_read = 1 WHERE sender_name = ? OR recipient_name = ?", [peerName, peerName]);
    } else {
      await pool.query("UPDATE direct_messages SET is_read = 1");
    }
    res.json({ message: "Messages marked as read" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/* ---------- BOOKING RESCHEDULE & PAYMENT ---------- */
router.put("/bookings/:id/reschedule", async (req, res) => {
  const id = Number(req.params.id);
  const { bookingDate, timeSlot } = req.body;
  if (!id || !bookingDate || !timeSlot) {
    return res.status(400).json({ error: "Booking date and time slot are required" });
  }
  try {
    const [result] = await pool.query(
      "UPDATE bookings SET booking_date = ?, time_slot = ?, status = 'Confirmed' WHERE id = ?",
      [String(bookingDate).trim(), String(timeSlot).trim(), id]
    );
    if (result.affectedRows === 0) return res.status(404).json({ error: "Booking not found" });
    res.json({ message: "Booking rescheduled successfully" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put("/bookings/:id/payment", async (req, res) => {
  const id = Number(req.params.id);
  try {
    const [[b]] = await pool.query(
      "SELECT b.*, c.name AS consultant_name FROM bookings b JOIN consultants c ON c.id = b.consultant_id WHERE b.id = ?",
      [id]
    );
    if (!b) return res.status(404).json({ error: "Booking not found" });
    await pool.query("UPDATE bookings SET payment_status = 'Paid' WHERE id = ?", [id]);
    await pool.query(
      "INSERT INTO payments (user_role, user_id, user_name, payment_type, description, amount, status) VALUES ('client', 0, ?, 'Booking', ?, ?, 'Paid')",
      [b.client_name, `Consultation payment #${b.id} with ${b.consultant_name}`, Number(b.fee_amount) || 0]
    );
    res.json({ message: "Payment completed successfully", paymentStatus: "Paid" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/* ---------- MATCH RECOMMENDATIONS ENGINE ---------- */
function scoreConsultants(rows, criteria = {}) {
  const reqSkills = parseArr(criteria.skills).map((s) => s.toLowerCase());
  const reqLang = String(criteria.language || "").toLowerCase().trim();
  const reqLoc = String(criteria.location || "").toLowerCase().trim();
  const reqAvail = String(criteria.availability || "").toLowerCase().trim();
  const maxRate = Number(criteria.maxHourlyRate) || 0;
  const descWords = String(criteria.description || "").toLowerCase().split(/\W+/).filter((w) => w.length > 3);

  return rows
    .map((row) => {
      const skills = parseArr(row.skills);
      const langs = parseArr(row.languages);
      const normalizedLangs = (langs.length ? langs : ["English", "Hindi"]).map((l) => l.toLowerCase());
      const haystack = `${row.name} ${row.title} ${skills.join(" ")} ${row.bio || ""}`.toLowerCase();

      let score = 20;
      const reasons = [];

      const matchedSkills = skills.filter((s) =>
        reqSkills.some((rs) => s.toLowerCase().includes(rs) || rs.includes(s.toLowerCase()))
      );
      if (matchedSkills.length > 0) {
        score += Math.min(45, matchedSkills.length * 18);
        reasons.push(`Matches required skills: ${matchedSkills.join(", ")}`);
      }

      if (maxRate > 0) {
        if (Number(row.hourly_rate) <= maxRate) {
          score += 15;
          reasons.push(`Within budget ($${Number(row.hourly_rate)}/hr ≤ $${maxRate}/hr)`);
        } else {
          score -= 10;
        }
      }

      if (reqLang && normalizedLangs.some((l) => l.includes(reqLang))) {
        score += 10;
        reasons.push(`Speaks ${criteria.language}`);
      }

      if (reqLoc && String(row.location || "").toLowerCase().includes(reqLoc)) {
        score += 10;
        reasons.push(`Located in ${row.location}`);
      }

      if (reqAvail && String(row.availability || "Available").toLowerCase() === reqAvail) {
        score += 10;
        reasons.push(`Availability: ${row.availability}`);
      } else if (!reqAvail && String(row.availability || "Available").toLowerCase() === "available") {
        score += 5;
        reasons.push("Available immediately");
      }

      if (descWords.length > 0 && descWords.some((w) => haystack.includes(w))) {
        score += 8;
      }

      score += Math.min(10, Math.round(Number(row.rating) * 2));
      const finalScore = Math.max(15, Math.min(99, score));

      if (reasons.length === 0) {
        reasons.push(`Strong ${row.title} background (${row.experience})`);
      }

      return {
        id: row.id,
        name: row.name,
        photo: row.photo || "",
        title: row.title,
        skills,
        experience: row.experience,
        location: row.location,
        hourlyRate: Number(row.hourly_rate),
        plan: row.plan,
        rating: Number(row.rating),
        availability: row.availability || "Available",
        languages: langs.length ? langs : ["English", "Hindi"],
        isVerified: Boolean(row.is_verified),
        matchScore: finalScore,
        reasons,
      };
    })
    .sort((a, b) => b.matchScore - a.matchScore || b.rating - a.rating);
}

router.post("/match-recommendations", async (req, res) => {
  const { skills, language, location, availability, budgetBracket, description, clientPlan = "Client Free" } = req.body;
  const isEnterprise = String(clientPlan).toLowerCase().includes("enterprise");
  const limit = isEnterprise ? 5 : 3;

  let maxHourlyRate = 0;
  if (budgetBracket === "Under $25") maxHourlyRate = 24;
  else if (budgetBracket === "$25-$50") maxHourlyRate = 50;
  else if (budgetBracket === "$50-$100") maxHourlyRate = 100;
  else if (budgetBracket === "$100-$200") maxHourlyRate = 200;

  try {
    const [rows] = await pool.query("SELECT * FROM consultants ORDER BY rating DESC");
    const scored = scoreConsultants(rows, { skills, language, location, availability, maxHourlyRate, description });
    res.json({
      limit,
      isEnterprise,
      matches: scored.slice(0, limit),
      totalCandidates: rows.length,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/* ---------- CLAUDE AI ASSISTANT (LIVE DIRECTORY) ---------- */
router.post("/assistant/chat", async (req, res) => {
  const message = String(req.body.message || "").trim();
  if (!message) return res.status(400).json({ error: "Message is required" });

  try {
    const [rows] = await pool.query("SELECT * FROM consultants ORDER BY rating DESC");
    const lower = message.toLowerCase();

    // Extract structured requirements from user prompt
    const knownSkills = ["java", "spring boot", "mysql", "python", "django", "flask", "rest api", "react", "javascript", "css", "html", "aws", "azure", "cloud", "devops", "hibernate"];
    const detectedSkills = knownSkills.filter((k) => lower.includes(k));
    const priceMatch = lower.match(/\$\s*(\d+)|under\s*(\d+)|below\s*(\d+)|budget\s*(\d+)/);
    const maxHourlyRate = priceMatch ? Number(priceMatch[1] || priceMatch[2] || priceMatch[3] || priceMatch[4]) : 0;

    const knownLocations = ["nagpur", "pune", "mumbai", "bangalore", "remote"];
    const detectedLocation = knownLocations.find((loc) => lower.includes(loc)) || "";

    const wantsLead = /\b(lead|hire|post|create|project|request|connect)\b/i.test(message);

    const ranked = scoreConsultants(rows, {
      skills: detectedSkills,
      maxHourlyRate,
      location: detectedLocation,
      availability: lower.includes("available") ? "Available" : "",
      description: message,
    }).slice(0, 3);

    let reply = "";
    const anthropicKey = process.env.ANTHROPIC_API_KEY;
    if (anthropicKey) {
      try {
        const aiRes = await fetch("https://api.anthropic.com/v1/messages", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-api-key": anthropicKey,
            "anthropic-version": "2023-06-01",
          },
          body: JSON.stringify({
            model: "claude-3-5-sonnet-20241022",
            max_tokens: 300,
            system: "You are the TechConsult Assistant. Recommend ONLY from the provided live MySQL consultants JSON. Be concise and explain why they match.",
            messages: [
              {
                role: "user",
                content: `Client request: "${message}"\nTop live consultants: ${JSON.stringify(ranked)}`,
              },
            ],
          }),
        });
        if (aiRes.ok) {
          const aiJson = await aiRes.json();
          reply = aiJson?.content?.[0]?.text || "";
        }
      } catch {
        // Fallback to live DB explanation below
      }
    }

    if (!reply) {
      const filtersUsed = [
        detectedSkills.length ? `skills (${detectedSkills.join(", ")})` : null,
        maxHourlyRate ? `budget ≤ $${maxHourlyRate}/hr` : null,
        detectedLocation ? `location (${detectedLocation})` : null,
      ].filter(Boolean);

      reply =
        filtersUsed.length > 0
          ? `Based on our live MySQL directory matching ${filtersUsed.join(", ")}, here are my top ${ranked.length} recommendations:`
          : `I searched all ${rows.length} live consultants in our directory and picked the highest-rated experts for your request:`;
    }

    const proposedLead = wantsLead
      ? {
          title: `AI Inquiry: ${detectedSkills.length ? detectedSkills.join(", ").toUpperCase() : "Technical Consultation"}`,
          clientName: req.body.clientName || "TechConsult Client",
          category: detectedSkills[0] ? detectedSkills[0].charAt(0).toUpperCase() + detectedSkills[0].slice(1) : "General",
          budget: maxHourlyRate ? `Up to $${maxHourlyRate}/hr` : "Flexible",
          location: detectedLocation ? detectedLocation.charAt(0).toUpperCase() + detectedLocation.slice(1) : "Remote",
          description: message,
          costCredits: 2,
        }
      : null;

    res.json({
      reply,
      recommendations: ranked,
      proposedLead,
      source: anthropicKey && reply ? "claude-api" : "live-mysql-engine",
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/* ---------- DISPUTES ---------- */
router.get("/disputes", async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT * FROM disputes ORDER BY created_at DESC");
    res.json(rows.map((d) => ({ id: d.id, raisedBy: d.raised_by, role: d.role, subject: d.subject, description: d.description, status: d.status, resolutionNote: d.resolution_note || "", createdAt: d.created_at })));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post("/disputes", async (req, res) => {
  const { raisedBy = "User", role = "client", subject, description } = req.body;
  if (!subject || !description) return res.status(400).json({ error: "Subject and description required" });
  try {
    const [result] = await pool.query(
      "INSERT INTO disputes (raised_by, role, subject, description, status) VALUES (?, ?, ?, ?, 'Open')",
      [raisedBy.trim(), role, subject.trim(), description.trim()]
    );
    res.status(201).json({ id: result.insertId, message: "Dispute submitted" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put("/disputes/:id", async (req, res) => {
  const { status, resolutionNote = "" } = req.body;
  if (!["Open", "In Review", "Resolved"].includes(status)) {
    return res.status(400).json({ error: "Invalid dispute status" });
  }
  try {
    await pool.query("UPDATE disputes SET status = ?, resolution_note = ? WHERE id = ?", [status, String(resolutionNote).trim(), Number(req.params.id)]);
    res.json({ message: `Dispute marked ${status}` });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/* ---------- BANNERS ---------- */
router.get("/banners", async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT * FROM banners ORDER BY created_at DESC");
    res.json(rows.map((b) => ({ id: b.id, title: b.title, subtitle: b.subtitle, ctaLabel: b.cta_label, ctaLink: b.cta_link, isActive: Boolean(b.is_active), createdAt: b.created_at })));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post("/banners", async (req, res) => {
  const { title, subtitle, ctaLabel = "Explore Now", ctaLink = "/find-consultants" } = req.body;
  if (!title || !subtitle) return res.status(400).json({ error: "Title and subtitle required" });
  try {
    const [result] = await pool.query(
      "INSERT INTO banners (title, subtitle, cta_label, cta_link, is_active) VALUES (?, ?, ?, ?, 1)",
      [title.trim(), subtitle.trim(), ctaLabel.trim(), ctaLink.trim()]
    );
    res.status(201).json({ id: result.insertId, message: "Banner created" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put("/banners/:id/toggle", async (req, res) => {
  try {
    await pool.query("UPDATE banners SET is_active = NOT is_active WHERE id = ?", [Number(req.params.id)]);
    res.json({ message: "Banner visibility updated" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete("/banners/:id", async (req, res) => {
  try {
    await pool.query("DELETE FROM banners WHERE id = ?", [Number(req.params.id)]);
    res.json({ message: "Banner deleted" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/* ---------- CASE STUDIES CRUD (ADMIN) ---------- */
router.post("/case-studies", async (req, res) => {
  const { title, clientName, category, summary, impactMetric, duration, techStack } = req.body;
  const parsedStack = parseArr(techStack);
  if (!title || !clientName || !category || !summary || !impactMetric || !duration) {
    return res.status(400).json({ error: "All case study fields are required" });
  }
  try {
    const [result] = await pool.query(
      "INSERT INTO case_studies (title, client_name, category, summary, impact_metric, duration, tech_stack) VALUES (?, ?, ?, ?, ?, ?, ?)",
      [title.trim(), clientName.trim(), category.trim(), summary.trim(), impactMetric.trim(), duration.trim(), JSON.stringify(parsedStack)]
    );
    res.status(201).json({ id: result.insertId, message: "Case study added" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete("/case-studies/:id", async (req, res) => {
  try {
    await pool.query("DELETE FROM case_studies WHERE id = ?", [Number(req.params.id)]);
    res.json({ message: "Case study deleted" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/* ---------- ADMIN SUMMARY ---------- */
router.get("/admin/summary", async (req, res) => {
  try {
    const [[cRow]] = await pool.query("SELECT COUNT(*) AS total, SUM(is_verified = 0) AS pending FROM consultants");
    const [[clRow]] = await pool.query("SELECT COUNT(*) AS total, SUM(is_verified = 0) AS pending FROM clients");
    const [[revRow]] = await pool.query("SELECT COALESCE(SUM(amount), 0) AS revenue FROM payments WHERE status = 'Paid'");
    const [[dispRow]] = await pool.query("SELECT COUNT(*) AS openCount FROM disputes WHERE status != 'Resolved'");
    const [[portRow]] = await pool.query("SELECT COUNT(*) AS pendingCount FROM portfolio_items WHERE approval_status = 'Pending'");
    const [planBreakdown] = await pool.query("SELECT plan, COUNT(*) AS cnt FROM consultants GROUP BY plan");

    res.json({
      totalConsultants: Number(cRow.total) || 0,
      pendingConsultantVerifications: Number(cRow.pending) || 0,
      totalClients: Number(clRow.total) || 0,
      pendingCompanyVerifications: Number(clRow.pending) || 0,
      totalRevenue: Number(revRow.revenue) || 0,
      openDisputes: Number(dispRow.openCount) || 0,
      pendingPortfolioApprovals: Number(portRow.pendingCount) || 0,
      planBreakdown: planBreakdown.map((p) => ({ plan: p.plan, count: Number(p.cnt) })),
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
