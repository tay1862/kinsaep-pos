'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuthStore } from '@/stores/auth.store';

const navItems = [
  { href: '/dashboard', label: 'ໜ້າຫຼັກ', icon: '📊' },
  { href: '/dashboard/products', label: 'ສິນຄ້າ', icon: '📦' },
  { href: '/dashboard/categories', label: 'ໝວດໝູ່', icon: '🏷️' },
  { href: '/dashboard/orders', label: 'ອໍເດີ', icon: '🧾' },
  { href: '/dashboard/customers', label: 'ລູກຄ້າ', icon: '👥' },
  { href: '/dashboard/settings', label: 'ຕັ້ງຄ່າ', icon: '⚙️' },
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
        <div className="flex h-16 items-center gap-2 border-b border-border px-6">
          <span className="text-2xl font-bold text-orange-600">KINSAEP</span>
          <span className="rounded bg-orange-100 px-1.5 py-0.5 text-[10px] font-medium text-orange-700">
            POS
          </span>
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
              <span className="text-lg">{item.icon}</span>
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
            className="w-full rounded-lg border border-border px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-destructive hover:text-destructive-foreground"
          >
            ອອກຈາກລະບົບ
          </button>
        </div>
      </div>
    </aside>
  );
}
