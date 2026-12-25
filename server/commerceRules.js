import crypto from "node:crypto";

export const USD_TO_INR_RATE = Number(process.env.USD_TO_INR_RATE) || 84;

export const CONSULTANT_TIERS = {
  Standard: {
    name: "Standard",
    minProjects: 0,
    maxProjects: 0,
    monthlyUsd: 0,
    yearlyUsd: 0,
    leadPriceUsd: 25,
  },
  Verified: {
    name: "Verified",
    minProjects: 1,
    maxProjects: 5,
    monthlyUsd: 29,
    yearlyUsd: 290,
    leadPriceUsd: 5,
  },
  Premium: {
    name: "Premium",
    minProjects: 6,
    maxProjects: 25,
    monthlyUsd: 59,
    yearlyUsd: 590,
    leadPriceUsd: 5,
  },
  "Exclusive Partner": {
    name: "Exclusive Partner",
    minProjects: 26,
    maxProjects: Infinity,
    monthlyUsd: 149,
    yearlyUsd: 1490,
    leadPriceUsd: 0,
  },
};

export const CLIENT_TIERS = {
  Free: {
    name: "Free",
    monthlyUsd: 0,
    yearlyUsd: 0,
    maxSimultaneousPosts: 1,
    postFeeUsd: 10,
    postValidityDays: 30,
    autoFeatured: false,
    maxMatches: 3,
  },
  Verified: {
    name: "Verified",
    monthlyUsd: 9,
    yearlyUsd: 90,
    maxSimultaneousPosts: 3,
    postFeeUsd: 0,
    postValidityDays: 60,
    autoFeatured: false,
    maxMatches: 3,
  },
  Business: {
    name: "Business",
    monthlyUsd: 29,
    yearlyUsd: 290,
    maxSimultaneousPosts: 10,
    postFeeUsd: 0,
    postValidityDays: 90,
    autoFeatured: true,
    maxMatches: 3,
  },
  Enterprise: {
    name: "Enterprise",
    monthlyUsd: 79,
    yearlyUsd: 790,
    maxSimultaneousPosts: Infinity,
    postFeeUsd: 0,
    postValidityDays: 120,
    autoFeatured: true,
    maxMatches: 5,
  },
};

export function normalizeConsultantPlan(rawPlan) {
  const p = String(rawPlan || "").trim().toLowerCase();
  if (p.includes("exclusive")) return "Exclusive Partner";
  if (p.includes("premium")) return "Premium";
  if (p.includes("verified")) return "Verified";
  return "Standard";
}

export function normalizeClientPlan(rawPlan) {
  const p = String(rawPlan || "").trim().toLowerCase();
  if (p.includes("enterprise")) return "Enterprise";
  if (p.includes("business")) return "Business";
  if (p.includes("verified")) return "Verified";
  return "Free";
}

export function getEligibleConsultantTier(completedProjects) {
  const count = Math.max(0, Number(completedProjects) || 0);
  if (count >= 26) return CONSULTANT_TIERS["Exclusive Partner"];
  if (count >= 6) return CONSULTANT_TIERS.Premium;
  if (count >= 1) return CONSULTANT_TIERS.Verified;
  return CONSULTANT_TIERS.Standard;
}

export function isConsultantEligibleForPlan(completedProjects, requestedPlan) {
  const normalized = normalizeConsultantPlan(requestedPlan);
  const tier = CONSULTANT_TIERS[normalized];
  if (!tier) return { eligible: false, reason: "Unknown consultant tier." };
  const count = Math.max(0, Number(completedProjects) || 0);
  if (count < tier.minProjects || count > tier.maxProjects) {
    const eligibleTier = getEligibleConsultantTier(count);
    const range = tier.maxProjects === Infinity ? `${tier.minProjects}+` : `${tier.minProjects}–${tier.maxProjects}`;
    return {
      eligible: false,
      normalized,
      eligibleTier: eligibleTier.name,
      reason: `Consultant with ${count} completed project(s) is eligible only for ${eligibleTier.name}. ${tier.name} requires ${range} completed projects.`,
    };
  }
  return { eligible: true, normalized, tier };
}

export function getLeadPriceUsd(consultantPlan, leadType = "STANDARD", isMatched = false) {
  if (String(leadType).toUpperCase() === "GET_MATCHED" || isMatched) {
    return 0;
  }
  const normalized = normalizeConsultantPlan(consultantPlan);
  return CONSULTANT_TIERS[normalized]?.leadPriceUsd ?? 25;
}

export function selectPaymentGateway(countryCode = "US") {
  const code = String(countryCode || "US").trim().toUpperCase();
  if (code === "IN" || code === "INDIA") {
    return { gateway: "RAZORPAY", currency: "INR", rate: USD_TO_INR_RATE };
  }
  return { gateway: "STRIPE", currency: "USD", rate: 1 };
}

export function convertUsdAmount(amountUsd, countryCode = "US") {
  const gw = selectPaymentGateway(countryCode);
  const converted = Math.round(Number(amountUsd) * gw.rate * 100) / 100;
  return { ...gw, amount: converted, amountUsd: Number(amountUsd) };
}

export function getRazorpayTestSecret() {
  return process.env.RAZORPAY_KEY_SECRET || "rzp_test_local_secret";
}

export function getStripeWebhookSecret() {
  return process.env.STRIPE_WEBHOOK_SECRET || "whsec_test_local_secret";
}

export function signRazorpayPayment(orderId, paymentId) {
  return crypto
    .createHmac("sha256", getRazorpayTestSecret())
    .update(`${orderId}|${paymentId}`)
    .digest("hex");
}

export function verifyRazorpaySignature(orderId, paymentId, signature) {
  if (!orderId || !paymentId || !signature) return false;
  const expected = signRazorpayPayment(orderId, paymentId);
  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(String(signature), "utf8");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export function signStripeWebhook(rawPayload, timestamp) {
  const body = typeof rawPayload === "string" ? rawPayload : JSON.stringify(rawPayload);
  const signedPayload = `${timestamp}.${body}`;
  return crypto
    .createHmac("sha256", getStripeWebhookSecret())
    .update(signedPayload)
    .digest("hex");
}

export function verifyStripeSignature(rawPayload, signatureHeader) {
  if (!signatureHeader) return false;
  const parts = Object.fromEntries(
    String(signatureHeader)
      .split(",")
      .map((kv) => kv.split("=").map((x) => x.trim()))
  );
  if (!parts.t || !parts.v1) return false;
  const expected = signStripeWebhook(rawPayload, parts.t);
  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(parts.v1, "utf8");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
