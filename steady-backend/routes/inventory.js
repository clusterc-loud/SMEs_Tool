const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const pool = require('../db/pool');
const verifyToken = require('../middleware/auth');

// All routes protected by verifyToken
router.use(verifyToken);

// GET /api/inventory — return all items with computed is_low_stock
router.get('/', async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT *,
        (quantity <= reorder_threshold) AS is_low_stock
       FROM inventory
       WHERE user_id = $1 AND deleted_at IS NULL
       ORDER BY item_name ASC`,
      [req.user.user_id]
    );
    res.json(result.rows);
  } catch (err) {
    console.error('Get inventory error:', err.message);
    res.status(500).json({ error: 'Failed to fetch inventory.' });
  }
});

// GET /api/inventory/alerts/low-stock — only low-stock items, most critical first
router.get('/alerts/low-stock', async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT *,
        (quantity <= reorder_threshold) AS is_low_stock
       FROM inventory
       WHERE user_id = $1
         AND deleted_at IS NULL
         AND quantity <= reorder_threshold
       ORDER BY (quantity / NULLIF(reorder_threshold, 0)) ASC`,
      [req.user.user_id]
    );
    res.json(result.rows);
  } catch (err) {
    console.error('Get low-stock alerts error:', err.message);
    res.status(500).json({ error: 'Failed to fetch low-stock alerts.' });
  }
});

// POST /api/inventory — insert new item
router.post(
  '/',
  [body('item_name').notEmpty().withMessage('Item name is required')],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { item_name, quantity, unit, unit_cost, reorder_threshold } = req.body;

    try {
      const result = await pool.query(
        `INSERT INTO inventory (user_id, item_name, quantity, unit, unit_cost, reorder_threshold)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING *, (quantity <= reorder_threshold) AS is_low_stock`,
        [
          req.user.user_id,
          item_name,
          quantity || 0,
          unit || 'kg',
          unit_cost || 0,
          reorder_threshold || 5,
        ]
      );
      res.status(201).json(result.rows[0]);
    } catch (err) {
      console.error('Create inventory item error:', err.message);
      res.status(500).json({ error: 'Failed to create inventory item.' });
    }
  }
);

// POST /api/inventory/bulk — upsert array of items by item_name
router.post('/bulk', async (req, res) => {
  const { items } = req.body;

  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'Items array is required.' });
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const results = { inserted: 0, updated: 0, errors: 0 };

    for (const item of items) {
      if (!item.item_name) {
        results.errors++;
        continue;
      }

      try {
        // Check if item exists for this user
        const existing = await client.query(
          'SELECT item_id FROM inventory WHERE user_id = $1 AND item_name = $2 AND deleted_at IS NULL',
          [req.user.user_id, item.item_name]
        );

        if (existing.rows.length > 0) {
          // Update existing
          await client.query(
            `UPDATE inventory
             SET quantity = COALESCE($1, quantity),
                 unit = COALESCE($2, unit),
                 unit_cost = COALESCE($3, unit_cost),
                 reorder_threshold = COALESCE($4, reorder_threshold),
                 last_updated = NOW()
             WHERE item_id = $5`,
            [
              item.quantity,
              item.unit,
              item.unit_cost,
              item.reorder_threshold,
              existing.rows[0].item_id,
            ]
          );
          results.updated++;
        } else {
          // Insert new
          await client.query(
            `INSERT INTO inventory (user_id, item_name, quantity, unit, unit_cost, reorder_threshold)
             VALUES ($1, $2, $3, $4, $5, $6)`,
            [
              req.user.user_id,
              item.item_name,
              item.quantity || 0,
              item.unit || 'kg',
              item.unit_cost || 0,
              item.reorder_threshold || 5,
            ]
          );
          results.inserted++;
        }
      } catch (itemErr) {
        console.error('Bulk item error:', itemErr.message);
        results.errors++;
      }
    }

    await client.query('COMMIT');
    res.json(results);
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Bulk inventory error:', err.message);
    res.status(500).json({ error: 'Failed to process bulk inventory.' });
  } finally {
    client.release();
  }
});

// PUT /api/inventory/:id — update any field
router.put('/:id', async (req, res) => {
  const { item_name, quantity, unit, unit_cost, reorder_threshold } = req.body;

  try {
    const result = await pool.query(
      `UPDATE inventory
       SET item_name = COALESCE($1, item_name),
           quantity = COALESCE($2, quantity),
           unit = COALESCE($3, unit),
           unit_cost = COALESCE($4, unit_cost),
           reorder_threshold = COALESCE($5, reorder_threshold),
           last_updated = NOW()
       WHERE item_id = $6 AND user_id = $7 AND deleted_at IS NULL
       RETURNING *, (quantity <= reorder_threshold) AS is_low_stock`,
      [item_name, quantity, unit, unit_cost, reorder_threshold, req.params.id, req.user.user_id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Inventory item not found.' });
    }

    res.json(result.rows[0]);
  } catch (err) {
    console.error('Update inventory item error:', err.message);
    res.status(500).json({ error: 'Failed to update inventory item.' });
  }
});

// DELETE /api/inventory/:id — soft delete (set deleted_at)
router.delete('/:id', async (req, res) => {
  try {
    const result = await pool.query(
      `UPDATE inventory
       SET deleted_at = NOW()
       WHERE item_id = $1 AND user_id = $2 AND deleted_at IS NULL
       RETURNING *`,
      [req.params.id, req.user.user_id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Inventory item not found.' });
    }

    res.json({ message: 'Item deleted successfully.', item: result.rows[0] });
  } catch (err) {
    console.error('Delete inventory item error:', err.message);
    res.status(500).json({ error: 'Failed to delete inventory item.' });
  }
});

module.exports = router;
