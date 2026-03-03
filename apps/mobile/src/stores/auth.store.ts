import { create } from 'zustand';
import * as SecureStore from 'expo-secure-store';

import { api } from '../lib/api';

interface AuthUser {
  id: string;
  fullName: string;
  phone: string;
  role: string;
}

interface AuthStore {
  user: AuthUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  selectedStoreId: string | null;

  login: (phone: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  hydrate: () => Promise<void>;
}

export const useAuthStore = create<AuthStore>((set) => ({
  user: null,
  isAuthenticated: false,
  isLoading: true,
  selectedStoreId: null,

  login: async (phone: string, password: string) => {
    const { data } = await api.post('/auth/login', { phone, password });
    const result = data.data;

    await SecureStore.setItemAsync('accessToken', result.accessToken);
    await SecureStore.setItemAsync('refreshToken', result.refreshToken);
    await SecureStore.setItemAsync('user', JSON.stringify(result.user));

    const storeId = result.stores?.[0]?.id || null;
    if (storeId) await SecureStore.setItemAsync('selectedStoreId', storeId);

    set({
      user: result.user,
      selectedStoreId: storeId,
      isAuthenticated: true,
      isLoading: false,
    });
  },

  logout: async () => {
    const refreshToken = await SecureStore.getItemAsync('refreshToken');
    if (refreshToken) {
      api.post('/auth/logout', { refreshToken }).catch(() => {});
    }

    await SecureStore.deleteItemAsync('accessToken');
    await SecureStore.deleteItemAsync('refreshToken');
    await SecureStore.deleteItemAsync('user');
    await SecureStore.deleteItemAsync('selectedStoreId');

    set({ user: null, selectedStoreId: null, isAuthenticated: false, isLoading: false });
  },

  hydrate: async () => {
    try {
      const token = await SecureStore.getItemAsync('accessToken');
      if (!token) {
        set({ isLoading: false });
        return;
      }
      const userStr = await SecureStore.getItemAsync('user');
      const selectedStoreId = await SecureStore.getItemAsync('selectedStoreId');
      const user = userStr ? JSON.parse(userStr) : null;

      set({ user, selectedStoreId, isAuthenticated: !!user, isLoading: false });
    } catch {
      set({ isLoading: false });
    }
  },
}));
