import test from "node:test";
import assert from "node:assert/strict";
import {
  getEligibleConsultantTier,
  isConsultantEligibleForPlan,
  getLeadPriceUsd,
  convertUsdAmount,
  signRazorpayPayment,
  verifyRazorpaySignature,
  signStripeWebhook,
  verifyStripeSignature,
} from "../commerceRules.js";
import { pool } from "../db.js";

const BASE = "http://localhost:5000/api";

test("Consultant tier eligibility rules", () => {
  assert.equal(getEligibleConsultantTier(0).name, "Standard");
  assert.equal(getEligibleConsultantTier(1).name, "Verified");
  assert.equal(getEligibleConsultantTier(5).name, "Verified");
  assert.equal(getEligibleConsultantTier(6).name, "Premium");
  assert.equal(getEligibleConsultantTier(25).name, "Premium");
  assert.equal(getEligibleConsultantTier(26).name, "Exclusive Partner");
  assert.equal(isConsultantEligibleForPlan(0, "Premium").eligible, false);
  assert.equal(isConsultantEligibleForPlan(10, "Premium").eligible, true);
});

test("Lead pricing rules by tier and Get Matched", () => {
  assert.equal(getLeadPriceUsd("Standard", "STANDARD", false), 25);
  assert.equal(getLeadPriceUsd("Verified", "STANDARD", false), 5);
  assert.equal(getLeadPriceUsd("Premium", "STANDARD", false), 5);
  assert.equal(getLeadPriceUsd("Exclusive Partner", "STANDARD", false), 0);
  assert.equal(getLeadPriceUsd("Standard", "GET_MATCHED", false), 0);
  assert.equal(getLeadPriceUsd("Standard", "STANDARD", true), 0);
});

test("Gateway selection & HMAC signature verification", () => {
  const india = convertUsdAmount(29, "IN");
  assert.equal(india.gateway, "RAZORPAY");
  assert.equal(india.currency, "INR");
  const intl = convertUsdAmount(29, "US");
  assert.equal(intl.gateway, "STRIPE");
  assert.equal(intl.currency, "USD");

  const rzpSig = signRazorpayPayment("order_123", "pay_456");
  assert.equal(verifyRazorpaySignature("order_123", "pay_456", rzpSig), true);
  assert.equal(verifyRazorpaySignature("order_123", "pay_456", "bad_sig"), false);

  const ts = Math.floor(Date.now() / 1000);
  const body = JSON.stringify({ eventType: "payment.succeeded" });
  const stripeSig = `t=${ts},v1=${signStripeWebhook(body, ts)}`;
  assert.equal(verifyStripeSignature(body, stripeSig), true);
  assert.equal(verifyStripeSignature(body, `t=${ts},v1=tampered`), false);
});

test("Live API: eligibility enforcement, lead masking, idempotent Razorpay/Stripe payment, webhook replay protection", async () => {
  // Seed a temporary 0-project consultant
  const [cRes] = await pool.query(
    "INSERT INTO consultants (name, title, skills, experience, location, hourly_rate, plan, rating, completed_projects) VALUES ('Test Zero', 'Engineer', JSON_ARRAY('Java'), '1 Year', 'Nagpur', 30, 'Standard', 0, 0)"
  );
  const consultantId = cRes.insertId;

  const [lRes] = await pool.query(
    "INSERT INTO leads (title, client_name, category, budget, description, cost_credits, status, lead_type, client_email, client_phone) VALUES ('Secret Test Lead', 'SecretCorp', 'Java', '$3000', 'Audit API', 2, 'Available', 'STANDARD', 'secret@secretcorp.com', '+91-9876543210')"
  );
  const leadId = lRes.insertId;

  const [pRes] = await pool.query(
    "INSERT INTO projects (client_id, title, company, category, skills, budget, timeline, description, status, contact_email) VALUES (0, 'Approval Test Proj', 'Corp', 'Java', JSON_ARRAY('Java'), '$2000', '2 Weeks', 'Test', 'Open', 'c@corp.com')"
  );
  const projectId = pRes.insertId;

  try {
    // 1. Ineligible consultant blocked from purchasing Premium (403)
    const denied = await fetch(`${BASE}/payments/orders`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Idempotency-Key": `test-deny-${Date.now()}` },
      body: JSON.stringify({ userRole: "consultant", userId: consultantId, purpose: "SUBSCRIPTION", planName: "Premium", billingCycle: "MONTHLY", countryCode: "IN" }),
    });
    assert.equal(denied.status, 403);

    // 2. Contact masked before lead purchase
    const maskedRes = await fetch(`${BASE}/leads/${leadId}/access?consultantId=${consultantId}`);
    const masked = await maskedRes.json();
    assert.equal(masked.authorized, false);
    assert.equal(masked.unlockPriceUsd, 25);
    assert.notEqual(masked.clientEmail, "secret@secretcorp.com");

    // 3. Create idempotent Razorpay (INR) lead purchase order
    const idemKey = `test-lead-${Date.now()}`;
    const orderRes1 = await fetch(`${BASE}/payments/orders`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Idempotency-Key": idemKey },
      body: JSON.stringify({ userRole: "consultant", userId: consultantId, purpose: "LEAD_PURCHASE", referenceId: leadId, countryCode: "IN" }),
    });
    const orderData1 = await orderRes1.json();
    assert.equal(orderRes1.status, 201);
    assert.equal(orderData1.order.gateway, "RAZORPAY");
    assert.equal(orderData1.order.currency, "INR");

    const orderRes2 = await fetch(`${BASE}/payments/orders`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Idempotency-Key": idemKey },
      body: JSON.stringify({ userRole: "consultant", userId: consultantId, purpose: "LEAD_PURCHASE", referenceId: leadId, countryCode: "IN" }),
    });
    const orderData2 = await orderRes2.json();
    assert.equal(orderData2.duplicate, true);
    assert.equal(orderData2.order.id, orderData1.order.id);

    // 4. Reject forged signature
    const badVerify = await fetch(`${BASE}/payments/verify`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderId: orderData1.order.id, providerPaymentId: "pay_fake", signature: "forged" }),
    });
    assert.equal(badVerify.status, 400);

    // 5. Verify valid HMAC signature -> unlocks lead & reveals contact info
    const payId = `pay_test_${Date.now()}`;
    const validSig = signRazorpayPayment(orderData1.order.provider_order_id, payId);
    const okVerify = await fetch(`${BASE}/payments/verify`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderId: orderData1.order.id, providerPaymentId: payId, signature: validSig }),
    });
    assert.equal(okVerify.status, 200);

    const unlockedRes = await fetch(`${BASE}/leads/${leadId}/access?consultantId=${consultantId}`);
    const unlocked = await unlockedRes.json();
    assert.equal(unlocked.authorized, true);
    assert.equal(unlocked.clientEmail, "secret@secretcorp.com");

    // 6. Webhook replay protection
    const eventId = `evt_test_${Date.now()}`;
    const whBody = { eventId, eventType: "payment.captured", orderId: orderData1.order.provider_order_id, paymentId: payId };
    const wh1 = await fetch(`${BASE}/payments/webhooks/razorpay`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-razorpay-signature": validSig },
      body: JSON.stringify(whBody),
    });
    assert.equal((await wh1.json()).received, true);

    const wh2 = await fetch(`${BASE}/payments/webhooks/razorpay`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-razorpay-signature": validSig },
      body: JSON.stringify(whBody),
    });
    assert.equal((await wh2.json()).duplicate, true);

    // 7. 3-Step completed project approval workflow
    const prematureAdmin = await fetch(`${BASE}/projects/${projectId}/completion/admin-approve`, { method: "POST" });
    assert.equal(prematureAdmin.status, 409);

    await fetch(`${BASE}/projects/${projectId}/completion/consultant-mark`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ consultantId }),
    });

    const prematureAfterConsultant = await fetch(`${BASE}/projects/${projectId}/completion/admin-approve`, { method: "POST" });
    assert.equal(prematureAfterConsultant.status, 409);

    await fetch(`${BASE}/projects/${projectId}/completion/client-confirm`, { method: "POST" });
    const finalApprove = await fetch(`${BASE}/projects/${projectId}/completion/admin-approve`, { method: "POST" });
    const approveJson = await finalApprove.json();
    assert.equal(finalApprove.status, 200);
    assert.equal(approveJson.officialCompletedProjects, 1);
    assert.equal(approveJson.eligibleTier, "Verified");
  } finally {
    await pool.query("DELETE FROM lead_access_logs WHERE lead_id = ?", [leadId]);
    await pool.query("DELETE FROM lead_purchases WHERE lead_id = ?", [leadId]);
    await pool.query("DELETE FROM payment_orders WHERE user_id = ? AND user_role = 'consultant'", [consultantId]);
    await pool.query("DELETE FROM payments WHERE user_id = ? AND user_role = 'consultant'", [consultantId]);
    await pool.query("DELETE FROM projects WHERE id = ?", [projectId]);
    await pool.query("DELETE FROM leads WHERE id = ?", [leadId]);
    await pool.query("DELETE FROM consultants WHERE id = ?", [consultantId]);
    await pool.end();
  }
});
