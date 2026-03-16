'use client';

import { ArrowLeft, Building2, Users, Store, ShoppingCart, TrendingUp } from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useState, useCallback } from 'react';
import { toast } from 'sonner';

import { api, unwrapData } from '@/lib/api';
import { formatLAK } from '@/lib/utils';

interface TenantDetail {
  id: string;
  name: string;
  slug: string;
  plan: string;
  status: string;
  createdAt: string;
  orderCount: number;
  totalRevenue: number;
  stores: Array<{ id: string; name: string; businessType: string; isActive: boolean; createdAt: string }>;
  users: Array<{ id: string; fullName: string; phone: string; email: string | null; role: string; isActive: boolean; createdAt: string }>;
}

const statusColors: Record<string, string> = {
  active: 'bg-green-100 text-green-700',
  suspended: 'bg-red-100 text-red-700',
  pending_approval: 'bg-yellow-100 text-yellow-700',
  rejected: 'bg-gray-100 text-gray-500',
};

export default function TenantDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [tenant, setTenant] = useState<TenantDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [plan, setPlan] = useState<'free' | 'starter' | 'pro' | 'enterprise'>('free');
  const [updatingPlan, setUpdatingPlan] = useState(false);

  const fetchTenant = useCallback(async () => {
    try {
      const res = await api.get(`/admin/tenants/${id}`);
      const data = unwrapData<TenantDetail>(res);
      setTenant(data);
      setPlan(
        (data.plan === 'professional' ? 'pro' : data.plan) as 'free' | 'starter' | 'pro' | 'enterprise',
      );
    } catch {
      toast.error('ບໍ່ສາມາດໂຫຼດຂໍ້ມູນ tenant ໄດ້');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { fetchTenant(); }, [fetchTenant]);

  const handleStatusChange = async (status: string) => {
    try {
      await api.patch(`/admin/tenants/${id}`, { status });
      toast.success('ອັບເດດສຳເລັດ');
      fetchTenant();
    } catch {
      toast.error('ບໍ່ສາມາດອັບເດດໄດ້');
    }
  };

  const handleApprove = async () => {
    try {
      await api.post(`/admin/tenants/${id}/approve`);
      toast.success('ອະນຸມັດສຳເລັດ');
      fetchTenant();
    } catch {
      toast.error('ບໍ່ສາມາດອະນຸມັດໄດ້');
    }
  };

  const handleReject = async () => {
    try {
      await api.post(`/admin/tenants/${id}/reject`);
      toast.success('ປະຕິເສດສຳເລັດ');
      fetchTenant();
    } catch {
      toast.error('ບໍ່ສາມາດປະຕິເສດໄດ້');
    }
  };

  const handlePlanUpdate = async () => {
    setUpdatingPlan(true);
    try {
      await api.patch(`/admin/tenants/${id}/plan`, { plan });
      toast.success('ປ່ຽນແຜນສຳເລັດ');
      fetchTenant();
    } catch {
      toast.error('ບໍ່ສາມາດປ່ຽນແຜນໄດ້');
    } finally {
      setUpdatingPlan(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-red-500 border-t-transparent" />
      </div>
    );
  }

  if (!tenant) return <p className="text-center py-20 text-muted-foreground">ບໍ່ພົບ tenant</p>;

  return (
    <div>
      <Link href="/admin/tenants" className="mb-4 flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" /> ກັບໄປ Tenants
      </Link>

      <div className="mb-6 flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Building2 className="h-6 w-6" /> {tenant.name}
          </h1>
          <p className="text-sm text-muted-foreground">{tenant.slug}</p>
        </div>
        <div className="flex items-center gap-2">
          <span className={`rounded-full px-3 py-1 text-xs font-medium ${statusColors[tenant.status] || ''}`}>
            {tenant.status}
          </span>
          {tenant.status === 'active' && (
            <button onClick={() => handleStatusChange('suspended')}
              className="rounded-lg border px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50">
              ລະງັບ
            </button>
          )}
          {tenant.status === 'suspended' && (
            <button onClick={() => handleStatusChange('active')}
              className="rounded-lg border px-3 py-1.5 text-xs font-medium text-green-600 hover:bg-green-50">
              ເປີດໃຊ້
            </button>
          )}
          {tenant.status === 'pending_approval' && (
            <>
              <button onClick={handleApprove}
                className="rounded-lg bg-green-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-green-700">
                ອະນຸມັດ
              </button>
              <button onClick={handleReject}
                className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-red-700">
                ປະຕິເສດ
              </button>
            </>
          )}
        </div>
      </div>

      <div className="grid grid-cols-4 gap-4 mb-6">
        <div className="rounded-xl border bg-card p-4 shadow-sm">
          <Store className="h-4 w-4 text-muted-foreground mb-1" />
          <p className="text-xl font-bold">{tenant.stores.length}</p>
          <p className="text-xs text-muted-foreground">ຮ້ານ</p>
        </div>
        <div className="rounded-xl border bg-card p-4 shadow-sm">
          <Users className="h-4 w-4 text-muted-foreground mb-1" />
          <p className="text-xl font-bold">{tenant.users.length}</p>
          <p className="text-xs text-muted-foreground">ຜູ້ໃຊ້</p>
        </div>
        <div className="rounded-xl border bg-card p-4 shadow-sm">
          <ShoppingCart className="h-4 w-4 text-muted-foreground mb-1" />
          <p className="text-xl font-bold">{tenant.orderCount}</p>
          <p className="text-xs text-muted-foreground">ອໍເດີທັງໝົດ</p>
        </div>
        <div className="rounded-xl border bg-card p-4 shadow-sm">
          <TrendingUp className="h-4 w-4 text-muted-foreground mb-1" />
          <p className="text-xl font-bold">{formatLAK(tenant.totalRevenue)}</p>
          <p className="text-xs text-muted-foreground">ລາຍຮັບທັງໝົດ</p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-6">
        <div className="rounded-xl border bg-card p-5 shadow-sm">
          <h2 className="text-sm font-semibold mb-3 flex items-center gap-2">
            <Store className="h-4 w-4 text-muted-foreground" /> ຮ້ານ ({tenant.stores.length})
          </h2>
          <div className="space-y-2">
            {tenant.stores.map((s) => (
              <div key={s.id} className="flex items-center justify-between rounded-lg border p-3">
                <div>
                  <p className="text-sm font-medium">{s.name}</p>
                  <p className="text-xs text-muted-foreground">{s.businessType}</p>
                </div>
                <span className={`text-xs font-medium ${s.isActive ? 'text-green-600' : 'text-red-500'}`}>
                  {s.isActive ? 'Active' : 'Inactive'}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl border bg-card p-5 shadow-sm">
          <h2 className="text-sm font-semibold mb-3 flex items-center gap-2">
            <Users className="h-4 w-4 text-muted-foreground" /> ຜູ້ໃຊ້ ({tenant.users.length})
          </h2>
          <div className="space-y-2">
            {tenant.users.map((u) => (
              <div key={u.id} className="flex items-center justify-between rounded-lg border p-3">
                <div>
                  <p className="text-sm font-medium">{u.fullName}</p>
                  <p className="text-xs text-muted-foreground">{u.phone} {u.email ? `· ${u.email}` : ''}</p>
                </div>
                <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium">{u.role}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-6 rounded-xl border bg-card p-5 shadow-sm">
        <h2 className="text-sm font-semibold mb-2">ຂໍ້ມູນເພີ່ມ</h2>
        <div className="grid grid-cols-3 gap-4 text-sm">
          <div className="flex items-center gap-2">
            <span className="text-muted-foreground">Plan:</span>
            <select
              value={plan}
              onChange={(e) => setPlan(e.target.value as 'free' | 'starter' | 'pro' | 'enterprise')}
              className="rounded border bg-background px-2 py-1 text-xs"
            >
              <option value="free">free</option>
              <option value="starter">starter</option>
              <option value="pro">pro</option>
              <option value="enterprise">enterprise</option>
            </select>
            <button
              onClick={handlePlanUpdate}
              disabled={updatingPlan}
              className="rounded bg-blue-600 px-2 py-1 text-xs font-medium text-white disabled:opacity-50"
            >
              {updatingPlan ? '...' : 'Save'}
            </button>
          </div>
          <div><span className="text-muted-foreground">ສ້າງ:</span> <span className="font-medium">{new Date(tenant.createdAt).toLocaleDateString('lo-LA')}</span></div>
          <div><span className="text-muted-foreground">ID:</span> <span className="font-mono text-xs">{tenant.id}</span></div>
        </div>
      </div>
    </div>
  );
}
