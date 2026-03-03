'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { BarChart3, ShoppingCart, Package, Users, TrendingUp, DollarSign } from 'lucide-react';

import { useAuthStore } from '@/stores/auth.store';
import { formatLAK } from '@/lib/utils';

function StatCard({
  title,
  value,
  icon: Icon,
  color,
}: {
  title: string;
  value: string;
  icon: React.ComponentType<{ className?: string }>;
  color: string;
}) {
  return (
    <div className="rounded-xl border bg-white p-6 shadow-sm dark:border-gray-700 dark:bg-gray-800">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-gray-500 dark:text-gray-400">{title}</p>
          <p className="mt-1 text-2xl font-bold text-gray-900 dark:text-white">{value}</p>
        </div>
        <div className={`rounded-lg p-3 ${color}`}>
          <Icon className="h-6 w-6 text-white" />
        </div>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const router = useRouter();
  const { user, tenant, isAuthenticated, isLoading, hydrate, logout } = useAuthStore();

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push('/login');
    }
  }, [isLoading, isAuthenticated, router]);

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-brand-500 border-t-transparent" />
      </div>
    );
  }

  if (!isAuthenticated) return null;

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      {/* Header */}
      <header className="border-b bg-white px-6 py-4 shadow-sm dark:border-gray-700 dark:bg-gray-800">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-brand-600">KINSAEP POS</h1>
            <p className="text-sm text-gray-500 dark:text-gray-400">{tenant?.name}</p>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-sm text-gray-600 dark:text-gray-300">{user?.fullName}</span>
            <button
              onClick={logout}
              className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm text-gray-600 transition hover:bg-gray-100 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-700"
            >
              ອອກຈາກລະບົບ
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-7xl px-6 py-8">
        <h2 className="mb-6 text-2xl font-bold text-gray-900 dark:text-white">ພາບລວມ</h2>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            title="ຍອດຂາຍມື້ນີ້"
            value={formatLAK(2450000)}
            icon={DollarSign}
            color="bg-green-500"
          />
          <StatCard
            title="ອໍເດີມື້ນີ້"
            value="32"
            icon={ShoppingCart}
            color="bg-blue-500"
          />
          <StatCard
            title="ສິນຄ້າທັງໝົດ"
            value="8"
            icon={Package}
            color="bg-purple-500"
          />
          <StatCard
            title="ລູກຄ້າ"
            value="1"
            icon={Users}
            color="bg-orange-500"
          />
        </div>

        {/* Quick Actions */}
        <div className="mt-8">
          <h3 className="mb-4 text-lg font-semibold text-gray-900 dark:text-white">ເມນູດ່ວນ</h3>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
            {[
              { name: 'ຂາຍສິນຄ້າ', icon: ShoppingCart, color: 'bg-brand-500', href: '/pos' },
              { name: 'ສິນຄ້າ', icon: Package, color: 'bg-blue-500', href: '/products' },
              { name: 'ລາຍງານ', icon: BarChart3, color: 'bg-green-500', href: '/reports' },
              { name: 'ລູກຄ້າ', icon: Users, color: 'bg-purple-500', href: '/customers' },
              { name: 'ຍອດຂາຍ', icon: TrendingUp, color: 'bg-teal-500', href: '/sales' },
              { name: 'ຕັ້ງຄ່າ', icon: DollarSign, color: 'bg-gray-500', href: '/settings' },
            ].map((item) => (
              <button
                key={item.name}
                onClick={() => router.push(`/dashboard${item.href}`)}
                className="flex flex-col items-center gap-2 rounded-xl border bg-white p-4 shadow-sm transition hover:shadow-md dark:border-gray-700 dark:bg-gray-800"
              >
                <div className={`rounded-lg p-3 ${item.color}`}>
                  <item.icon className="h-6 w-6 text-white" />
                </div>
                <span className="text-sm font-medium text-gray-700 dark:text-gray-300">{item.name}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Recent Orders Placeholder */}
        <div className="mt-8 rounded-xl border bg-white p-6 shadow-sm dark:border-gray-700 dark:bg-gray-800">
          <h3 className="mb-4 text-lg font-semibold text-gray-900 dark:text-white">ອໍເດີລ່າສຸດ</h3>
          <div className="text-center text-gray-400 py-12">
            <ShoppingCart className="mx-auto h-12 w-12 text-gray-300" />
            <p className="mt-2">ຍັງບໍ່ມີອໍເດີໃນມື້ນີ້</p>
          </div>
        </div>
      </main>
    </div>
  );
}
