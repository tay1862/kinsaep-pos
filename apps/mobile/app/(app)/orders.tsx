import { FileText, X } from 'lucide-react-native';
import { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  ActivityIndicator,
  RefreshControl,
  TouchableOpacity,
  Modal,
  ScrollView,
} from 'react-native';

import { api, unwrapData } from '../../src/lib/api';

interface Order {
  id: string;
  orderNumber: string;
  total: number;
  status: string;
  createdAt: string;
  items: Array<{ quantity: number; productName?: string; product?: { name?: string } }>;
}

interface ReceiptOrder {
  id: string;
  orderNumber: string;
  createdAt: string;
  subtotal: number;
  discountAmount: number;
  taxAmount: number;
  total: number;
  status: string;
  items: Array<{
    id: string;
    quantity: number;
    total: number;
    productName?: string;
    product?: { name?: string };
  }>;
  payments?: Array<{ id: string; method: string; amount: number }>;
  customer?: { name?: string; phone?: string } | null;
  employee?: { fullName?: string } | null;
  store?: { name?: string } | null;
}

const statusColors: Record<string, { bg: string; text: string; label: string }> = {
  completed: { bg: 'bg-green-100', text: 'text-green-700', label: 'ສຳເລັດ' },
  open: { bg: 'bg-yellow-100', text: 'text-yellow-700', label: 'ລໍຖ້າ' },
  voided: { bg: 'bg-red-100', text: 'text-red-700', label: 'ຍົກເລີກ' },
  refunded: { bg: 'bg-gray-100', text: 'text-gray-700', label: 'ຄືນເງິນ' },
};

export default function OrdersScreen() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [detailLoadingId, setDetailLoadingId] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<ReceiptOrder | null>(null);

  const fetchOrders = useCallback(async () => {
    try {
      const res = await api.get('/orders', { params: { limit: 50 } });
      const payload = unwrapData<Order[] | { items?: Order[] }>(res);
      setOrders(Array.isArray(payload) ? payload : payload.items || []);
    } catch {
      setOrders([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchOrders();
  };

  const viewReceipt = async (orderId: string) => {
    setDetailLoadingId(orderId);
    try {
      const res = await api.get(`/orders/${orderId}/receipt`);
      setReceipt(unwrapData<ReceiptOrder>(res));
    } catch {
      /* ignore */
    } finally {
      setDetailLoadingId(null);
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
      <FlatList
        data={orders}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ padding: 16 }}
        ItemSeparatorComponent={() => <View style={{ height: 8 }} />}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#F97316" />
        }
        renderItem={({ item }) => {
          const st = statusColors[item.status] || statusColors.open;
          return (
            <TouchableOpacity
              className="bg-white rounded-xl p-4 shadow-sm border border-gray-100"
              onPress={() => viewReceipt(item.id)}
              activeOpacity={0.75}
            >
              <View className="flex-row items-center justify-between mb-2">
                <Text className="font-bold text-gray-900">#{item.orderNumber}</Text>
                <View className={`${st.bg} rounded-full px-2.5 py-0.5`}>
                  <Text className={`text-xs font-medium ${st.text}`}>{st.label}</Text>
                </View>
              </View>
              <Text className="text-xs text-gray-400 mb-2">
                {new Date(item.createdAt).toLocaleString('lo-LA')}
              </Text>
              {item.items.map((i, idx) => (
                <Text key={idx} className="text-sm text-gray-600">
                  {i.productName || i.product?.name || 'Unknown Product'} x{i.quantity}
                </Text>
              ))}
              <View className="mt-2 pt-2 border-t border-gray-100 flex-row justify-between">
                <Text className="text-xs text-gray-400">{item.items.length} ລາຍການ</Text>
                <View className="items-end">
                  <Text className="font-bold text-green-600">
                    ₭{Number(item.total).toLocaleString()}
                  </Text>
                  {detailLoadingId === item.id && (
                    <ActivityIndicator size="small" color="#F97316" />
                  )}
                </View>
              </View>
            </TouchableOpacity>
          );
        }}
        ListEmptyComponent={
          <View className="items-center py-20">
            <FileText size={40} color="#9CA3AF" style={{ marginBottom: 8 }} />
            <Text className="text-gray-400">ຍັງບໍ່ມີອໍເດີ</Text>
          </View>
        }
      />

      <Modal visible={!!receipt} transparent animationType="slide">
        <View className="flex-1 justify-end bg-black/50">
          <View className="max-h-[85%] rounded-t-2xl bg-white">
            <View className="flex-row items-center justify-between border-b border-gray-200 px-4 py-3">
              <Text className="text-base font-bold text-gray-900">Receipt</Text>
              <TouchableOpacity onPress={() => setReceipt(null)}>
                <X size={20} color="#6B7280" />
              </TouchableOpacity>
            </View>
            {receipt && (
              <ScrollView className="px-4 py-3">
                <Text className="text-lg font-bold text-gray-900">#{receipt.orderNumber}</Text>
                <Text className="mt-1 text-xs text-gray-500">
                  {new Date(receipt.createdAt).toLocaleString('lo-LA')}
                </Text>
                <Text className="mt-1 text-xs text-gray-500">ສະຖານະ: {receipt.status}</Text>
                {receipt.store?.name ? (
                  <Text className="mt-1 text-xs text-gray-500">ຮ້ານ: {receipt.store.name}</Text>
                ) : null}
                {receipt.employee?.fullName ? (
                  <Text className="mt-1 text-xs text-gray-500">ພະນັກງານ: {receipt.employee.fullName}</Text>
                ) : null}
                {receipt.customer?.name ? (
                  <Text className="mt-1 text-xs text-gray-500">
                    ລູກຄ້າ: {receipt.customer.name}{receipt.customer.phone ? ` (${receipt.customer.phone})` : ''}
                  </Text>
                ) : null}

                <View className="mt-4 rounded-lg bg-gray-50 p-3">
                  {receipt.items.map((item) => (
                    <View key={item.id} className="mb-2 flex-row justify-between">
                      <Text className="flex-1 pr-3 text-sm text-gray-700">
                        {item.productName || item.product?.name || 'Unknown'} x{item.quantity}
                      </Text>
                      <Text className="text-sm font-medium text-gray-900">
                        ₭{Number(item.total).toLocaleString()}
                      </Text>
                    </View>
                  ))}
                </View>

                <View className="mt-3 gap-1 rounded-lg bg-white py-2">
                  <View className="flex-row justify-between">
                    <Text className="text-sm text-gray-500">Subtotal</Text>
                    <Text className="text-sm">₭{Number(receipt.subtotal || 0).toLocaleString()}</Text>
                  </View>
                  <View className="flex-row justify-between">
                    <Text className="text-sm text-gray-500">Discount</Text>
                    <Text className="text-sm">-₭{Number(receipt.discountAmount || 0).toLocaleString()}</Text>
                  </View>
                  <View className="flex-row justify-between">
                    <Text className="text-sm text-gray-500">Tax</Text>
                    <Text className="text-sm">₭{Number(receipt.taxAmount || 0).toLocaleString()}</Text>
                  </View>
                  <View className="mt-1 flex-row justify-between border-t border-gray-200 pt-2">
                    <Text className="text-base font-semibold text-gray-900">Total</Text>
                    <Text className="text-base font-bold text-green-600">
                      ₭{Number(receipt.total || 0).toLocaleString()}
                    </Text>
                  </View>
                </View>

                {receipt.payments && receipt.payments.length > 0 ? (
                  <View className="mb-6 mt-4 rounded-lg bg-orange-50 p-3">
                    <Text className="mb-1 text-sm font-semibold text-orange-700">Payments</Text>
                    {receipt.payments.map((payment) => (
                      <View key={payment.id} className="flex-row justify-between py-0.5">
                        <Text className="text-sm capitalize text-gray-700">{payment.method}</Text>
                        <Text className="text-sm font-medium text-gray-900">
                          ₭{Number(payment.amount).toLocaleString()}
                        </Text>
                      </View>
                    ))}
                  </View>
                ) : (
                  <View style={{ height: 24 }} />
                )}
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
}
