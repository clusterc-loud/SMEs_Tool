import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Phone, Lock, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import API from '../api/axios';

const DEMO_MODE = process.env.REACT_APP_DEMO === 'true';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    phone_number: DEMO_MODE ? '9999999999' : '',
    pin: DEMO_MODE ? '1234' : '',
  });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  const validate = () => {
    if (DEMO_MODE) return true;
    const errs = {};
    if (!formData.phone_number.trim()) errs.phone_number = 'Phone number is required';
    else if (!/^\d{10}$/.test(formData.phone_number.trim())) errs.phone_number = 'Enter a valid 10-digit phone number';
    if (!formData.pin) errs.pin = 'PIN is required';
    else if (formData.pin.length < 4 || formData.pin.length > 6) errs.pin = 'PIN must be 4–6 digits';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setLoading(true);

    if (DEMO_MODE) {
      await new Promise((r) => setTimeout(r, 600));
      login('demo-token');
      toast.success('Welcome back! (demo)');
      navigate('/dashboard');
      setLoading(false);
      return;
    }

    try {
      const res = await API.post('/auth/login', {
        phone_number: formData.phone_number.trim(),
        pin: formData.pin,
      });
      login(res.data.token);
      toast.success('Welcome back!');
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Login failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    if (errors[e.target.name]) {
      setErrors({ ...errors, [e.target.name]: '' });
    }
  };

  return (
    <div className="auth-page">
      {/* Left Panel — Gradient image */}
      <div className="auth-left-panel">
        <div className="auth-left-overlay">
          <div className="auth-left-content">
            <h1 className="auth-left-logo">STEADY</h1>
            <p className="auth-left-tagline">
              Three Simple Tools.<br />
              One Platform.<br />
              Zero Chaos.
            </p>
            <div className="auth-left-features">
              <span>AI Chatbot</span>
              <span>•</span>
              <span>Order Management</span>
              <span>•</span>
              <span>Business Analytics</span>
            </div>
          </div>
        </div>
      </div>

      {/* Right Panel — Form */}
      <div className="auth-right-panel">
        <div className="auth-form-container">
          <h2 className="auth-form-title">Welcome Back</h2>
          <p className="auth-form-subtitle">Sign in to your Steady account</p>

          <form onSubmit={handleSubmit} className="auth-form" noValidate>
            <div className="auth-field">
              <label htmlFor="login-phone">Phone Number</label>
              <div className={`auth-input-wrapper ${errors.phone_number ? 'auth-input-error' : ''}`}>
                <Phone size={18} />
                <input
                  id="login-phone"
                  type="tel"
                  name="phone_number"
                  placeholder="Enter 10-digit phone number"
                  value={formData.phone_number}
                  onChange={handleChange}
                  maxLength={10}
                />
              </div>
              {errors.phone_number && <span className="auth-error-msg">{errors.phone_number}</span>}
            </div>

            <div className="auth-field">
              <label htmlFor="login-pin">PIN</label>
              <div className={`auth-input-wrapper ${errors.pin ? 'auth-input-error' : ''}`}>
                <Lock size={18} />
                <input
                  id="login-pin"
                  type="password"
                  name="pin"
                  placeholder="Enter your 4–6 digit PIN"
                  value={formData.pin}
                  onChange={handleChange}
                  maxLength={6}
                />
              </div>
              {errors.pin && <span className="auth-error-msg">{errors.pin}</span>}
            </div>

            <button
              type="submit"
              className="auth-submit-btn"
              disabled={loading}
            >
              {loading ? (
                <>
                  <Loader2 size={18} className="spin" />
                  Signing in...
                </>
              ) : (
                'Sign In'
              )}
            </button>
          </form>

          <p className="auth-switch-text">
            Don't have an account?{' '}
            <Link to="/register" className="auth-switch-link">Create one</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
