import { create } from 'zustand';
import * as SecureStore from 'expo-secure-store';

import { api, unwrapData } from '../lib/api';

interface AuthUser {
  id: string;
  fullName: string;
  phone: string;
  role: string;
}

interface StoreSummary {
  id: string;
  name: string;
  businessType: string;
}

interface LoginResponse {
  user: AuthUser;
  stores: StoreSummary[];
  selectedStoreId: string | null;
  accessToken: string;
  refreshToken: string;
}

interface SwitchStoreResponse {
  storeId: string;
  accessToken: string;
  refreshToken: string;
}

interface AuthStore {
  user: AuthUser | null;
  stores: StoreSummary[];
  isAuthenticated: boolean;
  isLoading: boolean;
  selectedStoreId: string | null;

  login: (phone: string, password: string) => Promise<void>;
  switchStore: (storeId: string) => Promise<void>;
  logout: () => Promise<void>;
  hydrate: () => Promise<void>;
}

export const useAuthStore = create<AuthStore>((set) => ({
  user: null,
  stores: [],
  isAuthenticated: false,
  isLoading: true,
  selectedStoreId: null,

  login: async (phone: string, password: string) => {
    const res = await api.post('/auth/login', { phone, password });
    const result = unwrapData<LoginResponse>(res);

    await SecureStore.setItemAsync('accessToken', result.accessToken);
    await SecureStore.setItemAsync('refreshToken', result.refreshToken);
    await SecureStore.setItemAsync('user', JSON.stringify(result.user));
    await SecureStore.setItemAsync('stores', JSON.stringify(result.stores || []));

    const storeId = result.selectedStoreId || result.stores?.[0]?.id || null;
    if (storeId) await SecureStore.setItemAsync('selectedStoreId', storeId);

    set({
      user: result.user,
      stores: result.stores || [],
      selectedStoreId: storeId,
      isAuthenticated: true,
      isLoading: false,
    });
  },

  switchStore: async (storeId: string) => {
    const res = await api.post('/stores/switch', { storeId });
    const result = unwrapData<SwitchStoreResponse>(res);
    await SecureStore.setItemAsync('accessToken', result.accessToken);
    await SecureStore.setItemAsync('refreshToken', result.refreshToken);
    await SecureStore.setItemAsync('selectedStoreId', result.storeId);
    set({ selectedStoreId: result.storeId });
  },

  logout: async () => {
    const refreshToken = await SecureStore.getItemAsync('refreshToken');
    if (refreshToken) {
      api.post('/auth/logout', { refreshToken }).catch(() => {});
    }

    await SecureStore.deleteItemAsync('accessToken');
    await SecureStore.deleteItemAsync('refreshToken');
    await SecureStore.deleteItemAsync('user');
    await SecureStore.deleteItemAsync('stores');
    await SecureStore.deleteItemAsync('selectedStoreId');

    set({ user: null, stores: [], selectedStoreId: null, isAuthenticated: false, isLoading: false });
  },

  hydrate: async () => {
    try {
      const token = await SecureStore.getItemAsync('accessToken');
      if (!token) {
        set({ isLoading: false });
        return;
      }
      const userStr = await SecureStore.getItemAsync('user');
      const storesStr = await SecureStore.getItemAsync('stores');
      const selectedStoreId = await SecureStore.getItemAsync('selectedStoreId');
      const user = userStr ? JSON.parse(userStr) : null;
      const stores = storesStr ? JSON.parse(storesStr) : [];

      set({ user, stores, selectedStoreId, isAuthenticated: !!user, isLoading: false });
    } catch {
      set({ isLoading: false });
    }
  },
}));
