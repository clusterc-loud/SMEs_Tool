const express = require('express');
const router = express.Router();
const pool = require('../db/pool');
const verifyToken = require('../middleware/auth');

// All routes protected by verifyToken
router.use(verifyToken);

// ─── Keyword Sets for Intent Classification ─────────────────────
const INTENTS = {
  en: {
    SHOW_INVOICES: ['invoice', 'pending', 'overdue', 'unpaid', 'invoices', 'payment due', 'bills'],
    SHOW_ORDERS: ['order', 'orders', 'shipment', 'shipments', 'delivery'],
    SHOW_INVENTORY: ['stock', 'inventory', 'item', 'low stock', 'items', 'supply'],
    CASH_FLOW: ['cash', 'receive', 'week', 'income', 'money', 'cash flow', 'cashflow', 'revenue'],
    CREATE_ORDER: ['schedule', 'create order', 'new order', 'place order', 'add order'],
  },
  hi: {
    SHOW_INVOICES: ['बिल', 'बकाया', 'भुगतान', 'इनवॉइस', 'पेंडिंग', 'अनपेड'],
    SHOW_ORDERS: ['ऑर्डर', 'आर्डर', 'शिपमेंट', 'डिलीवरी'],
    SHOW_INVENTORY: ['स्टॉक', 'इन्वेंटरी', 'सामान', 'माल', 'कम स्टॉक'],
    CASH_FLOW: ['पैसा', 'कैश', 'आमदनी', 'इनकम', 'हफ्ता', 'राशि'],
    CREATE_ORDER: ['नया ऑर्डर', 'ऑर्डर बनाओ', 'ऑर्डर करो'],
  },
};

// ─── Local Intent Classifier ────────────────────────────────────
function parseIntent(message, language = 'en') {
  const msg = message.toLowerCase().trim();
  const intentSet = INTENTS[language] || INTENTS.en;

  // Check multi-word phrases first, then single words
  for (const [intent, keywords] of Object.entries(intentSet)) {
    for (const keyword of keywords) {
      if (msg.includes(keyword.toLowerCase())) {
        return intent;
      }
    }
  }

  return 'UNKNOWN';
}

// POST /api/chatbot/message
router.post('/message', async (req, res) => {
  const { message, language = 'en' } = req.body;

  if (!message || !message.trim()) {
    return res.status(400).json({ error: 'Message is required.' });
  }

  const intent = parseIntent(message, language);
  const userId = req.user.user_id;
  const isHindi = language === 'hi';

  try {
    let reply_text = '';
    let data = [];
    let suggestions = [];

    switch (intent) {
      case 'SHOW_INVOICES': {
        const result = await pool.query(
          `SELECT i.*, c.name AS customer_name,
            GREATEST(0, EXTRACT(DAY FROM NOW() - i.due_date)::INTEGER) AS days_overdue
           FROM invoices i
           LEFT JOIN customers c ON i.customer_id = c.customer_id
           WHERE i.user_id = $1 AND i.status IN ('pending', 'overdue')
           ORDER BY i.due_date ASC
           LIMIT 5`,
          [userId]
        );
        data = result.rows;

        if (data.length === 0) {
          reply_text = isHindi
            ? 'आपके कोई पेंडिंग या ओवरड्यू इनवॉइस नहीं हैं। 🎉'
            : 'You have no pending or overdue invoices. 🎉';
        } else {
          const totalAmount = data.reduce((sum, inv) => sum + parseFloat(inv.amount_due), 0);
          reply_text = isHindi
            ? `आपके ${data.length} पेंडिंग/ओवरड्यू इनवॉइस हैं, कुल ₹${totalAmount.toLocaleString('en-IN')}`
            : `You have ${data.length} pending/overdue invoices totaling ₹${totalAmount.toLocaleString('en-IN')}`;
        }
        suggestions = isHindi
          ? ['ओवरड्यू इनवॉइस दिखाओ', 'स्टॉक चेक करो', 'कैश फ्लो']
          : ['Check overdue invoices', 'View inventory', 'Cash flow this week'];
        break;
      }

      case 'SHOW_ORDERS': {
        const result = await pool.query(
          `SELECT o.*, c.name AS customer_name
           FROM orders o
           LEFT JOIN customers c ON o.customer_id = c.customer_id
           WHERE o.user_id = $1
           ORDER BY o.created_at DESC
           LIMIT 5`,
          [userId]
        );
        data = result.rows;

        if (data.length === 0) {
          reply_text = isHindi
            ? 'अभी कोई ऑर्डर नहीं है।'
            : 'No orders found.';
        } else {
          reply_text = isHindi
            ? `आपके हाल के ${data.length} ऑर्डर यहाँ हैं:`
            : `Here are your ${data.length} most recent orders:`;
        }
        suggestions = isHindi
          ? ['नया ऑर्डर बनाओ', 'इनवॉइस दिखाओ', 'स्टॉक चेक करो']
          : ['Create new order', 'Check invoices', 'View inventory'];
        break;
      }

      case 'SHOW_INVENTORY': {
        const result = await pool.query(
          `SELECT *, (quantity <= reorder_threshold) AS is_low_stock
           FROM inventory
           WHERE user_id = $1 AND deleted_at IS NULL
           ORDER BY (quantity / NULLIF(reorder_threshold, 0)) ASC
           LIMIT 5`,
          [userId]
        );
        data = result.rows;

        const lowStockCount = data.filter((item) => item.is_low_stock).length;

        if (data.length === 0) {
          reply_text = isHindi
            ? 'आपकी इन्वेंटरी खाली है।'
            : 'Your inventory is empty.';
        } else if (lowStockCount > 0) {
          reply_text = isHindi
            ? `⚠️ ${lowStockCount} आइटम कम स्टॉक में हैं:`
            : `⚠️ ${lowStockCount} items are running low on stock:`;
        } else {
          reply_text = isHindi
            ? 'सभी आइटम स्टॉक में हैं। ✅'
            : 'All items are well stocked. ✅';
        }
        suggestions = isHindi
          ? ['इनवॉइस दिखाओ', 'ऑर्डर दिखाओ', 'कैश फ्लो']
          : ['Check invoices', 'Show orders', 'Cash flow this week'];
        break;
      }

      case 'CASH_FLOW': {
        // Compute 4-week cashflow prediction
        const weeks = [];
        for (let i = 0; i < 4; i++) {
          const weekStart = new Date();
          weekStart.setDate(weekStart.getDate() + i * 7);
          const weekEnd = new Date();
          weekEnd.setDate(weekEnd.getDate() + (i + 1) * 7);

          const result = await pool.query(
            `SELECT COALESCE(SUM(amount_due), 0) AS expected_inflow, COUNT(*) AS invoice_count
             FROM invoices
             WHERE user_id = $1 AND status IN ('pending', 'overdue')
               AND due_date >= $2 AND due_date < $3`,
            [userId, weekStart.toISOString(), weekEnd.toISOString()]
          );

          weeks.push({
            week: `Week ${i + 1}`,
            expected_inflow: parseFloat(result.rows[0].expected_inflow),
            invoice_count: parseInt(result.rows[0].invoice_count),
          });
        }

        data = weeks;
        const totalExpected = weeks.reduce((sum, w) => sum + w.expected_inflow, 0);

        reply_text = isHindi
          ? `अगले 30 दिनों में अपेक्षित आमदनी: ₹${totalExpected.toLocaleString('en-IN')}`
          : `Expected inflow over the next 30 days: ₹${totalExpected.toLocaleString('en-IN')}`;
        suggestions = isHindi
          ? ['इनवॉइस दिखाओ', 'स्टॉक चेक करो', 'ऑर्डर दिखाओ']
          : ['Show pending invoices', 'Check low stock', 'View orders'];
        break;
      }

      case 'CREATE_ORDER': {
        reply_text = isHindi
          ? 'नया ऑर्डर बनाने के लिए ऑर्डर पेज पर जाएं। मैं आपको रीडायरेक्ट कर रहा हूँ।'
          : 'To create a new order, head to the Orders page. Redirecting you there.';
        data = [];
        suggestions = isHindi
          ? ['ऑर्डर दिखाओ', 'इनवॉइस दिखाओ', 'स्टॉक चेक करो']
          : ['Show orders', 'Check invoices', 'View inventory'];
        break;
      }

      default: {
        reply_text = isHindi
          ? 'मुझे आपका सवाल समझ नहीं आया। कृपया इनवॉइस, ऑर्डर, स्टॉक, या कैश फ्लो के बारे में पूछें।'
          : "I didn't quite understand that. Try asking about invoices, orders, inventory, or cash flow.";
        suggestions = isHindi
          ? ['पेंडिंग इनवॉइस दिखाओ', 'कम स्टॉक चेक करो', 'इस हफ्ते का कैश फ्लो']
          : ['Show pending invoices', 'Check low stock', 'Cash flow this week'];
        break;
      }
    }

    res.json({
      intent,
      reply_text,
      data,
      suggestions,
    });
  } catch (err) {
    console.error('Chatbot error:', err.message);
    res.status(500).json({ error: 'Chatbot encountered an error.' });
  }
});

module.exports = router;
