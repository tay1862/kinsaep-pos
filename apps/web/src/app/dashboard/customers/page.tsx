'use client';

import { Plus, Users, Eye } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState, useCallback } from 'react';
import { toast } from 'sonner';

import { api, unwrapData } from '@/lib/api';

interface Customer {
  id: string;
  name: string;
  phone?: string;
  email?: string;
  points: number;
  totalSpent: number;
  createdAt: string;
}

export default function CustomersPage() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ name: '', phone: '', email: '' });

  const fetchCustomers = useCallback(async () => {
    try {
      const res = await api.get('/customers');
      const payload = unwrapData<Customer[] | { items?: Customer[] }>(res);
      setCustomers(Array.isArray(payload) ? payload : payload.items || []);
    } catch {
      // Endpoint may not exist yet
      setCustomers([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchCustomers(); }, [fetchCustomers]);

  const handleSave = async () => {
    try {
      await api.post('/customers', {
        name: form.name,
        phone: form.phone || undefined,
        email: form.email || undefined,
      });
      toast.success('ເພີ່ມລູກຄ້າສຳເລັດ');
      setShowModal(false);
      setForm({ name: '', phone: '', email: '' });
      fetchCustomers();
    } catch {
      toast.error('ເກີດຂໍ້ຜິດພາດ');
    }
  };

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">ລູກຄ້າ</h1>
          <p className="text-sm text-muted-foreground">{customers.length} ລາຍການ</p>
        </div>
        <button onClick={() => setShowModal(true)} className="flex items-center gap-2 rounded-lg bg-orange-600 px-4 py-2 text-sm font-medium text-white hover:bg-orange-700">
          <Plus className="h-4 w-4" />
          ເພີ່ມລູກຄ້າ
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center py-20">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-orange-500 border-t-transparent" />
        </div>
      ) : (
        <div className="rounded-xl border bg-card shadow-sm overflow-x-auto">
          <table className="min-w-[720px] w-full text-sm">
            <thead className="border-b bg-muted/50">
              <tr>
                <th className="px-4 py-3 text-left font-medium">ຊື່ລູກຄ້າ</th>
                <th className="px-4 py-3 text-left font-medium">ເບີໂທ</th>
                <th className="px-4 py-3 text-left font-medium">ອີເມວ</th>
                <th className="px-4 py-3 text-right font-medium">ແຕ້ມສະສົມ</th>
                <th className="px-4 py-3 text-left font-medium">ວັນທີລົງທະບຽນ</th>
                <th className="px-4 py-3 text-right font-medium"></th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {customers.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-12 text-center text-muted-foreground">
                    <div className="flex flex-col items-center">
                      <Users className="h-10 w-10 mb-2 opacity-40" />
                      <p>ຍັງບໍ່ມີລູກຄ້າ</p>
                    </div>
                  </td>
                </tr>
              ) : (
                customers.map((c) => (
                  <tr key={c.id} className="hover:bg-muted/30 cursor-pointer">
                    <td className="px-4 py-3 font-medium">
                      <Link href={`/dashboard/customers/${c.id}`} className="text-orange-600 hover:underline">{c.name}</Link>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">{c.phone || '—'}</td>
                    <td className="px-4 py-3 text-muted-foreground">{c.email || '—'}</td>
                    <td className="px-4 py-3 text-right">
                      <span className="rounded-full bg-orange-100 px-2 py-0.5 text-xs font-medium text-orange-700 dark:bg-orange-900 dark:text-orange-300">
                        {c.points} pts
                      </span>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {new Date(c.createdAt).toLocaleDateString('lo-LA')}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link href={`/dashboard/customers/${c.id}`} className="text-blue-600 hover:underline text-xs inline-flex items-center gap-1">
                        <Eye className="h-3.5 w-3.5" /> ເບິ່ງ
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="w-full max-w-md rounded-xl bg-card p-6 shadow-xl">
            <h2 className="mb-4 text-lg font-bold">ເພີ່ມລູກຄ້າໃໝ່</h2>
            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-sm font-medium">ຊື່ເຕັມ</label>
                <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500" />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium">ເບີໂທ</label>
                <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="w-full rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500" />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium">ອີເມວ</label>
                <input value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500" />
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-3">
              <button onClick={() => setShowModal(false)} className="rounded-lg border px-4 py-2 text-sm hover:bg-muted">ຍົກເລີກ</button>
              <button onClick={handleSave} className="rounded-lg bg-orange-600 px-4 py-2 text-sm font-medium text-white hover:bg-orange-700">ບັນທຶກ</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
