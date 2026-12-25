import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import crypto from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { pool, testDbConnection } from "./db.js";
import dashboardRoutes from "./dashboardRoutes.js";
import commerceRoutes from "./commerceRoutes.js";
import { startSubscriptionScheduler } from "./subscriptionJobs.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, ".env") });

const app = express();
const PORT = Number(process.env.PORT) || 5000;

// Allow frontend dev server requests
app.use(cors());
// Higher limit to support base64 photo uploads (up to ~1 MB image)
app.use(express.json({ limit: "2mb" }));
app.use("/api", dashboardRoutes);
app.use("/api", commerceRoutes);

function parseJsonArray(value) {
  if (Array.isArray(value)) return value;
  if (typeof value === "string") {
    try {
      const parsed = JSON.parse(value);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return value
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean);
    }
  }
  return [];
}

function parseSkills(skillsValue) {
  return parseJsonArray(skillsValue);
}

function formatConsultant(row) {
  const languages = parseJsonArray(row.languages);
  return {
    id: row.id,
    name: row.name,
    photo: row.photo || "",
    title: row.title,
    skills: parseSkills(row.skills),
    experience: row.experience,
    location: row.location,
    hourlyRate: Number(row.hourly_rate),
    plan: row.plan,
    rating: Number(row.rating),
    availability: row.availability || "Available",
    languages: languages.length > 0 ? languages : ["English", "Hindi"],
    bio: row.bio || "",
    isVerified: Boolean(row.is_verified),
    completedProjects: Number(row.completed_projects) || 0,
    leadBalance: row.lead_balance !== null && row.lead_balance !== undefined ? Number(row.lead_balance) : 10,
    workingHours: row.working_hours || "Mon-Fri, 10:00 AM - 6:00 PM IST",
    createdAt: row.created_at || null,
  };
}

function hashPassword(password) {
  return new Promise((resolve, reject) => {
    const salt = crypto.randomBytes(16).toString("hex");
    crypto.scrypt(password, salt, 64, (err, derivedKey) => {
      if (err) reject(err);
      else resolve(`${salt}:${derivedKey.toString("hex")}`);
    });
  });
}

function verifyPassword(password, storedHash) {
  return new Promise((resolve, reject) => {
    const [salt, keyHex] = String(storedHash).split(":");
    if (!salt || !keyHex) return resolve(false);
    crypto.scrypt(password, salt, 64, (err, derivedKey) => {
      if (err) reject(err);
      else {
        const keyBuffer = Buffer.from(keyHex, "hex");
        if (keyBuffer.length !== derivedKey.length) return resolve(false);
        resolve(crypto.timingSafeEqual(keyBuffer, derivedKey));
      }
    });
  });
}

// Root route
app.get("/", (req, res) => {
  res.json({
    message: "Technical Consultants API is running!",
    endpoints: {
      health: "/api/health",
      consultants: "/api/consultants",
      register: "POST /api/auth/register",
      login: "POST /api/auth/login",
      contact: "/api/contact",
      inquiries: "POST /api/inquiries",
      plans: "/api/plans",
      stats: "/api/stats",
      projects: "/api/projects",
      bookings: "/api/bookings",
      reviews: "/api/consultants/:id/reviews",
      caseStudies: "/api/case-studies",
    },
  });
});

// Health check
app.get("/api/health", async (req, res) => {
  try {
    await pool.query("SELECT 1");
    res.json({ status: "ok", database: "connected" });
  } catch (error) {
    console.error("Health check failed:", error.message);
    res.status(500).json({ status: "error", message: "Database connection failed" });
  }
});

// Get all consultants
app.get("/api/consultants", async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT * FROM consultants ORDER BY id ASC");
    res.json(rows.map(formatConsultant));
  } catch (error) {
    console.error("GET /api/consultants error:", error.message);
    res.status(500).json({ error: "Failed to fetch consultants" });
  }
});

// Get single consultant
app.get("/api/consultants/:id", async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: "Invalid consultant ID" });
  }

  try {
    const [rows] = await pool.query("SELECT * FROM consultants WHERE id = ?", [id]);
    if (rows.length === 0) {
      return res.status(404).json({ error: "Consultant not found" });
    }
    res.json(formatConsultant(rows[0]));
  } catch (error) {
    console.error("GET /api/consultants/:id error:", error.message);
    res.status(500).json({ error: "Failed to fetch consultant" });
  }
});

// Add new consultant
app.post("/api/consultants", async (req, res) => {
  const {
    name,
    photo = "",
    title,
    skills,
    experience,
    location,
    hourlyRate,
    plan = "Standard",
    rating = 0,
    availability = "Available",
    languages = ["English", "Hindi"],
    bio = "",
  } = req.body;
  const parsedSkills = parseSkills(skills);
  const parsedLanguages = parseJsonArray(languages);
  const rate = Number(hourlyRate);
  const numericRating = Number(rating);

  if (!name || !title || !experience || !location || parsedSkills.length === 0 || !Number.isFinite(rate) || rate < 0) {
    return res.status(400).json({ error: "Please provide all required consultant fields" });
  }

  if (!Number.isFinite(numericRating) || numericRating < 0 || numericRating > 5) {
    return res.status(400).json({ error: "Rating must be between 0 and 5" });
  }

  try {
    const [result] = await pool.query(
      `INSERT INTO consultants (name, photo, title, skills, experience, location, hourly_rate, plan, rating, availability, languages, bio)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        name.trim(),
        photo,
        title.trim(),
        JSON.stringify(parsedSkills),
        experience.trim(),
        location.trim(),
        rate,
        plan,
        numericRating,
        String(availability || "Available").trim(),
        JSON.stringify(parsedLanguages.length > 0 ? parsedLanguages : ["English", "Hindi"]),
        String(bio || "").trim(),
      ]
    );

    const [rows] = await pool.query("SELECT * FROM consultants WHERE id = ?", [result.insertId]);
    res.status(201).json(formatConsultant(rows[0]));
  } catch (error) {
    console.error("POST /api/consultants error:", error.message);
    res.status(500).json({ error: "Failed to create consultant" });
  }
});

// Update consultant
app.put("/api/consultants/:id", async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: "Invalid consultant ID" });
  }

  const {
    name,
    photo = "",
    title,
    skills,
    experience,
    location,
    hourlyRate,
    plan = "Standard",
    availability = "Available",
    languages = ["English", "Hindi"],
    bio = "",
  } = req.body;
  const parsedSkills = parseSkills(skills);
  const parsedLanguages = parseJsonArray(languages);
  const rate = Number(hourlyRate);

  if (!name || !title || !experience || !location || parsedSkills.length === 0 || !Number.isFinite(rate) || rate < 0) {
    return res.status(400).json({ error: "Please provide all required consultant fields" });
  }

  try {
    const [result] = await pool.query(
      `UPDATE consultants
       SET name = ?, photo = ?, title = ?, skills = ?, experience = ?, location = ?, hourly_rate = ?, plan = ?, availability = ?, languages = ?, bio = ?
       WHERE id = ?`,
      [
        name.trim(),
        photo,
        title.trim(),
        JSON.stringify(parsedSkills),
        experience.trim(),
        location.trim(),
        rate,
        plan,
        String(availability || "Available").trim(),
        JSON.stringify(parsedLanguages.length > 0 ? parsedLanguages : ["English", "Hindi"]),
        String(bio || "").trim(),
        id,
      ]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: "Consultant not found" });
    }

    const [rows] = await pool.query("SELECT * FROM consultants WHERE id = ?", [id]);
    res.json(formatConsultant(rows[0]));
  } catch (error) {
    console.error("PUT /api/consultants/:id error:", error.message);
    res.status(500).json({ error: "Failed to update consultant" });
  }
});

// Delete consultant
app.delete("/api/consultants/:id", async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: "Invalid consultant ID" });
  }

  try {
    const [result] = await pool.query("DELETE FROM consultants WHERE id = ?", [id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: "Consultant not found" });
    }
    res.json({ message: "Consultant deleted successfully" });
  } catch (error) {
    console.error("DELETE /api/consultants/:id error:", error.message);
    res.status(500).json({ error: "Failed to delete consultant" });
  }
});

// Register new client
app.post("/api/auth/register", async (req, res) => {
  const { fullName, email, mobile, plan = "Client Free", password } = req.body;

  if (!fullName || !email || !mobile || !password) {
    return res.status(400).json({ error: "Please fill in all required fields" });
  }

  if (String(password).length < 6) {
    return res.status(400).json({ error: "Password must be at least 6 characters" });
  }

  const normalizedEmail = String(email).trim().toLowerCase();

  try {
    const passwordHash = await hashPassword(String(password));
    const [result] = await pool.query(
      `INSERT INTO clients (full_name, email, mobile, plan, password_hash)
       VALUES (?, ?, ?, ?, ?)`,
      [String(fullName).trim(), normalizedEmail, String(mobile).trim(), String(plan).trim(), passwordHash]
    );

    res.status(201).json({
      id: result.insertId,
      fullName: String(fullName).trim(),
      email: normalizedEmail,
      mobile: String(mobile).trim(),
      plan: String(plan).trim(),
    });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({ error: "An account with this email already exists" });
    }
    console.error("POST /api/auth/register error:", error.message);
    res.status(500).json({ error: "Failed to register account" });
  }
});

// Login client
app.post("/api/auth/login", async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: "Email and password are required" });
  }

  const normalizedEmail = String(email).trim().toLowerCase();

  try {
    const [rows] = await pool.query(
      "SELECT id, full_name, email, mobile, plan, password_hash FROM clients WHERE email = ?",
      [normalizedEmail]
    );

    if (rows.length === 0) {
      return res.status(401).json({ error: "Invalid email or password" });
    }

    const client = rows[0];
    const isMatch = await verifyPassword(String(password), client.password_hash);
    if (!isMatch) {
      return res.status(401).json({ error: "Invalid email or password" });
    }

    res.json({
      id: client.id,
      fullName: client.full_name,
      email: client.email,
      mobile: client.mobile,
      plan: client.plan,
    });
  } catch (error) {
    console.error("POST /api/auth/login error:", error.message);
    res.status(500).json({ error: "Failed to login" });
  }
});

// Save contact message
app.post("/api/contact", async (req, res) => {
  const { name, email, subject, message } = req.body;

  if (!name || !email || !subject || !message) {
    return res.status(400).json({ error: "Please fill in all fields" });
  }

  try {
    const [result] = await pool.query(
      `INSERT INTO contact_messages (name, email, subject, message)
       VALUES (?, ?, ?, ?)`,
      [String(name).trim(), String(email).trim(), String(subject).trim(), String(message).trim()]
    );

    res.status(201).json({
      id: result.insertId,
      message: "Message submitted successfully",
    });
  } catch (error) {
    console.error("POST /api/contact error:", error.message);
    res.status(500).json({ error: "Failed to submit message" });
  }
});

// List contact messages
app.get("/api/contact", async (req, res) => {
  try {
    const [rows] = await pool.query(
      "SELECT id, name, email, subject, message, created_at FROM contact_messages ORDER BY created_at DESC"
    );
    res.json(rows);
  } catch (error) {
    console.error("GET /api/contact error:", error.message);
    res.status(500).json({ error: "Failed to fetch contact messages" });
  }
});

// Save consultant inquiry
app.post("/api/inquiries", async (req, res) => {
  const { consultantId, name, email, message } = req.body;
  const id = Number(consultantId);

  if (!Number.isInteger(id) || id <= 0 || !name || !email || !message) {
    return res.status(400).json({ error: "Please provide consultant ID, name, email, and message" });
  }

  try {
    const [result] = await pool.query(
      `INSERT INTO consultant_inquiries (consultant_id, sender_name, sender_email, message)
       VALUES (?, ?, ?, ?)`,
      [id, String(name).trim(), String(email).trim(), String(message).trim()]
    );

    res.status(201).json({
      id: result.insertId,
      message: "Inquiry submitted successfully",
    });
  } catch (error) {
    if (error.code === "ER_NO_REFERENCED_ROW_2") {
      return res.status(404).json({ error: "Consultant not found" });
    }
    console.error("POST /api/inquiries error:", error.message);
    res.status(500).json({ error: "Failed to submit inquiry" });
  }
});

// List inquiries for a consultant
app.get("/api/consultants/:id/inquiries", async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: "Invalid consultant ID" });
  }

  try {
    const [rows] = await pool.query(
      `SELECT id, consultant_id, sender_name, sender_email, message, created_at
       FROM consultant_inquiries
       WHERE consultant_id = ?
       ORDER BY created_at DESC`,
      [id]
    );
    res.json(rows);
  } catch (error) {
    console.error("GET /api/consultants/:id/inquiries error:", error.message);
    res.status(500).json({ error: "Failed to fetch inquiries" });
  }
});

// Get membership plans grouped by category
app.get("/api/plans", async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT id, category, name, description, price_label, sort_order, monthly_price, yearly_price, features, highlight
       FROM membership_plans
       ORDER BY category ASC, sort_order ASC`
    );

    const formatted = rows.map((row) => ({
      id: row.id,
      category: row.category,
      name: row.name,
      description: row.description,
      priceLabel: row.price_label,
      sortOrder: row.sort_order,
      monthlyPrice: Number(row.monthly_price) || 0,
      yearlyPrice: Number(row.yearly_price) || 0,
      features: parseJsonArray(row.features),
      highlight: Boolean(row.highlight),
    }));

    res.json({
      consultantPlans: formatted.filter((p) => p.category === "consultant"),
      clientPlans: formatted.filter((p) => p.category === "client"),
    });
  } catch (error) {
    console.error("GET /api/plans error:", error.message);
    res.status(500).json({ error: "Failed to fetch membership plans" });
  }
});

// Upgrade client membership plan
app.put("/api/clients/:id/plan", async (req, res) => {
  const id = Number(req.params.id);
  const { plan } = req.body;
  if (!Number.isInteger(id) || id <= 0 || !plan) {
    return res.status(400).json({ error: "Valid client ID and plan are required" });
  }
  try {
    const [result] = await pool.query("UPDATE clients SET plan = ? WHERE id = ?", [String(plan).trim(), id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: "Client not found" });
    }
    const [rows] = await pool.query("SELECT id, full_name, email, mobile, plan FROM clients WHERE id = ?", [id]);
    const client = rows[0];
    res.json({
      id: client.id,
      fullName: client.full_name,
      email: client.email,
      mobile: client.mobile,
      plan: client.plan,
    });
  } catch (error) {
    console.error("PUT /api/clients/:id/plan error:", error.message);
    res.status(500).json({ error: "Failed to update client plan" });
  }
});

// Get consultant reviews
app.get("/api/consultants/:id/reviews", async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: "Invalid consultant ID" });
  }
  try {
    const [rows] = await pool.query(
      `SELECT id, consultant_id, reviewer_name, rating, comment, created_at
       FROM reviews
       WHERE consultant_id = ?
       ORDER BY created_at DESC`,
      [id]
    );
    res.json(
      rows.map((r) => ({
        id: r.id,
        consultantId: r.consultant_id,
        reviewerName: r.reviewer_name,
        rating: Number(r.rating),
        comment: r.comment,
        createdAt: r.created_at,
      }))
    );
  } catch (error) {
    console.error("GET /api/consultants/:id/reviews error:", error.message);
    res.status(500).json({ error: "Failed to fetch reviews" });
  }
});

// Add consultant review and recalculate rating
app.post("/api/consultants/:id/reviews", async (req, res) => {
  const id = Number(req.params.id);
  const { reviewerName, rating, comment } = req.body;
  const numericRating = Number(rating);

  if (!Number.isInteger(id) || id <= 0 || !reviewerName || !comment || !Number.isInteger(numericRating) || numericRating < 1 || numericRating > 5) {
    return res.status(400).json({ error: "Please provide name, comment, and a rating between 1 and 5" });
  }

  try {
    const [result] = await pool.query(
      "INSERT INTO reviews (consultant_id, reviewer_name, rating, comment) VALUES (?, ?, ?, ?)",
      [id, String(reviewerName).trim(), numericRating, String(comment).trim()]
    );

    const [[avgRow]] = await pool.query(
      "SELECT ROUND(AVG(rating), 1) AS avg_rating FROM reviews WHERE consultant_id = ?",
      [id]
    );
    const updatedRating = Number(avgRow.avg_rating) || numericRating;
    await pool.query("UPDATE consultants SET rating = ? WHERE id = ?", [updatedRating, id]);

    const [created] = await pool.query("SELECT * FROM reviews WHERE id = ?", [result.insertId]);
    res.status(201).json({
      review: {
        id: created[0].id,
        consultantId: created[0].consultant_id,
        reviewerName: created[0].reviewer_name,
        rating: Number(created[0].rating),
        comment: created[0].comment,
        createdAt: created[0].created_at,
      },
      averageRating: updatedRating,
    });
  } catch (error) {
    if (error.code === "ER_NO_REFERENCED_ROW_2") {
      return res.status(404).json({ error: "Consultant not found" });
    }
    console.error("POST /api/consultants/:id/reviews error:", error.message);
    res.status(500).json({ error: "Failed to submit review" });
  }
});

// Get projects
app.get("/api/projects", async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT * FROM projects ORDER BY created_at DESC");
    res.json(
      rows.map((p) => ({
        id: p.id,
        title: p.title,
        company: p.company,
        category: p.category,
        skills: parseJsonArray(p.skills),
        budget: p.budget,
        timeline: p.timeline,
        location: p.location,
        description: p.description,
        status: p.status,
        contactEmail: p.contact_email,
        createdAt: p.created_at,
      }))
    );
  } catch (error) {
    console.error("GET /api/projects error:", error.message);
    res.status(500).json({ error: "Failed to fetch projects" });
  }
});

// Create project posting
app.post("/api/projects", async (req, res) => {
  const { title, company, category, skills, budget, timeline, location = "Remote", description, contactEmail } = req.body;
  const parsedSkills = parseJsonArray(skills);

  if (!title || !company || !category || parsedSkills.length === 0 || !budget || !timeline || !description || !contactEmail) {
    return res.status(400).json({ error: "Please fill in all required project fields" });
  }

  try {
    const [result] = await pool.query(
      `INSERT INTO projects (title, company, category, skills, budget, timeline, location, description, status, contact_email)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Open', ?)`,
      [
        String(title).trim(),
        String(company).trim(),
        String(category).trim(),
        JSON.stringify(parsedSkills),
        String(budget).trim(),
        String(timeline).trim(),
        String(location).trim(),
        String(description).trim(),
        String(contactEmail).trim(),
      ]
    );

    const [rows] = await pool.query("SELECT * FROM projects WHERE id = ?", [result.insertId]);
    const p = rows[0];
    res.status(201).json({
      id: p.id,
      title: p.title,
      company: p.company,
      category: p.category,
      skills: parseJsonArray(p.skills),
      budget: p.budget,
      timeline: p.timeline,
      location: p.location,
      description: p.description,
      status: p.status,
      contactEmail: p.contact_email,
      createdAt: p.created_at,
    });
  } catch (error) {
    console.error("POST /api/projects error:", error.message);
    res.status(500).json({ error: "Failed to post project" });
  }
});

// Get bookings
app.get("/api/bookings", async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT b.*, c.name AS consultant_name, c.hourly_rate AS consultant_rate
       FROM bookings b
       JOIN consultants c ON c.id = b.consultant_id
       ORDER BY b.created_at DESC`
    );
    res.json(
      rows.map((b) => ({
        id: b.id,
        consultantId: b.consultant_id,
        consultantName: b.consultant_name,
        consultantRate: Number(b.consultant_rate) || 0,
        clientName: b.client_name,
        clientEmail: b.client_email,
        bookingDate: b.booking_date,
        timeSlot: b.time_slot,
        durationMinutes: Number(b.duration_minutes) || 60,
        feeAmount: Number(b.fee_amount) || 0,
        paymentStatus: b.payment_status || "Pending",
        topic: b.topic,
        notes: b.notes || "",
        status: b.status,
        createdAt: b.created_at,
      }))
    );
  } catch (error) {
    console.error("GET /api/bookings error:", error.message);
    res.status(500).json({ error: "Failed to fetch bookings" });
  }
});

// Create consultation booking
app.post("/api/bookings", async (req, res) => {
  const {
    consultantId,
    clientName,
    clientEmail,
    bookingDate,
    timeSlot,
    durationMinutes = 60,
    topic,
    notes = "",
    paymentStatus = "Pending",
  } = req.body;
  const id = Number(consultantId);
  const duration = Number(durationMinutes) === 30 ? 30 : 60;

  if (!Number.isInteger(id) || id <= 0 || !clientName || !clientEmail || !bookingDate || !timeSlot || !topic) {
    return res.status(400).json({ error: "Please fill in all required booking details" });
  }

  try {
    const [[consultant]] = await pool.query("SELECT id, name, hourly_rate FROM consultants WHERE id = ?", [id]);
    if (!consultant) {
      return res.status(404).json({ error: "Consultant not found" });
    }

    const feeAmount = Math.round(Number(consultant.hourly_rate) * (duration / 60) * 100) / 100;
    const validPayment = paymentStatus === "Paid" ? "Paid" : "Pending";

    const [result] = await pool.query(
      `INSERT INTO bookings (consultant_id, client_name, client_email, booking_date, time_slot, duration_minutes, fee_amount, payment_status, topic, notes, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Confirmed')`,
      [id, String(clientName).trim(), String(clientEmail).trim(), String(bookingDate).trim(), String(timeSlot).trim(), duration, feeAmount, validPayment, String(topic).trim(), String(notes).trim()]
    );

    if (validPayment === "Paid") {
      await pool.query(
        "INSERT INTO payments (user_role, user_id, user_name, payment_type, description, amount, status) VALUES ('client', 0, ?, 'Booking', ?, ?, 'Paid')",
        [String(clientName).trim(), `${duration}-min session with ${consultant.name}: ${String(topic).trim()}`, feeAmount]
      );
    }

    res.status(201).json({
      id: result.insertId,
      message: "Consultation booked successfully",
      status: "Confirmed",
      durationMinutes: duration,
      feeAmount,
      paymentStatus: validPayment,
      consultantName: consultant.name,
    });
  } catch (error) {
    if (error.code === "ER_NO_REFERENCED_ROW_2") {
      return res.status(404).json({ error: "Consultant not found" });
    }
    console.error("POST /api/bookings error:", error.message);
    res.status(500).json({ error: "Failed to create booking" });
  }
});

// Get case studies
app.get("/api/case-studies", async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT * FROM case_studies ORDER BY id ASC");
    res.json(
      rows.map((cs) => ({
        id: cs.id,
        title: cs.title,
        clientName: cs.client_name,
        category: cs.category,
        summary: cs.summary,
        impactMetric: cs.impact_metric,
        duration: cs.duration,
        techStack: parseJsonArray(cs.tech_stack),
        createdAt: cs.created_at,
      }))
    );
  } catch (error) {
    console.error("GET /api/case-studies error:", error.message);
    res.status(500).json({ error: "Failed to fetch case studies" });
  }
});

// Get recent testimonials (highest-rated reviews)
app.get("/api/testimonials", async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT r.id, r.reviewer_name, r.rating, r.comment, r.created_at, c.name AS consultant_name, c.title AS consultant_title
       FROM reviews r
       JOIN consultants c ON c.id = r.consultant_id
       ORDER BY r.rating DESC, r.created_at DESC
       LIMIT 3`
    );
    res.json(
      rows.map((r) => ({
        id: r.id,
        reviewerName: r.reviewer_name,
        rating: Number(r.rating),
        comment: r.comment,
        consultantName: r.consultant_name,
        consultantTitle: r.consultant_title,
        createdAt: r.created_at,
      }))
    );
  } catch (error) {
    console.error("GET /api/testimonials error:", error.message);
    res.status(500).json({ error: "Failed to fetch testimonials" });
  }
});

// Get live directory statistics
app.get("/api/stats", async (req, res) => {
  try {
    const [consultantSkills] = await pool.query("SELECT skills FROM consultants");
    const [[clientsRow]] = await pool.query("SELECT COUNT(*) AS total FROM clients");
    const [[inquiriesRow]] = await pool.query("SELECT COUNT(*) AS total FROM consultant_inquiries");
    const [[messagesRow]] = await pool.query("SELECT COUNT(*) AS total FROM contact_messages");

    const uniqueSkills = new Set();
    for (const row of consultantSkills) {
      for (const skill of parseSkills(row.skills)) {
        uniqueSkills.add(String(skill).trim().toLowerCase());
      }
    }

    res.json({
      consultants: consultantSkills.length,
      skills: uniqueSkills.size,
      clients: Number(clientsRow.total) || 0,
      inquiries: Number(inquiriesRow.total) || 0,
      messages: Number(messagesRow.total) || 0,
    });
  } catch (error) {
    console.error("GET /api/stats error:", error.message);
    res.status(500).json({ error: "Failed to fetch stats" });
  }
});

const server = app.listen(PORT, async () => {
  console.log(`Server running on http://localhost:${PORT}`);
  try {
    await testDbConnection();
    startSubscriptionScheduler();
  } catch (error) {
    console.error("MySQL connection failed:", error.message);
    console.error("Check server/.env credentials and make sure MySQL is running.");
  }
});

server.on("error", (error) => {
  if (error.code === "EADDRINUSE") {
    console.error(`Port ${PORT} is already in use by another backend instance.`);
    console.error("Stop the existing process or run only the frontend (npm run dev).");
    process.exit(0);
  }
  console.error("Server error:", error);
  process.exit(1);
});
