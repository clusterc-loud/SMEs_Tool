const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const pool = require('../db/pool');
const verifyToken = require('../middleware/auth');

// All routes protected by verifyToken
router.use(verifyToken);

// GET /api/orders — list orders with optional ?status= & ?customer_id= filters
router.get('/', async (req, res) => {
  try {
    const { status, customer_id } = req.query;
    let query = 'SELECT o.*, c.name AS customer_name FROM orders o LEFT JOIN customers c ON o.customer_id = c.customer_id WHERE o.user_id = $1';
    const params = [req.user.user_id];
    let paramIndex = 2;

    if (status) {
      query += ` AND o.status = $${paramIndex}`;
      params.push(status);
      paramIndex++;
    }

    if (customer_id) {
      query += ` AND o.customer_id = $${paramIndex}`;
      params.push(customer_id);
      paramIndex++;
    }

    query += ' ORDER BY o.created_at DESC';

    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (err) {
    console.error('Get orders error:', err.message);
    res.status(500).json({ error: 'Failed to fetch orders.' });
  }
});

// POST /api/orders — create a new order with status "confirmed"
router.post(
  '/',
  [
    body('customer_id').notEmpty().withMessage('Customer ID is required'),
    body('total_amount').isNumeric().withMessage('Total amount must be a number'),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { customer_id, total_amount, notes, delivery_date, items } = req.body;

    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      // Create order
      const orderResult = await client.query(
        `INSERT INTO orders (user_id, customer_id, total_amount, notes, delivery_date, status)
         VALUES ($1, $2, $3, $4, $5, 'confirmed')
         RETURNING *`,
        [req.user.user_id, customer_id, total_amount, notes || null, delivery_date || null]
      );

      const order = orderResult.rows[0];

      // Update customer's total_orders count
      await client.query(
        'UPDATE customers SET total_orders = total_orders + 1 WHERE customer_id = $1',
        [customer_id]
      );

      await client.query('COMMIT');

      res.status(201).json(order);
    } catch (err) {
      await client.query('ROLLBACK');
      console.error('Create order error:', err.message);
      res.status(500).json({ error: 'Failed to create order.' });
    } finally {
      client.release();
    }
  }
);

// PATCH /api/orders/:id/status — update order status
router.patch(
  '/:id/status',
  [body('status').notEmpty().withMessage('Status is required')],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { status } = req.body;

    try {
      const result = await pool.query(
        `UPDATE orders
         SET status = $1, updated_at = NOW()
         WHERE order_id = $2 AND user_id = $3
         RETURNING *`,
        [status, req.params.id, req.user.user_id]
      );

      if (result.rows.length === 0) {
        return res.status(404).json({ error: 'Order not found.' });
      }

      res.json(result.rows[0]);
    } catch (err) {
      console.error('Update order status error:', err.message);
      res.status(500).json({ error: 'Failed to update order status.' });
    }
  }
);

// GET /api/orders/:id — full order detail
router.get('/:id', async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT o.*, c.name AS customer_name, c.phone AS customer_phone, c.email AS customer_email
       FROM orders o
       LEFT JOIN customers c ON o.customer_id = c.customer_id
       WHERE o.order_id = $1 AND o.user_id = $2`,
      [req.params.id, req.user.user_id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Order not found.' });
    }

    res.json(result.rows[0]);
  } catch (err) {
    console.error('Get order error:', err.message);
    res.status(500).json({ error: 'Failed to fetch order.' });
  }
});

module.exports = router;
