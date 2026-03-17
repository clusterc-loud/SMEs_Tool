import React, { useEffect, useState } from 'react';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts';
import {
  IndianRupee, ShoppingCart, AlertTriangle, Package,
  ArrowUpRight, ArrowDownRight, FileText, Upload, MessageCircle,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import API from '../api/axios';
import {
  DEMO_SUMMARY, DEMO_SALES_TRENDS, DEMO_LOW_STOCK,
} from '../demo/mockData';

const DEMO_MODE = process.env.REACT_APP_DEMO === 'true';

/* ───── helpers ───── */
const formatCurrency = (val) => {
  if (val >= 100000) return `₹${(val / 100000).toFixed(1)}L`;
  if (val >= 1000) return `₹${(val / 1000).toFixed(1)}K`;
  return `₹${val}`;
};

/* ───── Skeleton ───── */
function SkeletonCard() {
  return (
    <div className="dash-skeleton-card">
      <div className="skeleton skeleton-line-short" />
      <div className="skeleton skeleton-line-long" />
      <div className="skeleton skeleton-line-medium" />
    </div>
  );
}

function SkeletonChart() {
  return (
    <div className="dash-skeleton-chart">
      <div className="skeleton skeleton-block" />
    </div>
  );
}

/* ───── Custom Tooltip (defined outside component to avoid re-render issues) ───── */
function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="chart-tooltip">
      <p className="chart-tooltip-label">{label}</p>
      <p className="chart-tooltip-value">{formatCurrency(payload[0].value)}</p>
    </div>
  );
}

/* ───── KPI Card ───── */
function KPICard({ title, value, icon: Icon, color, trend, trendDir }) {
  return (
    <div className="kpi-card">
      <div className="kpi-card-header">
        <span className="kpi-card-title">{title}</span>
        <div className={`kpi-icon-badge kpi-icon-badge--${color}`}>
          <Icon size={18} />
        </div>
      </div>
      <p className="kpi-card-value">{value}</p>
      {trend !== undefined && (
        <div className={`kpi-trend kpi-trend--${trendDir === 'up' ? 'up' : 'down'}`}>
          {trendDir === 'up' ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}
          <span>{trend}</span>
        </div>
      )}
    </div>
  );
}

/* ───── Dashboard ───── */
export default function Dashboard() {
  const navigate = useNavigate();
  const [summary, setSummary] = useState(null);
  const [salesTrends, setSalesTrends] = useState([]);
  const [lowStock, setLowStock] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (DEMO_MODE) {
      setSummary(DEMO_SUMMARY);
      setSalesTrends(DEMO_SALES_TRENDS);
      setLowStock(DEMO_LOW_STOCK);
      setLoading(false);
      return;
    }

    async function fetchData() {
      try {
        const [summaryRes, trendsRes, stockRes] = await Promise.all([
          API.get('/analytics/summary'),
          API.get('/analytics/sales/trends'),
          API.get('/inventory/alerts/low-stock'),
        ]);
        setSummary(summaryRes.data);
        setSalesTrends(trendsRes.data);
        setLowStock(stockRes.data);
      } catch (err) {
        toast.error('Failed to load dashboard data');
        // Fallback to demo data so UI is visible
        setSummary(DEMO_SUMMARY);
        setSalesTrends(DEMO_SALES_TRENDS);
        setLowStock(DEMO_LOW_STOCK);
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, []);

  if (loading) {
    return (
      <div className="dashboard-page">
        <h1 className="page-title">Dashboard</h1>
        <div className="kpi-row">
          {[1, 2, 3, 4].map((i) => <SkeletonCard key={i} />)}
        </div>
        <SkeletonChart />
      </div>
    );
  }

  return (
    <div className="dashboard-page">
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        {DEMO_MODE && (
          <span className="demo-badge">🎭 Demo Mode — showing sample data</span>
        )}
      </div>

      {/* ── KPI Scorecards ── */}
      <div className="kpi-row">
        <KPICard
          title="Pending Receivables"
          value={formatCurrency(summary?.pending_amount ?? 0)}
          icon={IndianRupee}
          color="warning"
          trend="pending"
          trendDir="down"
        />
        <KPICard
          title="Overdue Amount"
          value={formatCurrency(summary?.overdue_amount ?? 0)}
          icon={AlertTriangle}
          color="danger"
          trend="needs follow up"
          trendDir="down"
        />
        <KPICard
          title="Orders This Month"
          value={summary?.orders_this_month ?? 0}
          icon={ShoppingCart}
          color="primary"
          trend="this month"
          trendDir="up"
        />
        <KPICard
          title="Low Stock Items"
          value={lowStock?.length ?? 0}
          icon={Package}
          color="orange"
          trend={lowStock?.length > 0 ? 'needs attention' : 'all good'}
          trendDir={lowStock?.length > 0 ? 'down' : 'up'}
        />
      </div>

      {/* ── Revenue Chart ── */}
      <div className="dash-chart-card">
        <h2 className="dash-chart-title">Revenue Trends</h2>
        <div className="dash-chart-container">
          <ResponsiveContainer width="100%" height={320}>
            <AreaChart data={salesTrends} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="revenueGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#1B47DB" stopOpacity={0.2} />
                  <stop offset="95%" stopColor="#1B47DB" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#eee" />
              <XAxis dataKey="month" tick={{ fontSize: 13, fill: '#9B9B9B' }} />
              <YAxis tickFormatter={formatCurrency} tick={{ fontSize: 13, fill: '#9B9B9B' }} />
              <Tooltip content={<ChartTooltip />} />
              <Area
                type="monotone"
                dataKey="revenue"
                stroke="#1B47DB"
                strokeWidth={2.5}
                fill="url(#revenueGrad)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* ── Smart Recommendations ── */}
      <div className="dash-recommendations">
        <h2 className="dash-section-title">Smart Recommendations</h2>
        <div className="dash-rec-grid">
          {summary?.overdue_amount > 0 && (
            <div className="dash-rec-card dash-rec-card--danger">
              <div className="dash-rec-icon"><AlertTriangle size={20} /></div>
              <div>
                <p className="dash-rec-text">
                  You have {formatCurrency(summary.overdue_amount)} in overdue invoices
                </p>
                <button className="dash-rec-btn" onClick={() => navigate('/invoices')}>
                  Follow Up →
                </button>
              </div>
            </div>
          )}

          {lowStock?.length > 0 && lowStock.slice(0, 2).map((item) => (
            <div key={item.item_id} className="dash-rec-card dash-rec-card--warning">
              <div className="dash-rec-icon"><Package size={20} /></div>
              <div>
                <p className="dash-rec-text">
                  {item.item_name} is low on stock ({item.quantity} {item.unit} remaining)
                </p>
                <button className="dash-rec-btn" onClick={() => navigate('/bridge')}>
                  Reorder →
                </button>
              </div>
            </div>
          ))}

          {!summary?.overdue_amount && lowStock?.length === 0 && (
            <div className="dash-rec-card dash-rec-card--success">
              <div className="dash-rec-icon"><ArrowUpRight size={20} /></div>
              <div>
                <p className="dash-rec-text">Everything looks great! No actions needed right now.</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ── Module Cards ── */}
      <div className="dash-modules">
        <h2 className="dash-section-title">Quick Access</h2>
        <div className="dash-modules-grid">
          <div className="dash-module-card" onClick={() => navigate('/invoices')}>
            <FileText size={28} className="dash-module-icon" />
            <h3>Invoices</h3>
            <p>{formatCurrency(summary?.pending_amount ?? 0)} pending</p>
          </div>
          <div className="dash-module-card" onClick={() => navigate('/bridge')}>
            <Upload size={28} className="dash-module-icon" />
            <h3>Bridge</h3>
            <p>Import &amp; sync data</p>
          </div>
          <div className="dash-module-card" onClick={() => navigate('/chatbot')}>
            <MessageCircle size={28} className="dash-module-icon" />
            <h3>AI Assistant</h3>
            <p>Ask anything</p>
          </div>
        </div>
      </div>
    </div>
  );
}
