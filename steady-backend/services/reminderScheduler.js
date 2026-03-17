const cron = require('node-cron');
const pool = require('../db/pool');

// ─── Mock Notification Sender ───────────────────────────────────
async function sendReminder(invoice, type) {
  console.log(
    `📧 REMINDER SENT: [${type}] to customer [${invoice.customer_name}] ` +
    `for invoice [${invoice.invoice_id}] amount [₹${invoice.amount_due}]`
  );

  // In production, this would call email/SMS APIs via nodemailer or Twilio
  // For MVP, we just log to console

  try {
    // Log to reminders_log table
    await pool.query(
      `INSERT INTO reminders_log (invoice_id, type, channel)
       VALUES ($1, $2, 'console')`,
      [invoice.invoice_id, type]
    );

    // Increment reminder_count and update last_reminder_sent
    await pool.query(
      `UPDATE invoices
       SET reminder_count = reminder_count + 1,
           last_reminder_sent = NOW()
       WHERE invoice_id = $1`,
      [invoice.invoice_id]
    );
  } catch (err) {
    console.error('Failed to log reminder:', err.message);
  }
}

// ─── Schedule Reminders ─────────────────────────────────────────
function scheduleReminders() {
  // Run every day at 9:00 AM
  cron.schedule('0 9 * * *', async () => {
    console.log('⏰ Running daily reminder scheduler...');

    try {
      // Query all non-paid invoices with customer info
      const result = await pool.query(
        `SELECT i.*, c.name AS customer_name
         FROM invoices i
         LEFT JOIN customers c ON i.customer_id = c.customer_id
         WHERE i.status != 'paid'`
      );

      const today = new Date();
      today.setHours(0, 0, 0, 0);

      let remindersSent = 0;

      for (const invoice of result.rows) {
        const dueDate = new Date(invoice.due_date);
        dueDate.setHours(0, 0, 0, 0);

        const diffDays = Math.round((today - dueDate) / (1000 * 60 * 60 * 24));

        // D-2: due_date is 2 days from now → pre-due reminder
        if (diffDays === -2) {
          await sendReminder(invoice, 'pre-due reminder');
          remindersSent++;
        }

        // D+1: due_date was 1 day ago → first overdue notice
        if (diffDays === 1) {
          await sendReminder(invoice, 'first overdue notice');
          remindersSent++;
        }

        // D+7: due_date was 7 days ago → escalated reminder
        if (diffDays === 7) {
          await sendReminder(invoice, 'escalated reminder');
          remindersSent++;
        }

        // D+15: due_date was 15 days ago → final notice + risk_score += 10
        if (diffDays === 15) {
          await sendReminder(invoice, 'final notice');

          // Increase risk_score by 10, capped at 100
          await pool.query(
            `UPDATE invoices
             SET risk_score = LEAST(risk_score + 10, 100)
             WHERE invoice_id = $1`,
            [invoice.invoice_id]
          );

          remindersSent++;
        }
      }

      console.log(`✅ Reminder scheduler completed: ${remindersSent} reminders sent.`);
    } catch (err) {
      console.error('❌ Reminder scheduler error:', err.message);
    }
  });

  console.log('📅 Reminder scheduler initialized (daily at 9:00 AM)');
}

module.exports = { scheduleReminders };
