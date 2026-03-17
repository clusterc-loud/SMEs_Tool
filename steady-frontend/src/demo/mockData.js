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
