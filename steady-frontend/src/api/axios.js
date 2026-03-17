import axios from 'axios';

const API = axios.create({
  baseURL: 'http://localhost:5000/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to attach JWT token
API.interceptors.request.use(
  (config) => {
    const token = window.__STEADY_TOKEN__;
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor for error handling
API.interceptors.response.use(
  (response) => response,
  (error) => {
    const isDemo = process.env.REACT_APP_DEMO === 'true';
    if (!isDemo && error.response?.status === 401) {
      window.__STEADY_TOKEN__ = null;
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export default API;
