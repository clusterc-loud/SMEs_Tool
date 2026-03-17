import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Building2, Phone, Globe, Lock, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import API from '../api/axios';

const DEMO_MODE = process.env.REACT_APP_DEMO === 'true';

const LANGUAGES = [
  { value: 'en', label: 'English' },
  { value: 'hi', label: 'Hindi' },
  { value: 'ta', label: 'Tamil' },
  { value: 'te', label: 'Telugu' },
  { value: 'bn', label: 'Bengali' },
];

export default function Register() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    business_name: DEMO_MODE ? 'Ravi Enterprises' : '',
    phone_number: DEMO_MODE ? '9999999999' : '',
    preferred_language: 'en',
    pin: DEMO_MODE ? '1234' : '',
    confirm_pin: DEMO_MODE ? '1234' : '',
  });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  const validate = () => {
    if (DEMO_MODE) return true;
    const errs = {};
    if (!formData.business_name.trim()) errs.business_name = 'Business name is required';
    if (!formData.phone_number.trim()) errs.phone_number = 'Phone number is required';
    else if (!/^\d{10}$/.test(formData.phone_number.trim())) errs.phone_number = 'Enter a valid 10-digit phone number';
    if (!formData.pin) errs.pin = 'PIN is required';
    else if (formData.pin.length < 4 || formData.pin.length > 6) errs.pin = 'PIN must be 4–6 digits';
    if (formData.pin !== formData.confirm_pin) errs.confirm_pin = 'PINs do not match';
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
      toast.success('Account created! (demo)');
      navigate('/dashboard');
      setLoading(false);
      return;
    }

    try {
      const res = await API.post('/auth/register', {
        business_name: formData.business_name.trim(),
        phone_number: formData.phone_number.trim(),
        preferred_language: formData.preferred_language,
        pin: formData.pin,
      });
      login(res.data.token);
      toast.success('Account created successfully!');
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Registration failed. Please try again.');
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
          <h2 className="auth-form-title">Create Your Account</h2>
          <p className="auth-form-subtitle">Start managing your business smarter</p>

          <form onSubmit={handleSubmit} className="auth-form" noValidate>
            <div className="auth-field">
              <label htmlFor="reg-biz">Business Name</label>
              <div className={`auth-input-wrapper ${errors.business_name ? 'auth-input-error' : ''}`}>
                <Building2 size={18} />
                <input
                  id="reg-biz"
                  type="text"
                  name="business_name"
                  placeholder="Your business name"
                  value={formData.business_name}
                  onChange={handleChange}
                />
              </div>
              {errors.business_name && <span className="auth-error-msg">{errors.business_name}</span>}
            </div>

            <div className="auth-field">
              <label htmlFor="reg-phone">Phone Number</label>
              <div className={`auth-input-wrapper ${errors.phone_number ? 'auth-input-error' : ''}`}>
                <Phone size={18} />
                <input
                  id="reg-phone"
                  type="tel"
                  name="phone_number"
                  placeholder="10-digit phone number"
                  value={formData.phone_number}
                  onChange={handleChange}
                  maxLength={10}
                />
              </div>
              {errors.phone_number && <span className="auth-error-msg">{errors.phone_number}</span>}
            </div>

            <div className="auth-field">
              <label htmlFor="reg-lang">Preferred Language</label>
              <div className="auth-input-wrapper">
                <Globe size={18} />
                <select
                  id="reg-lang"
                  name="preferred_language"
                  value={formData.preferred_language}
                  onChange={handleChange}
                >
                  {LANGUAGES.map((lang) => (
                    <option key={lang.value} value={lang.value}>
                      {lang.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="auth-field-row">
              <div className="auth-field">
                <label htmlFor="reg-pin">PIN</label>
                <div className={`auth-input-wrapper ${errors.pin ? 'auth-input-error' : ''}`}>
                  <Lock size={18} />
                  <input
                    id="reg-pin"
                    type="password"
                    name="pin"
                    placeholder="4–6 digits"
                    value={formData.pin}
                    onChange={handleChange}
                    maxLength={6}
                  />
                </div>
                {errors.pin && <span className="auth-error-msg">{errors.pin}</span>}
              </div>

              <div className="auth-field">
                <label htmlFor="reg-confirm">Confirm PIN</label>
                <div className={`auth-input-wrapper ${errors.confirm_pin ? 'auth-input-error' : ''}`}>
                  <Lock size={18} />
                  <input
                    id="reg-confirm"
                    type="password"
                    name="confirm_pin"
                    placeholder="Confirm PIN"
                    value={formData.confirm_pin}
                    onChange={handleChange}
                    maxLength={6}
                  />
                </div>
                {errors.confirm_pin && <span className="auth-error-msg">{errors.confirm_pin}</span>}
              </div>
            </div>

            <button
              type="submit"
              className="auth-submit-btn"
              disabled={loading}
            >
              {loading ? (
                <>
                  <Loader2 size={18} className="spin" />
                  Creating account...
                </>
              ) : (
                'Create Account'
              )}
            </button>
          </form>

          <p className="auth-switch-text">
            Already have an account?{' '}
            <Link to="/login" className="auth-switch-link">Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
