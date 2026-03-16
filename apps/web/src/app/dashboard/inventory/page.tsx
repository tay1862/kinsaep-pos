'use client';

import { Package, AlertTriangle, Search, ArrowUpDown } from 'lucide-react';
import { useEffect, useState, useCallback } from 'react';
import { toast } from 'sonner';

import { api, unwrapData } from '@/lib/api';
import { formatLAK } from '@/lib/utils';

interface InventoryItem {
  id: string;
  quantity: number;
  lowStockThreshold: number | null;
  product: { id: string; name: string; nameLo: string | null; sku: string; price: number; trackInventory: boolean };
  variant: { id: string; name: string; sku: string } | null;
}

interface Summary {
  totalItems: number;
  lowStockCount: number;
  outOfStockCount: number;
}

export default function InventoryPage() {
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | 'low' | 'out'>('all');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editQty, setEditQty] = useState('');
  const [editThreshold, setEditThreshold] = useState('');

  const fetchData = useCallback(async () => {
    try {
      const [invRes, sumRes] = await Promise.all([
        api.get('/inventory'),
        api.get('/inventory/summary'),
      ]);
      setItems(unwrapData<InventoryItem[]>(invRes));
      setSummary(unwrapData<Summary>(sumRes));
    } catch {
      toast.error('ບໍ່ສາມາດໂຫຼດຂໍ້ມູນສະຕ໋ອກໄດ້');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const filtered = items.filter((item) => {
    const matchSearch =
      !search ||
      item.product.name.toLowerCase().includes(search.toLowerCase()) ||
      (item.product.nameLo && item.product.nameLo.includes(search)) ||
      item.product.sku.toLowerCase().includes(search.toLowerCase());

    if (filter === 'low') {
      return matchSearch && item.lowStockThreshold != null && item.quantity > 0 && item.quantity <= item.lowStockThreshold;
    }
    if (filter === 'out') {
      return matchSearch && item.quantity <= 0;
    }
    return matchSearch;
  });

  const handleSaveQty = async (id: string) => {
    try {
      await api.patch(`/inventory/${id}/quantity`, { quantity: parseFloat(editQty) });
      toast.success('ອັບເດດສຳເລັດ');
      setEditingId(null);
      fetchData();
    } catch {
      toast.error('ເກີດຂໍ້ຜິດພາດ');
    }
  };

  const handleSaveThreshold = async (id: string) => {
    try {
      await api.patch(`/inventory/${id}/threshold`, {
        lowStockThreshold: editThreshold ? parseFloat(editThreshold) : 0,
      });
      toast.success('ອັບເດດສຳເລັດ');
      setEditingId(null);
      fetchData();
    } catch {
      toast.error('ເກີດຂໍ້ຜິດພາດ');
    }
  };

  const startEdit = (item: InventoryItem) => {
    setEditingId(item.id);
    setEditQty(String(item.quantity));
    setEditThreshold(item.lowStockThreshold != null ? String(item.lowStockThreshold) : '');
  };

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold">ສະຕ໋ອກສິນຄ້າ</h1>
        <p className="text-sm text-muted-foreground">ຈັດການສະຕ໋ອກ ແລະ ແຈ້ງເຕືອນສິນຄ້າໃກ້ໝົດ</p>
      </div>

      {/* Summary Cards */}
      {summary && (
        <div className="mb-4 grid grid-cols-3 gap-3">
          <div className="rounded-xl border bg-card p-4 shadow-sm">
            <p className="text-sm text-muted-foreground">ລາຍການທັງໝົດ</p>
            <p className="text-2xl font-bold">{summary.totalItems}</p>
          </div>
          <div className="rounded-xl border border-yellow-200 bg-yellow-50 p-4 shadow-sm dark:border-yellow-900 dark:bg-yellow-950">
            <p className="text-sm text-yellow-700 dark:text-yellow-300">ສິນຄ້າໃກ້ໝົດ</p>
            <p className="text-2xl font-bold text-yellow-700 dark:text-yellow-300">{summary.lowStockCount}</p>
          </div>
          <div className="rounded-xl border border-red-200 bg-red-50 p-4 shadow-sm dark:border-red-900 dark:bg-red-950">
            <p className="text-sm text-red-700 dark:text-red-300">ສິນຄ້າໝົດ</p>
            <p className="text-2xl font-bold text-red-700 dark:text-red-300">{summary.outOfStockCount}</p>
          </div>
        </div>
      )}

      {/* Search + Filter */}
      <div className="mb-4 flex gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="ຄົ້ນຫາສິນຄ້າ..."
            className="w-full rounded-lg border bg-card pl-10 pr-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
          />
        </div>
        <div className="flex gap-1.5">
          {([
            { key: 'all' as const, label: 'ທັງໝົດ' },
            { key: 'low' as const, label: 'ໃກ້ໝົດ' },
            { key: 'out' as const, label: 'ໝົດແລ້ວ' },
          ]).map((f) => (
            <button
              key={f.key}
              onClick={() => setFilter(f.key)}
              className={`rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                filter === f.key ? 'bg-orange-600 text-white' : 'border bg-card hover:bg-accent'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-20">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-orange-500 border-t-transparent" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border bg-card p-12 text-center text-muted-foreground">
          <Package className="mx-auto h-10 w-10 mb-2 opacity-40" />
          <p>ບໍ່ພົບຂໍ້ມູນສະຕ໋ອກ</p>
        </div>
      ) : (
        <div className="rounded-xl border bg-card shadow-sm overflow-x-auto">
          <table className="min-w-[720px] w-full text-sm">
            <thead className="border-b bg-muted/50">
              <tr>
                <th className="px-4 py-3 text-left font-medium">ສິນຄ້າ</th>
                <th className="px-4 py-3 text-left font-medium">SKU</th>
                <th className="px-4 py-3 text-right font-medium">ລາຄາ</th>
                <th className="px-4 py-3 text-center font-medium">ຈຳນວນ</th>
                <th className="px-4 py-3 text-center font-medium">ເຕືອນ ≤</th>
                <th className="px-4 py-3 text-center font-medium">ສະຖານະ</th>
                <th className="px-4 py-3 text-right font-medium">ຈັດການ</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {filtered.map((item) => {
                const isEditing = editingId === item.id;
                const isLow = item.lowStockThreshold != null && item.quantity > 0 && item.quantity <= item.lowStockThreshold;
                const isOut = item.quantity <= 0;

                return (
                  <tr key={item.id} className={`hover:bg-muted/30 ${isOut ? 'bg-red-50/50 dark:bg-red-950/20' : isLow ? 'bg-yellow-50/50 dark:bg-yellow-950/20' : ''}`}>
                    <td className="px-4 py-3">
                      <p className="font-medium">{item.product.nameLo || item.product.name}</p>
                      {item.variant && <p className="text-xs text-muted-foreground">{item.variant.name}</p>}
                    </td>
                    <td className="px-4 py-3 text-muted-foreground font-mono text-xs">{item.variant?.sku || item.product.sku}</td>
                    <td className="px-4 py-3 text-right">{formatLAK(item.product.price)}</td>
                    <td className="px-4 py-3 text-center">
                      {isEditing ? (
                        <input
                          type="number"
                          value={editQty}
                          onChange={(e) => setEditQty(e.target.value)}
                          className="w-20 rounded border px-2 py-1 text-center text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
                          autoFocus
                        />
                      ) : (
                        <span className={`font-semibold ${isOut ? 'text-red-600' : isLow ? 'text-yellow-600' : ''}`}>
                          {item.quantity}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-center">
                      {isEditing ? (
                        <input
                          type="number"
                          value={editThreshold}
                          onChange={(e) => setEditThreshold(e.target.value)}
                          className="w-20 rounded border px-2 py-1 text-center text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
                          placeholder="—"
                        />
                      ) : (
                        <span className="text-muted-foreground">{item.lowStockThreshold ?? '—'}</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-center">
                      {isOut ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2 py-0.5 text-xs font-medium text-red-700 dark:bg-red-900 dark:text-red-300">
                          <AlertTriangle className="h-3 w-3" /> ໝົດ
                        </span>
                      ) : isLow ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-yellow-100 px-2 py-0.5 text-xs font-medium text-yellow-700 dark:bg-yellow-900 dark:text-yellow-300">
                          <AlertTriangle className="h-3 w-3" /> ໃກ້ໝົດ
                        </span>
                      ) : (
                        <span className="rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-700 dark:bg-green-900 dark:text-green-300">
                          ປົກກະຕິ
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {isEditing ? (
                        <div className="space-x-1">
                          <button
                            onClick={() => { handleSaveQty(item.id); handleSaveThreshold(item.id); }}
                            className="rounded bg-green-600 px-2 py-1 text-xs text-white hover:bg-green-700"
                          >
                            ບັນທຶກ
                          </button>
                          <button
                            onClick={() => setEditingId(null)}
                            className="rounded border px-2 py-1 text-xs hover:bg-muted"
                          >
                            ຍົກເລີກ
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => startEdit(item)}
                          className="text-blue-600 hover:underline text-xs inline-flex items-center gap-1"
                        >
                          <ArrowUpDown className="h-3.5 w-3.5" /> ປັບ
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
