'use client';

import { Eye, FileText, X } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';

import { ReceiptActions } from '@/components/receipt-actions';
import { api, unwrapData } from '@/lib/api';
import { formatLAK } from '@/lib/utils';

interface OrderItem {
  id?: string;
  quantity: number;
  unitPrice: number;
  discountAmount?: number;
  taxAmount?: number;
  total?: number;
  productName?: string;
  product?: { name: string; nameLo?: string };
}

interface Order {
  id: string;
  orderNumber: string;
  subtotal?: number;
  discountType?: string;
  discountValue?: number;
  discountAmount?: number;
  taxAmount?: number;
  tipAmount?: number;
  total: number;
  status: string;
  paymentMethod?: string;
  createdAt: string;
  employee?: { fullName: string };
  customer?: { name?: string; fullName?: string; phone?: string };
  items: OrderItem[];
}

type OrderActionType = 'refund' | 'void';

const statusMap: Record<string, { label: string; color: string }> = {
  open: { label: 'ເປີດ', color: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-300' },
  completed: { label: 'ສຳເລັດ', color: 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300' },
  voided: { label: 'ຍົກເລີກ', color: 'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300' },
  refunded: { label: 'ຄືນເງິນ', color: 'bg-gray-100 text-gray-700 dark:bg-gray-900 dark:text-gray-300' },
};

export default function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [actionModal, setActionModal] = useState<{ order: Order; action: OrderActionType } | null>(null);
  const [actionReason, setActionReason] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  const getApiErrorMessage = (error: unknown): string | undefined => {
    const body = (error as { response?: { data?: { error?: { message?: string }; message?: string } } })
      ?.response?.data;
    return body?.error?.message || body?.message;
  };

  const fetchOrders = useCallback(async () => {
    try {
      const params: Record<string, string | number> = { limit: 50 };
      if (statusFilter) params.status = statusFilter;
      const res = await api.get('/orders', { params });
      setOrders(unwrapData<Order[]>(res));
    } catch {
      toast.error('ບໍ່ສາມາດໂຫຼດອໍເດີໄດ້');
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    void fetchOrders();
  }, [fetchOrders]);

  const openActionModal = (order: Order, action: OrderActionType) => {
    setActionModal({ order, action });
    setActionReason('');
  };

  const runOrderAction = async () => {
    if (!actionModal) return;
    if (!actionReason.trim()) {
      toast.error('ກະລຸນາໃສ່ເຫດຜົນ');
      return;
    }

    setActionLoading(true);
    try {
      await api.post(`/orders/${actionModal.order.id}/${actionModal.action}`, {
        reason: actionReason.trim(),
      });
      toast.success(actionModal.action === 'refund' ? 'ຄືນເງິນສຳເລັດ' : 'Void ອໍເດີສຳເລັດ');
      setActionModal(null);
      setSelectedOrder(null);
      void fetchOrders();
    } catch (error) {
      toast.error(getApiErrorMessage(error) || 'ບໍ່ສາມາດປັບສະຖານະອໍເດີໄດ້');
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold">ອໍເດີ</h1>
        <p className="text-sm text-muted-foreground">{orders.length} ລາຍການ</p>
      </div>

      <div className="mb-4 flex flex-wrap gap-2">
        {['', 'open', 'completed', 'voided', 'refunded'].map((s) => (
          <button
            key={s}
            onClick={() => setStatusFilter(s)}
            className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
              statusFilter === s ? 'bg-orange-600 text-white' : 'border bg-card hover:bg-accent'
            }`}
          >
            {s === '' ? 'ທັງໝົດ' : statusMap[s]?.label || s}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex justify-center py-20">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-orange-500 border-t-transparent" />
        </div>
      ) : orders.length === 0 ? (
        <div className="rounded-xl border bg-card px-4 py-12 text-center text-muted-foreground shadow-sm">
          <div className="flex flex-col items-center">
            <FileText className="mb-2 h-10 w-10 opacity-40" />
            <p>ຍັງບໍ່ມີອໍເດີ</p>
          </div>
        </div>
      ) : (
        <>
          <div className="space-y-3 md:hidden">
            {orders.map((o) => (
              <div key={o.id} className="rounded-xl border bg-card p-3 shadow-sm">
                <div className="flex items-center justify-between">
                  <p className="font-semibold">#{o.orderNumber}</p>
                  <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${statusMap[o.status]?.color || 'bg-gray-100'}`}>
                    {statusMap[o.status]?.label || o.status}
                  </span>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">{new Date(o.createdAt).toLocaleString('lo-LA')}</p>
                <p className="mt-1 text-sm">{o.customer?.name || o.customer?.fullName || 'Walk-in'}</p>
                <div className="mt-3 flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">ຍອດລວມ</span>
                  <span className="text-base font-bold">{formatLAK(o.total)}</span>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    onClick={() => setSelectedOrder(o)}
                    className="inline-flex items-center gap-1 rounded-lg border px-2 py-1.5 text-xs font-medium hover:bg-accent"
                  >
                    <Eye className="h-3.5 w-3.5" /> ເບິ່ງ
                  </button>
                  <ReceiptActions orderId={o.id} compact />
                  {(o.status === 'open' || o.status === 'completed') && (
                    <button
                      onClick={() => openActionModal(o, 'void')}
                      className="rounded-lg border border-red-300 px-2 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50 dark:border-red-800 dark:text-red-300"
                    >
                      Void
                    </button>
                  )}
                  {o.status === 'completed' && (
                    <button
                      onClick={() => openActionModal(o, 'refund')}
                      className="rounded-lg border border-amber-300 px-2 py-1.5 text-xs font-medium text-amber-700 hover:bg-amber-50 dark:border-amber-800 dark:text-amber-300"
                    >
                      Refund
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          <div className="hidden overflow-x-auto rounded-xl border bg-card shadow-sm md:block">
            <table className="min-w-[840px] w-full text-sm">
              <thead className="border-b bg-muted/50">
                <tr>
                  <th className="px-4 py-3 text-left font-medium">ເລກອໍເດີ</th>
                  <th className="px-4 py-3 text-left font-medium">ວັນທີ</th>
                  <th className="px-4 py-3 text-left font-medium">ພະນັກງານ</th>
                  <th className="px-4 py-3 text-left font-medium">ລູກຄ້າ</th>
                  <th className="px-4 py-3 text-center font-medium">ສະຖານະ</th>
                  <th className="px-4 py-3 text-right font-medium">ຍອດລວມ</th>
                  <th className="px-4 py-3 text-right font-medium">ຈັດການ</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {orders.map((o) => (
                  <tr key={o.id} className="hover:bg-muted/30">
                    <td className="px-4 py-3 font-medium">#{o.orderNumber}</td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {new Date(o.createdAt).toLocaleDateString('lo-LA')}
                    </td>
                    <td className="px-4 py-3">{o.employee?.fullName || '—'}</td>
                    <td className="px-4 py-3">{o.customer?.name || o.customer?.fullName || 'Walk-in'}</td>
                    <td className="px-4 py-3 text-center">
                      <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${statusMap[o.status]?.color || 'bg-gray-100'}`}>
                        {statusMap[o.status]?.label || o.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right font-semibold">{formatLAK(o.total)}</td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-2">
                      <button
                        onClick={() => setSelectedOrder(o)}
                        className="inline-flex items-center gap-1 text-xs text-blue-600 hover:underline"
                      >
                        <Eye className="h-3.5 w-3.5" /> ເບິ່ງ
                      </button>
                      <ReceiptActions orderId={o.id} compact />
                      {(o.status === 'open' || o.status === 'completed') && (
                        <button
                          onClick={() => openActionModal(o, 'void')}
                          className="inline-flex items-center gap-1 text-xs text-red-600 hover:underline"
                        >
                          Void
                        </button>
                      )}
                      {o.status === 'completed' && (
                        <button
                          onClick={() => openActionModal(o, 'refund')}
                          className="inline-flex items-center gap-1 text-xs text-amber-600 hover:underline"
                        >
                          Refund
                        </button>
                      )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-lg rounded-xl bg-card p-5 shadow-xl sm:p-6">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-bold">ອໍເດີ #{selectedOrder.orderNumber}</h2>
              <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${statusMap[selectedOrder.status]?.color || ''}`}>
                {statusMap[selectedOrder.status]?.label || selectedOrder.status}
              </span>
            </div>
            <div className="space-y-2 text-sm">
              <p>
                <span className="text-muted-foreground">ວັນທີ:</span>{' '}
                {new Date(selectedOrder.createdAt).toLocaleString('lo-LA')}
              </p>
              <p>
                <span className="text-muted-foreground">ພະນັກງານ:</span> {selectedOrder.employee?.fullName || '—'}
              </p>
              <p>
                <span className="text-muted-foreground">ລູກຄ້າ:</span>{' '}
                {selectedOrder.customer?.name || selectedOrder.customer?.fullName || 'Walk-in'}
              </p>
            </div>
            <div className="mt-4 divide-y rounded-lg border">
              {selectedOrder.items.map((item, i) => (
                <div key={i} className="flex items-center justify-between px-4 py-2 text-sm">
                  <span>
                    {item.productName || item.product?.name || 'Unknown Product'} x{item.quantity}
                  </span>
                  <span className="font-medium">{formatLAK(item.unitPrice * item.quantity)}</span>
                </div>
              ))}
              <div className="flex items-center justify-between px-4 py-3 font-bold">
                <span>ຍອດລວມ</span>
                <span className="font-medium">{formatLAK(selectedOrder.total)}</span>
              </div>
            </div>
            <div className="mt-4 flex flex-wrap justify-end gap-2">
              {(selectedOrder.status === 'open' || selectedOrder.status === 'completed') && (
                <button
                  onClick={() => openActionModal(selectedOrder, 'void')}
                  className="inline-flex items-center gap-2 rounded-lg border border-red-300 px-4 py-2 text-sm text-red-700 hover:bg-red-50 dark:border-red-800 dark:text-red-300 dark:hover:bg-red-950"
                >
                  Void
                </button>
              )}
              {selectedOrder.status === 'completed' && (
                <button
                  onClick={() => openActionModal(selectedOrder, 'refund')}
                  className="inline-flex items-center gap-2 rounded-lg border border-amber-300 px-4 py-2 text-sm text-amber-700 hover:bg-amber-50 dark:border-amber-800 dark:text-amber-300 dark:hover:bg-amber-950"
                >
                  Refund
                </button>
              )}
              <ReceiptActions orderId={selectedOrder.id} compact />
              <button
                onClick={() => setSelectedOrder(null)}
                className="inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-sm hover:bg-muted"
              >
                <X className="h-4 w-4" /> ປິດ
              </button>
            </div>
          </div>
        </div>
      )}

      {actionModal && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-xl bg-card p-6 shadow-xl">
            <h3 className="text-lg font-bold">
              {actionModal.action === 'refund' ? 'ຄືນເງິນອໍເດີ' : 'Void ອໍເດີ'}
            </h3>
            <p className="mt-1 text-sm text-muted-foreground">#{actionModal.order.orderNumber}</p>
            <div className="mt-4">
              <label className="mb-1 block text-sm font-medium">ເຫດຜົນ</label>
              <textarea
                value={actionReason}
                onChange={(e) => setActionReason(e.target.value)}
                rows={3}
                placeholder="ລະບຸເຫດຜົນ..."
                className="w-full rounded-lg border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                onClick={() => setActionModal(null)}
                className="rounded-lg border px-4 py-2 text-sm hover:bg-muted"
                disabled={actionLoading}
              >
                ຍົກເລີກ
              </button>
              <button
                onClick={runOrderAction}
                disabled={actionLoading}
                className={`rounded-lg px-4 py-2 text-sm font-medium text-white ${
                  actionModal.action === 'refund'
                    ? 'bg-amber-600 hover:bg-amber-700'
                    : 'bg-red-600 hover:bg-red-700'
                } disabled:opacity-50`}
              >
                {actionLoading
                  ? 'ກຳລັງດຳເນີນການ...'
                  : actionModal.action === 'refund'
                    ? 'ຢືນຢັນ Refund'
                    : 'ຢືນຢັນ Void'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
