'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { ArrowLeft, User, ShoppingBag, Gift } from 'lucide-react';
import Link from 'next/link';

import { api, unwrapData } from '@/lib/api';
import { formatLAK } from '@/lib/utils';

interface OrderItem {
  productName: string;
  quantity: number;
  unitPrice: number;
  total: number;
}

interface Order {
  id: string;
  orderNumber: string;
  total: number;
  status: string;
  createdAt: string;
  items: OrderItem[];
}

interface Customer {
  id: string;
  name: string;
  phone: string | null;
  email: string | null;
  group: string | null;
  note: string | null;
  points: number;
  createdAt: string;
  orders: Order[];
  _count: { orders: number };
}

const statusMap: Record<string, { label: string; color: string }> = {
  open: { label: 'ເປີດ', color: 'bg-yellow-100 text-yellow-700' },
  completed: { label: 'ສຳເລັດ', color: 'bg-green-100 text-green-700' },
  voided: { label: 'ຍົກເລີກ', color: 'bg-red-100 text-red-700' },
  refunded: { label: 'ຄືນເງິນ', color: 'bg-gray-100 text-gray-600' },
};

export default function CustomerDetailPage() {
  const params = useParams();
  const router = useRouter();
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchCustomer = async () => {
      try {
        const res = await api.get(`/customers/${params.id}`);
        setCustomer(unwrapData<Customer>(res));
      } catch {
        toast.error('ບໍ່ສາມາດໂຫຼດຂໍ້ມູນລູກຄ້າໄດ້');
        router.push('/dashboard/customers');
      } finally {
        setLoading(false);
      }
    };
    fetchCustomer();
  }, [params.id, router]);

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-orange-500 border-t-transparent" />
      </div>
    );
  }

  if (!customer) return null;

  const totalSpent = customer.orders.reduce((s, o) => s + (o.status === 'completed' ? o.total : 0), 0);

  return (
    <div>
      <div className="mb-6 flex items-center gap-3">
        <Link href="/dashboard/customers" className="text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold">{customer.name}</h1>
          <p className="text-sm text-muted-foreground">ລາຍລະອຽດລູກຄ້າ</p>
        </div>
      </div>

      {/* Info Cards */}
      <div className="mb-6 grid grid-cols-4 gap-4">
        <div className="rounded-xl border bg-card p-4 shadow-sm">
          <div className="flex items-center gap-2 text-muted-foreground mb-1">
            <User className="h-4 w-4" />
            <span className="text-xs">ຂໍ້ມູນ</span>
          </div>
          <p className="font-medium">{customer.phone || '—'}</p>
          <p className="text-xs text-muted-foreground">{customer.email || '—'}</p>
        </div>
        <div className="rounded-xl border bg-card p-4 shadow-sm">
          <div className="flex items-center gap-2 text-muted-foreground mb-1">
            <ShoppingBag className="h-4 w-4" />
            <span className="text-xs">ອໍເດີທັງໝົດ</span>
          </div>
          <p className="text-2xl font-bold">{customer._count.orders}</p>
        </div>
        <div className="rounded-xl border bg-card p-4 shadow-sm">
          <div className="flex items-center gap-2 text-muted-foreground mb-1">
            <ShoppingBag className="h-4 w-4" />
            <span className="text-xs">ຍອດໃຊ້ຈ່າຍລວມ</span>
          </div>
          <p className="text-2xl font-bold text-green-600">{formatLAK(totalSpent)}</p>
        </div>
        <div className="rounded-xl border bg-card p-4 shadow-sm">
          <div className="flex items-center gap-2 text-muted-foreground mb-1">
            <Gift className="h-4 w-4" />
            <span className="text-xs">ແຕ້ມສະສົມ</span>
          </div>
          <p className="text-2xl font-bold text-orange-600">{customer.points}</p>
        </div>
      </div>

      {/* Additional Info */}
      {(customer.group || customer.note) && (
        <div className="mb-6 rounded-xl border bg-card p-4 shadow-sm">
          {customer.group && (
            <div className="mb-2">
              <span className="text-sm text-muted-foreground">ກຸ່ມ:</span>{' '}
              <span className="rounded-full bg-blue-100 px-2 py-0.5 text-xs font-medium text-blue-700 dark:bg-blue-900 dark:text-blue-300">
                {customer.group}
              </span>
            </div>
          )}
          {customer.note && (
            <div>
              <span className="text-sm text-muted-foreground">ໝາຍເຫດ:</span>{' '}
              <span className="text-sm">{customer.note}</span>
            </div>
          )}
        </div>
      )}

      {/* Order History */}
      <div className="rounded-xl border bg-card shadow-sm overflow-x-auto">
        <div className="border-b px-4 py-3">
          <h2 className="font-semibold">ປະຫວັດການສັ່ງຊື້</h2>
        </div>
        {customer.orders.length === 0 ? (
          <div className="p-8 text-center text-muted-foreground">
            <ShoppingBag className="mx-auto h-8 w-8 mb-2 opacity-40" />
            <p className="text-sm">ຍັງບໍ່ມີປະຫວັດການສັ່ງຊື້</p>
          </div>
        ) : (
          <table className="min-w-[720px] w-full text-sm">
            <thead className="border-b bg-muted/50">
              <tr>
                <th className="px-4 py-2.5 text-left font-medium">ເລກອໍເດີ</th>
                <th className="px-4 py-2.5 text-left font-medium">ວັນທີ</th>
                <th className="px-4 py-2.5 text-left font-medium">ສິນຄ້າ</th>
                <th className="px-4 py-2.5 text-center font-medium">ສະຖານະ</th>
                <th className="px-4 py-2.5 text-right font-medium">ຍອດ</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {customer.orders.map((o) => (
                <tr key={o.id} className="hover:bg-muted/30">
                  <td className="px-4 py-2.5 font-medium">#{o.orderNumber}</td>
                  <td className="px-4 py-2.5 text-muted-foreground text-xs">
                    {new Date(o.createdAt).toLocaleString('lo-LA')}
                  </td>
                  <td className="px-4 py-2.5">
                    <div className="space-y-0.5">
                      {o.items.slice(0, 3).map((item, i) => (
                        <p key={i} className="text-xs text-muted-foreground">
                          {item.productName} x{item.quantity}
                        </p>
                      ))}
                      {o.items.length > 3 && (
                        <p className="text-xs text-muted-foreground">+{o.items.length - 3} ລາຍການ</p>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-2.5 text-center">
                    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${statusMap[o.status]?.color || 'bg-gray-100'}`}>
                      {statusMap[o.status]?.label || o.status}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 text-right font-semibold">{formatLAK(o.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
