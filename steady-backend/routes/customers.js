const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const pool = require('../db/pool');
const verifyToken = require('../middleware/auth');

// All routes protected by verifyToken
router.use(verifyToken);

// GET /api/customers — return all customers for the user, ordered by name
router.get('/', async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM customers WHERE user_id = $1 ORDER BY name ASC',
      [req.user.user_id]
    );
    res.json(result.rows);
  } catch (err) {
    console.error('Get customers error:', err.message);
    res.status(500).json({ error: 'Failed to fetch customers.' });
  }
});

// POST /api/customers — create a new customer
router.post(
  '/',
  [body('name').notEmpty().withMessage('Customer name is required')],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { name, phone, email } = req.body;

    try {
      const result = await pool.query(
        `INSERT INTO customers (user_id, name, phone, email)
         VALUES ($1, $2, $3, $4)
         RETURNING *`,
        [req.user.user_id, name, phone || null, email || null]
      );
      res.status(201).json(result.rows[0]);
    } catch (err) {
      console.error('Create customer error:', err.message);
      res.status(500).json({ error: 'Failed to create customer.' });
    }
  }
);

// GET /api/customers/:id — return single customer
router.get('/:id', async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM customers WHERE customer_id = $1 AND user_id = $2',
      [req.params.id, req.user.user_id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Customer not found.' });
    }

    res.json(result.rows[0]);
  } catch (err) {
    console.error('Get customer error:', err.message);
    res.status(500).json({ error: 'Failed to fetch customer.' });
  }
});

// PUT /api/customers/:id — update name, phone, email
router.put('/:id', async (req, res) => {
  const { name, phone, email } = req.body;

  try {
    const result = await pool.query(
      `UPDATE customers
       SET name = COALESCE($1, name),
           phone = COALESCE($2, phone),
           email = COALESCE($3, email)
       WHERE customer_id = $4 AND user_id = $5
       RETURNING *`,
      [name, phone, email, req.params.id, req.user.user_id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Customer not found.' });
    }

    res.json(result.rows[0]);
  } catch (err) {
    console.error('Update customer error:', err.message);
    res.status(500).json({ error: 'Failed to update customer.' });
  }
});

module.exports = router;
