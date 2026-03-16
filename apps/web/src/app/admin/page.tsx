'use client';

import { Building2, ShoppingCart, Users, Store, Clock, TrendingUp } from 'lucide-react';
import { useEffect, useState, useCallback } from 'react';
import { toast } from 'sonner';

import { api, unwrapData } from '@/lib/api';
import { formatLAK } from '@/lib/utils';

interface SystemStats {
  totalTenants: number;
  activeTenants: number;
  suspendedTenants: number;
  pendingTenants: number;
  totalStores: number;
  todayOrders: number;
  todayRevenue: number;
  totalUsers: number;
  topTenantsByOrders: Array<{ tenantId: string; name: string; orders: number; revenue: number }>;
  topTenantsByRevenue: Array<{ tenantId: string; name: string; orders: number; revenue: number }>;
  health: {
    db: 'up' | 'down';
    uptimeSeconds: number;
    memory: { rss: number; heapUsed: number; heapTotal: number };
  };
}

export default function AdminDashboard() {
  const [stats, setStats] = useState<SystemStats | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchStats = useCallback(async () => {
    try {
      const res = await api.get('/admin/stats');
      setStats(unwrapData<SystemStats>(res));
    } catch {
      toast.error('ບໍ່ສາມາດໂຫຼດຂໍ້ມູນລະບົບໄດ້');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchStats(); }, [fetchStats]);

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-red-500 border-t-transparent" />
      </div>
    );
  }

  if (!stats) return null;

  const cards = [
    { label: 'Tenant ທັງໝົດ', value: stats.totalTenants, icon: Building2, color: 'text-blue-600', bg: 'bg-blue-50' },
    { label: 'Active', value: stats.activeTenants, icon: Building2, color: 'text-green-600', bg: 'bg-green-50' },
    { label: 'ລໍຖ້າອະນຸມັດ', value: stats.pendingTenants, icon: Clock, color: 'text-yellow-600', bg: 'bg-yellow-50' },
    { label: 'Suspended', value: stats.suspendedTenants, icon: Building2, color: 'text-red-600', bg: 'bg-red-50' },
    { label: 'ຮ້ານຄ້າທັງໝົດ', value: stats.totalStores, icon: Store, color: 'text-purple-600', bg: 'bg-purple-50' },
    { label: 'ຜູ້ໃຊ້ທັງໝົດ', value: stats.totalUsers, icon: Users, color: 'text-indigo-600', bg: 'bg-indigo-50' },
    { label: 'ອໍເດີມື້ນີ້', value: stats.todayOrders, icon: ShoppingCart, color: 'text-orange-600', bg: 'bg-orange-50' },
    { label: 'ລາຍຮັບມື້ນີ້', value: formatLAK(stats.todayRevenue), icon: TrendingUp, color: 'text-emerald-600', bg: 'bg-emerald-50' },
  ];

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold">Super Admin Dashboard</h1>
        <p className="text-sm text-muted-foreground">ພາບລວມຂອງລະບົບ KINSAEP POS ທັງໝົດ</p>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {cards.map((card) => (
          <div key={card.label} className="rounded-xl border bg-card p-5 shadow-sm">
            <div className="flex items-center gap-2 text-muted-foreground mb-2">
              <div className={`rounded-lg p-2 ${card.bg}`}>
                <card.icon className={`h-4 w-4 ${card.color}`} />
              </div>
            </div>
            <p className="text-2xl font-bold">{card.value}</p>
            <p className="text-xs text-muted-foreground mt-1">{card.label}</p>
          </div>
        ))}
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        <div className="rounded-xl border bg-card p-5 shadow-sm">
          <h2 className="mb-3 text-sm font-semibold">Top Tenants by Orders</h2>
          <div className="space-y-2 text-sm">
            {stats.topTenantsByOrders.map((tenant, index) => (
              <div key={tenant.tenantId} className="flex items-center justify-between">
                <span>{index + 1}. {tenant.name}</span>
                <span className="font-medium">{tenant.orders}</span>
              </div>
            ))}
            {stats.topTenantsByOrders.length === 0 && (
              <p className="text-muted-foreground">No data</p>
            )}
          </div>
        </div>

        <div className="rounded-xl border bg-card p-5 shadow-sm">
          <h2 className="mb-3 text-sm font-semibold">Top Tenants by Revenue</h2>
          <div className="space-y-2 text-sm">
            {stats.topTenantsByRevenue.map((tenant, index) => (
              <div key={tenant.tenantId} className="flex items-center justify-between">
                <span>{index + 1}. {tenant.name}</span>
                <span className="font-medium">{formatLAK(tenant.revenue)}</span>
              </div>
            ))}
            {stats.topTenantsByRevenue.length === 0 && (
              <p className="text-muted-foreground">No data</p>
            )}
          </div>
        </div>

        <div className="rounded-xl border bg-card p-5 shadow-sm">
          <h2 className="mb-3 text-sm font-semibold">System Health</h2>
          <div className="space-y-2 text-sm">
            <p>
              DB: <span className={stats.health.db === 'up' ? 'text-green-600 font-medium' : 'text-red-600 font-medium'}>{stats.health.db}</span>
            </p>
            <p>Uptime: {Math.floor(stats.health.uptimeSeconds)}s</p>
            <p>Memory RSS: {Math.round(stats.health.memory.rss / 1024 / 1024)} MB</p>
            <p>Heap Used: {Math.round(stats.health.memory.heapUsed / 1024 / 1024)} MB</p>
          </div>
        </div>
      </div>
    </div>
  );
}
