'use client';

import { Clock } from 'lucide-react';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';

import { api, unwrapEnvelope } from '@/lib/api';

interface PendingTenant {
  id: string;
  name: string;
  slug: string;
  plan: string;
  createdAt: string;
  _count: { stores: number; users: number };
}

export default function ApprovalsPage() {
  const [loading, setLoading] = useState(true);
  const [tenants, setTenants] = useState<PendingTenant[]>([]);

  const fetchPending = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/admin/tenants', {
        params: { status: 'pending_approval', page: 1, limit: 100 },
      });
      const envelope = unwrapEnvelope<PendingTenant[]>(res);
      setTenants(envelope.data || []);
    } catch {
      toast.error('ບໍ່ສາມາດໂຫຼດລາຍການອະນຸມັດໄດ້');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPending();
  }, [fetchPending]);

  const handleApprove = async (id: string) => {
    try {
      await api.post(`/admin/tenants/${id}/approve`);
      toast.success('ອະນຸມັດສຳເລັດ');
      fetchPending();
    } catch {
      toast.error('ອະນຸມັດບໍ່ສຳເລັດ');
    }
  };

  const handleReject = async (id: string) => {
    try {
      await api.post(`/admin/tenants/${id}/reject`);
      toast.success('ປະຕິເສດສຳເລັດ');
      fetchPending();
    } catch {
      toast.error('ປະຕິເສດບໍ່ສຳເລັດ');
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-red-500 border-t-transparent" />
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold">Pending Approvals</h1>
        <p className="text-sm text-muted-foreground">{tenants.length} ລາຍການລໍຖ້າອະນຸມັດ</p>
      </div>

      <div className="rounded-xl border bg-card shadow-sm overflow-hidden">
        <table className="w-full text-sm">
          <thead className="border-b bg-muted/50">
            <tr>
              <th className="px-4 py-3 text-left font-medium">Tenant</th>
              <th className="px-4 py-3 text-left font-medium">Plan</th>
              <th className="px-4 py-3 text-left font-medium">Created</th>
              <th className="px-4 py-3 text-right font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {tenants.map((tenant) => (
              <tr key={tenant.id} className="border-b last:border-0 hover:bg-muted/30">
                <td className="px-4 py-3">
                  <Link href={`/admin/tenants/${tenant.id}`} className="font-medium hover:text-red-600">
                    {tenant.name}
                  </Link>
                  <p className="text-xs text-muted-foreground">{tenant.slug}</p>
                </td>
                <td className="px-4 py-3">{tenant.plan}</td>
                <td className="px-4 py-3 text-xs text-muted-foreground">
                  {new Date(tenant.createdAt).toLocaleString('lo-LA')}
                </td>
                <td className="px-4 py-3 text-right">
                  <div className="inline-flex gap-2">
                    <button
                      onClick={() => handleApprove(tenant.id)}
                      className="rounded bg-green-100 px-2 py-1 text-xs font-medium text-green-700 hover:bg-green-200"
                    >
                      ອະນຸມັດ
                    </button>
                    <button
                      onClick={() => handleReject(tenant.id)}
                      className="rounded bg-red-100 px-2 py-1 text-xs font-medium text-red-700 hover:bg-red-200"
                    >
                      ປະຕິເສດ
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {tenants.length === 0 && (
              <tr>
                <td colSpan={4} className="px-4 py-12 text-center text-muted-foreground">
                  <Clock className="mx-auto h-8 w-8 mb-2 opacity-30" />
                  ບໍ່ມີລາຍການລໍຖ້າອະນຸມັດ
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
