const express = require('express');
const cors = require('cors');
require('dotenv').config();

const pool = require('./db/pool');
const authRoutes = require('./routes/auth');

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
  await connectWithRetry();

  app.listen(PORT, () => {
    console.log(`🚀 Steady API server running on port ${PORT}`);
    console.log(`📡 Health check: http://localhost:${PORT}/api/health`);
  });
}

startServer();
