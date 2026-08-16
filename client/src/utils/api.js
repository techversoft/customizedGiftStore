import axios from 'axios';
import { getSession } from 'next-auth/react';

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use(
  async (config) => {
    const session = await getSession();
    if (session && session.user && session.user.token) {
      config.headers.Authorization = `Bearer ${session.user.token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Simple client-side cache store (in-memory & sessionStorage fallback)
const memoryCache = new Map();

api.getCached = async (url, ttl = 5 * 60 * 1000) => {
  const isClient = typeof window !== 'undefined';
  const cacheKey = `api_cache_${url}`;

  if (isClient) {
    const cachedItem = sessionStorage.getItem(cacheKey);
    if (cachedItem) {
      try {
        const { value, expiry } = JSON.parse(cachedItem);
        // If not expired, return immediately
        if (expiry > Date.now()) {
          return { data: value };
        }
      } catch (e) {}
    }
  } else {
    // In-memory cache for server-side fallback
    const cached = memoryCache.get(url);
    if (cached && cached.expiry > Date.now()) {
      return { data: cached.value };
    }
  }

  try {
    // Fetch fresh data
    const response = await api.get(url);
    if (isClient) {
      try {
        sessionStorage.setItem(cacheKey, JSON.stringify({
          value: response.data,
          expiry: Date.now() + ttl
        }));
      } catch (e) {}
    } else {
      memoryCache.set(url, {
        value: response.data,
        expiry: Date.now() + ttl
      });
    }
    return response;
  } catch (error) {
    // OFFLINE / BACKUP FALLBACK SYNC:
    // If the network call fails, try to return whatever we have in cache (even if expired!)
    if (isClient) {
      const cachedItem = sessionStorage.getItem(cacheKey);
      if (cachedItem) {
        try {
          const { value } = JSON.parse(cachedItem);
          console.warn(`API request to ${url} failed. Using offline cached fallback data.`);
          return { data: value, isFallback: true };
        } catch (e) {}
      }
    }
    throw error;
  }
};

export default api;
