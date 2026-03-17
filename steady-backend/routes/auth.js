const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { body, validationResult } = require('express-validator');
const pool = require('../db/pool');

// POST /api/auth/register
router.post(
  '/register',
  [
    body('business_name').notEmpty().withMessage('Business name is required'),
    body('phone_number').notEmpty().withMessage('Phone number is required'),
    body('preferred_language').optional().isIn(['en', 'hi', 'ta', 'te', 'bn']),
    body('pin')
      .optional()
      .isLength({ min: 4, max: 6 })
      .withMessage('PIN must be 4-6 digits'),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { business_name, phone_number, preferred_language = 'en', pin } = req.body;

    try {
      // Check if phone number already exists
      const existingUser = await pool.query(
        'SELECT user_id FROM users WHERE phone_number = $1',
        [phone_number]
      );

      if (existingUser.rows.length > 0) {
        return res.status(409).json({ error: 'Phone number already registered.' });
      }

      // Hash the PIN (default: "1234" if not provided)
      const pinToHash = pin || '1234';
      const salt = await bcrypt.genSalt(10);
      const pin_hash = await bcrypt.hash(pinToHash, salt);

      // Insert new user
      const result = await pool.query(
        `INSERT INTO users (business_name, phone_number, pin_hash, preferred_language)
         VALUES ($1, $2, $3, $4)
         RETURNING user_id, business_name, phone_number, preferred_language, created_at`,
        [business_name, phone_number, pin_hash, preferred_language]
      );

      const user = result.rows[0];

      // Generate JWT (expires in 7 days)
      const token = jwt.sign(
        { user_id: user.user_id, business_name: user.business_name },
        process.env.JWT_SECRET,
        { expiresIn: '7d' }
      );

      res.status(201).json({
        message: 'User registered successfully',
        token,
        user: {
          user_id: user.user_id,
          business_name: user.business_name,
          phone_number: user.phone_number,
          preferred_language: user.preferred_language,
        },
      });
    } catch (err) {
      console.error('Registration error:', err.message);
      res.status(500).json({ error: 'Server error during registration.' });
    }
  }
);

// POST /api/auth/login
router.post(
  '/login',
  [
    body('phone_number').notEmpty().withMessage('Phone number is required'),
    body('pin').notEmpty().withMessage('PIN is required'),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { phone_number, pin } = req.body;

    try {
      // Find user by phone number
      const result = await pool.query(
        'SELECT user_id, business_name, phone_number, pin_hash, preferred_language FROM users WHERE phone_number = $1',
        [phone_number]
      );

      if (result.rows.length === 0) {
        return res.status(401).json({ error: 'Invalid phone number or PIN.' });
      }

      const user = result.rows[0];

      // Verify PIN
      const isValidPin = await bcrypt.compare(pin, user.pin_hash);
      if (!isValidPin) {
        return res.status(401).json({ error: 'Invalid phone number or PIN.' });
      }

      // Generate JWT (expires in 7 days)
      const token = jwt.sign(
        { user_id: user.user_id, business_name: user.business_name },
        process.env.JWT_SECRET,
        { expiresIn: '7d' }
      );

      res.json({
        message: 'Login successful',
        token,
        user: {
          user_id: user.user_id,
          business_name: user.business_name,
          phone_number: user.phone_number,
          preferred_language: user.preferred_language,
        },
      });
    } catch (err) {
      console.error('Login error:', err.message);
      res.status(500).json({ error: 'Server error during login.' });
    }
  }
);

module.exports = router;
