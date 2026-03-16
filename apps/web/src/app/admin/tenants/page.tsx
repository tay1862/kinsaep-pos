'use client';

import { Building2, Plus, Search, ChevronLeft, ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState, useCallback } from 'react';
import { toast } from 'sonner';

import { api, unwrapEnvelope } from '@/lib/api';

interface Tenant {
  id: string;
  name: string;
  slug: string;
  plan: string;
  status: string;
  createdAt: string;
  _count: { stores: number; users: number };
}

const statusColors: Record<string, string> = {
  active: 'bg-green-100 text-green-700',
  suspended: 'bg-red-100 text-red-700',
  pending_approval: 'bg-yellow-100 text-yellow-700',
  rejected: 'bg-gray-100 text-gray-500',
  deleted: 'bg-gray-100 text-gray-400',
};

const planColors: Record<string, string> = {
  free: 'bg-gray-100 text-gray-600',
  starter: 'bg-amber-100 text-amber-700',
  pro: 'bg-blue-100 text-blue-700',
  enterprise: 'bg-purple-100 text-purple-700',
};

export default function TenantsPage() {
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [meta, setMeta] = useState({ total: 0, totalPages: 1 });

  const fetchTenants = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, unknown> = { page, limit: 20 };
      if (search) params.search = search;
      if (statusFilter) params.status = statusFilter;
      const res = await api.get('/admin/tenants', { params });
      const envelope = unwrapEnvelope<Tenant[]>(res);
      const rawMeta = envelope.meta as { total?: number; totalPages?: number } | undefined;
      setTenants(envelope.data || []);
      setMeta({
        total: typeof rawMeta?.total === 'number' ? rawMeta.total : envelope.data.length,
        totalPages: typeof rawMeta?.totalPages === 'number' ? rawMeta.totalPages : 1,
      });
    } catch {
      toast.error('ບໍ່ສາມາດໂຫຼດ tenants ໄດ້');
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter]);

  useEffect(() => { fetchTenants(); }, [fetchTenants]);

  const handleStatusChange = async (id: string, status: 'active' | 'suspended') => {
    try {
      await api.patch(`/admin/tenants/${id}`, { status });
      toast.success('ອັບເດດສຳເລັດ');
      fetchTenants();
    } catch {
      toast.error('ບໍ່ສາມາດອັບເດດໄດ້');
    }
  };

  const handleApprove = async (id: string) => {
    try {
      await api.post(`/admin/tenants/${id}/approve`);
      toast.success('ອະນຸມັດສຳເລັດ');
      fetchTenants();
    } catch {
      toast.error('ບໍ່ສາມາດອະນຸມັດໄດ້');
    }
  };

  const handleReject = async (id: string) => {
    try {
      await api.post(`/admin/tenants/${id}/reject`);
      toast.success('ປະຕິເສດສຳເລັດ');
      fetchTenants();
    } catch {
      toast.error('ບໍ່ສາມາດປະຕິເສດໄດ້');
    }
  };

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">ຈັດການ Tenant</h1>
          <p className="text-sm text-muted-foreground">{meta.total} tenants ທັງໝົດ</p>
        </div>
        <Link
          href="/admin/tenants/create"
          className="flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 transition-colors"
        >
          <Plus className="h-4 w-4" /> ສ້າງ Tenant ໃໝ່
        </Link>
      </div>

      <div className="mb-4 flex gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            placeholder="ຄົ້ນຫາ tenant..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            className="w-full rounded-lg border bg-background pl-10 pr-4 py-2 text-sm"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
          className="rounded-lg border bg-background px-3 py-2 text-sm"
        >
          <option value="">ທຸກສະຖານະ</option>
          <option value="active">Active</option>
          <option value="pending_approval">ລໍຖ້າອະນຸມັດ</option>
          <option value="suspended">Suspended</option>
        </select>
      </div>

      {loading ? (
        <div className="flex justify-center py-20">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-red-500 border-t-transparent" />
        </div>
      ) : (
        <>
          <div className="rounded-xl border bg-card shadow-sm overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/50">
                  <th className="px-4 py-3 text-left font-medium">Tenant</th>
                  <th className="px-4 py-3 text-left font-medium">Plan</th>
                  <th className="px-4 py-3 text-left font-medium">ສະຖານະ</th>
                  <th className="px-4 py-3 text-center font-medium">ຮ້ານ</th>
                  <th className="px-4 py-3 text-center font-medium">ຜູ້ໃຊ້</th>
                  <th className="px-4 py-3 text-left font-medium">ສ້າງວັນທີ</th>
                  <th className="px-4 py-3 text-right font-medium">ຈັດການ</th>
                </tr>
              </thead>
              <tbody>
                {tenants.map((t) => (
                  <tr key={t.id} className="border-b last:border-0 hover:bg-muted/30">
                    <td className="px-4 py-3">
                      <Link href={`/admin/tenants/${t.id}`} className="font-medium hover:text-red-600">
                        {t.name}
                      </Link>
                      <p className="text-xs text-muted-foreground">{t.slug}</p>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${planColors[t.plan] || planColors.free}`}>
                        {t.plan}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${statusColors[t.status] || ''}`}>
                        {t.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center">{t._count.stores}</td>
                    <td className="px-4 py-3 text-center">{t._count.users}</td>
                    <td className="px-4 py-3 text-xs text-muted-foreground">
                      {new Date(t.createdAt).toLocaleDateString('lo-LA')}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-1">
                        {t.status === 'pending_approval' && (
                          <>
                            <button onClick={() => handleApprove(t.id)}
                              className="rounded bg-green-100 px-2 py-1 text-xs font-medium text-green-700 hover:bg-green-200">
                              ອະນຸມັດ
                            </button>
                            <button onClick={() => handleReject(t.id)}
                              className="rounded bg-red-100 px-2 py-1 text-xs font-medium text-red-700 hover:bg-red-200">
                              ປະຕິເສດ
                            </button>
                          </>
                        )}
                        {t.status === 'active' && (
                          <button onClick={() => handleStatusChange(t.id, 'suspended')}
                            className="rounded bg-yellow-100 px-2 py-1 text-xs font-medium text-yellow-700 hover:bg-yellow-200">
                            ລະງັບ
                          </button>
                        )}
                        {t.status === 'suspended' && (
                          <button onClick={() => handleStatusChange(t.id, 'active')}
                            className="rounded bg-green-100 px-2 py-1 text-xs font-medium text-green-700 hover:bg-green-200">
                            ເປີດໃຊ້
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
                {tenants.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-4 py-12 text-center text-muted-foreground">
                      <Building2 className="mx-auto h-8 w-8 mb-2 opacity-30" />
                      ບໍ່ພົບ tenant
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {meta.totalPages > 1 && (
            <div className="mt-4 flex items-center justify-center gap-2">
              <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1}
                className="rounded-lg border p-2 disabled:opacity-30">
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="text-sm">{page} / {meta.totalPages}</span>
              <button onClick={() => setPage((p) => Math.min(meta.totalPages, p + 1))} disabled={page >= meta.totalPages}
                className="rounded-lg border p-2 disabled:opacity-30">
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
