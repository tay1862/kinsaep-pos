'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  ShoppingCart,
  Package,
  Tag,
  Receipt,
  Users,
  UserCog,
  Warehouse,
  BarChart3,
  Clock,
  Settings,
  LogOut,
  Store,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useAuthStore } from '@/stores/auth.store';

const navItems: { href: string; label: string; icon: LucideIcon }[] = [
  { href: '/dashboard', label: 'ໜ້າຫຼັກ', icon: LayoutDashboard },
  { href: '/dashboard/pos', label: 'ຂາຍສິນຄ້າ', icon: ShoppingCart },
  { href: '/dashboard/products', label: 'ສິນຄ້າ', icon: Package },
  { href: '/dashboard/categories', label: 'ໝວດໝູ່', icon: Tag },
  { href: '/dashboard/orders', label: 'ອໍເດີ', icon: Receipt },
  { href: '/dashboard/customers', label: 'ລູກຄ້າ', icon: Users },
  { href: '/dashboard/employees', label: 'ພະນັກງານ', icon: UserCog },
  { href: '/dashboard/inventory', label: 'ສະຕືອກ', icon: Warehouse },
  { href: '/dashboard/shifts', label: 'ຈັດການກະ', icon: Clock },
  { href: '/dashboard/reports', label: 'ລາຍງານ', icon: BarChart3 },
  { href: '/dashboard/settings', label: 'ຕັ້ງຄ່າ', icon: Settings },
];

export function Sidebar() {
  const pathname = usePathname();
  const { user, logout } = useAuthStore();

  const handleLogout = () => {
    logout();
    window.location.href = '/login';
  };

  const isActive = (href: string) => {
    if (href === '/dashboard') return pathname === '/dashboard';
    return pathname.startsWith(href);
  };

  return (
    <aside className="fixed left-0 top-0 z-40 h-screen w-64 border-r border-border bg-card">
      <div className="flex h-full flex-col">
        {/* Logo */}
        <div className="flex h-16 items-center gap-2.5 border-b border-border px-6">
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

        {/* Navigation */}
        <nav className="flex-1 space-y-1 px-3 py-4">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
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

        {/* User */}
        <div className="border-t border-border p-4">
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
