'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import { toast } from 'sonner';
import { Eye, FileText, X, Printer } from 'lucide-react';

import { api } from '@/lib/api';
import { formatLAK } from '@/lib/utils';
import { Receipt } from '@/components/receipt';

interface OrderItem {
  id?: string;
  quantity: number;
  unitPrice: number;
  discountAmount?: number;
  taxAmount?: number;
  total?: number;
  productName?: string;
  product: { name: string; nameLo?: string };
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
  payments?: Array<{ method: string; amount: number; receivedAmount?: number; changeAmount?: number }>;
  store?: { name: string; address?: string; phone?: string; currency?: string };
}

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
  const [receiptData, setReceiptData] = useState<Order | null>(null);
  const receiptRef = useRef<HTMLDivElement>(null);

  const handlePrintReceipt = async (orderId: string) => {
    try {
      const res = await api.get(`/orders/${orderId}/receipt`);
      setReceiptData(res.data);
      setTimeout(() => window.print(), 300);
    } catch {
      toast.error('ບໍ່ສາມາດໂຫຼດໃບບິນໄດ້');
    }
  };

  const fetchOrders = useCallback(async () => {
    try {
      const params: Record<string, string | number> = { limit: 50 };
      if (statusFilter) params.status = statusFilter;
      const res = await api.get('/orders', { params });
      setOrders(res.data.data?.items || res.data.data || []);
    } catch {
      toast.error('ບໍ່ສາມາດໂຫຼດອໍເດີໄດ້');
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => { fetchOrders(); }, [fetchOrders]);

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold">ອໍເດີ</h1>
        <p className="text-sm text-muted-foreground">{orders.length} ລາຍການ</p>
      </div>

      {/* Filters */}
      <div className="mb-4 flex gap-2">
        {['', 'open', 'completed', 'voided', 'refunded'].map((s) => (
          <button
            key={s}
            onClick={() => setStatusFilter(s)}
            className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
              statusFilter === s
                ? 'bg-orange-600 text-white'
                : 'border bg-card hover:bg-accent'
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
      ) : (
        <div className="rounded-xl border bg-card shadow-sm overflow-hidden">
          <table className="w-full text-sm">
            <thead className="border-b bg-muted/50">
              <tr>
                <th className="px-4 py-3 text-left font-medium">ເລກອໍເດີ</th>
                <th className="px-4 py-3 text-left font-medium">ວັນທີ</th>
                <th className="px-4 py-3 text-left font-medium">ພະນັກງານ</th>
                <th className="px-4 py-3 text-left font-medium">ລູກຄ້າ</th>
                <th className="px-4 py-3 text-center font-medium">ສະຖານະ</th>
                <th className="px-4 py-3 text-right font-medium">ຍອດລວມ</th>
                <th className="px-4 py-3 text-right font-medium">ລາຍລະອຽດ</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {orders.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-muted-foreground">
                    <div className="flex flex-col items-center">
                      <FileText className="h-10 w-10 mb-2 opacity-40" />
                      <p>ຍັງບໍ່ມີອໍເດີ</p>
                    </div>
                  </td>
                </tr>
              ) : (
                orders.map((o) => (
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
                    <td className="px-4 py-3 text-right space-x-2">
                      <button onClick={() => setSelectedOrder(o)} className="inline-flex items-center gap-1 text-blue-600 hover:underline text-xs"><Eye className="h-3.5 w-3.5" /> ເບິ່ງ</button>
                      <button onClick={() => handlePrintReceipt(o.id)} className="inline-flex items-center gap-1 text-gray-600 hover:underline text-xs"><Printer className="h-3.5 w-3.5" /> ພິມ</button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Order Detail Modal */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="w-full max-w-lg rounded-xl bg-card p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold">ອໍເດີ #{selectedOrder.orderNumber}</h2>
              <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${statusMap[selectedOrder.status]?.color || ''}`}>
                {statusMap[selectedOrder.status]?.label || selectedOrder.status}
              </span>
            </div>
            <div className="space-y-2 text-sm">
              <p><span className="text-muted-foreground">ວັນທີ:</span> {new Date(selectedOrder.createdAt).toLocaleString('lo-LA')}</p>
              <p><span className="text-muted-foreground">ພະນັກງານ:</span> {selectedOrder.employee?.fullName || '—'}</p>
              <p><span className="text-muted-foreground">ລູກຄ້າ:</span> {selectedOrder.customer?.name || selectedOrder.customer?.fullName || 'Walk-in'}</p>
            </div>
            <div className="mt-4 divide-y rounded-lg border">
              {selectedOrder.items.map((item, i) => (
                <div key={i} className="flex items-center justify-between px-4 py-2 text-sm">
                  <span>{item.product.name} x{item.quantity}</span>
                  <span className="font-medium">{formatLAK(item.unitPrice * item.quantity)}</span>
                </div>
              ))}
              <div className="flex items-center justify-between px-4 py-3 font-bold">
                <span>ຍອດລວມ</span>
                <span className="font-medium">{formatLAK(selectedOrder.total)}</span>
              </div>
            </div>
            <div className="mt-4 flex justify-end gap-2">
              <button
                onClick={() => handlePrintReceipt(selectedOrder.id)}
                className="inline-flex items-center gap-2 rounded-lg bg-orange-600 px-4 py-2 text-sm text-white hover:bg-orange-700"
              >
                <Printer className="h-4 w-4" /> ພິມໃບບິນ
              </button>
              <button onClick={() => setSelectedOrder(null)} className="inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-sm hover:bg-muted"><X className="h-4 w-4" /> ປິດ</button>
            </div>
          </div>
        </div>
      )}

      {/* Hidden Receipt for printing */}
      {receiptData && (
        <div className="hidden print:block">
          <Receipt
            ref={receiptRef}
            data={{
              orderNumber: receiptData.orderNumber,
              createdAt: receiptData.createdAt,
              subtotal: receiptData.subtotal || receiptData.total,
              discountType: receiptData.discountType,
              discountValue: receiptData.discountValue || 0,
              discountAmount: receiptData.discountAmount || 0,
              taxAmount: receiptData.taxAmount || 0,
              tipAmount: receiptData.tipAmount || 0,
              total: receiptData.total,
              items: receiptData.items.map((item) => ({
                id: item.id || '',
                productName: item.productName || item.product?.name || '',
                quantity: item.quantity,
                unitPrice: item.unitPrice,
                discountAmount: item.discountAmount || 0,
                taxAmount: item.taxAmount || 0,
                total: item.total || item.unitPrice * item.quantity,
                product: item.product,
              })),
              payments: receiptData.payments || [],
              employee: receiptData.employee,
              customer: receiptData.customer ? { name: receiptData.customer.name || receiptData.customer.fullName || '', phone: receiptData.customer.phone } : undefined,
              store: receiptData.store,
            }}
          />
        </div>
      )}
    </div>
  );
}
