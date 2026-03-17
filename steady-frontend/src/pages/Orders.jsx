import React, { useEffect, useState, useMemo } from 'react';
import {
  ShoppingCart, Search, Package, Truck, CheckCircle2,
  Clock, FileText,
} from 'lucide-react';
import toast from 'react-hot-toast';
import API from '../api/axios';
import { DEMO_ORDERS } from '../demo/mockData';

const DEMO_MODE = process.env.REACT_APP_DEMO === 'true';

/* helpers */
const fmtCurrency = (v) => `₹${Number(v || 0).toLocaleString('en-IN')}`;
const fmtDate = (d) =>
  d
    ? new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
    : '—';

const STATUS_CONFIG = {
  draft:      { label: 'Draft',      color: 'text-secondary', icon: FileText },
  confirmed:  { label: 'Confirmed',  color: 'primary',        icon: CheckCircle2 },
  processing: { label: 'Processing', color: 'warning',        icon: Clock },
  shipped:    { label: 'Shipped',    color: 'primary',        icon: Truck },
  delivered:  { label: 'Delivered',  color: 'success',        icon: Package },
  completed:  { label: 'Completed',  color: 'success',        icon: CheckCircle2 },
  cancelled:  { label: 'Cancelled',  color: 'danger',         icon: FileText },
};

const STATUS_OPTIONS = [
  'draft', 'confirmed', 'processing', 'shipped', 'delivered', 'completed', 'cancelled',
];

/* ── Skeleton ── */
function SkeletonTable() {
  return (
    <div className="inv-skeleton-table">
      {[1, 2, 3, 4, 5].map((i) => (
        <div key={i} className="skeleton skeleton-row" />
      ))}
    </div>
  );
}

export default function Orders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [updatingId, setUpdatingId] = useState(null);

  const fetchOrders = async () => {
    if (DEMO_MODE) {
      setOrders(DEMO_ORDERS);
      setLoading(false);
      return;
    }
    try {
      const res = await API.get('/orders');
      setOrders(res.data);
    } catch {
      setOrders(DEMO_ORDERS);
      toast.error('Could not reach server — showing demo data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchOrders(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  /* ── computed stats ── */
  const stats = useMemo(() => {
    const s = {
      total: { count: orders.length, amount: 0 },
      active: { count: 0, amount: 0 },
      shipped: { count: 0, amount: 0 },
      delivered: { count: 0, amount: 0 },
    };
    orders.forEach((o) => {
      const amt = Number(o.total_amount || 0);
      s.total.amount += amt;
      if (['confirmed', 'processing'].includes(o.status)) { s.active.count++; s.active.amount += amt; }
      if (o.status === 'shipped') { s.shipped.count++; s.shipped.amount += amt; }
      if (['delivered', 'completed'].includes(o.status)) { s.delivered.count++; s.delivered.amount += amt; }
    });
    return s;
  }, [orders]);

  /* ── filter ── */
  const filtered = useMemo(() => {
    let list = orders;
    if (statusFilter !== 'all') list = list.filter((o) => o.status === statusFilter);
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter((o) =>
        (o.customer_name || '').toLowerCase().includes(q) ||
        (o.order_id || '').toLowerCase().includes(q) ||
        (o.notes || '').toLowerCase().includes(q)
      );
    }
    return list;
  }, [orders, statusFilter, searchQuery]);

  /* ── status update ── */
  const handleStatusChange = async (orderId, newStatus) => {
    setUpdatingId(orderId);

    if (DEMO_MODE) {
      await new Promise((r) => setTimeout(r, 400));
      setOrders((prev) =>
        prev.map((o) => o.order_id === orderId ? { ...o, status: newStatus } : o)
      );
      if (newStatus === 'delivered') {
        toast.success('Invoice auto-created for this order (demo)');
      } else {
        toast.success(`Status updated to ${newStatus} (demo)`);
      }
      setUpdatingId(null);
      return;
    }

    try {
      const res = await API.patch(`/orders/${orderId}/status`, { status: newStatus });
      if (newStatus === 'delivered' && res.data?.invoice) {
        toast.success('Invoice auto-created for this order');
      } else {
        toast.success(`Status updated to ${newStatus}`);
      }
      fetchOrders();
    } catch {
      toast.error('Failed to update status');
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="orders-page">
      <div className="page-header">
        <h1 className="page-title">Orders</h1>
        {DEMO_MODE && (
          <span className="demo-badge">🎭 Demo Mode</span>
        )}
      </div>

      {/* ── Status Summary ── */}
      <div className="inv-status-row">
        <div className="inv-stat-card inv-stat-card--purple" onClick={() => setStatusFilter('all')}>
          <ShoppingCart size={22} />
          <div>
            <p className="inv-stat-label">Total Orders</p>
            <p className="inv-stat-value">{stats.total.count}</p>
            <p className="inv-stat-count">{fmtCurrency(stats.total.amount)}</p>
          </div>
        </div>
        <div className="inv-stat-card inv-stat-card--warning" onClick={() => setStatusFilter('processing')}>
          <Clock size={22} />
          <div>
            <p className="inv-stat-label">Active</p>
            <p className="inv-stat-value">{stats.active.count}</p>
            <p className="inv-stat-count">{fmtCurrency(stats.active.amount)}</p>
          </div>
        </div>
        <div className="inv-stat-card inv-stat-card--primary" onClick={() => setStatusFilter('shipped')}>
          <Truck size={22} />
          <div>
            <p className="inv-stat-label">Shipped</p>
            <p className="inv-stat-value">{stats.shipped.count}</p>
            <p className="inv-stat-count">{fmtCurrency(stats.shipped.amount)}</p>
          </div>
        </div>
        <div className="inv-stat-card inv-stat-card--success" onClick={() => setStatusFilter('delivered')}>
          <Package size={22} />
          <div>
            <p className="inv-stat-label">Delivered</p>
            <p className="inv-stat-value">{stats.delivered.count}</p>
            <p className="inv-stat-count">{fmtCurrency(stats.delivered.amount)}</p>
          </div>
        </div>
      </div>

      {/* ── Filter Bar ── */}
      <div className="inv-filter-bar">
        <div className="inv-search-wrapper">
          <Search size={16} />
          <input
            type="text"
            placeholder="Search by customer, order ID, or notes..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
        <select
          className="inv-status-select"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="all">All Statuses</option>
          {STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>{STATUS_CONFIG[s].label}</option>
          ))}
        </select>
      </div>

      {/* ── Orders Table ── */}
      {loading ? (
        <SkeletonTable />
      ) : filtered.length === 0 ? (
        <div className="empty-state">
          <ShoppingCart size={48} />
          <h3>No orders found</h3>
          <p>Create your first order to start managing your business.</p>
        </div>
      ) : (
        <div className="inv-table-wrapper">
          <table className="inv-table">
            <thead>
              <tr>
                <th>Order ID</th>
                <th>Customer</th>
                <th>Amount</th>
                <th>Delivery Date</th>
                <th>Notes</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((order) => {
                const cfg = STATUS_CONFIG[order.status] || STATUS_CONFIG.draft;
                return (
                  <tr key={order.order_id}>
                    <td style={{ fontFamily: 'monospace', fontSize: 12, color: '#9B9B9B' }}>
                      {order.order_id}
                    </td>
                    <td className="inv-customer-name">{order.customer_name || 'Unknown'}</td>
                    <td className="inv-amount">{fmtCurrency(order.total_amount)}</td>
                    <td>{fmtDate(order.delivery_date)}</td>
                    <td style={{ maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: '#9B9B9B' }}>
                      {order.notes || '—'}
                    </td>
                    <td>
                      <span className={`status-pill status-pill--${
                        ['delivered','completed'].includes(order.status) ? 'paid' :
                        ['processing','shipped','confirmed'].includes(order.status) ? 'pending' :
                        order.status === 'cancelled' ? 'overdue' : 'pending'
                      }`}>
                        {cfg.label}
                      </span>
                    </td>
                    <td>
                      {order.status !== 'completed' && order.status !== 'cancelled' ? (
                        <select
                          className="order-status-select"
                          value={order.status}
                          onChange={(e) => handleStatusChange(order.order_id, e.target.value)}
                          disabled={updatingId === order.order_id}
                        >
                          {STATUS_OPTIONS.map((s) => (
                            <option key={s} value={s}>{STATUS_CONFIG[s].label}</option>
                          ))}
                        </select>
                      ) : (
                        <span style={{ color: '#9B9B9B', fontSize: 12 }}>—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
