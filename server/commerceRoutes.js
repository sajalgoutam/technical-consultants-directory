import express from "express";
import crypto from "node:crypto";
import { pool } from "./db.js";
import {
  CONSULTANT_TIERS,
  CLIENT_TIERS,
  normalizeConsultantPlan,
  normalizeClientPlan,
  getEligibleConsultantTier,
  isConsultantEligibleForPlan,
  getLeadPriceUsd,
  convertUsdAmount,
  verifyRazorpaySignature,
  verifyStripeSignature,
} from "./commerceRules.js";
import { runSubscriptionLifecycleJob } from "./subscriptionJobs.js";

const router = express.Router();

function parseArr(value) {
  if (Array.isArray(value)) return value;
  if (typeof value === "string") {
    try {
      const p = JSON.parse(value);
      return Array.isArray(p) ? p : [];
    } catch {
      return value.split(",").map((x) => x.trim()).filter(Boolean);
    }
  }
  return [];
}

function maskEmail(email) {
  const [user, domain] = String(email || "hidden@example.com").split("@");
  return `${(user || "x").slice(0, 2)}***@${domain || "***"}`;
}

function maskPhone(phone) {
  const s = String(phone || "0000");
  return `***-***-${s.slice(-4)}`;
}

async function createIdempotentOrder({
  idempotencyKey,
  countryCode = "US",
  amountUsd,
  userRole,
  userId,
  purpose,
  referenceId = null,
  metadata = {},
}) {
  if (!idempotencyKey) {
    throw Object.assign(new Error("Idempotency-Key is required for payment orders"), { status: 400 });
  }
  const [existing] = await pool.query("SELECT * FROM payment_orders WHERE idempotency_key = ?", [idempotencyKey]);
  if (existing.length > 0) {
    return { order: existing[0], duplicate: true };
  }

  const pricing = convertUsdAmount(amountUsd, countryCode);
  const providerOrderId =
    pricing.gateway === "RAZORPAY"
      ? `order_${crypto.randomBytes(8).toString("hex")}`
      : `pi_test_${crypto.randomBytes(8).toString("hex")}`;

  const [result] = await pool.query(
    `INSERT INTO payment_orders
      (idempotency_key, gateway, provider_order_id, country_code, currency, amount, user_role, user_id, purpose, reference_id, metadata, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'CREATED')`,
    [
      idempotencyKey,
      pricing.gateway,
      providerOrderId,
      String(countryCode || "US").toUpperCase(),
      pricing.currency,
      pricing.amount,
      userRole,
      Number(userId),
      purpose,
      referenceId,
      JSON.stringify({ ...metadata, amountUsd: pricing.amountUsd, mode: "TEST" }),
    ]
  );

  const [[created]] = await pool.query("SELECT * FROM payment_orders WHERE id = ?", [result.insertId]);
  return { order: created, duplicate: false };
}

async function activateSubscription(conn, { userRole, userId, planName, billingCycle, amount, currency, action }) {
  const days = String(billingCycle).toUpperCase() === "YEARLY" ? 365 : 30;
  const [[prevSub]] = await conn.query("SELECT * FROM subscriptions WHERE user_role = ? AND user_id = ?", [userRole, userId]);
  const oldPlan = prevSub ? prevSub.plan_name : userRole === "consultant" ? "Standard" : "Free";

  await conn.query(
    `INSERT INTO subscriptions (user_role, user_id, plan_name, billing_cycle, amount, currency, status, starts_at, expires_at, reminded_7d, reminded_1d)
     VALUES (?, ?, ?, ?, ?, ?, 'ACTIVE', NOW(), DATE_ADD(NOW(), INTERVAL ? DAY), 0, 0)
     ON DUPLICATE KEY UPDATE
       plan_name = VALUES(plan_name),
       billing_cycle = VALUES(billing_cycle),
       amount = VALUES(amount),
       currency = VALUES(currency),
       status = 'ACTIVE',
       starts_at = NOW(),
       expires_at = DATE_ADD(NOW(), INTERVAL ? DAY),
       reminded_7d = 0,
       reminded_1d = 0,
       cancelled_at = NULL`,
    [userRole, userId, planName, String(billingCycle).toUpperCase(), amount, currency, days, days]
  );

  await conn.query(
    "INSERT INTO subscription_history (user_role, user_id, old_plan, new_plan, action, note) VALUES (?, ?, ?, ?, ?, ?)",
    [userRole, userId, oldPlan, planName, action, `${billingCycle} (${currency} ${amount})`]
  );

  if (userRole === "consultant") {
    await conn.query("UPDATE consultants SET plan = ? WHERE id = ?", [planName, userId]);
  } else {
    const label = planName === "Free" ? "Client Free" : `Client ${planName}`;
    await conn.query("UPDATE clients SET plan = ? WHERE id = ?", [label, userId]);
  }
}

async function fulfillPaidOrder(conn, order) {
  const meta = typeof order.metadata === "string" ? JSON.parse(order.metadata || "{}") : order.metadata || {};

  if (order.purpose === "SUBSCRIPTION") {
    await activateSubscription(conn, {
      userRole: order.user_role,
      userId: order.user_id,
      planName: meta.planName,
      billingCycle: meta.billingCycle || "MONTHLY",
      amount: order.amount,
      currency: order.currency,
      action: meta.action || "PURCHASE",
    });
  } else if (order.purpose === "LEAD_PURCHASE") {
    await conn.query(
      `INSERT IGNORE INTO lead_purchases (lead_id, consultant_id, price_paid, currency, payment_order_id, access_reason)
       VALUES (?, ?, ?, ?, ?, 'PAID')`,
      [order.reference_id, order.user_id, order.amount, order.currency, order.id]
    );
    await conn.query(
      "INSERT INTO lead_access_logs (lead_id, consultant_id, action, authorized, details) VALUES (?, ?, 'LEAD_UNLOCKED_PAID', 1, ?)",
      [order.reference_id, order.user_id, `Order #${order.id} (${order.currency} ${order.amount})`]
    );
  } else if (order.purpose === "PROJECT_POST") {
    await conn.query(
      "UPDATE projects SET status = 'Open', payment_order_id = ?, expires_at = DATE_ADD(NOW(), INTERVAL 30 DAY) WHERE id = ?",
      [order.id, order.reference_id]
    );
  }

  await conn.query(
    "INSERT INTO payments (user_role, user_id, user_name, payment_type, description, amount, status) VALUES (?, ?, ?, ?, ?, ?, 'Paid')",
    [order.user_role, order.user_id, `${order.user_role}#${order.user_id}`, order.purpose, `${order.gateway} order ${order.provider_order_id} (${order.currency})`, order.amount]
  );
}

/* ---------- 1. PRICING & PLAN ELIGIBILITY ---------- */
router.get("/commerce/plans", (req, res) => {
  res.json({
    consultantTiers: Object.values(CONSULTANT_TIERS).map((t) => ({ ...t, maxProjects: t.maxProjects === Infinity ? null : t.maxProjects })),
    clientTiers: Object.values(CLIENT_TIERS).map((t) => ({ ...t, maxSimultaneousPosts: t.maxSimultaneousPosts === Infinity ? null : t.maxSimultaneousPosts })),
    gateways: { India: { gateway: "RAZORPAY", currency: "INR" }, International: { gateway: "STRIPE", currency: "USD" } },
  });
});

router.get("/consultants/:id/eligibility", async (req, res) => {
  const [[c]] = await pool.query("SELECT id, name, plan, completed_projects FROM consultants WHERE id = ?", [Number(req.params.id)]);
  if (!c) return res.status(404).json({ error: "Consultant not found" });
  const eligible = getEligibleConsultantTier(c.completed_projects);
  res.json({
    consultantId: c.id,
    name: c.name,
    currentPlan: c.plan,
    completedProjects: Number(c.completed_projects),
    eligibleTier: eligible.name,
    leadPriceUsd: eligible.leadPriceUsd,
  });
});

/* ---------- 2. PAYMENT ORDERS, SERVER VERIFICATION, WEBHOOKS & REFUNDS ---------- */
router.post("/payments/orders", async (req, res) => {
  const idempotencyKey = req.headers["idempotency-key"] || req.body.idempotencyKey;
  const { userRole, userId, purpose, planName, billingCycle = "MONTHLY", countryCode = "US", referenceId = null } = req.body;

  try {
    let amountUsd = 0;
    const metadata = { billingCycle: String(billingCycle).toUpperCase() };

    if (purpose === "SUBSCRIPTION") {
      if (userRole === "consultant") {
        const [[c]] = await pool.query("SELECT id, completed_projects FROM consultants WHERE id = ?", [Number(userId)]);
        if (!c) return res.status(404).json({ error: "Consultant not found" });
        const check = isConsultantEligibleForPlan(c.completed_projects, planName);
        if (!check.eligible) {
          return res.status(403).json({ error: check.reason, eligibleTier: check.eligibleTier });
        }
        metadata.planName = check.normalized;
        amountUsd = metadata.billingCycle === "YEARLY" ? check.tier.yearlyUsd : check.tier.monthlyUsd;
      } else if (userRole === "client") {
        const normalized = normalizeClientPlan(planName);
        const tier = CLIENT_TIERS[normalized];
        metadata.planName = tier.name;
        amountUsd = metadata.billingCycle === "YEARLY" ? tier.yearlyUsd : tier.monthlyUsd;
      } else {
        return res.status(400).json({ error: "userRole must be consultant or client" });
      }
    } else if (purpose === "LEAD_PURCHASE") {
      const [[c]] = await pool.query("SELECT id, plan FROM consultants WHERE id = ?", [Number(userId)]);
      const [[lead]] = await pool.query("SELECT * FROM leads WHERE id = ?", [Number(referenceId)]);
      if (!c || !lead) return res.status(404).json({ error: "Consultant or lead not found" });

      const [[existingPurchase]] = await pool.query("SELECT id FROM lead_purchases WHERE lead_id = ? AND consultant_id = ?", [lead.id, c.id]);
      if (existingPurchase) return res.status(409).json({ error: "Duplicate purchase prevented: lead already unlocked" });

      const matchedIds = parseArr(lead.matched_consultant_ids).map(Number);
      const isMatched = matchedIds.includes(c.id);
      amountUsd = getLeadPriceUsd(c.plan, lead.lead_type, isMatched);
    } else if (purpose === "PROJECT_POST") {
      amountUsd = CLIENT_TIERS.Free.postFeeUsd; // $10 per post for Free clients
    } else {
      return res.status(400).json({ error: "Unsupported payment purpose" });
    }

    const { order, duplicate } = await createIdempotentOrder({
      idempotencyKey,
      countryCode,
      amountUsd,
      userRole,
      userId,
      purpose,
      referenceId,
      metadata,
    });

    res.status(duplicate ? 200 : 201).json({ duplicate, order });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
});

router.post("/payments/verify", async (req, res) => {
  const { orderId, providerPaymentId, signature } = req.body;
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [[order]] = await conn.query("SELECT * FROM payment_orders WHERE id = ? FOR UPDATE", [Number(orderId)]);
    if (!order) throw Object.assign(new Error("Order not found"), { status: 404 });
    if (order.status === "PAID") {
      await conn.commit();
      return res.json({ message: "Payment already verified (idempotent)", order, duplicate: true });
    }

    let valid = false;
    if (order.gateway === "RAZORPAY") {
      valid = verifyRazorpaySignature(order.provider_order_id, providerPaymentId, signature);
    } else {
      valid = Boolean(providerPaymentId && String(signature || "").startsWith("t=")) &&
        verifyStripeSignature(JSON.stringify({ orderId: order.provider_order_id, paymentId: providerPaymentId }), signature);
    }

    if (!valid) {
      throw Object.assign(new Error("Server-side payment signature verification failed"), { status: 400 });
    }

    await conn.query("UPDATE payment_orders SET status = 'PAID', provider_payment_id = ? WHERE id = ?", [providerPaymentId, order.id]);
    await fulfillPaidOrder(conn, order);
    await conn.commit();

    const [[updated]] = await pool.query("SELECT * FROM payment_orders WHERE id = ?", [order.id]);
    res.json({ message: "Payment verified and fulfilled", order: updated });
  } catch (err) {
    await conn.rollback();
    res.status(err.status || 500).json({ error: err.message });
  } finally {
    conn.release();
  }
});

router.post("/payments/webhooks/:gateway", async (req, res) => {
  const gateway = String(req.params.gateway || "").toUpperCase();
  const eventId = req.headers["x-event-id"] || req.body?.eventId;
  const signature = req.headers["stripe-signature"] || req.headers["x-razorpay-signature"];
  if (!eventId) return res.status(400).json({ error: "Event ID header required" });

  const rawBody = JSON.stringify(req.body || {});
  const verified =
    gateway === "STRIPE"
      ? verifyStripeSignature(rawBody, signature)
      : gateway === "RAZORPAY"
      ? verifyRazorpaySignature(req.body?.orderId, req.body?.paymentId, signature)
      : false;

  if (!verified) return res.status(400).json({ error: "Invalid webhook signature" });

  try {
    await pool.query(
      "INSERT INTO webhook_events (gateway, event_id, event_type, payload) VALUES (?, ?, ?, ?)",
      [gateway, String(eventId), String(req.body?.eventType || "payment.succeeded"), rawBody]
    );
    res.json({ received: true, gateway, eventId });
  } catch (err) {
    if (err.code === "ER_DUP_ENTRY") {
      return res.json({ received: true, duplicate: true, eventId });
    }
    res.status(500).json({ error: err.message });
  }
});

router.post("/payments/:id/refund", async (req, res) => {
  const id = Number(req.params.id);
  const { amount } = req.body;
  const [[order]] = await pool.query("SELECT * FROM payment_orders WHERE id = ?", [id]);
  if (!order) return res.status(404).json({ error: "Payment order not found" });
  if (order.status !== "PAID") return res.status(400).json({ error: "Only PAID orders can be refunded" });
  const refundAmt = amount !== undefined ? Math.min(Number(amount), Number(order.amount)) : Number(order.amount);
  await pool.query("UPDATE payment_orders SET status = 'REFUNDED', refunded_amount = ? WHERE id = ?", [refundAmt, id]);
  res.json({ message: "Refund processed", orderId: id, refundedAmount: refundAmt, currency: order.currency });
});

/* ---------- 3. SUBSCRIPTIONS CANCEL & HISTORY ---------- */
router.post("/subscriptions/cancel", async (req, res) => {
  const { userRole, userId } = req.body;
  await pool.query("UPDATE subscriptions SET status = 'CANCELLED', cancelled_at = NOW() WHERE user_role = ? AND user_id = ?", [userRole, Number(userId)]);
  await pool.query("INSERT INTO subscription_history (user_role, user_id, old_plan, new_plan, action, note) VALUES (?, ?, 'ACTIVE', 'PENDING_DOWNGRADE', 'CANCEL', 'Cancelled by user')", [userRole, Number(userId)]);
  res.json({ message: "Subscription cancelled. Benefits remain until expiry." });
});

router.get("/subscriptions/history", async (req, res) => {
  const [rows] = await pool.query("SELECT * FROM subscription_history ORDER BY created_at DESC LIMIT 100");
  res.json(rows);
});

router.post("/subscriptions/run-lifecycle-job", async (req, res) => {
  try {
    const result = await runSubscriptionLifecycleJob();
    res.json({ message: "Lifecycle job executed", result });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get("/notifications", async (req, res) => {
  const { userRole, userId } = req.query;
  const sql = userRole && userId
    ? "SELECT * FROM notifications WHERE user_role = ? AND user_id = ? ORDER BY created_at DESC"
    : "SELECT * FROM notifications ORDER BY created_at DESC LIMIT 100";
  const [rows] = await pool.query(sql, userRole && userId ? [userRole, Number(userId)] : []);
  res.json(rows);
});

/* ---------- 4. SECURE LEAD ACCESS (MASKING + AUDIT + FREE RULES) ---------- */
router.get("/leads/:id/access", async (req, res) => {
  const leadId = Number(req.params.id);
  const consultantId = Number(req.query.consultantId || 0);
  const [[lead]] = await pool.query("SELECT * FROM leads WHERE id = ?", [leadId]);
  if (!lead) return res.status(404).json({ error: "Lead not found" });

  let authorized = false;
  let reason = "LOCKED";
  let priceUsd = 25;

  if (consultantId > 0) {
    const [[c]] = await pool.query("SELECT id, plan FROM consultants WHERE id = ?", [consultantId]);
    if (c) {
      const matchedIds = parseArr(lead.matched_consultant_ids).map(Number);
      const isMatched = matchedIds.includes(c.id);
      priceUsd = getLeadPriceUsd(c.plan, lead.lead_type, isMatched);

      const [[purchase]] = await pool.query("SELECT id FROM lead_purchases WHERE lead_id = ? AND consultant_id = ?", [leadId, consultantId]);
      if (purchase) {
        authorized = true;
        reason = "PURCHASED";
      } else if (priceUsd === 0) {
        authorized = true;
        reason = isMatched || lead.lead_type === "GET_MATCHED" ? "GET_MATCHED_FREE" : "EXCLUSIVE_PARTNER_FREE";
      }

      await pool.query(
        "INSERT INTO lead_access_logs (lead_id, consultant_id, action, authorized, details) VALUES (?, ?, 'VIEW_LEAD_ATTEMPT', ?, ?)",
        [leadId, consultantId, authorized ? 1 : 0, reason]
      );
    }
  }

  res.json({
    id: lead.id,
    title: lead.title,
    clientName: lead.client_name,
    category: lead.category,
    budget: lead.budget,
    location: lead.location,
    description: lead.description,
    leadType: lead.lead_type,
    authorized,
    accessReason: reason,
    unlockPriceUsd: authorized ? 0 : priceUsd,
    clientEmail: authorized ? lead.client_email : maskEmail(lead.client_email),
    clientPhone: authorized ? lead.client_phone : maskPhone(lead.client_phone),
  });
});

router.get("/leads/:id/audit", async (req, res) => {
  const [rows] = await pool.query("SELECT * FROM lead_access_logs WHERE lead_id = ? ORDER BY created_at DESC", [Number(req.params.id)]);
  res.json(rows);
});

router.post("/leads/:id/unlock-free", async (req, res) => {
  const leadId = Number(req.params.id);
  const consultantId = Number(req.body.consultantId);
  const [[c]] = await pool.query("SELECT id, plan FROM consultants WHERE id = ?", [consultantId]);
  const [[lead]] = await pool.query("SELECT * FROM leads WHERE id = ?", [leadId]);
  if (!c || !lead) return res.status(404).json({ error: "Consultant or lead not found" });

  const matchedIds = parseArr(lead.matched_consultant_ids).map(Number);
  const isMatched = matchedIds.includes(c.id);
  const price = getLeadPriceUsd(c.plan, lead.lead_type, isMatched);
  if (price > 0) {
    return res.status(403).json({ error: `This lead costs $${price} for ${normalizeConsultantPlan(c.plan)} consultants. Create a payment order first.`, priceUsd: price });
  }

  try {
    await pool.query(
      "INSERT INTO lead_purchases (lead_id, consultant_id, price_paid, currency, access_reason) VALUES (?, ?, 0, 'USD', ?)",
      [leadId, consultantId, isMatched || lead.lead_type === "GET_MATCHED" ? "GET_MATCHED_FREE" : "EXCLUSIVE_PARTNER_FREE"]
    );
  } catch (err) {
    if (err.code === "ER_DUP_ENTRY") return res.status(409).json({ error: "Lead already unlocked" });
    throw err;
  }

  await pool.query(
    "INSERT INTO lead_access_logs (lead_id, consultant_id, action, authorized, details) VALUES (?, ?, 'UNLOCK_FREE', 1, 'Authorized free tier or matched lead')",
    [leadId, consultantId]
  );
  res.status(201).json({ unlocked: true, clientEmail: lead.client_email, clientPhone: lead.client_phone });
});

/* ---------- 5. PROJECT POSTING LIMITS, APPLICATIONS & 3-STEP COMPLETION ---------- */
router.post("/projects/enforced", async (req, res) => {
  const { clientId = 0, title, company, category, skills, budget, timeline, location = "Remote", description, contactEmail } = req.body;
  if (!title || !company || !category || !budget || !timeline || !description || !contactEmail) {
    return res.status(400).json({ error: "All required project fields must be provided" });
  }

  const [[client]] = await pool.query("SELECT id, plan FROM clients WHERE id = ?", [Number(clientId)]);
  const planName = normalizeClientPlan(client?.plan || "Free");
  const tier = CLIENT_TIERS[planName];

  const [[activeRow]] = await pool.query(
    "SELECT COUNT(*) AS cnt FROM projects WHERE client_id = ? AND status IN ('Open', 'In Progress', 'AWAITING_PAYMENT')",
    [Number(clientId)]
  );
  const activeCount = Number(activeRow.cnt) || 0;

  if (tier.maxSimultaneousPosts !== Infinity && activeCount >= tier.maxSimultaneousPosts) {
    return res.status(403).json({
      error: `${tier.name} plan allows maximum ${tier.maxSimultaneousPosts} simultaneous project(s). Close an existing project or upgrade.`,
      activeCount,
      limit: tier.maxSimultaneousPosts,
    });
  }

  const status = tier.postFeeUsd > 0 ? "AWAITING_PAYMENT" : "Open";
  const [result] = await pool.query(
    `INSERT INTO projects (client_id, title, company, category, skills, budget, timeline, location, description, status, contact_email, is_featured, expires_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, DATE_ADD(NOW(), INTERVAL ? DAY))`,
    [
      Number(clientId),
      title.trim(),
      company.trim(),
      category.trim(),
      JSON.stringify(parseArr(skills)),
      budget.trim(),
      timeline.trim(),
      location.trim(),
      description.trim(),
      status,
      contactEmail.trim(),
      tier.autoFeatured ? 1 : 0,
      tier.postValidityDays,
    ]
  );

  res.status(201).json({
    id: result.insertId,
    status,
    isFeatured: tier.autoFeatured,
    postFeeUsd: tier.postFeeUsd,
    validityDays: tier.postValidityDays,
    planName: tier.name,
  });
});

router.post("/projects/:id/apply", async (req, res) => {
  const projectId = Number(req.params.id);
  const { consultantId, proposal, quotedRate = 0 } = req.body;
  if (!consultantId || !proposal) return res.status(400).json({ error: "Consultant ID and proposal required" });
  try {
    const [result] = await pool.query(
      "INSERT INTO project_applications (project_id, consultant_id, proposal, quoted_rate, status) VALUES (?, ?, ?, ?, 'PENDING')",
      [projectId, Number(consultantId), proposal.trim(), Number(quotedRate) || 0]
    );
    res.status(201).json({ id: result.insertId, status: "PENDING" });
  } catch (err) {
    if (err.code === "ER_DUP_ENTRY") return res.status(409).json({ error: "Already applied to this project" });
    res.status(500).json({ error: err.message });
  }
});

router.get("/projects/:id/applications", async (req, res) => {
  const [rows] = await pool.query(
    `SELECT pa.*, c.name AS consultant_name, c.plan AS consultant_plan
     FROM project_applications pa
     JOIN consultants c ON c.id = pa.consultant_id
     WHERE pa.project_id = ?
     ORDER BY pa.created_at DESC`,
    [Number(req.params.id)]
  );
  res.json(rows);
});

// 3-STEP OFFICIAL COMPLETED PROJECT APPROVAL WORKFLOW
// Step 1: Consultant marks engagement completed
router.post("/projects/:id/completion/consultant-mark", async (req, res) => {
  const projectId = Number(req.params.id);
  const consultantId = Number(req.body.consultantId);
  const [[proj]] = await pool.query("SELECT * FROM projects WHERE id = ?", [projectId]);
  if (!proj) return res.status(404).json({ error: "Project not found" });

  await pool.query(
    "UPDATE projects SET assigned_consultant_id = ?, completion_state = 'CONSULTANT_COMPLETED', status = 'In Progress' WHERE id = ?",
    [consultantId, projectId]
  );
  res.json({ projectId, completionState: "CONSULTANT_COMPLETED", note: "Awaiting client confirmation. Official count NOT incremented yet." });
});

// Step 2: Client confirms completion
router.post("/projects/:id/completion/client-confirm", async (req, res) => {
  const projectId = Number(req.params.id);
  const [[proj]] = await pool.query("SELECT * FROM projects WHERE id = ?", [projectId]);
  if (!proj) return res.status(404).json({ error: "Project not found" });
  if (proj.completion_state !== "CONSULTANT_COMPLETED") {
    return res.status(409).json({ error: "Consultant must mark the project completed before client confirmation." });
  }
  await pool.query("UPDATE projects SET completion_state = 'CLIENT_CONFIRMED' WHERE id = ?", [projectId]);
  res.json({ projectId, completionState: "CLIENT_CONFIRMED", note: "Awaiting admin final approval. Official count NOT incremented yet." });
});

// Step 3: Admin approves completion (ONLY NOW increment completed_projects & evaluate eligibility)
router.post("/projects/:id/completion/admin-approve", async (req, res) => {
  const projectId = Number(req.params.id);
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [[proj]] = await conn.query("SELECT * FROM projects WHERE id = ? FOR UPDATE", [projectId]);
    if (!proj) throw Object.assign(new Error("Project not found"), { status: 404 });
    if (proj.completion_state !== "CLIENT_CONFIRMED") {
      throw Object.assign(new Error("Both consultant completion AND client confirmation are required before admin approval."), { status: 409 });
    }
    if (!proj.assigned_consultant_id) {
      throw Object.assign(new Error("No consultant assigned to this project."), { status: 400 });
    }

    await conn.query("UPDATE projects SET completion_state = 'ADMIN_APPROVED', status = 'Completed' WHERE id = ?", [projectId]);
    await conn.query("UPDATE consultants SET completed_projects = completed_projects + 1 WHERE id = ?", [proj.assigned_consultant_id]);
    const [[c]] = await conn.query("SELECT id, name, completed_projects, plan FROM consultants WHERE id = ?", [proj.assigned_consultant_id]);
    await conn.commit();

    const eligibleTier = getEligibleConsultantTier(c.completed_projects);
    res.json({
      projectId,
      completionState: "ADMIN_APPROVED",
      consultantId: c.id,
      officialCompletedProjects: Number(c.completed_projects),
      eligibleTier: eligibleTier.name,
    });
  } catch (err) {
    await conn.rollback();
    res.status(err.status || 500).json({ error: err.message });
  } finally {
    conn.release();
  }
});

export default router;
