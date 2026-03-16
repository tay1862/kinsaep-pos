'use client';

import {
  DollarSign,
  Receipt,
  Package,
  Tag,
  Users,
  FileText,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

import { api, unwrapData } from '@/lib/api';
import { formatLAK } from '@/lib/utils';
import { useAuthStore } from '@/stores/auth.store';

interface DashboardStats {
  todayOrders: number;
  todayRevenue: number;
  totalProducts: number;
  totalCategories: number;
  totalCustomers: number;
  recentOrders: Array<{
    id: string;
    orderNumber: string;
    total: number;
    status: string;
    createdAt: string;
    employee?: { fullName: string };
    items: Array<{ quantity: number; product: { name: string } }>;
  }>;
}

export default function DashboardPage() {
  const router = useRouter();
  const { user } = useAuthStore();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/dashboard/stats')
      .then((res) => setStats(unwrapData<DashboardStats>(res)))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-orange-500 border-t-transparent" />
      </div>
    );
  }

  const statCards: { title: string; value: string; color: string; icon: LucideIcon }[] = [
    { title: 'ຍອດຂາຍມື້ນີ້', value: formatLAK(stats?.todayRevenue || 0), color: 'bg-green-500', icon: DollarSign },
    { title: 'ອໍເດີມື້ນີ້', value: String(stats?.todayOrders || 0), color: 'bg-blue-500', icon: Receipt },
    { title: 'ສິນຄ້າ', value: String(stats?.totalProducts || 0), color: 'bg-purple-500', icon: Package },
    { title: 'ໝວດໝູ່', value: String(stats?.totalCategories || 0), color: 'bg-indigo-500', icon: Tag },
    { title: 'ລູກຄ້າ', value: String(stats?.totalCustomers || 0), color: 'bg-orange-500', icon: Users },
  ];

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold">ສະບາຍດີ, {user?.fullName}</h1>
        <p className="text-sm text-muted-foreground">ພາບລວມປະຈຳວັນ</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {statCards.map((card) => (
          <div key={card.title} className="rounded-xl border bg-card p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">{card.title}</p>
              <div className={`flex h-9 w-9 items-center justify-center rounded-lg ${card.color}/10`}>
                <card.icon className={`h-5 w-5 ${card.color.replace('bg-', 'text-')}`} />
              </div>
            </div>
            <p className="mt-2 text-2xl font-bold">{card.value}</p>
          </div>
        ))}
      </div>

      {/* Quick Actions */}
      <div className="mt-8">
        <h2 className="mb-4 text-lg font-semibold">ເມນູດ່ວນ</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {([
            { label: 'ສິນຄ້າ', href: '/dashboard/products', icon: Package, color: 'text-purple-600 bg-purple-100 dark:bg-purple-900/30' },
            { label: 'ໝວດໝູ່', href: '/dashboard/categories', icon: Tag, color: 'text-indigo-600 bg-indigo-100 dark:bg-indigo-900/30' },
            { label: 'ອໍເດີ', href: '/dashboard/orders', icon: Receipt, color: 'text-blue-600 bg-blue-100 dark:bg-blue-900/30' },
            { label: 'ລູກຄ້າ', href: '/dashboard/customers', icon: Users, color: 'text-orange-600 bg-orange-100 dark:bg-orange-900/30' },
          ] as const).map((item) => (
            <button
              key={item.label}
              onClick={() => router.push(item.href)}
              className="flex items-center gap-3 rounded-xl border bg-card p-4 text-left shadow-sm transition-colors hover:bg-accent"
            >
              <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${item.color}`}>
                <item.icon className="h-5 w-5" />
              </div>
              <span className="font-medium">{item.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Recent Orders */}
      <div className="mt-8">
        <h2 className="mb-4 text-lg font-semibold">ອໍເດີລ່າສຸດ</h2>
        <div className="rounded-xl border bg-card shadow-sm">
          {stats?.recentOrders && stats.recentOrders.length > 0 ? (
            <div className="divide-y">
              {stats.recentOrders.map((order) => (
                <div key={order.id} className="flex items-center justify-between p-4">
                  <div>
                    <p className="font-medium">#{order.orderNumber}</p>
                    <p className="text-xs text-muted-foreground">
                      {order.items.map((i) => `${i.product.name} x${i.quantity}`).join(', ')}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-green-600">{formatLAK(order.total)}</p>
                    <p className="text-xs text-muted-foreground">
                      {new Date(order.createdAt).toLocaleTimeString('lo-LA')}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center py-12 text-muted-foreground">
              <FileText className="h-10 w-10 mb-2 opacity-40" />
              <p>ຍັງບໍ່ມີອໍເດີ</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
