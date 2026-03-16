import { Play, Square, Clock, X } from 'lucide-react-native';
import { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Alert,
  ActivityIndicator,
  Modal,
} from 'react-native';

import { api, unwrapData } from '../../src/lib/api';

interface Shift {
  id: string;
  openingAmount: number;
  closingAmount: number | null;
  expectedAmount: number | null;
  difference: number | null;
  note: string | null;
  openedAt: string;
  closedAt: string | null;
  employee?: { id: string; fullName: string };
  orders?: Array<{ id: string; orderNumber: string; total: number; status: string }>;
  _count?: { orders: number };
  completedSalesTotal?: number;
  completedOrders?: number;
}

export default function ShiftsScreen() {
  const [shifts, setShifts] = useState<Shift[]>([]);
  const [activeShift, setActiveShift] = useState<Shift | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedShift, setSelectedShift] = useState<Shift | null>(null);

  // Open shift
  const [showOpen, setShowOpen] = useState(false);
  const [openAmount, setOpenAmount] = useState('');

  // Close shift
  const [showClose, setShowClose] = useState(false);
  const [closeAmount, setCloseAmount] = useState('');

  const [submitting, setSubmitting] = useState(false);

  const fmt = (n: number) => `₭${Math.round(n).toLocaleString()}`;

  const fetchData = useCallback(async () => {
    try {
      const [shiftsRes, activeRes] = await Promise.all([
        api.get('/shifts', { params: { limit: 20 } }),
        api.get('/shifts/active').catch(() => null),
      ]);
      setShifts(unwrapData<Shift[]>(shiftsRes));
      setActiveShift(activeRes ? unwrapData<Shift | null>(activeRes) : null);
    } catch {
      /* ignore */
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleOpen = async () => {
    if (!openAmount) {
      Alert.alert('ກະລຸນາໃສ່ຈຳນວນເງິນ');
      return;
    }
    setSubmitting(true);
    try {
      await api.post('/shifts/open', { openingAmount: parseFloat(openAmount) });
      Alert.alert('ສຳເລັດ', 'ເປີດກະສຳເລັດ');
      setShowOpen(false);
      setOpenAmount('');
      fetchData();
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        'ເກີດຂໍ້ຜິດພາດ';
      Alert.alert('ຜິດພາດ', msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleClose = async () => {
    if (!closeAmount) {
      Alert.alert('ກະລຸນາໃສ່ຈຳນວນເງິນ');
      return;
    }
    setSubmitting(true);
    try {
      await api.post('/shifts/close', { closingAmount: parseFloat(closeAmount) });
      Alert.alert('ສຳເລັດ', 'ປິດກະສຳເລັດ');
      setShowClose(false);
      setCloseAmount('');
      fetchData();
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        'ເກີດຂໍ້ຜິດພາດ';
      Alert.alert('ຜິດພາດ', msg);
    } finally {
      setSubmitting(false);
    }
  };

  const viewDetail = async (id: string) => {
    try {
      const res = await api.get(`/shifts/${id}`);
      setSelectedShift(unwrapData<Shift>(res));
    } catch {
      Alert.alert('ຜິດພາດ', 'ບໍ່ສາມາດໂຫຼດຂໍ້ມູນໄດ້');
    }
  };

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center">
        <ActivityIndicator size="large" color="#F97316" />
      </View>
    );
  }

  return (
    <View className="flex-1 bg-gray-50">
      {/* Active Shift Banner */}
      {activeShift ? (
        <View className="bg-green-50 border-b-2 border-green-300 px-4 py-3">
          <View className="flex-row items-center gap-2 mb-1">
            <View className="h-2.5 w-2.5 rounded-full bg-green-500" />
            <Text className="text-green-700 font-semibold text-sm">ກະເປີດຢູ່</Text>
          </View>
          <View className="flex-row justify-between">
            <Text className="text-xs text-gray-600">
              ເງິນເປີດ: {fmt(activeShift.openingAmount)}
            </Text>
            <Text className="text-xs text-gray-600">
              {new Date(activeShift.openedAt).toLocaleTimeString('lo-LA')}
            </Text>
          </View>
          <Text className="text-xs text-gray-600 mt-0.5">
            ຍອດຂາຍໃນກະ: {fmt(activeShift.completedSalesTotal || 0)} ({activeShift.completedOrders || 0} completed)
          </Text>
          <TouchableOpacity
            onPress={() => setShowClose(true)}
            className="bg-red-500 rounded-lg py-2.5 mt-2 items-center flex-row justify-center gap-2"
            activeOpacity={0.8}
          >
            <Square size={16} color="#fff" />
            <Text className="text-white font-semibold text-sm">ປິດກະ</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View className="bg-white border-b border-gray-200 px-4 py-3">
          <TouchableOpacity
            onPress={() => setShowOpen(true)}
            className="bg-green-600 rounded-lg py-3 items-center flex-row justify-center gap-2"
            activeOpacity={0.8}
          >
            <Play size={16} color="#fff" />
            <Text className="text-white font-semibold">ເປີດກະ</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Shift History */}
      <ScrollView className="flex-1 px-4 pt-3">
        <Text className="text-sm font-semibold text-gray-700 mb-2">ປະຫວັດກະ</Text>
        {shifts.length === 0 ? (
          <View className="items-center py-16">
            <Clock size={40} color="#D1D5DB" />
            <Text className="text-gray-400 mt-2">ຍັງບໍ່ມີປະຫວັດກະ</Text>
          </View>
        ) : (
          shifts.map((s) => (
            <TouchableOpacity
              key={s.id}
              onPress={() => viewDetail(s.id)}
              className="bg-white rounded-xl p-4 mb-2 shadow-sm border border-gray-100"
              activeOpacity={0.7}
            >
              <View className="flex-row justify-between items-center mb-1">
                <Text className="font-semibold text-sm">
                  {s.employee?.fullName || '—'}
                </Text>
                <View
                  className={`rounded-full px-2 py-0.5 ${
                    s.closedAt ? 'bg-gray-100' : 'bg-green-100'
                  }`}
                >
                  <Text
                    className={`text-xs font-medium ${
                      s.closedAt ? 'text-gray-600' : 'text-green-700'
                    }`}
                  >
                    {s.closedAt ? 'ປິດແລ້ວ' : 'ເປີດ'}
                  </Text>
                </View>
              </View>
              <View className="flex-row justify-between">
                <Text className="text-xs text-gray-500">
                  {new Date(s.openedAt).toLocaleString('lo-LA')}
                </Text>
                <Text className="text-xs text-gray-500">
                  {s.completedOrders ?? s._count?.orders ?? 0} ອໍເດີ
                </Text>
              </View>
              <View className="flex-row justify-between mt-1">
                <Text className="text-xs text-gray-500">
                  ເປີດ: {fmt(s.openingAmount)}
                </Text>
                {s.closingAmount != null && (
                  <Text className="text-xs text-gray-500">
                    ປິດ: {fmt(s.closingAmount)}
                  </Text>
                )}
              </View>
              <Text className="text-xs text-gray-500 mt-1">
                ຍອດຂາຍ: {fmt(s.completedSalesTotal || 0)}
              </Text>
              {s.difference != null && (
                <Text
                  className={`text-xs font-medium mt-1 ${
                    s.difference < 0 ? 'text-red-600' : s.difference > 0 ? 'text-green-600' : 'text-gray-500'
                  }`}
                >
                  ຜິດພາດ: {fmt(s.difference)}
                </Text>
              )}
            </TouchableOpacity>
          ))
        )}
        <View style={{ height: 20 }} />
      </ScrollView>

      {/* Open Shift Modal */}
      <Modal visible={showOpen} transparent animationType="slide">
        <View className="flex-1 justify-end bg-black/50">
          <View className="bg-white rounded-t-2xl p-5">
            <Text className="text-lg font-bold mb-4">ເປີດກະ</Text>
            <Text className="text-sm text-gray-600 mb-1">ຈຳນວນເງິນເປີດກະ (₭)</Text>
            <TextInput
              value={openAmount}
              onChangeText={setOpenAmount}
              placeholder="0"
              keyboardType="numeric"
              className="bg-gray-100 rounded-lg px-4 py-3 text-lg font-bold text-center mb-4"
            />
            <View className="flex-row gap-2">
              <TouchableOpacity
                onPress={() => setShowOpen(false)}
                className="flex-1 border border-gray-300 rounded-lg py-3 items-center"
              >
                <Text className="text-gray-600 font-medium">ຍົກເລີກ</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handleOpen}
                disabled={submitting}
                className="flex-1 bg-green-600 rounded-lg py-3 items-center"
                activeOpacity={0.8}
              >
                {submitting ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text className="text-white font-semibold">ເປີດກະ</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Close Shift Modal */}
      <Modal visible={showClose} transparent animationType="slide">
        <View className="flex-1 justify-end bg-black/50">
          <View className="bg-white rounded-t-2xl p-5">
            <Text className="text-lg font-bold mb-4">ປິດກະ</Text>
            <Text className="text-sm text-gray-600 mb-1">ນັບເງິນແລ້ວໃສ່ຈຳນວນ (₭)</Text>
            <TextInput
              value={closeAmount}
              onChangeText={setCloseAmount}
              placeholder="0"
              keyboardType="numeric"
              className="bg-gray-100 rounded-lg px-4 py-3 text-lg font-bold text-center mb-4"
            />
            <View className="flex-row gap-2">
              <TouchableOpacity
                onPress={() => setShowClose(false)}
                className="flex-1 border border-gray-300 rounded-lg py-3 items-center"
              >
                <Text className="text-gray-600 font-medium">ຍົກເລີກ</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handleClose}
                disabled={submitting}
                className="flex-1 bg-red-500 rounded-lg py-3 items-center"
                activeOpacity={0.8}
              >
                {submitting ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text className="text-white font-semibold">ປິດກະ</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Shift Detail Modal */}
      <Modal visible={!!selectedShift} transparent animationType="fade">
        <View className="flex-1 justify-center items-center bg-black/50 px-4">
          <View className="bg-white rounded-2xl p-5 w-full max-w-md">
            <View className="flex-row justify-between items-center mb-4">
              <Text className="text-lg font-bold">ລາຍລະອຽດກະ</Text>
              <TouchableOpacity onPress={() => setSelectedShift(null)}>
                <X size={20} color="#6B7280" />
              </TouchableOpacity>
            </View>
            {selectedShift && (
              <ScrollView style={{ maxHeight: 400 }}>
                <View className="space-y-2">
                  <View className="flex-row justify-between">
                    <Text className="text-gray-500 text-sm">ພະນັກງານ</Text>
                    <Text className="font-medium text-sm">{selectedShift.employee?.fullName}</Text>
                  </View>
                  <View className="flex-row justify-between">
                    <Text className="text-gray-500 text-sm">ເງິນເປີດ</Text>
                    <Text className="font-medium text-sm">{fmt(selectedShift.openingAmount)}</Text>
                  </View>
                  {selectedShift.closingAmount != null && (
                    <View className="flex-row justify-between">
                      <Text className="text-gray-500 text-sm">ເງິນປິດ</Text>
                      <Text className="font-medium text-sm">{fmt(selectedShift.closingAmount)}</Text>
                    </View>
                  )}
                  {selectedShift.expectedAmount != null && (
                    <View className="flex-row justify-between">
                      <Text className="text-gray-500 text-sm">ຄາດຫວັງ</Text>
                      <Text className="font-medium text-sm">{fmt(selectedShift.expectedAmount)}</Text>
                    </View>
                  )}
                  <View className="flex-row justify-between">
                    <Text className="text-gray-500 text-sm">ຍອດຂາຍໃນກະ</Text>
                    <Text className="font-medium text-sm">{fmt(selectedShift.completedSalesTotal || 0)}</Text>
                  </View>
                  {selectedShift.difference != null && (
                    <View className="flex-row justify-between">
                      <Text className="text-gray-500 text-sm">ຜິດພາດ</Text>
                      <Text
                        className={`font-bold text-sm ${
                          selectedShift.difference < 0 ? 'text-red-600' : 'text-green-600'
                        }`}
                      >
                        {fmt(selectedShift.difference)}
                      </Text>
                    </View>
                  )}
                  <View className="flex-row justify-between">
                    <Text className="text-gray-500 text-sm">ເວລາເປີດ</Text>
                    <Text className="text-xs text-gray-600">
                      {new Date(selectedShift.openedAt).toLocaleString('lo-LA')}
                    </Text>
                  </View>
                  {selectedShift.closedAt && (
                    <View className="flex-row justify-between">
                      <Text className="text-gray-500 text-sm">ເວລາປິດ</Text>
                      <Text className="text-xs text-gray-600">
                        {new Date(selectedShift.closedAt).toLocaleString('lo-LA')}
                      </Text>
                    </View>
                  )}
                </View>

                {selectedShift.orders && selectedShift.orders.length > 0 && (
                  <View className="mt-4">
                    <Text className="font-semibold text-sm mb-2">
                      ອໍເດີ ({selectedShift.orders.length})
                    </Text>
                    {selectedShift.orders.map((o) => (
                      <View
                        key={o.id}
                        className="flex-row justify-between py-1.5 border-b border-gray-100"
                      >
                        <Text className="text-sm font-medium">#{o.orderNumber}</Text>
                        <Text className="text-sm">{fmt(o.total)}</Text>
                      </View>
                    ))}
                  </View>
                )}
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
}
