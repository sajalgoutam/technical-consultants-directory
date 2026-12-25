import { pool } from "./db.js";

/**
 * Runs subscription lifecycle automation:
 *  - 7-day expiry reminder notification
 *  - 1-day expiry reminder notification
 *  - Auto-downgrade expired paid subscriptions to Standard/Free preserving all user data
 */
export async function runSubscriptionLifecycleJob() {
  const summary = { reminded7d: 0, reminded1d: 0, downgraded: 0 };

  const conn = await pool.getConnection();
  try {
    // 1. 7-day reminders (expires between 1 day and 7 days from now)
    const [due7] = await conn.query(
      `SELECT * FROM subscriptions
       WHERE status = 'ACTIVE' AND plan_name NOT IN ('Standard', 'Free')
         AND expires_at IS NOT NULL
         AND expires_at > DATE_ADD(NOW(), INTERVAL 1 DAY)
         AND expires_at <= DATE_ADD(NOW(), INTERVAL 7 DAY)
         AND reminded_7d = 0`
    );

    for (const sub of due7) {
      await conn.query(
        "INSERT INTO notifications (user_role, user_id, type, message) VALUES (?, ?, 'EXPIRY_7D', ?)",
        [sub.user_role, sub.user_id, `Your ${sub.plan_name} subscription expires in 7 days or less. Renew to keep your benefits.`]
      );
      await conn.query("UPDATE subscriptions SET reminded_7d = 1 WHERE id = ?", [sub.id]);
      summary.reminded7d += 1;
    }

    // 2. 1-day reminders (expires within next 24h)
    const [due1] = await conn.query(
      `SELECT * FROM subscriptions
       WHERE status = 'ACTIVE' AND plan_name NOT IN ('Standard', 'Free')
         AND expires_at IS NOT NULL
         AND expires_at > NOW()
         AND expires_at <= DATE_ADD(NOW(), INTERVAL 1 DAY)
         AND reminded_1d = 0`
    );

    for (const sub of due1) {
      await conn.query(
        "INSERT INTO notifications (user_role, user_id, type, message) VALUES (?, ?, 'EXPIRY_1D', ?)",
        [sub.user_role, sub.user_id, `Urgent: Your ${sub.plan_name} subscription expires within 24 hours.`]
      );
      await conn.query("UPDATE subscriptions SET reminded_1d = 1 WHERE id = ?", [sub.id]);
      summary.reminded1d += 1;
    }

    // 3. Auto-downgrade expired subscriptions
    const [expired] = await conn.query(
      `SELECT * FROM subscriptions
       WHERE status IN ('ACTIVE', 'CANCELLED')
         AND plan_name NOT IN ('Standard', 'Free')
         AND expires_at IS NOT NULL
         AND expires_at <= NOW()`
    );

    for (const sub of expired) {
      const freePlan = sub.user_role === "consultant" ? "Standard" : "Free";
      await conn.beginTransaction();
      try {
        await conn.query(
          "UPDATE subscriptions SET plan_name = ?, status = 'EXPIRED_DOWNGRADED', expires_at = NULL WHERE id = ?",
          [freePlan, sub.id]
        );
        await conn.query(
          "INSERT INTO subscription_history (user_role, user_id, old_plan, new_plan, action, note) VALUES (?, ?, ?, ?, 'AUTO_DOWNGRADE', 'Expired without renewal payment')",
          [sub.user_role, sub.user_id, sub.plan_name, freePlan]
        );
        if (sub.user_role === "consultant") {
          await conn.query("UPDATE consultants SET plan = 'Standard' WHERE id = ?", [sub.user_id]);
        } else {
          await conn.query("UPDATE clients SET plan = 'Client Free' WHERE id = ?", [sub.user_id]);
        }
        await conn.query(
          "INSERT INTO notifications (user_role, user_id, type, message) VALUES (?, ?, 'AUTO_DOWNGRADE', ?)",
          [sub.user_role, sub.user_id, `Your ${sub.plan_name} plan expired and was downgraded to ${freePlan}. All profile data has been preserved.`]
        );
        await conn.commit();
        summary.downgraded += 1;
      } catch (err) {
        await conn.rollback();
        throw err;
      }
    }
  } finally {
    conn.release();
  }

  return summary;
}

let timerHandle = null;

export function startSubscriptionScheduler(intervalMs = 60 * 60 * 1000) {
  if (timerHandle) return;
  timerHandle = setInterval(() => {
    runSubscriptionLifecycleJob().catch((err) => {
      console.error("Subscription lifecycle job error:", err.message);
    });
  }, intervalMs);
  if (typeof timerHandle.unref === "function") timerHandle.unref();
}
