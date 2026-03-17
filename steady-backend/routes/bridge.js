const express = require('express');
const router = express.Router();
const multer = require('multer');
const XLSX = require('xlsx');
const path = require('path');
const pool = require('../db/pool');
const verifyToken = require('../middleware/auth');

// All routes protected by verifyToken
router.use(verifyToken);

// ─── Multer Configuration ───────────────────────────────────────
const storage = multer.memoryStorage();

const fileFilter = (req, file, cb) => {
  const allowedExtensions = ['.xlsx', '.xls', '.csv'];
  const ext = path.extname(file.originalname).toLowerCase();
  if (allowedExtensions.includes(ext)) {
    cb(null, true);
  } else {
    cb(new Error('Only .xlsx, .xls, and .csv files are allowed.'), false);
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
});

// ─── Unit Normalization Map ─────────────────────────────────────
function normalizeUnit(raw) {
  if (!raw) return 'kg';
  const val = raw.toString().toLowerCase().trim();

  // kg variants
  if (['kg', 'kilogram', 'kilograms', 'kilo', 'kilos'].includes(val)) return 'kg';
  // litre variants
  if (['litre', 'litres', 'liter', 'liters', 'ltr', 'l'].includes(val)) return 'litre';
  // pcs variants
  if (['pcs', 'piece', 'pieces', 'nos', 'no', 'numbers', 'units'].includes(val)) return 'pcs';

  return val; // Keep original if no match
}

// POST /api/bridge/upload — parse file and return preview
router.post('/upload', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded.' });
    }

    const ext = path.extname(req.file.originalname).toLowerCase();

    // Parse the file using xlsx
    const workbook = XLSX.read(req.file.buffer, { type: 'buffer' });
    const sheetName = workbook.SheetNames[0];
    const sheet = workbook.Sheets[sheetName];
    const data = XLSX.utils.sheet_to_json(sheet, { defval: '' });

    if (data.length === 0) {
      return res.status(400).json({ error: 'File is empty or has no readable data.' });
    }

    const headers = Object.keys(data[0]);
    const sampleRows = data.slice(0, 5);
    const totalRows = data.length;

    // Store upload record in bridge_uploads
    const uploadResult = await pool.query(
      `INSERT INTO bridge_uploads (user_id, filename, file_type, total_rows, status)
       VALUES ($1, $2, $3, $4, 'processing')
       RETURNING upload_id`,
      [req.user.user_id, req.file.originalname, ext.replace('.', ''), totalRows]
    );

    // Store the parsed data temporarily in memory (attach to the upload record via JSONB)
    // In production, you'd store the file or parsed data in a blob store
    await pool.query(
      `UPDATE bridge_uploads SET column_mappings = $1 WHERE upload_id = $2`,
      [JSON.stringify({ _raw_data: data }), uploadResult.rows[0].upload_id]
    );

    res.json({
      headers,
      sample_rows: sampleRows,
      total_rows: totalRows,
      upload_id: uploadResult.rows[0].upload_id,
    });
  } catch (err) {
    console.error('Bridge upload error:', err.message);
    res.status(500).json({ error: 'Failed to process file upload.' });
  }
});

// POST /api/bridge/import — apply mappings and clean data
router.post('/import', async (req, res) => {
  const { upload_id, mappings } = req.body;

  if (!upload_id || !mappings) {
    return res.status(400).json({ error: 'upload_id and mappings are required.' });
  }

  try {
    // Get the upload record with raw data
    const uploadRecord = await pool.query(
      'SELECT * FROM bridge_uploads WHERE upload_id = $1 AND user_id = $2',
      [upload_id, req.user.user_id]
    );

    if (uploadRecord.rows.length === 0) {
      return res.status(404).json({ error: 'Upload record not found.' });
    }

    const rawData = uploadRecord.rows[0].column_mappings?._raw_data;
    if (!rawData || !Array.isArray(rawData)) {
      return res.status(400).json({ error: 'No data found for this upload.' });
    }

    // Build reverse mapping: system_field → excel_column
    const fieldMap = {};
    for (const [excelCol, systemField] of Object.entries(mappings)) {
      if (systemField && systemField !== 'skip') {
        fieldMap[systemField] = excelCol;
      }
    }

    let cleanedRows = 0;
    let errorRows = 0;
    const inventoryItems = [];
    const customerRecords = [];

    for (const row of rawData) {
      // Map the row to system fields
      const mapped = {};
      for (const [systemField, excelCol] of Object.entries(fieldMap)) {
        mapped[systemField] = row[excelCol];
      }

      // (1) Remove rows where all mapped fields are empty
      const allEmpty = Object.values(mapped).every(
        (v) => v === '' || v === null || v === undefined
      );
      if (allEmpty) {
        errorRows++;
        continue;
      }

      try {
        // Check if this row has inventory fields
        if (mapped.item_name && mapped.item_name.toString().trim()) {
          // (2) Normalize unit values
          const unit = normalizeUnit(mapped.unit);
          // (3) Parse quantity and unit_cost as floats
          const quantity = parseFloat(mapped.quantity) || 0;
          const unitCost = parseFloat(mapped.unit_cost) || 0;

          inventoryItems.push({
            item_name: mapped.item_name.toString().trim(),
            quantity,
            unit,
            unit_cost: unitCost,
          });
          cleanedRows++;
        }

        // Check if this row has customer fields
        if (mapped.customer_name && mapped.customer_name.toString().trim()) {
          customerRecords.push({
            name: mapped.customer_name.toString().trim(),
            phone: mapped.customer_phone ? mapped.customer_phone.toString().trim() : null,
          });
          cleanedRows++;
        }

        // If no matching fields, count as error
        if (
          (!mapped.item_name || !mapped.item_name.toString().trim()) &&
          (!mapped.customer_name || !mapped.customer_name.toString().trim())
        ) {
          errorRows++;
        }
      } catch (rowErr) {
        errorRows++;
      }
    }

    // (4) Write valid inventory records via bulk upsert
    if (inventoryItems.length > 0) {
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        for (const item of inventoryItems) {
          const existing = await client.query(
            'SELECT item_id FROM inventory WHERE user_id = $1 AND item_name = $2 AND deleted_at IS NULL',
            [req.user.user_id, item.item_name]
          );

          if (existing.rows.length > 0) {
            await client.query(
              `UPDATE inventory SET quantity = $1, unit = $2, unit_cost = $3, last_updated = NOW()
               WHERE item_id = $4`,
              [item.quantity, item.unit, item.unit_cost, existing.rows[0].item_id]
            );
          } else {
            await client.query(
              `INSERT INTO inventory (user_id, item_name, quantity, unit, unit_cost)
               VALUES ($1, $2, $3, $4, $5)`,
              [req.user.user_id, item.item_name, item.quantity, item.unit, item.unit_cost]
            );
          }
        }
        await client.query('COMMIT');
      } catch (bulkErr) {
        await client.query('ROLLBACK');
        console.error('Bulk inventory import error:', bulkErr.message);
      } finally {
        client.release();
      }
    }

    // Write valid customer records
    if (customerRecords.length > 0) {
      for (const cust of customerRecords) {
        try {
          await pool.query(
            `INSERT INTO customers (user_id, name, phone)
             VALUES ($1, $2, $3)
             ON CONFLICT DO NOTHING`,
            [req.user.user_id, cust.name, cust.phone]
          );
        } catch (custErr) {
          console.error('Customer import error:', custErr.message);
        }
      }
    }

    // Update bridge_uploads record
    await pool.query(
      `UPDATE bridge_uploads
       SET total_rows = $1, cleaned_rows = $2, error_rows = $3,
           status = 'completed',
           column_mappings = $4
       WHERE upload_id = $5`,
      [rawData.length, cleanedRows, errorRows, JSON.stringify(mappings), upload_id]
    );

    res.json({
      message: 'Import completed.',
      total_rows: rawData.length,
      cleaned_rows: cleanedRows,
      error_rows: errorRows,
      inventory_items_processed: inventoryItems.length,
      customers_processed: customerRecords.length,
    });
  } catch (err) {
    console.error('Bridge import error:', err.message);

    // Mark as failed
    await pool.query(
      `UPDATE bridge_uploads SET status = 'failed' WHERE upload_id = $1`,
      [upload_id]
    ).catch(() => {});

    res.status(500).json({ error: 'Failed to process import.' });
  }
});

module.exports = router;
