import { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { FileText } from 'lucide-react-native';

import { api } from '../../src/lib/api';

interface Order {
  id: string;
  orderNumber: string;
  total: number;
  status: string;
  createdAt: string;
  items: Array<{ quantity: number; product: { name: string } }>;
}

const statusColors: Record<string, { bg: string; text: string; label: string }> = {
  COMPLETED: { bg: 'bg-green-100', text: 'text-green-700', label: 'ສຳເລັດ' },
  PENDING: { bg: 'bg-yellow-100', text: 'text-yellow-700', label: 'ລໍຖ້າ' },
  CANCELLED: { bg: 'bg-red-100', text: 'text-red-700', label: 'ຍົກເລີກ' },
  REFUNDED: { bg: 'bg-gray-100', text: 'text-gray-700', label: 'ຄືນເງິນ' },
};

export default function OrdersScreen() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchOrders = useCallback(async () => {
    try {
      const res = await api.get('/orders', { params: { limit: 50 } });
      setOrders(res.data.data?.items || res.data.data || []);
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
          const st = statusColors[item.status] || statusColors.PENDING;
          return (
            <View className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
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
                  {i.product.name} x{i.quantity}
                </Text>
              ))}
              <View className="mt-2 pt-2 border-t border-gray-100 flex-row justify-between">
                <Text className="text-xs text-gray-400">{item.items.length} ລາຍການ</Text>
                <Text className="font-bold text-green-600">
                  ₭{Number(item.total).toLocaleString()}
                </Text>
              </View>
            </View>
          );
        }}
        ListEmptyComponent={
          <View className="items-center py-20">
            <FileText size={40} color="#9CA3AF" style={{ marginBottom: 8 }} />
            <Text className="text-gray-400">ຍັງບໍ່ມີອໍເດີ</Text>
          </View>
        }
      />
    </View>
  );
}
