'use client';

import { Plus, Pencil, Trash2, Percent, ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState, useCallback } from 'react';
import { toast } from 'sonner';

import { api, unwrapData } from '@/lib/api';

interface Tax {
  id: string;
  name: string;
  rate: number;
  isDefault: boolean;
  isActive: boolean;
  createdAt: string;
}

export default function TaxSettingsPage() {
  const [taxes, setTaxes] = useState<Tax[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingTax, setEditingTax] = useState<Tax | null>(null);
  const [form, setForm] = useState({ name: '', rate: '', isDefault: false });
  const [saving, setSaving] = useState(false);

  const fetchTaxes = useCallback(async () => {
    try {
      const res = await api.get('/taxes');
      setTaxes(unwrapData<Tax[]>(res));
    } catch {
      toast.error('ບໍ່ສາມາດໂຫຼດຂໍ້ມູນພາສີໄດ້');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTaxes();
  }, [fetchTaxes]);

  const openCreate = () => {
    setEditingTax(null);
    setForm({ name: '', rate: '', isDefault: false });
    setShowModal(true);
  };

  const openEdit = (tax: Tax) => {
    setEditingTax(tax);
    setForm({ name: tax.name, rate: String(tax.rate), isDefault: tax.isDefault });
    setShowModal(true);
  };

  const handleSubmit = async () => {
    if (!form.name.trim() || !form.rate) {
      toast.error('ກະລຸນາປ້ອນຂໍ້ມູນໃຫ້ຄົບ');
      return;
    }
    setSaving(true);
    try {
      if (editingTax) {
        await api.patch(`/taxes/${editingTax.id}`, {
          name: form.name,
          rate: parseFloat(form.rate),
          isDefault: form.isDefault,
        });
        toast.success('ແກ້ໄຂສຳເລັດ');
      } else {
        await api.post('/taxes', {
          name: form.name,
          rate: parseFloat(form.rate),
          isDefault: form.isDefault,
        });
        toast.success('ເພີ່ມພາສີສຳເລັດ');
      }
      setShowModal(false);
      fetchTaxes();
    } catch {
      toast.error('ເກີດຂໍ້ຜິດພາດ');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('ທ່ານແນ່ໃຈບໍ່ວ່າຕ້ອງການລຶບ?')) return;
    try {
      await api.delete(`/taxes/${id}`);
      toast.success('ລຶບສຳເລັດ');
      fetchTaxes();
    } catch {
      toast.error('ບໍ່ສາມາດລຶບໄດ້');
    }
  };

  const handleToggleActive = async (tax: Tax) => {
    try {
      await api.patch(`/taxes/${tax.id}`, { isActive: !tax.isActive });
      fetchTaxes();
    } catch {
      toast.error('ເກີດຂໍ້ຜິດພາດ');
    }
  };

  return (
    <div>
      <div className="mb-6 flex items-center gap-3">
        <Link href="/dashboard/settings" className="text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold">ຕັ້ງຄ່າພາສີ</h1>
          <p className="text-sm text-muted-foreground">ຈັດການອັດຕາພາສີຂອງຮ້ານ</p>
        </div>
      </div>

      <div className="mb-4 flex justify-end">
        <button
          onClick={openCreate}
          className="inline-flex items-center gap-2 rounded-lg bg-orange-600 px-4 py-2 text-sm font-medium text-white hover:bg-orange-700"
        >
          <Plus className="h-4 w-4" /> ເພີ່ມພາສີ
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center py-20">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-orange-500 border-t-transparent" />
        </div>
      ) : taxes.length === 0 ? (
        <div className="rounded-xl border bg-card p-12 text-center text-muted-foreground">
          <Percent className="mx-auto h-10 w-10 mb-2 opacity-40" />
          <p>ຍັງບໍ່ມີການຕັ້ງຄ່າພາສີ</p>
        </div>
      ) : (
        <div className="rounded-xl border bg-card shadow-sm overflow-x-auto">
          <table className="min-w-[720px] w-full text-sm">
            <thead className="border-b bg-muted/50">
              <tr>
                <th className="px-4 py-3 text-left font-medium">ຊື່</th>
                <th className="px-4 py-3 text-center font-medium">ອັດຕາ (%)</th>
                <th className="px-4 py-3 text-center font-medium">ຄ່າເລີ່ມຕົ້ນ</th>
                <th className="px-4 py-3 text-center font-medium">ສະຖານະ</th>
                <th className="px-4 py-3 text-right font-medium">ຈັດການ</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {taxes.map((tax) => (
                <tr key={tax.id} className="hover:bg-muted/30">
                  <td className="px-4 py-3 font-medium">{tax.name}</td>
                  <td className="px-4 py-3 text-center">{tax.rate}%</td>
                  <td className="px-4 py-3 text-center">
                    {tax.isDefault && (
                      <span className="rounded-full bg-blue-100 px-2 py-0.5 text-xs font-medium text-blue-700 dark:bg-blue-900 dark:text-blue-300">
                        ຄ່າເລີ່ມຕົ້ນ
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-center">
                    <button
                      onClick={() => handleToggleActive(tax)}
                      className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                        tax.isActive
                          ? 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300'
                          : 'bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400'
                      }`}
                    >
                      {tax.isActive ? 'ໃຊ້ງານ' : 'ປິດ'}
                    </button>
                  </td>
                  <td className="px-4 py-3 text-right space-x-2">
                    <button onClick={() => openEdit(tax)} className="text-blue-600 hover:underline text-xs inline-flex items-center gap-1">
                      <Pencil className="h-3.5 w-3.5" /> ແກ້ໄຂ
                    </button>
                    <button onClick={() => handleDelete(tax.id)} className="text-red-600 hover:underline text-xs inline-flex items-center gap-1">
                      <Trash2 className="h-3.5 w-3.5" /> ລຶບ
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="w-full max-w-md rounded-xl bg-card p-6 shadow-xl">
            <h2 className="mb-4 text-lg font-bold">
              {editingTax ? 'ແກ້ໄຂພາສີ' : 'ເພີ່ມພາສີ'}
            </h2>
            <div className="space-y-3">
              <div>
                <label className="text-sm font-medium">ຊື່ພາສີ</label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="ເຊັ່ນ: VAT"
                  className="mt-1 w-full rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>
              <div>
                <label className="text-sm font-medium">ອັດຕາ (%)</label>
                <input
                  type="number"
                  value={form.rate}
                  onChange={(e) => setForm({ ...form, rate: e.target.value })}
                  placeholder="10"
                  className="mt-1 w-full rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={form.isDefault}
                  onChange={(e) => setForm({ ...form, isDefault: e.target.checked })}
                  className="rounded"
                />
                ຕັ້ງເປັນຄ່າເລີ່ມຕົ້ນ
              </label>
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <button onClick={() => setShowModal(false)} className="rounded-lg border px-4 py-2 text-sm hover:bg-muted">
                ຍົກເລີກ
              </button>
              <button
                onClick={handleSubmit}
                disabled={saving}
                className="rounded-lg bg-orange-600 px-4 py-2 text-sm font-medium text-white hover:bg-orange-700 disabled:opacity-50"
              >
                {saving ? 'ກຳລັງບັນທຶກ...' : 'ບັນທຶກ'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
