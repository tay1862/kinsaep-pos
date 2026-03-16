'use client';

import { LayoutDashboard, Menu, Receipt, ShoppingCart, Users, X, Clock } from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

import { Sidebar } from '@/components/sidebar';
import { useAuthStore } from '@/stores/auth.store';

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const { isAuthenticated, isLoading, user, selectedStoreId, hydrate } = useAuthStore();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.replace('/login');
      return;
    }
    if (!isLoading && isAuthenticated && user?.role === 'superadmin') {
      router.replace('/admin');
    }
  }, [isLoading, isAuthenticated, user, router]);

  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-orange-500 border-t-transparent" />
      </div>
    );
  }

  if (!isAuthenticated || user?.role === 'superadmin') return null;

  const mobileNav = [
    { href: '/dashboard', label: 'ໜ້າຫຼັກ', icon: LayoutDashboard },
    { href: '/dashboard/pos', label: 'POS', icon: ShoppingCart },
    { href: '/dashboard/orders', label: 'ອໍເດີ', icon: Receipt },
    { href: '/dashboard/customers', label: 'ລູກຄ້າ', icon: Users },
    { href: '/dashboard/shifts', label: 'ກະ', icon: Clock },
  ];

  return (
    <div className="min-h-screen bg-background">
      <Sidebar />

      <header className="sticky top-0 z-30 border-b bg-background/95 backdrop-blur lg:hidden">
        <div className="flex h-14 items-center justify-between px-4">
          <button
            onClick={() => setMobileMenuOpen(true)}
            className="rounded-md p-2 text-muted-foreground hover:bg-accent hover:text-foreground"
            aria-label="Open navigation menu"
          >
            <Menu className="h-5 w-5" />
          </button>
          <p className="text-sm font-semibold">KINSAEP POS</p>
          <Link
            href="/dashboard/pos"
            className="rounded-md px-2 py-1 text-xs font-medium text-orange-700 hover:bg-orange-50 dark:text-orange-400 dark:hover:bg-orange-950"
          >
            POS
          </Link>
        </div>
      </header>

      <main className="min-h-screen lg:ml-64">
        <div key={selectedStoreId || 'no-store'} className="px-4 pb-24 pt-4 sm:px-5 sm:pt-5 lg:p-6 lg:pb-6">
          {children}
        </div>
      </main>

      <nav className="fixed inset-x-0 bottom-0 z-40 border-t bg-card/95 backdrop-blur lg:hidden">
        <div className="grid grid-cols-5">
          {mobileNav.map((item) => {
            const active = item.href === '/dashboard'
              ? pathname === '/dashboard'
              : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex flex-col items-center justify-center gap-1 py-2 text-[10px] font-medium ${
                  active ? 'text-orange-600' : 'text-muted-foreground'
                }`}
              >
                <item.icon className="h-4 w-4" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>

      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 lg:hidden">
          <div className="h-full w-full">
            <div className="absolute inset-0" onClick={() => setMobileMenuOpen(false)} />
            <div className="relative h-full w-72">
              <Sidebar variant="mobile" onNavigate={() => setMobileMenuOpen(false)} />
            </div>
            <button
              onClick={() => setMobileMenuOpen(false)}
              className="absolute right-3 top-3 rounded-md border bg-card p-2 text-muted-foreground hover:bg-accent hover:text-foreground"
              aria-label="Close navigation menu"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
