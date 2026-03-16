'use client';

import { Plus, Search, Pencil, Trash2, Package } from 'lucide-react';
import { useEffect, useState, useCallback } from 'react';
import { toast } from 'sonner';

import { api, unwrapData } from '@/lib/api';
import { formatLAK } from '@/lib/utils';

interface Product {
  id: string;
  name: string;
  nameLo?: string;
  sku: string;
  price: number;
  cost?: number;
  isActive: boolean;
  category?: { id: string; name: string };
  inventory?: { quantity: number }[];
  createdAt: string;
}

interface Category {
  id: string;
  name: string;
}

export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  const [form, setForm] = useState({
    name: '',
    nameLo: '',
    sku: '',
    price: '',
    cost: '',
    categoryId: '',
    description: '',
  });

  const fetchProducts = useCallback(async () => {
    try {
      const res = await api.get('/products', { params: { search: debouncedSearch, limit: 100 } });
      const payload = unwrapData<Product[] | { items?: Product[] }>(res);
      setProducts(Array.isArray(payload) ? payload : payload.items || []);
    } catch {
      toast.error('ບໍ່ສາມາດໂຫຼດສິນຄ້າໄດ້');
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch]);

  const fetchCategories = useCallback(async () => {
    try {
      const res = await api.get('/categories');
      setCategories(unwrapData<Category[]>(res));
    } catch { /* ignore category fetch errors */ }
  }, []);

  useEffect(() => {
    fetchProducts();
    fetchCategories();
  }, [fetchProducts, fetchCategories]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  const openCreate = () => {
    setEditingProduct(null);
    setForm({ name: '', nameLo: '', sku: '', price: '', cost: '', categoryId: '', description: '' });
    setShowModal(true);
  };

  const openEdit = (p: Product) => {
    setEditingProduct(p);
    setForm({
      name: p.name,
      nameLo: p.nameLo || '',
      sku: p.sku,
      price: String(p.price),
      cost: p.cost ? String(p.cost) : '',
      categoryId: p.category?.id || '',
      description: '',
    });
    setShowModal(true);
  };

  const handleSave = async () => {
    try {
      const payload = {
        name: form.name,
        nameLo: form.nameLo || undefined,
        sku: form.sku,
        price: Number(form.price),
        cost: form.cost ? Number(form.cost) : undefined,
        categoryId: form.categoryId || undefined,
        description: form.description || undefined,
      };

      if (editingProduct) {
        await api.patch(`/products/${editingProduct.id}`, payload);
        toast.success('ແກ້ໄຂສິນຄ້າສຳເລັດ');
      } else {
        await api.post('/products', payload);
        toast.success('ເພີ່ມສິນຄ້າສຳເລັດ');
      }
      setShowModal(false);
      fetchProducts();
    } catch {
      toast.error('ເກີດຂໍ້ຜິດພາດ');
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('ທ່ານແນ່ໃຈບໍ່ວ່າຕ້ອງການລຶບສິນຄ້ານີ້?')) return;
    try {
      await api.delete(`/products/${id}`);
      toast.success('ລຶບສິນຄ້າສຳເລັດ');
      fetchProducts();
    } catch {
      toast.error('ບໍ່ສາມາດລຶບສິນຄ້າໄດ້');
    }
  };

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">ສິນຄ້າ</h1>
          <p className="text-sm text-muted-foreground">{products.length} ລາຍການ</p>
        </div>
        <button
          onClick={openCreate}
          className="flex items-center gap-2 rounded-lg bg-orange-600 px-4 py-2 text-sm font-medium text-white hover:bg-orange-700"
        >
          <Plus className="h-4 w-4" />
          ເພີ່ມສິນຄ້າ
        </button>
      </div>

      {/* Search */}
      <div className="mb-4">
        <div className="relative w-full max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            placeholder="ຄົ້ນຫາສິນຄ້າ..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-lg border bg-card pl-10 pr-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
          />
        </div>
      </div>

      {/* Table */}
      {loading ? (
        <div className="flex justify-center py-20">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-orange-500 border-t-transparent" />
        </div>
      ) : (
        <div className="rounded-xl border bg-card shadow-sm overflow-x-auto">
          <table className="min-w-[720px] w-full text-sm">
            <thead className="border-b bg-muted/50">
              <tr>
                <th className="px-4 py-3 text-left font-medium">ຊື່ສິນຄ້າ</th>
                <th className="px-4 py-3 text-left font-medium">SKU</th>
                <th className="px-4 py-3 text-left font-medium">ໝວດໝູ່</th>
                <th className="px-4 py-3 text-right font-medium">ລາຄາ</th>
                <th className="px-4 py-3 text-center font-medium">ສະຖານະ</th>
                <th className="px-4 py-3 text-right font-medium">ຈັດການ</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {products.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center text-muted-foreground">
                    <div className="flex flex-col items-center">
                      <Package className="h-10 w-10 mb-2 opacity-40" />
                      <p>ຍັງບໍ່ມີສິນຄ້າ</p>
                    </div>
                  </td>
                </tr>
              ) : (
                products.map((p) => (
                  <tr key={p.id} className="hover:bg-muted/30">
                    <td className="px-4 py-3">
                      <p className="font-medium">{p.name}</p>
                      {p.nameLo && <p className="text-xs text-muted-foreground">{p.nameLo}</p>}
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">{p.sku}</td>
                    <td className="px-4 py-3">
                      {p.category ? (
                        <span className="rounded-full bg-blue-100 px-2 py-0.5 text-xs text-blue-700 dark:bg-blue-900 dark:text-blue-300">
                          {p.category.name}
                        </span>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right font-medium">{formatLAK(p.price)}</td>
                    <td className="px-4 py-3 text-center">
                      <span className={`rounded-full px-2 py-0.5 text-xs ${p.isActive ? 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300' : 'bg-red-100 text-red-700'}`}>
                        {p.isActive ? 'ເປີດໃຊ້' : 'ປິດ'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button onClick={() => openEdit(p)} className="mr-2 inline-flex items-center gap-1 text-blue-600 hover:underline"><Pencil className="h-3.5 w-3.5" /> ແກ້ໄຂ</button>
                      <button onClick={() => handleDelete(p.id)} className="inline-flex items-center gap-1 text-red-600 hover:underline"><Trash2 className="h-3.5 w-3.5" /> ລຶບ</button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="w-full max-w-lg rounded-xl bg-card p-6 shadow-xl">
            <h2 className="mb-4 text-lg font-bold">{editingProduct ? 'ແກ້ໄຂສິນຄ້າ' : 'ເພີ່ມສິນຄ້າໃໝ່'}</h2>
            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-sm font-medium">ຊື່ສິນຄ້າ (EN)</label>
                <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500" />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium">ຊື່ສິນຄ້າ (ລາວ)</label>
                <input value={form.nameLo} onChange={(e) => setForm({ ...form, nameLo: e.target.value })} className="w-full rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-sm font-medium">SKU</label>
                  <input value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} className="w-full rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500" />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium">ໝວດໝູ່</label>
                  <select value={form.categoryId} onChange={(e) => setForm({ ...form, categoryId: e.target.value })} className="w-full rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500">
                    <option value="">-- ເລືອກ --</option>
                    {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-sm font-medium">ລາຄາຂາຍ (₭)</label>
                  <input type="number" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} className="w-full rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500" />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium">ລາຄາທຶນ (₭)</label>
                  <input type="number" value={form.cost} onChange={(e) => setForm({ ...form, cost: e.target.value })} className="w-full rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500" />
                </div>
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
