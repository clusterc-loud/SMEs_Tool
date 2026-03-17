const express = require('express');
const router = express.Router();
const pool = require('../db/pool');
const verifyToken = require('../middleware/auth');

// All routes protected by verifyToken
router.use(verifyToken);

// GET /api/analytics/summary
router.get('/summary', async (req, res) => {
  try {
    const userId = req.user.user_id;

    // Total revenue this month (from paid invoices)
    const revenueResult = await pool.query(
      `SELECT COALESCE(SUM(amount_due), 0) AS total_revenue_this_month
       FROM invoices
       WHERE user_id = $1
         AND status = 'paid'
         AND EXTRACT(MONTH FROM paid_at) = EXTRACT(MONTH FROM NOW())
         AND EXTRACT(YEAR FROM paid_at) = EXTRACT(YEAR FROM NOW())`,
      [userId]
    );

    // Pending amount
    const pendingResult = await pool.query(
      `SELECT COALESCE(SUM(amount_due), 0) AS pending_amount
       FROM invoices
       WHERE user_id = $1 AND status = 'pending'`,
      [userId]
    );

    // Overdue amount
    const overdueResult = await pool.query(
      `SELECT COALESCE(SUM(amount_due), 0) AS overdue_amount
       FROM invoices
       WHERE user_id = $1 AND status = 'overdue'`,
      [userId]
    );

    // Low stock count
    const lowStockResult = await pool.query(
      `SELECT COUNT(*) AS low_stock_count
       FROM inventory
       WHERE user_id = $1
         AND deleted_at IS NULL
         AND quantity <= reorder_threshold`,
      [userId]
    );

    // Orders this month
    const ordersResult = await pool.query(
      `SELECT COUNT(*) AS orders_this_month
       FROM orders
       WHERE user_id = $1
         AND EXTRACT(MONTH FROM created_at) = EXTRACT(MONTH FROM NOW())
         AND EXTRACT(YEAR FROM created_at) = EXTRACT(YEAR FROM NOW())`,
      [userId]
    );

    res.json({
      total_revenue_this_month: parseFloat(revenueResult.rows[0].total_revenue_this_month),
      pending_amount: parseFloat(pendingResult.rows[0].pending_amount),
      overdue_amount: parseFloat(overdueResult.rows[0].overdue_amount),
      low_stock_count: parseInt(lowStockResult.rows[0].low_stock_count),
      orders_this_month: parseInt(ordersResult.rows[0].orders_this_month),
    });
  } catch (err) {
    console.error('Analytics summary error:', err.message);
    res.status(500).json({ error: 'Failed to fetch analytics summary.' });
  }
});

// GET /api/analytics/cashflow/prediction
// Returns 4 weekly objects for the next 30 days
router.get('/cashflow/prediction', async (req, res) => {
  try {
    const userId = req.user.user_id;
    const weeks = [];

    for (let i = 0; i < 4; i++) {
      const weekStart = new Date();
      weekStart.setDate(weekStart.getDate() + i * 7);
      const weekEnd = new Date();
      weekEnd.setDate(weekEnd.getDate() + (i + 1) * 7);

      const result = await pool.query(
        `SELECT
          COALESCE(SUM(amount_due), 0) AS expected_inflow,
          COUNT(*) AS invoice_count
         FROM invoices
         WHERE user_id = $1
           AND status IN ('pending', 'overdue')
           AND due_date >= $2
           AND due_date < $3`,
        [userId, weekStart.toISOString(), weekEnd.toISOString()]
      );

      weeks.push({
        week: `Week ${i + 1}`,
        expected_inflow: parseFloat(result.rows[0].expected_inflow),
        invoice_count: parseInt(result.rows[0].invoice_count),
      });
    }

    res.json(weeks);
  } catch (err) {
    console.error('Cashflow prediction error:', err.message);
    res.status(500).json({ error: 'Failed to fetch cashflow prediction.' });
  }
});

// GET /api/analytics/sales/trends
// Monthly revenue for last 6 months from paid invoices
router.get('/sales/trends', async (req, res) => {
  try {
    const userId = req.user.user_id;

    const result = await pool.query(
      `SELECT
        TO_CHAR(paid_at, 'Mon') AS month,
        EXTRACT(MONTH FROM paid_at) AS month_num,
        EXTRACT(YEAR FROM paid_at) AS year,
        COALESCE(SUM(amount_due), 0) AS revenue
       FROM invoices
       WHERE user_id = $1
         AND status = 'paid'
         AND paid_at >= NOW() - INTERVAL '6 months'
       GROUP BY TO_CHAR(paid_at, 'Mon'), EXTRACT(MONTH FROM paid_at), EXTRACT(YEAR FROM paid_at)
       ORDER BY year ASC, month_num ASC`,
      [userId]
    );

    const trends = result.rows.map((row) => ({
      month: row.month,
      revenue: parseFloat(row.revenue),
    }));

    res.json(trends);
  } catch (err) {
    console.error('Sales trends error:', err.message);
    res.status(500).json({ error: 'Failed to fetch sales trends.' });
  }
});

// GET /api/analytics/customers/risk
// Top 10 customers sorted by payment_score ascending (most risky first)
router.get('/customers/risk', async (req, res) => {
  try {
    const userId = req.user.user_id;

    const result = await pool.query(
      `SELECT
        c.customer_id,
        c.name,
        c.phone,
        c.payment_score,
        COALESCE(SUM(i.amount_due), 0) AS total_outstanding
       FROM customers c
       LEFT JOIN invoices i ON c.customer_id = i.customer_id AND i.status IN ('pending', 'overdue')
       WHERE c.user_id = $1
       GROUP BY c.customer_id, c.name, c.phone, c.payment_score
       ORDER BY c.payment_score ASC
       LIMIT 10`,
      [userId]
    );

    const customers = result.rows.map((row) => ({
      ...row,
      total_outstanding: parseFloat(row.total_outstanding),
    }));

    res.json(customers);
  } catch (err) {
    console.error('Customer risk error:', err.message);
    res.status(500).json({ error: 'Failed to fetch customer risk data.' });
  }
});

module.exports = router;
