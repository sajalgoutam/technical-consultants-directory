import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import crypto from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { pool, testDbConnection } from "./db.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, ".env") });

const app = express();
const PORT = Number(process.env.PORT) || 5000;

// Allow frontend dev server requests
app.use(cors());
// Higher limit to support base64 photo uploads (up to ~1 MB image)
app.use(express.json({ limit: "2mb" }));

function parseSkills(skillsValue) {
  if (Array.isArray(skillsValue)) return skillsValue;
  if (typeof skillsValue === "string") {
    try {
      const parsed = JSON.parse(skillsValue);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return skillsValue
        .split(",")
        .map((skill) => skill.trim())
        .filter(Boolean);
    }
  }
  return [];
}

function formatConsultant(row) {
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
  const { name, photo = "", title, skills, experience, location, hourlyRate, plan = "Standard", rating = 0 } = req.body;
  const parsedSkills = parseSkills(skills);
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
      `INSERT INTO consultants (name, photo, title, skills, experience, location, hourly_rate, plan, rating)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [name.trim(), photo, title.trim(), JSON.stringify(parsedSkills), experience.trim(), location.trim(), rate, plan, numericRating]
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

  const { name, photo = "", title, skills, experience, location, hourlyRate, plan = "Standard" } = req.body;
  const parsedSkills = parseSkills(skills);
  const rate = Number(hourlyRate);

  if (!name || !title || !experience || !location || parsedSkills.length === 0 || !Number.isFinite(rate) || rate < 0) {
    return res.status(400).json({ error: "Please provide all required consultant fields" });
  }

  try {
    const [result] = await pool.query(
      `UPDATE consultants
       SET name = ?, photo = ?, title = ?, skills = ?, experience = ?, location = ?, hourly_rate = ?, plan = ?
       WHERE id = ?`,
      [name.trim(), photo, title.trim(), JSON.stringify(parsedSkills), experience.trim(), location.trim(), rate, plan, id]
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
      "SELECT id, category, name, description, price_label, sort_order FROM membership_plans ORDER BY category ASC, sort_order ASC"
    );

    const formatted = rows.map((row) => ({
      id: row.id,
      category: row.category,
      name: row.name,
      description: row.description,
      priceLabel: row.price_label,
      sortOrder: row.sort_order,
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

app.listen(PORT, async () => {
  console.log(`Server running on http://localhost:${PORT}`);
  try {
    await testDbConnection();
  } catch (error) {
    console.error("MySQL connection failed:", error.message);
    console.error("Check server/.env credentials and make sure MySQL is running.");
  }
});
