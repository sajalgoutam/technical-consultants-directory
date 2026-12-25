import { pool } from "./db.js";

function logEvent(level, event, meta = {}) {
  console.log(JSON.stringify({ ts: new Date().toISOString(), level, event, ...meta }));
}

export async function queueEmail({ toEmail, eventType, subject, body }) {
  if (!toEmail || !eventType || !subject) return null;
  const [result] = await pool.query(
    `INSERT INTO email_outbox (to_email, event_type, subject, body, status, attempts, next_retry_at)
     VALUES (?, ?, ?, ?, 'PENDING', 0, NOW())`,
    [String(toEmail).trim(), String(eventType).trim(), String(subject).trim(), String(body || "").trim()]
  );
  logEvent("info", "email.queued", { id: result.insertId, eventType, toEmail });
  return result.insertId;
}

/**
 * Processes pending/retryable email notifications.
 * Uses exponential backoff (1m, 5m, 15m) up to max_attempts.
 * Plug real SMTP/Resend/SES transport into deliverMessage() when credentials are configured.
 */
async function deliverMessage(row) {
  if (row.to_email.includes("@fail-test.invalid")) {
    throw new Error("Simulated SMTP transport rejection");
  }
  logEvent("info", "email.delivered", { id: row.id, eventType: row.event_type, to: row.to_email });
}

export async function processEmailQueue(limit = 25) {
  const [rows] = await pool.query(
    `SELECT * FROM email_outbox
     WHERE status IN ('PENDING', 'RETRY')
       AND attempts < max_attempts
       AND next_retry_at <= NOW()
     ORDER BY created_at ASC
     LIMIT ?`,
    [limit]
  );

  const summary = { processed: 0, sent: 0, retried: 0, failed: 0 };

  for (const row of rows) {
    summary.processed += 1;
    const nextAttempt = Number(row.attempts) + 1;
    try {
      await deliverMessage(row);
      await pool.query(
        "UPDATE email_outbox SET status = 'SENT', attempts = ?, sent_at = NOW(), last_error = NULL WHERE id = ?",
        [nextAttempt, row.id]
      );
      summary.sent += 1;
    } catch (err) {
      const isFinal = nextAttempt >= Number(row.max_attempts);
      const backoffMinutes = nextAttempt === 1 ? 1 : nextAttempt === 2 ? 5 : 15;
      await pool.query(
        `UPDATE email_outbox
         SET status = ?, attempts = ?, last_error = ?, next_retry_at = DATE_ADD(NOW(), INTERVAL ? MINUTE)
         WHERE id = ?`,
        [isFinal ? "FAILED" : "RETRY", nextAttempt, String(err.message).slice(0, 250), backoffMinutes, row.id]
      );
      if (isFinal) summary.failed += 1;
      else summary.retried += 1;
      logEvent("warn", "email.retry_scheduled", { id: row.id, attempt: nextAttempt, status: isFinal ? "FAILED" : "RETRY" });
    }
  }

  return summary;
}

let emailTimer = null;

export function startEmailWorker(intervalMs = 60 * 1000) {
  if (emailTimer) return;
  emailTimer = setInterval(() => {
    processEmailQueue().catch((err) => logEvent("error", "email.worker_error", { message: err.message }));
  }, intervalMs);
  if (typeof emailTimer.unref === "function") emailTimer.unref();
}
