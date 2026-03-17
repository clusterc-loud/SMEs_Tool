const express = require('express');
const cors = require('cors');
require('dotenv').config();

const pool = require('./db/pool');

// Route imports
const authRoutes = require('./routes/auth');
const customerRoutes = require('./routes/customers');
const orderRoutes = require('./routes/orders');
const inventoryRoutes = require('./routes/inventory');
const invoiceRoutes = require('./routes/invoices');
const analyticsRoutes = require('./routes/analytics');
const bridgeRoutes = require('./routes/bridge');
const chatbotRoutes = require('./routes/chatbot');

// Service imports
const { scheduleReminders } = require('./services/reminderScheduler');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors({ origin: 'http://localhost:3000' }));
app.use(express.json());

// Health-check route
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: 'steady-api' });
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/customers', customerRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/inventory', inventoryRoutes);
app.use('/api/invoices', invoiceRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/bridge', bridgeRoutes);
app.use('/api/chatbot', chatbotRoutes);

// Test database connection with retry logic
async function connectWithRetry(retries = 3, delay = 2000) {
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const result = await pool.query('SELECT NOW()');
      console.log(`✅ Database connected at ${result.rows[0].now}`);
      return true;
    } catch (err) {
      console.error(`❌ Database connection attempt ${attempt}/${retries} failed:`, err.message);
      if (attempt < retries) {
        console.log(`⏳ Retrying in ${delay / 1000}s...`);
        await new Promise((resolve) => setTimeout(resolve, delay));
      }
    }
  }
  console.error('❌ Could not connect to database after all retries. Server will start without DB.');
  return false;
}

// Start server
async function startServer() {
  const dbConnected = await connectWithRetry();

  // Initialize reminder scheduler (only if DB is connected)
  if (dbConnected) {
    scheduleReminders();
  }

  app.listen(PORT, () => {
    console.log(`🚀 Steady API server running on port ${PORT}`);
    console.log(`📡 Health check: http://localhost:${PORT}/api/health`);
    console.log(`📂 Routes mounted: auth, customers, orders, inventory, invoices, analytics, bridge, chatbot`);
  });
}

startServer();
