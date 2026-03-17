// ─────────────────────────────────────────────────────────
// DEMO MODE — mock data used when REACT_APP_DEMO=true
// Set REACT_APP_DEMO=false (or remove) to use real API
// ─────────────────────────────────────────────────────────

export const DEMO_USER = {
  user_id: 'demo-001',
  business_name: 'Ravi Enterprises',
};

export const DEMO_SUMMARY = {
  total_revenue_this_month: 487500,
  pending_amount: 120000,
  overdue_amount: 45000,
  low_stock_count: 3,
  orders_this_month: 24,
};

export const DEMO_SALES_TRENDS = [
  { month: 'Oct', revenue: 320000 },
  { month: 'Nov', revenue: 280000 },
  { month: 'Dec', revenue: 450000 },
  { month: 'Jan', revenue: 390000 },
  { month: 'Feb', revenue: 510000 },
  { month: 'Mar', revenue: 487500 },
];

export const DEMO_LOW_STOCK = [
  { item_id: '1', item_name: 'Basmati Rice', quantity: 4, unit: 'kg', reorder_threshold: 10 },
  { item_id: '2', item_name: 'Mustard Oil', quantity: 2, unit: 'litre', reorder_threshold: 5 },
  { item_id: '3', item_name: 'Sugar', quantity: 3, unit: 'kg', reorder_threshold: 8 },
];

export const DEMO_INVOICES = [
  {
    invoice_id: 'inv-001', customer_name: 'Sunita Devi', amount_due: 52000,
    due_date: '2026-03-10', days_overdue: 7, risk_score: 72, status: 'overdue',
  },
  {
    invoice_id: 'inv-002', customer_name: 'Manoj Traders', amount_due: 18500,
    due_date: '2026-03-20', days_overdue: 0, risk_score: 35, status: 'pending',
  },
  {
    invoice_id: 'inv-003', customer_name: 'Priya Stores', amount_due: 8750,
    due_date: '2026-02-28', days_overdue: 17, risk_score: 88, status: 'overdue',
  },
  {
    invoice_id: 'inv-004', customer_name: 'Kumar General', amount_due: 31200,
    due_date: '2026-03-25', days_overdue: 0, risk_score: 20, status: 'pending',
  },
  {
    invoice_id: 'inv-005', customer_name: 'Ananya Foods', amount_due: 67000,
    due_date: '2026-03-01', days_overdue: 16, risk_score: 91, status: 'overdue',
  },
  {
    invoice_id: 'inv-006', customer_name: 'Rahul Wholesale', amount_due: 24500,
    due_date: '2026-02-15', days_overdue: 0, risk_score: 15, status: 'paid',
  },
  {
    invoice_id: 'inv-007', customer_name: 'Deepa Retail', amount_due: 9800,
    due_date: '2026-03-18', days_overdue: 0, risk_score: 28, status: 'pending',
  },
];

export const DEMO_BRIDGE_HISTORY = [
  {
    upload_id: 'up-001', filename: 'inventory_march.xlsx',
    created_at: '2026-03-14T10:30:00Z', total_rows: 120,
    cleaned_rows: 115, error_rows: 5, status: 'completed',
  },
  {
    upload_id: 'up-002', filename: 'customers_q1.csv',
    created_at: '2026-03-10T09:00:00Z', total_rows: 85,
    cleaned_rows: 85, error_rows: 0, status: 'completed',
  },
];

export const DEMO_CHAT_HISTORY = [
  {
    id: 'welcome',
    role: 'assistant',
    text: "Hello! I'm your AI business assistant. Ask me anything about your orders, invoices, inventory, or cash flow.",
    time: new Date(),
    suggestions: ['Show pending invoices', 'Check low stock', 'Cash flow this week'],
  },
  {
    id: 'demo-q1',
    role: 'user',
    text: 'Show pending invoices',
    time: new Date(Date.now() - 60000),
  },
  {
    id: 'demo-a1',
    role: 'assistant',
    text: "You have 3 pending invoices totalling ₹59,500. Here are the most recent ones:",
    time: new Date(Date.now() - 55000),
    data: [
      { customer: 'Manoj Traders', amount_due: 18500, due_date: '2026-03-20', status: 'pending' },
      { customer: 'Kumar General', amount_due: 31200, due_date: '2026-03-25', status: 'pending' },
      { customer: 'Deepa Retail',  amount_due: 9800,  due_date: '2026-03-18', status: 'pending' },
    ],
    suggestions: ['Send reminder', 'Check overdue invoices', 'Cash flow this week'],
  },
];

/* ── Orders ── */
export const DEMO_ORDERS = [
  {
    order_id: 'ord-001', customer_name: 'Sunita Devi', customer_id: 'cust-001',
    total_amount: 52000, status: 'delivered', notes: 'Bulk rice order',
    delivery_date: '2026-03-12', created_at: '2026-03-05T10:00:00Z',
  },
  {
    order_id: 'ord-002', customer_name: 'Manoj Traders', customer_id: 'cust-002',
    total_amount: 18500, status: 'shipped', notes: 'Oil and spices',
    delivery_date: '2026-03-19', created_at: '2026-03-10T14:30:00Z',
  },
  {
    order_id: 'ord-003', customer_name: 'Priya Stores', customer_id: 'cust-003',
    total_amount: 8750, status: 'processing', notes: 'Sugar and flour restock',
    delivery_date: '2026-03-22', created_at: '2026-03-14T09:15:00Z',
  },
  {
    order_id: 'ord-004', customer_name: 'Kumar General', customer_id: 'cust-004',
    total_amount: 31200, status: 'confirmed', notes: 'Monthly wholesale order',
    delivery_date: '2026-03-25', created_at: '2026-03-15T11:00:00Z',
  },
  {
    order_id: 'ord-005', customer_name: 'Ananya Foods', customer_id: 'cust-005',
    total_amount: 67000, status: 'delivered', notes: 'Full inventory restock',
    delivery_date: '2026-03-08', created_at: '2026-03-01T08:00:00Z',
  },
  {
    order_id: 'ord-006', customer_name: 'Rahul Wholesale', customer_id: 'cust-006',
    total_amount: 24500, status: 'completed', notes: 'Completed and paid',
    delivery_date: '2026-02-28', created_at: '2026-02-20T16:45:00Z',
  },
  {
    order_id: 'ord-007', customer_name: 'Deepa Retail', customer_id: 'cust-007',
    total_amount: 9800, status: 'draft', notes: 'Pending confirmation from client',
    delivery_date: null, created_at: '2026-03-16T12:00:00Z',
  },
  {
    order_id: 'ord-008', customer_name: 'Vikram Industries', customer_id: 'cust-008',
    total_amount: 145000, status: 'processing', notes: 'Large B2B quarterly order',
    delivery_date: '2026-03-28', created_at: '2026-03-13T10:30:00Z',
  },
];

/* ── Analytics — Cashflow Prediction ── */
export const DEMO_CASHFLOW = [
  { week: 'Week 1', expected_inflow: 59500, invoice_count: 3 },
  { week: 'Week 2', expected_inflow: 31200, invoice_count: 1 },
  { week: 'Week 3', expected_inflow: 15000, invoice_count: 2 },
  { week: 'Week 4', expected_inflow: 9800, invoice_count: 1 },
];

/* ── Analytics — Customer Risk ── */
export const DEMO_CUSTOMER_RISK = [
  { customer_name: 'Priya Stores', outstanding_amount: 8750, payment_score: 22, total_orders: 8 },
  { customer_name: 'Sunita Devi', outstanding_amount: 52000, payment_score: 35, total_orders: 15 },
  { customer_name: 'Ananya Foods', outstanding_amount: 67000, payment_score: 28, total_orders: 12 },
  { customer_name: 'Manoj Traders', outstanding_amount: 18500, payment_score: 55, total_orders: 20 },
  { customer_name: 'Kumar General', outstanding_amount: 31200, payment_score: 62, total_orders: 18 },
  { customer_name: 'Deepa Retail', outstanding_amount: 9800, payment_score: 71, total_orders: 10 },
  { customer_name: 'Rahul Wholesale', outstanding_amount: 0, payment_score: 88, total_orders: 25 },
  { customer_name: 'Vikram Industries', outstanding_amount: 145000, payment_score: 45, total_orders: 6 },
];

/* ── Analytics — Expense Insights ── */
export const DEMO_EXPENSE_INSIGHTS = [
  { item_name: 'Basmati Rice', total_cost: 410000, quantity: 5000, unit: 'kg', unit_cost: 82 },
  { item_name: 'Mustard Oil', total_cost: 290000, quantity: 2000, unit: 'litre', unit_cost: 145 },
  { item_name: 'Sugar', total_cost: 126000, quantity: 3000, unit: 'kg', unit_cost: 42 },
];

/* ── Inventory ── */
export const DEMO_INVENTORY = [
  { item_id: 'inv-i1', item_name: 'Basmati Rice', quantity: 4, unit: 'kg', unit_cost: 82, reorder_threshold: 10, is_low_stock: true },
  { item_id: 'inv-i2', item_name: 'Mustard Oil', quantity: 2, unit: 'litre', unit_cost: 145, reorder_threshold: 5, is_low_stock: true },
  { item_id: 'inv-i3', item_name: 'Sugar', quantity: 3, unit: 'kg', unit_cost: 42, reorder_threshold: 8, is_low_stock: true },
  { item_id: 'inv-i4', item_name: 'Dal Chana', quantity: 15, unit: 'kg', unit_cost: 95, reorder_threshold: 5, is_low_stock: false },
  { item_id: 'inv-i5', item_name: 'Wheat Flour', quantity: 40, unit: 'kg', unit_cost: 35, reorder_threshold: 10, is_low_stock: false },
  { item_id: 'inv-i6', item_name: 'Turmeric Powder', quantity: 8, unit: 'kg', unit_cost: 120, reorder_threshold: 3, is_low_stock: false },
  { item_id: 'inv-i7', item_name: 'Salt', quantity: 25, unit: 'kg', unit_cost: 12, reorder_threshold: 5, is_low_stock: false },
  { item_id: 'inv-i8', item_name: 'Cumin Seeds', quantity: 6, unit: 'kg', unit_cost: 280, reorder_threshold: 2, is_low_stock: false },
];

/* ── Customers ── */
export const DEMO_CUSTOMERS = [
  { customer_id: 'cust-001', name: 'Sunita Devi', phone: '9876543210', email: 'sunita@email.com', payment_score: 35, total_orders: 15 },
  { customer_id: 'cust-002', name: 'Manoj Traders', phone: '9876543211', email: 'manoj@traders.com', payment_score: 55, total_orders: 20 },
  { customer_id: 'cust-003', name: 'Priya Stores', phone: '9876543212', email: 'priya@stores.com', payment_score: 22, total_orders: 8 },
  { customer_id: 'cust-004', name: 'Kumar General', phone: '9876543213', email: 'kumar@general.com', payment_score: 62, total_orders: 18 },
  { customer_id: 'cust-005', name: 'Ananya Foods', phone: '9876543214', email: 'ananya@foods.com', payment_score: 28, total_orders: 12 },
  { customer_id: 'cust-006', name: 'Rahul Wholesale', phone: '9876543215', email: 'rahul@wholesale.com', payment_score: 88, total_orders: 25 },
  { customer_id: 'cust-007', name: 'Deepa Retail', phone: '9876543216', email: 'deepa@retail.com', payment_score: 71, total_orders: 10 },
  { customer_id: 'cust-008', name: 'Vikram Industries', phone: '9876543217', email: 'vikram@industries.com', payment_score: 45, total_orders: 6 },
];
