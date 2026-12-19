import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  withCredentials: true, // Always send HTTP-only auth cookies
  headers: {
    'Content-Type': 'application/json',
  },
});

export default api;
