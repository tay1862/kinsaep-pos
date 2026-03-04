import { create } from 'zustand';

import { api } from '@/lib/api';

interface AuthUser {
  id: string;
  fullName: string;
  phone: string;
  role: string;
}

interface AuthTenant {
  id: string;
  name: string;
  slug: string;
}

interface AuthStore {
  user: AuthUser | null;
  tenant: AuthTenant | null;
  stores: Array<{ id: string; name: string; businessType: string }>;
  selectedStoreId: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;

  login: (phone: string, password: string) => Promise<void>;
  logout: () => void;
  selectStore: (storeId: string) => void;
  hydrate: () => void;
}

export const useAuthStore = create<AuthStore>((set) => ({
  user: null,
  tenant: null,
  stores: [],
  selectedStoreId: null,
  isAuthenticated: false,
  isLoading: true,

  login: async (phone: string, password: string) => {
    const { data } = await api.post('/auth/login', { phone, password });
    const result = data.data;

    localStorage.setItem('accessToken', result.accessToken);
    localStorage.setItem('refreshToken', result.refreshToken);
    document.cookie = `accessToken=${result.accessToken}; path=/; max-age=86400`;
    localStorage.setItem('user', JSON.stringify(result.user));
    localStorage.setItem('tenant', JSON.stringify(result.tenant));
    localStorage.setItem('stores', JSON.stringify(result.stores));

    const storeId = result.stores[0]?.id || null;
    if (storeId) localStorage.setItem('selectedStoreId', storeId);

    set({
      user: result.user,
      tenant: result.tenant,
      stores: result.stores,
      selectedStoreId: storeId,
      isAuthenticated: true,
      isLoading: false,
    });
  },

  logout: () => {
    const refreshToken = localStorage.getItem('refreshToken');
    if (refreshToken) {
      api.post('/auth/logout', { refreshToken }).catch(() => {});
    }

    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('user');
    localStorage.removeItem('tenant');
    localStorage.removeItem('stores');
    localStorage.removeItem('selectedStoreId');
    document.cookie = 'accessToken=; path=/; max-age=0';

    set({
      user: null,
      tenant: null,
      stores: [],
      selectedStoreId: null,
      isAuthenticated: false,
      isLoading: false,
    });
  },

  selectStore: (storeId: string) => {
    localStorage.setItem('selectedStoreId', storeId);
    set({ selectedStoreId: storeId });
  },

  hydrate: () => {
    if (typeof window === 'undefined') return;

    const token = localStorage.getItem('accessToken');
    if (!token) {
      set({ isLoading: false });
      return;
    }

    try {
      const user = JSON.parse(localStorage.getItem('user') || 'null');
      const tenant = JSON.parse(localStorage.getItem('tenant') || 'null');
      const stores = JSON.parse(localStorage.getItem('stores') || '[]');
      const selectedStoreId = localStorage.getItem('selectedStoreId');

      set({
        user,
        tenant,
        stores,
        selectedStoreId,
        isAuthenticated: !!user,
        isLoading: false,
      });
    } catch {
      set({ isLoading: false });
    }
  },
}));
