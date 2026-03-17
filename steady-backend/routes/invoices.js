const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const pool = require('../db/pool');
const verifyToken = require('../middleware/auth');
const cron = require('node-cron');

// ─── Helper: computeRiskScore ────────────────────────────────────
function computeRiskScore(invoice, customer) {
  let score = 0;
  const now = new Date();
  const dueDate = new Date(invoice.due_date);
  const daysOverdue = Math.max(0, Math.floor((now - dueDate) / (1000 * 60 * 60 * 24)));

  // Factor 1: Days overdue (×2, capped at 40)
  score += Math.min(daysOverdue * 2, 40);

  // Factor 2: Customer payment reliability
  const paymentScore = customer?.payment_score ?? 50;
  score += (1 - paymentScore / 100) * 30;

  // Factor 3: Invoice amount tier
  const amountDue = parseFloat(invoice.amount_due) || 0;
  if (amountDue > 50000) {
    score += 15;
  } else if (amountDue > 10000) {
    score += 8;
  } else {
    score += 3;
  }

  // Factor 4: No reminders sent but overdue beyond 3 days
  const reminderCount = invoice.reminder_count || 0;
  if (reminderCount === 0 && daysOverdue > 3) {
    score += 10;
  }

  // Cap at 100
  return Math.min(Math.round(score), 100);
}

// Helper: get risk label from score
function getRiskLabel(score) {
  if (score >= 70) return 'high';
  if (score >= 40) return 'medium';
  return 'low';
}

// All routes protected by verifyToken
router.use(verifyToken);

// GET /api/invoices — return all invoices with days_overdue and risk label
router.get('/', async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT i.*,
        c.name AS customer_name,
        c.payment_score,
        GREATEST(0, EXTRACT(DAY FROM NOW() - i.due_date)::INTEGER) AS days_overdue
       FROM invoices i
       LEFT JOIN customers c ON i.customer_id = c.customer_id
       WHERE i.user_id = $1
       ORDER BY i.created_at DESC`,
      [req.user.user_id]
    );

    const invoices = result.rows.map((inv) => ({
      ...inv,
      risk_label: getRiskLabel(inv.risk_score),
    }));

    res.json(invoices);
  } catch (err) {
    console.error('Get invoices error:', err.message);
    res.status(500).json({ error: 'Failed to fetch invoices.' });
  }
});

// GET /api/invoices/overdue — only overdue, sorted by days_overdue desc
router.get('/overdue', async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT i.*,
        c.name AS customer_name,
        c.payment_score,
        GREATEST(0, EXTRACT(DAY FROM NOW() - i.due_date)::INTEGER) AS days_overdue
       FROM invoices i
       LEFT JOIN customers c ON i.customer_id = c.customer_id
       WHERE i.user_id = $1 AND i.status = 'overdue'
       ORDER BY (NOW() - i.due_date) DESC`,
      [req.user.user_id]
    );

    const invoices = result.rows.map((inv) => ({
      ...inv,
      risk_label: getRiskLabel(inv.risk_score),
    }));

    res.json(invoices);
  } catch (err) {
    console.error('Get overdue invoices error:', err.message);
    res.status(500).json({ error: 'Failed to fetch overdue invoices.' });
  }
});

// GET /api/invoices/risk — all invoices sorted by risk_score desc
router.get('/risk', async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT i.*,
        c.name AS customer_name,
        c.payment_score,
        GREATEST(0, EXTRACT(DAY FROM NOW() - i.due_date)::INTEGER) AS days_overdue
       FROM invoices i
       LEFT JOIN customers c ON i.customer_id = c.customer_id
       WHERE i.user_id = $1
       ORDER BY i.risk_score DESC`,
      [req.user.user_id]
    );

    const invoices = result.rows.map((inv) => ({
      ...inv,
      risk_label: getRiskLabel(inv.risk_score),
    }));

    res.json(invoices);
  } catch (err) {
    console.error('Get risk invoices error:', err.message);
    res.status(500).json({ error: 'Failed to fetch invoices by risk.' });
  }
});

// POST /api/invoices — create invoice, auto-compute risk_score
router.post(
  '/',
  [
    body('customer_id').notEmpty().withMessage('Customer ID is required'),
    body('amount_due').isNumeric().withMessage('Amount due must be a number'),
    body('due_date').notEmpty().withMessage('Due date is required'),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { order_id, customer_id, amount_due, due_date } = req.body;

    try {
      // Get customer for risk score calculation
      const customerResult = await pool.query(
        'SELECT * FROM customers WHERE customer_id = $1',
        [customer_id]
      );
      const customer = customerResult.rows[0] || { payment_score: 50 };

      const invoiceData = { amount_due, due_date, reminder_count: 0 };
      const riskScore = computeRiskScore(invoiceData, customer);

      const result = await pool.query(
        `INSERT INTO invoices (user_id, order_id, customer_id, amount_due, due_date, risk_score)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING *`,
        [req.user.user_id, order_id || null, customer_id, amount_due, due_date, riskScore]
      );

      res.status(201).json({ ...result.rows[0], risk_label: getRiskLabel(riskScore) });
    } catch (err) {
      console.error('Create invoice error:', err.message);
      res.status(500).json({ error: 'Failed to create invoice.' });
    }
  }
);

// POST /api/invoices/:id/remind — increment reminder_count, update last_reminder_sent
router.post('/:id/remind', async (req, res) => {
  try {
    const result = await pool.query(
      `UPDATE invoices
       SET reminder_count = reminder_count + 1,
           last_reminder_sent = NOW()
       WHERE invoice_id = $1 AND user_id = $2
       RETURNING *`,
      [req.params.id, req.user.user_id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Invoice not found.' });
    }

    res.json({ message: 'Reminder sent.', invoice: result.rows[0] });
  } catch (err) {
    console.error('Send reminder error:', err.message);
    res.status(500).json({ error: 'Failed to send reminder.' });
  }
});

// POST /api/invoices/:id/pay — mark as paid
router.post('/:id/pay', async (req, res) => {
  try {
    const result = await pool.query(
      `UPDATE invoices
       SET status = 'paid', paid_at = NOW()
       WHERE invoice_id = $1 AND user_id = $2
       RETURNING *`,
      [req.params.id, req.user.user_id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Invoice not found.' });
    }

    res.json({ message: 'Invoice marked as paid.', invoice: result.rows[0] });
  } catch (err) {
    console.error('Mark paid error:', err.message);
    res.status(500).json({ error: 'Failed to mark invoice as paid.' });
  }
});

// ─── CRON JOB: Daily at 9 AM ────────────────────────────────────
// Updates overdue invoices and recomputes risk scores
cron.schedule('0 9 * * *', async () => {
  console.log('⏰ Running daily invoice CRON job...');
  try {
    // Mark invoices past due_date as overdue
    await pool.query(
      `UPDATE invoices
       SET status = 'overdue'
       WHERE status = 'pending' AND due_date < CURRENT_DATE`
    );

    // Recompute risk_score for all non-paid invoices
    const invoices = await pool.query(
      `SELECT i.*, c.payment_score
       FROM invoices i
       LEFT JOIN customers c ON i.customer_id = c.customer_id
       WHERE i.status != 'paid'`
    );

    for (const inv of invoices.rows) {
      const newScore = computeRiskScore(inv, { payment_score: inv.payment_score });
      await pool.query(
        'UPDATE invoices SET risk_score = $1 WHERE invoice_id = $2',
        [newScore, inv.invoice_id]
      );
    }

    console.log(`✅ CRON: Updated ${invoices.rows.length} invoice risk scores.`);
  } catch (err) {
    console.error('❌ CRON job error:', err.message);
  }
});

// Export computeRiskScore for use by other modules
module.exports = router;
module.exports.computeRiskScore = computeRiskScore;
