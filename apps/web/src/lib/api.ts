import type { AxiosResponse } from 'axios';
import axios from 'axios';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3007/v1';

export interface ApiEnvelope<T> {
  success: boolean;
  data: T;
  meta?: Record<string, unknown>;
  error?: {
    code?: string;
    message?: string;
    details?: Array<{ field?: string; message: string }>;
  };
}

export function unwrapData<T>(response: AxiosResponse<ApiEnvelope<T> | T>): T {
  const body = response.data as ApiEnvelope<T>;
  if (body && typeof body === 'object' && 'success' in body && 'data' in body) {
    return body.data;
  }
  return response.data as T;
}

export function unwrapEnvelope<T>(response: AxiosResponse<ApiEnvelope<T>>): ApiEnvelope<T> {
  return response.data;
}

export const api = axios.create({
  baseURL: API_BASE,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('accessToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    const clearSession = () => {
      localStorage.removeItem('accessToken');
      localStorage.removeItem('refreshToken');
      localStorage.removeItem('selectedStoreId');
      localStorage.removeItem('user');
      document.cookie = 'accessToken=; path=/; max-age=0';
    };

    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;

      const refreshToken = localStorage.getItem('refreshToken');
      if (refreshToken) {
        try {
          const { data } = await axios.post(`${API_BASE}/auth/refresh`, {
            refreshToken,
          });
          const payload = data?.data ?? data;
          localStorage.setItem('accessToken', payload.accessToken);
          localStorage.setItem('refreshToken', payload.refreshToken);
          if (payload.storeId) {
            localStorage.setItem('selectedStoreId', payload.storeId);
          }
          document.cookie = `accessToken=${payload.accessToken}; path=/; max-age=86400; SameSite=Strict${window.location.protocol === 'https:' ? '; Secure' : ''}`;
          originalRequest.headers.Authorization = `Bearer ${payload.accessToken}`;
          return api(originalRequest);
        } catch {
          clearSession();
          window.location.href = '/login';
        }
      } else {
        clearSession();
        window.location.href = '/login';
      }
    }

    if (error.response?.status === 403 && typeof window !== 'undefined') {
      const message = error.response?.data?.error?.message as string | undefined;
      if (message?.includes('context is required')) {
        const user = JSON.parse(localStorage.getItem('user') || 'null') as { role?: string } | null;
        if (user?.role === 'superadmin') {
          window.location.href = '/admin';
        } else {
          clearSession();
          window.location.href = '/login';
        }
      }
    }

    return Promise.reject(error);
  },
);
