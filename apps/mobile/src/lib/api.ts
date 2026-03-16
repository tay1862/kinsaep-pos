import type { AxiosResponse } from 'axios';
import axios from 'axios';
import Constants from 'expo-constants';
import * as SecureStore from 'expo-secure-store';

function getApiBase(): string {
  const envBase = process.env.EXPO_PUBLIC_API_URL;
  if (envBase) {
    return envBase;
  }

  // In Expo Go, use the local dev machine host if available.
  const debuggerHost = Constants.expoConfig?.hostUri;
  if (debuggerHost) {
    const ip = debuggerHost.split(':')[0];
    return `http://${ip}:3007/v1`;
  }

  return 'http://localhost:3007/v1';
}

const API_BASE = getApiBase();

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

api.interceptors.request.use(async (config) => {
  const token = await SecureStore.getItemAsync('accessToken');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;

      const refreshToken = await SecureStore.getItemAsync('refreshToken');
      if (refreshToken) {
        try {
          const { data } = await axios.post(`${API_BASE}/auth/refresh`, {
            refreshToken,
          });
          const payload = data?.data ?? data;
          await SecureStore.setItemAsync('accessToken', payload.accessToken);
          await SecureStore.setItemAsync('refreshToken', payload.refreshToken);
          if (payload.storeId) {
            await SecureStore.setItemAsync('selectedStoreId', payload.storeId);
          }
          originalRequest.headers.Authorization = `Bearer ${payload.accessToken}`;
          return api(originalRequest);
        } catch {
          await SecureStore.deleteItemAsync('accessToken');
          await SecureStore.deleteItemAsync('refreshToken');
        }
      }
    }

    return Promise.reject(error);
  },
);
