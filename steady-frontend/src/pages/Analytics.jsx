import React, { useEffect, useState } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  AreaChart, Area,
} from 'recharts';
import {
  TrendingUp, Users, AlertTriangle, DollarSign, Package,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import API from '../api/axios';
import {
  DEMO_CASHFLOW, DEMO_CUSTOMER_RISK, DEMO_SALES_TRENDS,
  DEMO_EXPENSE_INSIGHTS, DEMO_SUMMARY,
} from '../demo/mockData';

const DEMO_MODE = process.env.REACT_APP_DEMO === 'true';

const formatCurrency = (val) => {
  if (val >= 100000) return `₹${(val / 100000).toFixed(1)}L`;
  if (val >= 1000) return `₹${(val / 1000).toFixed(1)}K`;
  return `₹${val}`;
};

const fmtCurrency = (v) => `₹${Number(v || 0).toLocaleString('en-IN')}`;

/* custom tooltips */
function CashflowTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="chart-tooltip">
      <p className="chart-tooltip-label">{label}</p>
      <p className="chart-tooltip-value">{fmtCurrency(payload[0].value)}</p>
      <p style={{ fontSize: 11, opacity: 0.7, marginTop: 2 }}>
        from {payload[0]?.payload?.invoice_count || 0} invoices
      </p>
    </div>
  );
}

function RevenueTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="chart-tooltip">
      <p className="chart-tooltip-label">{label}</p>
      <p className="chart-tooltip-value">{formatCurrency(payload[0].value)}</p>
    </div>
  );
}

/* skeleton */
function SkeletonBlock({ height = 300 }) {
  return (
    <div style={{
      background: '#fff', borderRadius: 16, padding: 24,
      height, boxShadow: '0 1px 3px rgba(0,0,0,0.06)', marginBottom: 24,
    }}>
      <div className="skeleton skeleton-block" />
    </div>
  );
}

const riskLevel = (score) =>
  score <= 30 ? { label: 'High Risk', color: 'danger' } :
  score <= 60 ? { label: 'Medium', color: 'warning' } :
               { label: 'Reliable', color: 'success' };

export default function Analytics() {
  const navigate = useNavigate();
  const [cashflow, setCashflow] = useState([]);
  const [customerRisk, setCustomerRisk] = useState([]);
  const [salesTrends, setSalesTrends] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [dateRange, setDateRange] = useState('6M');

  useEffect(() => {
    if (DEMO_MODE) {
      setCashflow(DEMO_CASHFLOW);
      setCustomerRisk(DEMO_CUSTOMER_RISK);
      setSalesTrends(DEMO_SALES_TRENDS);
      setExpenses(DEMO_EXPENSE_INSIGHTS);
      setSummary(DEMO_SUMMARY);
      setLoading(false);
      return;
    }

    async function fetchAll() {
      try {
        const [cfRes, riskRes, trendsRes, expRes, sumRes] = await Promise.all([
          API.get('/analytics/cashflow/prediction'),
          API.get('/analytics/customers/risk'),
          API.get('/analytics/sales/trends'),
          API.get('/analytics/expenses/insights'),
          API.get('/analytics/summary'),
        ]);
        setCashflow(cfRes.data);
        setCustomerRisk(riskRes.data);
        setSalesTrends(trendsRes.data);
        setExpenses(expRes.data);
        setSummary(sumRes.data);
      } catch {
        setCashflow(DEMO_CASHFLOW);
        setCustomerRisk(DEMO_CUSTOMER_RISK);
        setSalesTrends(DEMO_SALES_TRENDS);
        setExpenses(DEMO_EXPENSE_INSIGHTS);
        setSummary(DEMO_SUMMARY);
        toast.error('Could not reach server — showing demo data');
      } finally {
        setLoading(false);
      }
    }
    fetchAll();
  }, []);

  if (loading) {
    return (
      <div className="analytics-page">
        <h1 className="page-title">Analytics</h1>
        <SkeletonBlock height={380} />
        <SkeletonBlock height={300} />
      </div>
    );
  }

  const totalCashflow = cashflow.reduce((sum, w) => sum + (w.expected_inflow || 0), 0);
  const totalInvoiceCount = cashflow.reduce((sum, w) => sum + (w.invoice_count || 0), 0);

  return (
    <div className="analytics-page">
      <div className="page-header">
        <h1 className="page-title">Analytics</h1>
        {DEMO_MODE && (
          <span className="demo-badge">🎭 Demo Mode</span>
        )}
      </div>

      {/* ── KPI Summary Row ── */}
      <div className="kpi-row" style={{ marginBottom: 28 }}>
        <div className="kpi-card">
          <div className="kpi-card-header">
            <span className="kpi-card-title">Revenue This Month</span>
            <div className="kpi-icon-badge kpi-icon-badge--primary">
              <DollarSign size={18} />
            </div>
          </div>
          <p className="kpi-card-value">{formatCurrency(summary?.total_revenue_this_month ?? 0)}</p>
        </div>
        <div className="kpi-card">
          <div className="kpi-card-header">
            <span className="kpi-card-title">Pending Amount</span>
            <div className="kpi-icon-badge kpi-icon-badge--warning">
              <TrendingUp size={18} />
            </div>
          </div>
          <p className="kpi-card-value">{formatCurrency(summary?.pending_amount ?? 0)}</p>
        </div>
        <div className="kpi-card">
          <div className="kpi-card-header">
            <span className="kpi-card-title">Overdue</span>
            <div className="kpi-icon-badge kpi-icon-badge--danger">
              <AlertTriangle size={18} />
            </div>
          </div>
          <p className="kpi-card-value">{formatCurrency(summary?.overdue_amount ?? 0)}</p>
        </div>
        <div className="kpi-card">
          <div className="kpi-card-header">
            <span className="kpi-card-title">Orders This Month</span>
            <div className="kpi-icon-badge kpi-icon-badge--primary">
              <Package size={18} />
            </div>
          </div>
          <p className="kpi-card-value">{summary?.orders_this_month ?? 0}</p>
        </div>
      </div>

      {/* ── Cash Flow Forecast ── */}
      <div className="dash-chart-card">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
          <h2 className="dash-chart-title" style={{ marginBottom: 0 }}>Cash Flow Forecast</h2>
          <div style={{ fontSize: 13, color: '#9B9B9B' }}>
            Expected this month: <strong style={{ color: '#232E32' }}>{fmtCurrency(totalCashflow)}</strong>
            {' '}from {totalInvoiceCount} invoices
          </div>
        </div>
        <div className="dash-chart-container" style={{ minHeight: 300 }}>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={cashflow} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#eee" />
              <XAxis dataKey="week" tick={{ fontSize: 13, fill: '#9B9B9B' }} />
              <YAxis tickFormatter={formatCurrency} tick={{ fontSize: 13, fill: '#9B9B9B' }} />
              <Tooltip content={<CashflowTooltip />} />
              <Bar dataKey="expected_inflow" fill="#1B47DB" radius={[8, 8, 0, 0]} barSize={48} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* ── Sales Trend ── */}
      <div className="dash-chart-card">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
          <h2 className="dash-chart-title" style={{ marginBottom: 0 }}>Sales Trends</h2>
          <div className="analytics-range-toggle">
            {['3M', '6M', '1Y'].map((r) => (
              <button
                key={r}
                className={`analytics-range-btn ${dateRange === r ? 'analytics-range-btn--active' : ''}`}
                onClick={() => setDateRange(r)}
              >
                {r}
              </button>
            ))}
          </div>
        </div>
        <div className="dash-chart-container" style={{ minHeight: 300 }}>
          <ResponsiveContainer width="100%" height={300}>
            <AreaChart data={salesTrends} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="analyticsGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#1B47DB" stopOpacity={0.2} />
                  <stop offset="95%" stopColor="#1B47DB" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#eee" />
              <XAxis dataKey="month" tick={{ fontSize: 13, fill: '#9B9B9B' }} />
              <YAxis tickFormatter={formatCurrency} tick={{ fontSize: 13, fill: '#9B9B9B' }} />
              <Tooltip content={<RevenueTooltip />} />
              <Area
                type="monotone"
                dataKey="revenue"
                stroke="#1B47DB"
                strokeWidth={2.5}
                fill="url(#analyticsGrad)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* ── Customer Risk Table ── */}
      <div style={{ marginBottom: 28 }}>
        <h2 className="dash-section-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Users size={18} /> Customer Risk Assessment
        </h2>
        <div className="inv-table-wrapper">
          <table className="inv-table">
            <thead>
              <tr>
                <th>Customer</th>
                <th>Outstanding Amount</th>
                <th>Payment Score</th>
                <th>Total Orders</th>
                <th>Risk Level</th>
              </tr>
            </thead>
            <tbody>
              {customerRisk.map((c, idx) => {
                const risk = riskLevel(c.payment_score);
                return (
                  <tr
                    key={idx}
                    style={{ cursor: 'pointer' }}
                    onClick={() => navigate(`/invoices?customer=${encodeURIComponent(c.customer_name)}`)}
                  >
                    <td className="inv-customer-name">{c.customer_name}</td>
                    <td className="inv-amount">{fmtCurrency(c.outstanding_amount)}</td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <div style={{
                          width: 60, height: 6, background: '#eee', borderRadius: 3, overflow: 'hidden',
                        }}>
                          <div style={{
                            width: `${c.payment_score}%`, height: '100%',
                            background: risk.color === 'danger' ? '#EF4444' :
                                       risk.color === 'warning' ? '#F59E0B' : '#27AE60',
                            borderRadius: 3,
                          }} />
                        </div>
                        <span style={{ fontSize: 13 }}>{c.payment_score}</span>
                      </div>
                    </td>
                    <td>{c.total_orders}</td>
                    <td>
                      <span className={`badge badge--${risk.color}`}>{risk.label}</span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── Expense Insights ── */}
      <div>
        <h2 className="dash-section-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <TrendingUp size={18} /> Top Spending Items
        </h2>
        <div className="analytics-expense-grid">
          {expenses.map((item, idx) => (
            <div key={idx} className="analytics-expense-card">
              <div className="analytics-expense-rank">#{idx + 1}</div>
              <div className="analytics-expense-info">
                <h4>{item.item_name}</h4>
                <p>{fmtCurrency(item.total_cost)} total · {item.quantity.toLocaleString('en-IN')} {item.unit} @ ₹{item.unit_cost}/{item.unit}</p>
              </div>
              <div className="analytics-expense-bar">
                <div
                  className="analytics-expense-fill"
                  style={{
                    width: `${(item.total_cost / (expenses[0]?.total_cost || 1)) * 100}%`,
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
