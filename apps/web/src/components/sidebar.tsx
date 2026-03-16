'use client';

import {
  Activity,
  BarChart3,
  ChevronsUpDown,
  Clock,
  LayoutDashboard,
  LogOut,
  Package,
  Receipt,
  Settings,
  Shield,
  ShoppingCart,
  Store,
  Tag,
  UserCog,
  Users,
  Warehouse,
  X,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';

import { api, unwrapData } from '@/lib/api';
import { useAuthStore } from '@/stores/auth.store';

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
}

export const NAV_ITEMS: NavItem[] = [
  { href: '/dashboard', label: 'ໜ້າຫຼັກ', icon: LayoutDashboard },
  { href: '/dashboard/pos', label: 'ຂາຍສິນຄ້າ', icon: ShoppingCart },
  { href: '/dashboard/products', label: 'ສິນຄ້າ', icon: Package },
  { href: '/dashboard/categories', label: 'ໝວດໝູ່', icon: Tag },
  { href: '/dashboard/orders', label: 'ອໍເດີ', icon: Receipt },
  { href: '/dashboard/customers', label: 'ລູກຄ້າ', icon: Users },
  { href: '/dashboard/employees', label: 'ພະນັກງານ', icon: UserCog },
  { href: '/dashboard/inventory', label: 'ສະຕືອກ', icon: Warehouse },
  { href: '/dashboard/shifts', label: 'ຈັດການກະ', icon: Clock },
  { href: '/dashboard/activity', label: 'ກິດຈະກຳ', icon: Activity },
  { href: '/dashboard/reports', label: 'ລາຍງານ', icon: BarChart3 },
  { href: '/dashboard/settings', label: 'ຕັ້ງຄ່າ', icon: Settings },
];

interface StoreInfo {
  id: string;
  name: string;
  address?: string;
}

interface SidebarProps {
  variant?: 'desktop' | 'mobile';
  onNavigate?: () => void;
}

export function Sidebar({ variant = 'desktop', onNavigate }: SidebarProps) {
  const pathname = usePathname();
  const { user, logout, selectStore, selectedStoreId } = useAuthStore();
  const [stores, setStores] = useState<StoreInfo[]>([]);
  const [currentStore, setCurrentStore] = useState<string>('');
  const [showStoreMenu, setShowStoreMenu] = useState(false);

  const fetchStores = useCallback(async () => {
    try {
      const res = await api.get('/stores');
      const list = unwrapData<StoreInfo[]>(res);
      setStores(list);
    } catch {
      // ignore store loading failure in nav
    }
  }, []);

  useEffect(() => {
    fetchStores();
  }, [fetchStores]);

  useEffect(() => {
    if (!stores.length) return;
    const selected = selectedStoreId
      ? stores.find((store) => store.id === selectedStoreId)
      : stores[0];
    if (selected) setCurrentStore(selected.name);
  }, [selectedStoreId, stores]);

  const handleSwitchStore = async (storeId: string) => {
    try {
      await selectStore(storeId);
      const store = stores.find((s) => s.id === storeId);
      if (store) setCurrentStore(store.name);
      setShowStoreMenu(false);
      onNavigate?.();
    } catch {
      toast.error('ບໍ່ສາມາດປ່ຽນຮ້ານໄດ້');
    }
  };

  const handleLogout = () => {
    logout();
    window.location.href = '/login';
  };

  const isActive = (href: string) => {
    if (href === '/dashboard') return pathname === '/dashboard';
    return pathname.startsWith(href);
  };

  const containerClass =
    variant === 'desktop'
      ? 'fixed left-0 top-0 z-40 hidden h-screen w-64 border-r border-border bg-card lg:block'
      : 'h-full w-72 border-r border-border bg-card';

  return (
    <aside className={containerClass}>
      <div className="flex h-full flex-col">
        <div className="flex h-16 items-center justify-between border-b border-border px-4 lg:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-orange-600">
              <Store className="h-4.5 w-4.5 text-white" />
            </div>
            <div>
              <span className="text-lg font-bold text-foreground">KINSAEP</span>
              <span className="ml-1.5 rounded bg-orange-100 px-1.5 py-0.5 text-[10px] font-semibold text-orange-700 dark:bg-orange-900 dark:text-orange-300">
                POS
              </span>
            </div>
          </div>
          {variant === 'mobile' && (
            <button
              onClick={onNavigate}
              className="rounded-md p-1 text-muted-foreground hover:bg-accent hover:text-foreground"
              aria-label="Close menu"
            >
              <X className="h-5 w-5" />
            </button>
          )}
        </div>

        {stores.length > 1 && (
          <div className="relative border-b border-border px-3 py-2">
            <button
              onClick={() => setShowStoreMenu(!showStoreMenu)}
              className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-sm hover:bg-accent transition-colors"
            >
              <div className="flex min-w-0 items-center gap-2">
                <Store className="h-4 w-4 shrink-0 text-muted-foreground" />
                <span className="truncate font-medium">{currentStore}</span>
              </div>
              <ChevronsUpDown className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
            </button>
            {showStoreMenu && (
              <div className="absolute left-3 right-3 top-full z-50 mt-1 rounded-lg border bg-card shadow-lg">
                {stores.map((s) => (
                  <button
                    key={s.id}
                    onClick={() => void handleSwitchStore(s.id)}
                    className={`flex w-full items-start gap-2 px-3 py-2 text-left text-sm transition-colors hover:bg-accent first:rounded-t-lg last:rounded-b-lg ${
                      currentStore === s.name
                        ? 'bg-orange-50 text-orange-700 dark:bg-orange-950 dark:text-orange-400'
                        : ''
                    }`}
                  >
                    <Store className="mt-0.5 h-4 w-4 shrink-0" />
                    <div className="min-w-0">
                      <p className="truncate font-medium">{s.name}</p>
                      {s.address && <p className="truncate text-xs text-muted-foreground">{s.address}</p>}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                isActive(item.href)
                  ? 'bg-orange-50 text-orange-700 dark:bg-orange-950 dark:text-orange-400'
                  : 'text-muted-foreground hover:bg-accent hover:text-foreground'
              }`}
            >
              <item.icon className="h-[18px] w-[18px]" />
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="border-t border-border p-4">
          {user?.role === 'superadmin' && (
            <Link
              href="/admin"
              onClick={onNavigate}
              className="mb-3 flex items-center justify-center gap-2 rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-red-700 transition-colors hover:bg-red-100 dark:bg-red-950 dark:text-red-400"
            >
              <Shield className="h-4 w-4" />
              Super Admin
            </Link>
          )}
          <div className="mb-3">
            <p className="text-sm font-medium">{user?.fullName || 'User'}</p>
            <p className="text-xs text-muted-foreground">{user?.phone}</p>
          </div>
          <button
            onClick={handleLogout}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-border px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-destructive hover:text-destructive-foreground"
          >
            <LogOut className="h-4 w-4" />
            ອອກຈາກລະບົບ
          </button>
        </div>
      </div>
    </aside>
  );
}
