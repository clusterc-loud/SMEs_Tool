import React, { createContext, useContext, useState, useCallback } from 'react';
import { jwtDecode } from 'jwt-decode';
import { DEMO_USER } from '../demo/mockData';

const DEMO_MODE = process.env.REACT_APP_DEMO === 'true';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  // In demo mode seed a real-looking user so ProtectedRoutes all open
  const [user, setUser] = useState(DEMO_MODE ? DEMO_USER : null);
  const [token, setToken] = useState(DEMO_MODE ? 'demo-token' : null);

  const login = useCallback((newToken) => {
    if (DEMO_MODE) return; // no-op in demo mode
    try {
      const decoded = jwtDecode(newToken);
      setToken(newToken);
      setUser({
        user_id: decoded.user_id,
        business_name: decoded.business_name,
      });
      window.__STEADY_TOKEN__ = newToken;
    } catch (err) {
      console.error('Failed to decode token:', err);
    }
  }, []);

  const logout = useCallback(() => {
    setToken(null);
    setUser(null);
    window.__STEADY_TOKEN__ = null;
  }, []);

  const isAuthenticated = DEMO_MODE || (!!token && !!user);

  return (
    <AuthContext.Provider value={{ user, token, login, logout, isAuthenticated }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

export default AuthContext;
