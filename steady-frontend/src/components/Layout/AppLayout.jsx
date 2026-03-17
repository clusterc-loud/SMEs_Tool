import React, { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Search, Bell, ChevronDown } from 'lucide-react';
import Sidebar from './Sidebar';
import { useAuth } from '../../context/AuthContext';

export default function AppLayout() {
  const { user } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');
  const period = 'Last 30 Days';

  return (
    <div className="app-layout">
      <Sidebar />

      <div className="app-main">
        {/* Header */}
        <header className="app-header">
          <div className="header-search">
            <Search size={18} className="header-search-icon" />
            <input
              type="text"
              placeholder="Search orders, invoices, customers..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="header-search-input"
            />
          </div>

          <div className="header-period">
            <button className="header-period-btn">
              {period}
              <ChevronDown size={16} />
            </button>
          </div>

          <div className="header-user-section">
            <button className="header-notification-btn">
              <Bell size={20} />
              <span className="header-notification-dot"></span>
            </button>
            <div className="header-avatar">
              {user?.business_name?.charAt(0)?.toUpperCase() || 'S'}
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="app-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
