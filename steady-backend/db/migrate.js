const pool = require('./pool');
const bcrypt = require('bcryptjs');

async function migrate() {
  const client = await pool.connect();
  try {
    console.log('🔄 Starting migration...');

    // ──────────────────────────────────────────────────
    // 1. Drop all existing tables (in dependency order)
    // ──────────────────────────────────────────────────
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

    // ──────────────────────────────────────────────────
    // 2. Create USERS table
    // ──────────────────────────────────────────────────
    await client.query(`
      CREATE TABLE users (
        user_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        business_name VARCHAR(255) NOT NULL,
        phone_number VARCHAR(20) UNIQUE NOT NULL,
        pin_hash VARCHAR(255) NOT NULL,
        preferred_language VARCHAR(20) DEFAULT 'en',
        plan_type VARCHAR(50) DEFAULT 'free',
        created_at TIMESTAMP DEFAULT NOW()
      );
    `);
    console.log('✅ Created table: users');

    // ──────────────────────────────────────────────────
    // 3. Create CUSTOMERS table
    // ──────────────────────────────────────────────────
    await client.query(`
      CREATE TABLE customers (
        customer_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID REFERENCES users(user_id) ON DELETE CASCADE,
        name VARCHAR(255) NOT NULL,
        phone VARCHAR(20),
        email VARCHAR(255),
        payment_score INTEGER DEFAULT 50,
        total_orders INTEGER DEFAULT 0,
        created_at TIMESTAMP DEFAULT NOW()
      );
    `);
    console.log('✅ Created table: customers');

    // ──────────────────────────────────────────────────
    // 4. Create ORDERS table
    // ──────────────────────────────────────────────────
    await client.query(`
      CREATE TABLE orders (
        order_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID REFERENCES users(user_id),
        customer_id UUID REFERENCES customers(customer_id),
        status VARCHAR(50) DEFAULT 'draft'
          CHECK (status IN ('draft','confirmed','processing','shipped','delivered','completed','cancelled')),
        total_amount DECIMAL(12,2) DEFAULT 0,
        notes TEXT,
        delivery_date DATE,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      );
    `);
    console.log('✅ Created table: orders');

    // ──────────────────────────────────────────────────
    // 5. Create INVENTORY table
    // ──────────────────────────────────────────────────
    await client.query(`
      CREATE TABLE inventory (
        item_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID REFERENCES users(user_id) ON DELETE CASCADE,
        item_name VARCHAR(255) NOT NULL,
        quantity DECIMAL(10,3) DEFAULT 0,
        unit VARCHAR(20) DEFAULT 'kg',
        unit_cost DECIMAL(10,2) DEFAULT 0,
        reorder_threshold DECIMAL(10,3) DEFAULT 5,
        last_updated TIMESTAMP DEFAULT NOW(),
        deleted_at TIMESTAMP DEFAULT NULL
      );
    `);
    console.log('✅ Created table: inventory');

    // ──────────────────────────────────────────────────
    // 6. Create INVOICES table
    // ──────────────────────────────────────────────────
    await client.query(`
      CREATE TABLE invoices (
        invoice_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID REFERENCES users(user_id),
        order_id UUID REFERENCES orders(order_id),
        customer_id UUID REFERENCES customers(customer_id),
        amount_due DECIMAL(12,2) NOT NULL,
        due_date DATE NOT NULL,
        status VARCHAR(50) DEFAULT 'pending'
          CHECK (status IN ('pending','paid','overdue')),
        risk_score INTEGER DEFAULT 0
          CHECK (risk_score BETWEEN 0 AND 100),
        reminder_count INTEGER DEFAULT 0,
        last_reminder_sent TIMESTAMP,
        paid_at TIMESTAMP,
        created_at TIMESTAMP DEFAULT NOW()
      );
    `);
    console.log('✅ Created table: invoices');

    // Create indexes on invoices
    await client.query(`
      CREATE INDEX idx_invoices_user_status ON invoices(user_id, status);
      CREATE INDEX idx_invoices_due_date ON invoices(due_date);
    `);
    console.log('✅ Created indexes on invoices');

    // ──────────────────────────────────────────────────
    // 7. Create ANALYTICS_METRICS table
    // ──────────────────────────────────────────────────
    await client.query(`
      CREATE TABLE analytics_metrics (
        metric_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID REFERENCES users(user_id),
        metric_type VARCHAR(100) NOT NULL,
        metric_value DECIMAL(15,2),
        metric_date DATE DEFAULT CURRENT_DATE,
        metadata JSONB,
        created_at TIMESTAMP DEFAULT NOW()
      );
    `);
    console.log('✅ Created table: analytics_metrics');

    // ──────────────────────────────────────────────────
    // 8. Create BRIDGE_UPLOADS table
    // ──────────────────────────────────────────────────
    await client.query(`
      CREATE TABLE bridge_uploads (
        upload_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID REFERENCES users(user_id),
        filename VARCHAR(255),
        file_type VARCHAR(20),
        total_rows INTEGER DEFAULT 0,
        cleaned_rows INTEGER DEFAULT 0,
        error_rows INTEGER DEFAULT 0,
        status VARCHAR(50) DEFAULT 'processing'
          CHECK (status IN ('processing','completed','failed')),
        column_mappings JSONB,
        errors JSONB,
        created_at TIMESTAMP DEFAULT NOW()
      );
    `);
    console.log('✅ Created table: bridge_uploads');

    // ──────────────────────────────────────────────────
    // 9. Create REMINDERS_LOG table (needed for Phase 5
    //    reminder scheduler, but creating now for schema
    //    completeness)
    // ──────────────────────────────────────────────────
    await client.query(`
      CREATE TABLE reminders_log (
        reminder_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        invoice_id UUID REFERENCES invoices(invoice_id),
        type VARCHAR(50),
        sent_at TIMESTAMP DEFAULT NOW(),
        channel VARCHAR(50) DEFAULT 'console'
      );
    `);
    console.log('✅ Created table: reminders_log');

    // ──────────────────────────────────────────────────
    // 10. Seed test user
    // ──────────────────────────────────────────────────
    const salt = await bcrypt.genSalt(10);
    const pinHash = await bcrypt.hash('1234', salt);

    await client.query(
      `INSERT INTO users (business_name, phone_number, pin_hash, preferred_language)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (phone_number) DO NOTHING`,
      ['Test Business', '9999999999', pinHash, 'en']
    );
    console.log('✅ Seeded test user (phone: 9999999999, PIN: 1234)');

    console.log('\n🎉 Migration complete! All tables created and test data seeded.');
  } catch (err) {
    console.error('❌ Migration failed:', err.message);
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
}

migrate();
