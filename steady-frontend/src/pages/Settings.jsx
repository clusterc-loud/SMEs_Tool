import React, { useState } from 'react';
import {
  User, Building2, Phone, Globe, Bell, Shield, Palette,
  Save, Loader2, ToggleLeft, ToggleRight,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';

const DEMO_MODE = process.env.REACT_APP_DEMO === 'true';

export default function Settings() {
  const { user } = useAuth();

  const [profile, setProfile] = useState({
    business_name: user?.business_name || 'Ravi Enterprises',
    phone_number: '9999999999',
    preferred_language: 'en',
  });

  const [notifications, setNotifications] = useState({
    email_reminders: true,
    sms_reminders: false,
    overdue_alerts: true,
    low_stock_alerts: true,
    weekly_report: true,
  });

  const [saving, setSaving] = useState(false);

  const handleProfileChange = (e) => {
    setProfile({ ...profile, [e.target.name]: e.target.value });
  };

  const toggleNotification = (key) => {
    setNotifications({ ...notifications, [key]: !notifications[key] });
  };

  const handleSave = async () => {
    setSaving(true);
    await new Promise((r) => setTimeout(r, 800));
    toast.success('Settings saved! (demo)');
    setSaving(false);
  };

  return (
    <div className="settings-page">
      <div className="page-header">
        <h1 className="page-title">Settings</h1>
        {DEMO_MODE && (
          <span className="demo-badge">🎭 Demo Mode</span>
        )}
      </div>

      {/* ── Profile Section ── */}
      <div className="settings-section">
        <div className="settings-section-header">
          <div className="settings-section-icon settings-section-icon--primary">
            <User size={20} />
          </div>
          <div>
            <h2 className="settings-section-title">Business Profile</h2>
            <p className="settings-section-desc">Manage your business information</p>
          </div>
        </div>

        <div className="settings-form-grid">
          <div className="settings-field">
            <label>Business Name</label>
            <div className="settings-input-wrapper">
              <Building2 size={16} />
              <input
                type="text"
                name="business_name"
                value={profile.business_name}
                onChange={handleProfileChange}
              />
            </div>
          </div>
          <div className="settings-field">
            <label>Phone Number</label>
            <div className="settings-input-wrapper">
              <Phone size={16} />
              <input
                type="tel"
                name="phone_number"
                value={profile.phone_number}
                onChange={handleProfileChange}
              />
            </div>
          </div>
          <div className="settings-field">
            <label>Preferred Language</label>
            <div className="settings-input-wrapper">
              <Globe size={16} />
              <select
                name="preferred_language"
                value={profile.preferred_language}
                onChange={handleProfileChange}
              >
                <option value="en">English</option>
                <option value="hi">Hindi</option>
                <option value="ta">Tamil</option>
                <option value="te">Telugu</option>
                <option value="bn">Bengali</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* ── Notifications Section ── */}
      <div className="settings-section">
        <div className="settings-section-header">
          <div className="settings-section-icon settings-section-icon--warning">
            <Bell size={20} />
          </div>
          <div>
            <h2 className="settings-section-title">Notifications</h2>
            <p className="settings-section-desc">Control how you receive alerts</p>
          </div>
        </div>

        <div className="settings-toggle-list">
          {[
            { key: 'email_reminders', label: 'Email Reminders', desc: 'Receive payment reminders via email' },
            { key: 'sms_reminders', label: 'SMS Reminders', desc: 'Send SMS reminders to customers' },
            { key: 'overdue_alerts', label: 'Overdue Alerts', desc: 'Get notified when invoices become overdue' },
            { key: 'low_stock_alerts', label: 'Low Stock Alerts', desc: 'Alert when inventory items are running low' },
            { key: 'weekly_report', label: 'Weekly Report', desc: 'Receive a weekly business summary email' },
          ].map(({ key, label, desc }) => (
            <div key={key} className="settings-toggle-item" onClick={() => toggleNotification(key)}>
              <div>
                <p className="settings-toggle-label">{label}</p>
                <p className="settings-toggle-desc">{desc}</p>
              </div>
              <button className="settings-toggle-btn">
                {notifications[key] ? (
                  <ToggleRight size={28} className="settings-toggle--on" />
                ) : (
                  <ToggleLeft size={28} className="settings-toggle--off" />
                )}
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* ── Security Section ── */}
      <div className="settings-section">
        <div className="settings-section-header">
          <div className="settings-section-icon settings-section-icon--danger">
            <Shield size={20} />
          </div>
          <div>
            <h2 className="settings-section-title">Security</h2>
            <p className="settings-section-desc">Manage your account security</p>
          </div>
        </div>

        <div className="settings-form-grid">
          <div className="settings-field">
            <label>Current PIN</label>
            <div className="settings-input-wrapper">
              <Shield size={16} />
              <input type="password" placeholder="Enter current PIN" maxLength={6} />
            </div>
          </div>
          <div className="settings-field">
            <label>New PIN</label>
            <div className="settings-input-wrapper">
              <Shield size={16} />
              <input type="password" placeholder="Enter new PIN" maxLength={6} />
            </div>
          </div>
        </div>
      </div>

      {/* ── Appearance Section ── */}
      <div className="settings-section">
        <div className="settings-section-header">
          <div className="settings-section-icon settings-section-icon--purple">
            <Palette size={20} />
          </div>
          <div>
            <h2 className="settings-section-title">Appearance</h2>
            <p className="settings-section-desc">Customize the look and feel</p>
          </div>
        </div>

        <div className="settings-theme-grid">
          <div className="settings-theme-card settings-theme-card--active">
            <div className="settings-theme-preview settings-theme-preview--light" />
            <span>Light</span>
          </div>
          <div className="settings-theme-card">
            <div className="settings-theme-preview settings-theme-preview--dark" />
            <span>Dark <span style={{ fontSize: 10, color: '#9B9B9B' }}>(Coming soon)</span></span>
          </div>
        </div>
      </div>

      {/* ── Save Button ── */}
      <button className="settings-save-btn" onClick={handleSave} disabled={saving}>
        {saving ? (
          <><Loader2 size={18} className="spin" /> Saving...</>
        ) : (
          <><Save size={18} /> Save Changes</>
        )}
      </button>
    </div>
  );
}
