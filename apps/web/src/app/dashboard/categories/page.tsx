'use client';

import { useEffect, useState, useCallback } from 'react';
import { toast } from 'sonner';
import { Plus, Pencil, Trash2, Tag } from 'lucide-react';

import { api, unwrapData } from '@/lib/api';

interface Category {
  id: string;
  name: string;
  nameLo?: string;
  description?: string;
  sortOrder: number;
  _count?: { products: number };
  createdAt: string;
}

export default function CategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [form, setForm] = useState({ name: '', nameLo: '', description: '', sortOrder: '0' });

  const fetchCategories = useCallback(async () => {
    try {
      const res = await api.get('/categories');
      setCategories(unwrapData<Category[]>(res));
    } catch {
      toast.error('ບໍ່ສາມາດໂຫຼດໝວດໝູ່ໄດ້');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchCategories(); }, [fetchCategories]);

  const openCreate = () => {
    setEditing(null);
    setForm({ name: '', nameLo: '', description: '', sortOrder: '0' });
    setShowModal(true);
  };

  const openEdit = (c: Category) => {
    setEditing(c);
    setForm({ name: c.name, nameLo: c.nameLo || '', description: c.description || '', sortOrder: String(c.sortOrder) });
    setShowModal(true);
  };

  const handleSave = async () => {
    try {
      const payload = { name: form.name, nameLo: form.nameLo || undefined, description: form.description || undefined, sortOrder: Number(form.sortOrder) };
      if (editing) {
        await api.patch(`/categories/${editing.id}`, payload);
        toast.success('ແກ້ໄຂໝວດໝູ່ສຳເລັດ');
      } else {
        await api.post('/categories', payload);
        toast.success('ເພີ່ມໝວດໝູ່ສຳເລັດ');
      }
      setShowModal(false);
      fetchCategories();
    } catch {
      toast.error('ເກີດຂໍ້ຜິດພາດ');
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('ທ່ານແນ່ໃຈບໍ່ວ່າຕ້ອງການລຶບໝວດໝູ່ນີ້?')) return;
    try {
      await api.delete(`/categories/${id}`);
      toast.success('ລຶບໝວດໝູ່ສຳເລັດ');
      fetchCategories();
    } catch {
      toast.error('ບໍ່ສາມາດລຶບໝວດໝູ່ໄດ້');
    }
  };

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">ໝວດໝູ່ສິນຄ້າ</h1>
          <p className="text-sm text-muted-foreground">{categories.length} ໝວດໝູ່</p>
        </div>
        <button onClick={openCreate} className="flex items-center gap-2 rounded-lg bg-orange-600 px-4 py-2 text-sm font-medium text-white hover:bg-orange-700">
          <Plus className="h-4 w-4" />
          ເພີ່ມໝວດໝູ່
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center py-20">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-orange-500 border-t-transparent" />
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {categories.length === 0 ? (
            <div className="col-span-full flex flex-col items-center rounded-xl border bg-card p-12 text-muted-foreground">
              <Tag className="h-10 w-10 mb-2 opacity-40" />
              <p>ຍັງບໍ່ມີໝວດໝູ່</p>
            </div>
          ) : (
            categories.map((c) => (
              <div key={c.id} className="rounded-xl border bg-card p-5 shadow-sm">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="font-semibold">{c.name}</h3>
                    {c.nameLo && <p className="text-sm text-muted-foreground">{c.nameLo}</p>}
                    {c.description && <p className="mt-1 text-xs text-muted-foreground">{c.description}</p>}
                  </div>
                  <span className="rounded-full bg-blue-100 px-2 py-0.5 text-xs font-medium text-blue-700 dark:bg-blue-900 dark:text-blue-300">
                    {c._count?.products || 0} ສິນຄ້າ
                  </span>
                </div>
                <div className="mt-4 flex gap-2">
                  <button onClick={() => openEdit(c)} className="inline-flex items-center gap-1 rounded border px-3 py-1 text-xs text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950"><Pencil className="h-3 w-3" /> ແກ້ໄຂ</button>
                  <button onClick={() => handleDelete(c.id)} className="inline-flex items-center gap-1 rounded border px-3 py-1 text-xs text-red-600 hover:bg-red-50 dark:hover:bg-red-950"><Trash2 className="h-3 w-3" /> ລຶບ</button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="w-full max-w-md rounded-xl bg-card p-6 shadow-xl">
            <h2 className="mb-4 text-lg font-bold">{editing ? 'ແກ້ໄຂໝວດໝູ່' : 'ເພີ່ມໝວດໝູ່ໃໝ່'}</h2>
            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-sm font-medium">ຊື່ໝວດໝູ່ (EN)</label>
                <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500" />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium">ຊື່ໝວດໝູ່ (ລາວ)</label>
                <input value={form.nameLo} onChange={(e) => setForm({ ...form, nameLo: e.target.value })} className="w-full rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500" />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium">ຄຳອະທິບາຍ</label>
                <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500" rows={2} />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium">ລຳດັບ</label>
                <input type="number" value={form.sortOrder} onChange={(e) => setForm({ ...form, sortOrder: e.target.value })} className="w-full rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500" />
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
