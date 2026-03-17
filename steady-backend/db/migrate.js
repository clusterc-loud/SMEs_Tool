const pool = require('./pool');

async function migrate() {
  const client = await pool.connect();
  try {
    console.log('🔄 Starting migration...');

    // Drop all existing tables
    await client.query(`
      DROP TABLE IF EXISTS reminders_log CASCADE;
      DROP TABLE IF EXISTS bridge_uploads CASCADE;
      DROP TABLE IF EXISTS analytics_metrics CASCADE;
      DROP TABLE IF EXISTS invoices CASCADE;
      DROP TABLE IF EXISTS inventory CASCADE;
      DROP TABLE IF EXISTS orders CASCADE;
      DROP TABLE IF EXISTS customers CASCADE;
      DROP TABLE IF EXISTS users CASCADE;
    `);
    console.log('✅ Dropped existing tables');

    // Tables will be created in Phase 2
    console.log('✅ Migration complete (Phase 1 — schema to be added in Phase 2)');
  } catch (err) {
    console.error('❌ Migration failed:', err.message);
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
}

migrate();
