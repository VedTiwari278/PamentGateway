import axios from 'axios';

const API_ORIGIN = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');

const api = axios.create({
  baseURL: API_ORIGIN ? `${API_ORIGIN}/api` : '/api',
  withCredentials: true, // Always send HTTP-only auth cookies
  headers: {
    'Content-Type': 'application/json',
  },
});

export { API_ORIGIN };
export default api;
