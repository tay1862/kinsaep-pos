'use client';

import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { toast } from 'sonner';

import { api } from '@/lib/api';

export default function CreateTenantPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    businessName: '',
    ownerName: '',
    phone: '',
    email: '',
    password: '',
    storeName: '',
    plan: 'free',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.businessName || !form.ownerName || !form.phone || !form.password || !form.storeName) {
      toast.error('ກະລຸນາກອກຂໍ້ມູນໃຫ້ຄົບ');
      return;
    }

    setLoading(true);
    try {
      await api.post('/admin/tenants', form);
      toast.success('ສ້າງ Tenant ສຳເລັດ');
      router.push('/admin/tenants');
    } catch (err: unknown) {
      const message = (err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'ບໍ່ສາມາດສ້າງ tenant ໄດ້';
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  const update = (field: string, value: string) => setForm((f) => ({ ...f, [field]: value }));

  return (
    <div className="mx-auto max-w-2xl">
      <Link href="/admin/tenants" className="mb-4 flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" /> ກັບໄປ Tenants
      </Link>

      <h1 className="text-2xl font-bold mb-6">ສ້າງ Tenant ໃໝ່</h1>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="rounded-xl border bg-card p-6 shadow-sm space-y-4">
          <h2 className="font-semibold text-sm text-muted-foreground uppercase tracking-wider">ຂໍ້ມູນທຸລະກິດ</h2>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">ຊື່ທຸລະກິດ *</label>
              <input type="text" value={form.businessName} onChange={(e) => update('businessName', e.target.value)}
                className="w-full rounded-lg border bg-background px-3 py-2 text-sm" placeholder="KINSAEP Coffee" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">ຊື່ຮ້ານ *</label>
              <input type="text" value={form.storeName} onChange={(e) => update('storeName', e.target.value)}
                className="w-full rounded-lg border bg-background px-3 py-2 text-sm" placeholder="ສາຂາ 1" />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Plan</label>
            <select value={form.plan} onChange={(e) => update('plan', e.target.value)}
              className="w-full rounded-lg border bg-background px-3 py-2 text-sm">
              <option value="free">Free</option>
              <option value="starter">Starter</option>
              <option value="pro">Pro</option>
              <option value="enterprise">Enterprise</option>
            </select>
          </div>
        </div>

        <div className="rounded-xl border bg-card p-6 shadow-sm space-y-4">
          <h2 className="font-semibold text-sm text-muted-foreground uppercase tracking-wider">ເຈົ້າຂອງ (Owner)</h2>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">ຊື່ເຕັມ *</label>
              <input type="text" value={form.ownerName} onChange={(e) => update('ownerName', e.target.value)}
                className="w-full rounded-lg border bg-background px-3 py-2 text-sm" placeholder="ສົມສະໄໝ" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">ເບີໂທ *</label>
              <input type="text" value={form.phone} onChange={(e) => update('phone', e.target.value)}
                className="w-full rounded-lg border bg-background px-3 py-2 text-sm" placeholder="020 XXXX XXXX" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Email</label>
              <input type="email" value={form.email} onChange={(e) => update('email', e.target.value)}
                className="w-full rounded-lg border bg-background px-3 py-2 text-sm" placeholder="email@example.com" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">ລະຫັດຜ່ານ *</label>
              <input type="password" value={form.password} onChange={(e) => update('password', e.target.value)}
                className="w-full rounded-lg border bg-background px-3 py-2 text-sm" placeholder="ຢ່າງໜ້ອຍ 8 ຕົວ" />
            </div>
          </div>
        </div>

        <button type="submit" disabled={loading}
          className="w-full rounded-lg bg-red-600 px-4 py-3 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50 transition-colors">
          {loading ? 'ກຳລັງສ້າງ...' : 'ສ້າງ Tenant'}
        </button>
      </form>
    </div>
  );
}
