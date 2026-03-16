'use client';

import { BarChart3, TrendingUp, CreditCard, Clock } from 'lucide-react';
import { useEffect, useState, useCallback } from 'react';
import { toast } from 'sonner';

import { api, unwrapData } from '@/lib/api';
import { formatLAK } from '@/lib/utils';

interface DailySale { date: string; revenue: number; orders: number; }
interface TopProduct { productId: string; name: string; totalQty: number; totalRevenue: number; }
interface PaymentMethod { method: string; count: number; total: number; }
interface HourlySale { hour: number; revenue: number; orders: number; }

const paymentLabels: Record<string, string> = {
  cash: 'ເງິນສົດ', qr: 'QR Code', card: 'ບັດ', bank_transfer: 'ໂອນເງິນ',
};

export default function ReportsPage() {
  const [days, setDays] = useState(7);
  const [dailySales, setDailySales] = useState<DailySale[]>([]);
  const [topProducts, setTopProducts] = useState<TopProduct[]>([]);
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([]);
  const [hourlySales, setHourlySales] = useState<HourlySale[]>([]);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState<'orders' | 'products' | null>(null);

  const getDateFromByDays = (dayCount: number) => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - (dayCount - 1));
    return d.toISOString().slice(0, 10);
  };

  const fetchReports = useCallback(async () => {
    setLoading(true);
    try {
      const [salesRes, topRes, payRes, hourlyRes] = await Promise.all([
        api.get('/dashboard/sales-summary', { params: { days } }),
        api.get('/dashboard/top-products', { params: { days } }),
        api.get('/dashboard/payment-methods', { params: { days } }),
        api.get('/dashboard/hourly-sales'),
      ]);
      setDailySales(unwrapData<DailySale[]>(salesRes) || []);
      setTopProducts(unwrapData<TopProduct[]>(topRes) || []);
      setPaymentMethods(unwrapData<PaymentMethod[]>(payRes) || []);
      setHourlySales(unwrapData<HourlySale[]>(hourlyRes) || []);
    } catch {
      toast.error('ບໍ່ສາມາດໂຫຼດລາຍງານໄດ້');
    } finally {
      setLoading(false);
    }
  }, [days]);

  useEffect(() => { fetchReports(); }, [fetchReports]);

  const totalRevenue = dailySales.reduce((s, d) => s + d.revenue, 0);
  const totalOrders = dailySales.reduce((s, d) => s + d.orders, 0);
  const maxDaily = Math.max(...dailySales.map((d) => d.revenue), 1);
  const maxHourly = Math.max(...hourlySales.map((h) => h.revenue), 1);

  const handleExport = async (type: 'orders' | 'products') => {
    setExporting(type);
    try {
      const endpoint = type === 'orders' ? '/export/orders' : '/export/products';
      const params = type === 'orders'
        ? { dateFrom: getDateFromByDays(days), dateTo: new Date().toISOString().slice(0, 10) }
        : undefined;

      const response = await api.get(endpoint, {
        params,
        responseType: 'blob',
      });

      const blob = new Blob([response.data], { type: 'text/csv;charset=utf-8' });
      const url = window.URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `${type}-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.URL.revokeObjectURL(url);
      toast.success('Export CSV ສຳເລັດ');
    } catch {
      toast.error('ບໍ່ສາມາດ export CSV ໄດ້');
    } finally {
      setExporting(null);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-orange-500 border-t-transparent" />
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold">ລາຍງານ</h1>
          <p className="text-sm text-muted-foreground">ວິເຄາະຍອດຂາຍ ແລະ ຜົນການດຳເນີນງານ</p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <button
            onClick={() => handleExport('orders')}
            disabled={exporting !== null}
            className="min-h-11 rounded-lg border bg-card px-3 py-2 text-xs font-medium hover:bg-accent disabled:opacity-50 sm:text-sm"
          >
            {exporting === 'orders' ? 'Exporting...' : 'Export Orders CSV'}
          </button>
          <button
            onClick={() => handleExport('products')}
            disabled={exporting !== null}
            className="min-h-11 rounded-lg border bg-card px-3 py-2 text-xs font-medium hover:bg-accent disabled:opacity-50 sm:text-sm"
          >
            {exporting === 'products' ? 'Exporting...' : 'Export Products CSV'}
          </button>
          {[7, 14, 30].map((d) => (
            <button key={d} onClick={() => setDays(d)}
              className={`min-h-11 rounded-lg px-3 py-2 text-xs font-medium transition-colors sm:text-sm ${days === d ? 'bg-orange-600 text-white' : 'border bg-card hover:bg-accent'}`}>
              {d} ມື້
            </button>
          ))}
        </div>
      </div>

      {/* Summary */}
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-xl border bg-card p-5 shadow-sm">
          <div className="flex items-center gap-2 text-muted-foreground mb-1">
            <TrendingUp className="h-4 w-4" />
            <span className="text-sm">ຍອດຂາຍລວມ ({days} ມື້)</span>
          </div>
          <p className="text-2xl font-bold text-green-600">{formatLAK(totalRevenue)}</p>
        </div>
        <div className="rounded-xl border bg-card p-5 shadow-sm">
          <div className="flex items-center gap-2 text-muted-foreground mb-1">
            <BarChart3 className="h-4 w-4" />
            <span className="text-sm">ຈຳນວນອໍເດີ ({days} ມື້)</span>
          </div>
          <p className="text-2xl font-bold">{totalOrders}</p>
          <p className="text-xs text-muted-foreground mt-1">ສະເລ່ຍ {totalOrders > 0 ? formatLAK(totalRevenue / totalOrders) : '₭0'} / ອໍເດີ</p>
        </div>
      </div>

      {/* Daily Sales Bar Chart */}
      <div className="mb-6 rounded-xl border bg-card p-5 shadow-sm">
        <h2 className="text-sm font-semibold mb-4 flex items-center gap-2">
          <BarChart3 className="h-4 w-4 text-muted-foreground" /> ຍອດຂາຍລາຍວັນ
        </h2>
        <div className="overflow-x-auto">
          <div className="flex min-w-[620px] items-end gap-1" style={{ height: 160 }}>
            {dailySales.map((d) => (
              <div key={d.date} className="flex-1 flex flex-col items-center gap-1">
                <span className="text-[10px] text-muted-foreground">{d.revenue > 0 ? formatLAK(d.revenue) : ''}</span>
                <div
                  className="w-full rounded-t bg-orange-500 transition-all hover:bg-orange-600"
                  style={{ height: `${Math.max(2, (d.revenue / maxDaily) * 120)}px` }}
                  title={`${d.date}: ${formatLAK(d.revenue)} (${d.orders} ອໍເດີ)`}
                />
                <span className="text-[10px] text-muted-foreground">{d.date.slice(5)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="mb-6 grid grid-cols-1 gap-4 xl:grid-cols-2">
        {/* Top Products */}
        <div className="rounded-xl border bg-card p-5 shadow-sm">
          <h2 className="text-sm font-semibold mb-3 flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-muted-foreground" /> ສິນຄ້າຂາຍດີ
          </h2>
          {topProducts.length === 0 ? (
            <p className="text-sm text-muted-foreground py-4 text-center">ບໍ່ມີຂໍ້ມູນ</p>
          ) : (
            <div className="space-y-2">
              {topProducts.slice(0, 8).map((p, i) => (
                <div key={p.productId} className="flex items-center gap-2">
                  <span className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${i < 3 ? 'bg-orange-100 text-orange-700 dark:bg-orange-900 dark:text-orange-300' : 'bg-muted text-muted-foreground'}`}>{i + 1}</span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{p.name}</p>
                    <p className="text-xs text-muted-foreground">{p.totalQty} ຊິ້ນ</p>
                  </div>
                  <span className="text-sm font-semibold">{formatLAK(p.totalRevenue)}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Payment Methods */}
        <div className="rounded-xl border bg-card p-5 shadow-sm">
          <h2 className="text-sm font-semibold mb-3 flex items-center gap-2">
            <CreditCard className="h-4 w-4 text-muted-foreground" /> ວິທີຊຳລະເງິນ
          </h2>
          {paymentMethods.length === 0 ? (
            <p className="text-sm text-muted-foreground py-4 text-center">ບໍ່ມີຂໍ້ມູນ</p>
          ) : (
            <div className="space-y-3">
              {paymentMethods.map((pm) => {
                const totalPM = paymentMethods.reduce((s, p) => s + p.total, 0);
                const pct = totalPM > 0 ? ((pm.total / totalPM) * 100).toFixed(1) : '0';
                return (
                  <div key={pm.method}>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="font-medium">{paymentLabels[pm.method] || pm.method}</span>
                      <span className="text-muted-foreground">{pm.count} ຄັ້ງ · {pct}%</span>
                    </div>
                    <div className="h-2 rounded-full bg-muted overflow-hidden">
                      <div className="h-full rounded-full bg-orange-500" style={{ width: `${pct}%` }} />
                    </div>
                    <p className="text-xs text-right text-muted-foreground mt-0.5">{formatLAK(pm.total)}</p>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Hourly Sales */}
      <div className="rounded-xl border bg-card p-5 shadow-sm">
        <h2 className="text-sm font-semibold mb-4 flex items-center gap-2">
          <Clock className="h-4 w-4 text-muted-foreground" /> ຍອດຂາຍຕາມຊົ່ວໂມງ (ມື້ນີ້)
        </h2>
        <div className="overflow-x-auto">
          <div className="flex min-w-[560px] items-end gap-0.5" style={{ height: 100 }}>
            {hourlySales.map((h) => (
              <div key={h.hour} className="flex-1 flex flex-col items-center">
                <div
                  className={`w-full rounded-t transition-all ${h.revenue > 0 ? 'bg-blue-500 hover:bg-blue-600' : 'bg-muted'}`}
                  style={{ height: `${Math.max(1, (h.revenue / maxHourly) * 80)}px` }}
                  title={`${h.hour}:00 - ${formatLAK(h.revenue)} (${h.orders} ອໍເດີ)`}
                />
                {h.hour % 3 === 0 && (
                  <span className="mt-1 text-[9px] text-muted-foreground">{h.hour}:00</span>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
