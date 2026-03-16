'use client';

import { Clock, Play, Square, Eye, X } from 'lucide-react';
import { useEffect, useState, useCallback } from 'react';
import { toast } from 'sonner';

import { api, unwrapData } from '@/lib/api';
import { formatLAK } from '@/lib/utils';

interface Shift {
  id: string;
  openingAmount: number;
  closingAmount: number | null;
  expectedAmount: number | null;
  difference: number | null;
  note: string | null;
  openedAt: string;
  closedAt: string | null;
  completedOrders?: number;
  completedSalesTotal?: number;
  employee?: { id: string; fullName: string };
  _count?: { orders: number };
  orders?: Array<{ id: string; orderNumber: string; total: number; status: string; createdAt: string }>;
}

export default function ShiftsPage() {
  const [shifts, setShifts] = useState<Shift[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeShift, setActiveShift] = useState<Shift | null>(null);
  const [selectedShift, setSelectedShift] = useState<Shift | null>(null);

  // Open shift
  const [showOpenModal, setShowOpenModal] = useState(false);
  const [openingAmount, setOpeningAmount] = useState('');
  const [openNote, setOpenNote] = useState('');

  // Close shift
  const [showCloseModal, setShowCloseModal] = useState(false);
  const [closingAmount, setClosingAmount] = useState('');
  const [closeNote, setCloseNote] = useState('');

  const [submitting, setSubmitting] = useState(false);

  const fetchData = useCallback(async () => {
    try {
      const [shiftsRes, activeRes] = await Promise.all([
        api.get('/shifts', { params: { limit: 30 } }),
        api.get('/shifts/active').catch(() => null),
      ]);
      setShifts(unwrapData<Shift[]>(shiftsRes));
      setActiveShift(activeRes ? unwrapData<Shift | null>(activeRes) : null);
    } catch {
      toast.error('ບໍ່ສາມາດໂຫຼດຂໍ້ມູນກະໄດ້');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleOpenShift = async () => {
    if (!openingAmount) {
      toast.error('ກະລຸນາໃສ່ຈຳນວນເງິນເປີດກະ');
      return;
    }
    setSubmitting(true);
    try {
      await api.post('/shifts/open', {
        openingAmount: parseFloat(openingAmount),
        note: openNote || undefined,
      });
      toast.success('ເປີດກະສຳເລັດ');
      setShowOpenModal(false);
      setOpeningAmount('');
      setOpenNote('');
      fetchData();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'ເກີດຂໍ້ຜິດພາດ';
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCloseShift = async () => {
    if (!closingAmount) {
      toast.error('ກະລຸນາໃສ່ຈຳນວນເງິນປິດກະ');
      return;
    }
    setSubmitting(true);
    try {
      await api.post('/shifts/close', {
        closingAmount: parseFloat(closingAmount),
        note: closeNote || undefined,
      });
      toast.success('ປິດກະສຳເລັດ');
      setShowCloseModal(false);
      setClosingAmount('');
      setCloseNote('');
      fetchData();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'ເກີດຂໍ້ຜິດພາດ';
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const viewShiftDetail = async (id: string) => {
    try {
      const res = await api.get(`/shifts/${id}`);
      setSelectedShift(unwrapData<Shift>(res));
    } catch {
      toast.error('ບໍ່ສາມາດໂຫຼດລາຍລະອຽດກະໄດ້');
    }
  };

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">ຈັດການກະ</h1>
          <p className="text-sm text-muted-foreground">ເປີດ/ປິດກະ ແລະ ເບິ່ງປະຫວັດ</p>
        </div>
        <div className="flex gap-2">
          {activeShift ? (
            <button
              onClick={() => setShowCloseModal(true)}
              className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700"
            >
              <Square className="h-4 w-4" /> ປິດກະ
            </button>
          ) : (
            <button
              onClick={() => setShowOpenModal(true)}
              className="inline-flex items-center gap-2 rounded-lg bg-green-600 px-4 py-2 text-sm font-medium text-white hover:bg-green-700"
            >
              <Play className="h-4 w-4" /> ເປີດກະ
            </button>
          )}
        </div>
      </div>

      {/* Active Shift Banner */}
      {activeShift && (
        <div className="mb-4 rounded-xl border-2 border-green-300 bg-green-50 p-4 dark:border-green-800 dark:bg-green-950">
          <div className="flex items-center gap-2 text-green-700 dark:text-green-300">
            <div className="h-2.5 w-2.5 animate-pulse rounded-full bg-green-500" />
            <span className="text-sm font-semibold">ກະເປີດຢູ່</span>
          </div>
          <div className="mt-2 grid grid-cols-2 gap-4 text-sm md:grid-cols-4">
            <div>
              <p className="text-muted-foreground">ພະນັກງານ</p>
              <p className="font-medium">{activeShift.employee?.fullName}</p>
            </div>
            <div>
              <p className="text-muted-foreground">ເງິນເປີດກະ</p>
              <p className="font-medium">{formatLAK(activeShift.openingAmount)}</p>
            </div>
            <div>
              <p className="text-muted-foreground">ເວລາເປີດ</p>
              <p className="font-medium">{new Date(activeShift.openedAt).toLocaleString('lo-LA')}</p>
            </div>
            <div>
              <p className="text-muted-foreground">ຍອດຂາຍໃນກະ</p>
              <p className="font-medium text-green-600">{formatLAK(activeShift.completedSalesTotal || 0)}</p>
            </div>
          </div>
        </div>
      )}

      {/* Shifts List */}
      {loading ? (
        <div className="flex justify-center py-20">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-orange-500 border-t-transparent" />
        </div>
      ) : shifts.length === 0 ? (
        <div className="rounded-xl border bg-card p-12 text-center text-muted-foreground">
          <Clock className="mx-auto h-10 w-10 mb-2 opacity-40" />
          <p>ຍັງບໍ່ມີປະຫວັດກະ</p>
        </div>
      ) : (
        <div className="rounded-xl border bg-card shadow-sm overflow-x-auto">
          <table className="min-w-[720px] w-full text-sm">
            <thead className="border-b bg-muted/50">
              <tr>
                <th className="px-4 py-3 text-left font-medium">ພະນັກງານ</th>
                <th className="px-4 py-3 text-left font-medium">ເວລາເປີດ</th>
                <th className="px-4 py-3 text-left font-medium">ເວລາປິດ</th>
                <th className="px-4 py-3 text-right font-medium">ເງິນເປີດ</th>
                <th className="px-4 py-3 text-right font-medium">ເງິນປິດ</th>
                <th className="px-4 py-3 text-right font-medium">ຜິດພາດ</th>
                <th className="px-4 py-3 text-center font-medium">ອໍເດີ</th>
                <th className="px-4 py-3 text-right font-medium">ຍອດຂາຍ</th>
                <th className="px-4 py-3 text-center font-medium">ສະຖານະ</th>
                <th className="px-4 py-3 text-right font-medium"></th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {shifts.map((s) => (
                <tr key={s.id} className="hover:bg-muted/30">
                  <td className="px-4 py-3">{s.employee?.fullName || '—'}</td>
                  <td className="px-4 py-3 text-muted-foreground text-xs">
                    {new Date(s.openedAt).toLocaleString('lo-LA')}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground text-xs">
                    {s.closedAt ? new Date(s.closedAt).toLocaleString('lo-LA') : '—'}
                  </td>
                  <td className="px-4 py-3 text-right">{formatLAK(s.openingAmount)}</td>
                  <td className="px-4 py-3 text-right">
                    {s.closingAmount != null ? formatLAK(s.closingAmount) : '—'}
                  </td>
                  <td className={`px-4 py-3 text-right font-medium ${
                    s.difference != null && s.difference < 0 ? 'text-red-600' : s.difference != null && s.difference > 0 ? 'text-green-600' : ''
                  }`}>
                    {s.difference != null ? formatLAK(s.difference) : '—'}
                  </td>
                  <td className="px-4 py-3 text-center">{s.completedOrders ?? s._count?.orders ?? 0}</td>
                  <td className="px-4 py-3 text-right font-medium text-green-600">
                    {formatLAK(s.completedSalesTotal || 0)}
                  </td>
                  <td className="px-4 py-3 text-center">
                    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                      s.closedAt
                        ? 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400'
                        : 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300'
                    }`}>
                      {s.closedAt ? 'ປິດແລ້ວ' : 'ເປີດ'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      onClick={() => viewShiftDetail(s.id)}
                      className="text-blue-600 hover:underline text-xs inline-flex items-center gap-1"
                    >
                      <Eye className="h-3.5 w-3.5" /> ເບິ່ງ
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Open Shift Modal */}
      {showOpenModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="w-full max-w-md rounded-xl bg-card p-6 shadow-xl">
            <h2 className="mb-4 text-lg font-bold">ເປີດກະ</h2>
            <div className="space-y-3">
              <div>
                <label className="text-sm font-medium">ຈຳນວນເງິນເປີດກະ (₭)</label>
                <input
                  type="number"
                  value={openingAmount}
                  onChange={(e) => setOpeningAmount(e.target.value)}
                  placeholder="0"
                  className="mt-1 w-full rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                />
              </div>
              <div>
                <label className="text-sm font-medium">ໝາຍເຫດ (ບໍ່ຈຳເປັນ)</label>
                <input
                  type="text"
                  value={openNote}
                  onChange={(e) => setOpenNote(e.target.value)}
                  className="mt-1 w-full rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                />
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <button onClick={() => setShowOpenModal(false)} className="rounded-lg border px-4 py-2 text-sm hover:bg-muted">
                ຍົກເລີກ
              </button>
              <button
                onClick={handleOpenShift}
                disabled={submitting}
                className="rounded-lg bg-green-600 px-4 py-2 text-sm font-medium text-white hover:bg-green-700 disabled:opacity-50"
              >
                {submitting ? 'ກຳລັງເປີດ...' : 'ເປີດກະ'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Close Shift Modal */}
      {showCloseModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="w-full max-w-md rounded-xl bg-card p-6 shadow-xl">
            <h2 className="mb-4 text-lg font-bold">ປິດກະ</h2>
            <div className="space-y-3">
              <div>
                <label className="text-sm font-medium">ຈຳນວນເງິນປິດກະ (₭)</label>
                <input
                  type="number"
                  value={closingAmount}
                  onChange={(e) => setClosingAmount(e.target.value)}
                  placeholder="ນັບເງິນແລ້ວໃສ່ຈຳນວນ"
                  className="mt-1 w-full rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
                />
              </div>
              <div>
                <label className="text-sm font-medium">ໝາຍເຫດ (ບໍ່ຈຳເປັນ)</label>
                <input
                  type="text"
                  value={closeNote}
                  onChange={(e) => setCloseNote(e.target.value)}
                  className="mt-1 w-full rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
                />
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <button onClick={() => setShowCloseModal(false)} className="rounded-lg border px-4 py-2 text-sm hover:bg-muted">
                ຍົກເລີກ
              </button>
              <button
                onClick={handleCloseShift}
                disabled={submitting}
                className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
              >
                {submitting ? 'ກຳລັງປິດ...' : 'ປິດກະ'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Shift Detail Modal */}
      {selectedShift && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="w-full max-w-lg rounded-xl bg-card p-6 shadow-xl max-h-[80vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold">ລາຍລະອຽດກະ</h2>
              <button onClick={() => setSelectedShift(null)} className="text-muted-foreground hover:text-foreground">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <p className="text-muted-foreground">ພະນັກງານ</p>
                <p className="font-medium">{selectedShift.employee?.fullName}</p>
              </div>
              <div>
                <p className="text-muted-foreground">ສະຖານະ</p>
                <p className="font-medium">{selectedShift.closedAt ? 'ປິດແລ້ວ' : 'ເປີດຢູ່'}</p>
              </div>
              <div>
                <p className="text-muted-foreground">ເວລາເປີດ</p>
                <p className="font-medium">{new Date(selectedShift.openedAt).toLocaleString('lo-LA')}</p>
              </div>
              <div>
                <p className="text-muted-foreground">ເວລາປິດ</p>
                <p className="font-medium">
                  {selectedShift.closedAt ? new Date(selectedShift.closedAt).toLocaleString('lo-LA') : '—'}
                </p>
              </div>
              <div>
                <p className="text-muted-foreground">ເງິນເປີດກະ</p>
                <p className="font-medium">{formatLAK(selectedShift.openingAmount)}</p>
              </div>
              <div>
                <p className="text-muted-foreground">ເງິນປິດກະ</p>
                <p className="font-medium">
                  {selectedShift.closingAmount != null ? formatLAK(selectedShift.closingAmount) : '—'}
                </p>
              </div>
              <div>
                <p className="text-muted-foreground">ຈຳນວນອໍເດີສຳເລັດ</p>
                <p className="font-medium">{selectedShift.completedOrders ?? 0}</p>
              </div>
              <div>
                <p className="text-muted-foreground">ຍອດຂາຍໃນກະ</p>
                <p className="font-medium text-green-600">{formatLAK(selectedShift.completedSalesTotal || 0)}</p>
              </div>
              {selectedShift.expectedAmount != null && (
                <div>
                  <p className="text-muted-foreground">ຄາດຫວັງ</p>
                  <p className="font-medium">{formatLAK(selectedShift.expectedAmount)}</p>
                </div>
              )}
              {selectedShift.difference != null && (
                <div>
                  <p className="text-muted-foreground">ຜິດພາດ</p>
                  <p className={`font-bold ${selectedShift.difference < 0 ? 'text-red-600' : selectedShift.difference > 0 ? 'text-green-600' : ''}`}>
                    {formatLAK(selectedShift.difference)}
                  </p>
                </div>
              )}
            </div>

            {selectedShift.note && (
              <div className="mt-3 rounded-lg bg-muted/50 p-3 text-sm">
                <span className="text-muted-foreground">ໝາຍເຫດ:</span> {selectedShift.note}
              </div>
            )}

            {/* Orders in this shift */}
            {selectedShift.orders && selectedShift.orders.length > 0 && (
              <div className="mt-4">
                <h3 className="text-sm font-semibold mb-2">ອໍເດີໃນກະນີ້ ({selectedShift.orders.length})</h3>
                <div className="divide-y rounded-lg border">
                  {selectedShift.orders.map((o) => (
                    <div key={o.id} className="flex items-center justify-between px-3 py-2 text-sm">
                      <span className="font-medium">#{o.orderNumber}</span>
                      <span className="text-xs text-muted-foreground">
                        {new Date(o.createdAt).toLocaleTimeString('lo-LA')}
                      </span>
                      <span className="font-medium">{formatLAK(o.total)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="mt-4 flex justify-end">
              <button onClick={() => setSelectedShift(null)} className="rounded-lg border px-4 py-2 text-sm hover:bg-muted">
                ປິດ
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
