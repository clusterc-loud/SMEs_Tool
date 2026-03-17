import React, { useEffect, useState, useMemo } from 'react';
import {
  CheckCircle, Clock, AlertTriangle, ShieldAlert,
  Search, Download, Send, CreditCard, Loader2, FileText,
} from 'lucide-react';
import toast from 'react-hot-toast';
import API from '../api/axios';
import { DEMO_INVOICES } from '../demo/mockData';

const DEMO_MODE = process.env.REACT_APP_DEMO === 'true';

/* helpers */
const fmtCurrency = (v) => `₹${Number(v || 0).toLocaleString('en-IN')}`;
const fmtDate = (d) => d ? new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';
const riskLabel = (score) => score >= 70 ? 'High' : score >= 40 ? 'Medium' : 'Low';
const riskColor = (score) => score >= 70 ? 'danger' : score >= 40 ? 'warning' : 'success';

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

export default function Invoices() {
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState({});
  const [statusFilter, setStatusFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  const fetchInvoices = async () => {
    if (DEMO_MODE) {
      setInvoices(DEMO_INVOICES);
      setLoading(false);
      return;
    }
    try {
      const res = await API.get('/invoices');
      setInvoices(res.data);
    } catch {
      // Fallback to demo data so UI renders
      setInvoices(DEMO_INVOICES);
      toast.error('Could not reach server — showing demo data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchInvoices(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  /* ── computed stats ── */
  const stats = useMemo(() => {
    const s = { paid: { count: 0, amount: 0 }, pending: { count: 0, amount: 0 }, overdue: { count: 0, amount: 0 }, highRisk: { count: 0, amount: 0 } };
    invoices.forEach((inv) => {
      const amt = Number(inv.amount_due || 0);
      if (inv.status === 'paid') { s.paid.count++; s.paid.amount += amt; }
      else if (inv.status === 'pending') { s.pending.count++; s.pending.amount += amt; }
      else if (inv.status === 'overdue') { s.overdue.count++; s.overdue.amount += amt; }
      if (inv.risk_score >= 70) { s.highRisk.count++; s.highRisk.amount += amt; }
    });
    return s;
  }, [invoices]);

  /* ── filter ── */
  const filtered = useMemo(() => {
    let list = invoices;
    if (statusFilter !== 'all') list = list.filter((i) => i.status === statusFilter);
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter((i) =>
        (i.customer_name || '').toLowerCase().includes(q) ||
        (i.invoice_id || '').toLowerCase().includes(q)
      );
    }
    return list;
  }, [invoices, statusFilter, searchQuery]);

  /* ── actions ── */
  const handleRemind = async (id) => {
    if (DEMO_MODE) { toast.success('Reminder sent! (demo)'); return; }
    setActionLoading((p) => ({ ...p, [id]: 'remind' }));
    try {
      await API.post(`/invoices/${id}/remind`);
      toast.success('Reminder sent!');
      fetchInvoices();
    } catch { toast.error('Failed to send reminder'); }
    finally { setActionLoading((p) => ({ ...p, [id]: null })); }
  };

  const handleMarkPaid = async (id) => {
    if (DEMO_MODE) {
      setInvoices((prev) => prev.map((inv) => inv.invoice_id === id ? { ...inv, status: 'paid' } : inv));
      toast.success('Invoice marked as paid! (demo)');
      return;
    }
    setActionLoading((p) => ({ ...p, [id]: 'pay' }));
    try {
      await API.post(`/invoices/${id}/pay`);
      toast.success('Invoice marked as paid!');
      fetchInvoices();
    } catch { toast.error('Failed to mark as paid'); }
    finally { setActionLoading((p) => ({ ...p, [id]: null })); }
  };

  /* ── export CSV ── */
  const exportCSV = () => {
    const headers = ['Customer', 'Amount', 'Due Date', 'Days Overdue', 'Risk Score', 'Status'];
    const rows = filtered.map((i) => [
      i.customer_name || '', i.amount_due, fmtDate(i.due_date),
      i.days_overdue || 0, i.risk_score || 0, i.status,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'invoices_export.csv'; a.click();
    URL.revokeObjectURL(url);
    toast.success('CSV exported!');
  };

  return (
    <div className="invoices-page">
      <div className="page-header">
        <h1 className="page-title">Invoices</h1>
        <button className="btn btn-outline" onClick={exportCSV}>
          <Download size={16} /> Export CSV
        </button>
      </div>

      {/* ── Status Summary Row ── */}
      <div className="inv-status-row">
        <div className="inv-stat-card inv-stat-card--success" onClick={() => setStatusFilter('paid')}>
          <CheckCircle size={22} />
          <div>
            <p className="inv-stat-label">Paid</p>
            <p className="inv-stat-value">{fmtCurrency(stats.paid.amount)}</p>
            <p className="inv-stat-count">{stats.paid.count} invoices</p>
          </div>
        </div>
        <div className="inv-stat-card inv-stat-card--warning" onClick={() => setStatusFilter('pending')}>
          <Clock size={22} />
          <div>
            <p className="inv-stat-label">Pending</p>
            <p className="inv-stat-value">{fmtCurrency(stats.pending.amount)}</p>
            <p className="inv-stat-count">{stats.pending.count} invoices</p>
          </div>
        </div>
        <div className="inv-stat-card inv-stat-card--danger" onClick={() => setStatusFilter('overdue')}>
          <AlertTriangle size={22} />
          <div>
            <p className="inv-stat-label">Overdue</p>
            <p className="inv-stat-value">{fmtCurrency(stats.overdue.amount)}</p>
            <p className="inv-stat-count">{stats.overdue.count} invoices</p>
          </div>
        </div>
        <div className="inv-stat-card inv-stat-card--purple" onClick={() => setStatusFilter('all')}>
          <ShieldAlert size={22} />
          <div>
            <p className="inv-stat-label">High Risk</p>
            <p className="inv-stat-value">{fmtCurrency(stats.highRisk.amount)}</p>
            <p className="inv-stat-count">{stats.highRisk.count} invoices</p>
          </div>
        </div>
      </div>

      {/* ── Filter Bar ── */}
      <div className="inv-filter-bar">
        <div className="inv-search-wrapper">
          <Search size={16} />
          <input
            type="text"
            placeholder="Search by customer name..."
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
          <option value="paid">Paid</option>
          <option value="pending">Pending</option>
          <option value="overdue">Overdue</option>
        </select>
      </div>

      {/* ── Invoices Table ── */}
      {loading ? (
        <SkeletonTable />
      ) : filtered.length === 0 ? (
        <div className="empty-state">
          <FileText size={48} />
          <h3>No invoices found</h3>
          <p>Create an order and mark it as delivered to auto-generate invoices.</p>
        </div>
      ) : (
        <div className="inv-table-wrapper">
          <table className="inv-table">
            <thead>
              <tr>
                <th>Customer</th>
                <th>Amount</th>
                <th>Due Date</th>
                <th>Days Overdue</th>
                <th>Risk Score</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((inv) => (
                <tr key={inv.invoice_id}>
                  <td className="inv-customer-name">{inv.customer_name || 'Unknown'}</td>
                  <td className="inv-amount">{fmtCurrency(inv.amount_due)}</td>
                  <td>{fmtDate(inv.due_date)}</td>
                  <td>{inv.days_overdue || 0}</td>
                  <td>
                    <span className={`badge badge--${riskColor(inv.risk_score)}`}>
                      {riskLabel(inv.risk_score)} ({inv.risk_score})
                    </span>
                  </td>
                  <td>
                    <span className={`status-pill status-pill--${inv.status}`}>
                      {inv.status}
                    </span>
                  </td>
                  <td className="inv-actions">
                    {inv.status !== 'paid' && (
                      <>
                        <button
                          className="btn-icon btn-icon--blue"
                          onClick={() => handleRemind(inv.invoice_id)}
                          disabled={!!actionLoading[inv.invoice_id]}
                          title="Send Reminder"
                        >
                          {actionLoading[inv.invoice_id] === 'remind' ? <Loader2 size={14} className="spin" /> : <Send size={14} />}
                        </button>
                        <button
                          className="btn-icon btn-icon--green"
                          onClick={() => handleMarkPaid(inv.invoice_id)}
                          disabled={!!actionLoading[inv.invoice_id]}
                          title="Mark as Paid"
                        >
                          {actionLoading[inv.invoice_id] === 'pay' ? <Loader2 size={14} className="spin" /> : <CreditCard size={14} />}
                        </button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* ── Auto Follow-Up Status Bar ── */}
      <div className="inv-followup-bar">
        <div className="inv-followup-indicator"></div>
        <span>Auto follow-up scheduler is active · Reminders sent daily at 9:00 AM</span>
      </div>
    </div>
  );
}
