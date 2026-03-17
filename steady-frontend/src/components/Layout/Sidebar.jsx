import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  ShoppingCart,
  FileText,
  Upload,
  MessageCircle,
  BarChart2,
  Settings,
  LogOut,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

const navItems = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Home' },
  { to: '/orders', icon: ShoppingCart, label: 'Orders' },
  { to: '/invoices', icon: FileText, label: 'Invoices' },
  { to: '/bridge', icon: Upload, label: 'Bridge' },
  { to: '/chatbot', icon: MessageCircle, label: 'Chatbot' },
  { to: '/analytics', icon: BarChart2, label: 'Analytics' },
  { to: '/settings', icon: Settings, label: 'Settings' },
];

export default function Sidebar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <aside className="sidebar">
      {/* Logo */}
      <div className="sidebar-logo">
        <span className="sidebar-logo-text">STEADY</span>
      </div>

      {/* Navigation */}
      <nav className="sidebar-nav">
        {navItems.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `sidebar-nav-item ${isActive ? 'sidebar-nav-item--active' : ''}`
            }
          >
            <Icon size={20} strokeWidth={1.8} />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      {/* User section */}
      <div className="sidebar-user">
        <div className="sidebar-user-avatar">
          {user?.business_name?.charAt(0)?.toUpperCase() || 'S'}
        </div>
        <div className="sidebar-user-info">
          <p className="sidebar-user-name">{user?.business_name || 'Business'}</p>
          <button className="sidebar-logout-btn" onClick={handleLogout}>
            <LogOut size={14} />
            <span>Log out</span>
          </button>
        </div>
      </div>
    </aside>
  );
}
