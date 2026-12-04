import axios from 'axios';
import { API_URL, TOKEN_KEY, ROUTES } from '../utils/constants.js';

// ---------- Token storage ----------
export const tokenStorage = {
  get() {
    try {
      return localStorage.getItem(TOKEN_KEY);
    } catch {
      return null;
    }
  },
  set(token) {
    try {
      localStorage.setItem(TOKEN_KEY, token);
    } catch {
      // storage unavailable: the user will simply need to log in again next time
    }
  },
  remove() {
    try {
      localStorage.removeItem(TOKEN_KEY);
    } catch {
      // ignore
    }
  },
};

// ---------- Axios instance ----------
const api = axios.create({
  baseURL: API_URL,
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
});

// Attach the JWT to every outgoing request.
api.interceptors.request.use((config) => {
  const token = tokenStorage.get();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Global 401 handling: expired or invalid session -> clear token and go to login.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const url = error.config?.url || '';
    const isAuthAttempt = url.includes('/auth/login') || url.includes('/auth/register');

    if (status === 401 && !isAuthAttempt && tokenStorage.get()) {
      tokenStorage.remove();
      if (window.location.pathname !== ROUTES.LOGIN) {
        window.location.assign(ROUTES.LOGIN);
      }
    }

    return Promise.reject(error);
  }
);

// Turns any request failure into { status, message, errors } for the UI.
export const getApiError = (error) => {
  if (error.response) {
    const { status, data } = error.response;
    return {
      status,
      message: data?.message || 'Something went wrong. Please try again.',
      errors: Array.isArray(data?.errors) ? data.errors : [],
    };
  }

  if (error.request) {
    return {
      status: 0,
      message: 'Unable to reach the server. Please check your connection and try again.',
      errors: [],
    };
  }

  return { status: 0, message: error.message || 'Something went wrong.', errors: [] };
};

export default api;