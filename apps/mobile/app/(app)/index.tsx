import { useState, useEffect, useCallback } from 'react';
import { View, Text, ScrollView, ActivityIndicator, RefreshControl } from 'react-native';

import { useAuthStore } from '../../src/stores/auth.store';
import { api, unwrapData } from '../../src/lib/api';

interface DashboardStats {
  todayOrders: number;
  todayRevenue: number;
  totalProducts: number;
  totalCustomers: number;
  recentOrders: Array<{
    id: string;
    orderNumber: string;
    total: number;
    status: string;
    createdAt: string;
    items: Array<{ quantity: number; product: { name: string } }>;
  }>;
}

export default function HomeScreen() {
  const user = useAuthStore((s) => s.user);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchStats = useCallback(async () => {
    try {
      const res = await api.get('/dashboard/stats');
      setStats(unwrapData<DashboardStats>(res));
    } catch {
      setStats(null);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchStats();
  };

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center">
        <ActivityIndicator size="large" color="#F97316" />
      </View>
    );
  }

  return (
    <ScrollView
      className="flex-1 bg-gray-50"
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#F97316" />}
    >
      <View className="p-4">
        <Text className="text-lg font-bold text-gray-900">
          ສະບາຍດີ, {user?.fullName}
        </Text>
        <Text className="text-sm text-gray-500 mt-1">ພາບລວມປະຈຳວັນ</Text>
      </View>

      {/* Stats */}
      <View className="flex-row flex-wrap px-4 gap-3">
        <View className="flex-1 min-w-[45%] bg-white rounded-xl p-4 shadow-sm">
          <Text className="text-sm text-gray-500">ຍອດຂາຍມື້ນີ້</Text>
          <Text className="text-xl font-bold text-green-600 mt-1">
            ₭{(stats?.todayRevenue || 0).toLocaleString()}
          </Text>
        </View>
        <View className="flex-1 min-w-[45%] bg-white rounded-xl p-4 shadow-sm">
          <Text className="text-sm text-gray-500">ອໍເດີມື້ນີ້</Text>
          <Text className="text-xl font-bold text-blue-600 mt-1">
            {stats?.todayOrders || 0}
          </Text>
        </View>
        <View className="flex-1 min-w-[45%] bg-white rounded-xl p-4 shadow-sm">
          <Text className="text-sm text-gray-500">ສິນຄ້າ</Text>
          <Text className="text-xl font-bold text-purple-600 mt-1">
            {stats?.totalProducts || 0}
          </Text>
        </View>
        <View className="flex-1 min-w-[45%] bg-white rounded-xl p-4 shadow-sm">
          <Text className="text-sm text-gray-500">ລູກຄ້າ</Text>
          <Text className="text-xl font-bold text-orange-600 mt-1">
            {stats?.totalCustomers || 0}
          </Text>
        </View>
      </View>

      {/* Recent Orders */}
      <View className="mt-6 px-4 mb-8">
        <Text className="text-lg font-semibold text-gray-900 mb-3">ອໍເດີລ່າສຸດ</Text>
        {stats?.recentOrders && stats.recentOrders.length > 0 ? (
          stats.recentOrders.slice(0, 5).map((order) => (
            <View key={order.id} className="bg-white rounded-xl p-4 shadow-sm mb-2">
              <View className="flex-row justify-between items-center">
                <Text className="font-bold text-gray-900">#{order.orderNumber}</Text>
                <Text className="font-bold text-green-600">
                  ₭{Number(order.total).toLocaleString()}
                </Text>
              </View>
              <Text className="text-xs text-gray-400 mt-1">
                {new Date(order.createdAt).toLocaleString('lo-LA')}
              </Text>
            </View>
          ))
        ) : (
          <View className="bg-white rounded-xl p-8 items-center shadow-sm">
            <Text className="text-gray-400">ຍັງບໍ່ມີອໍເດີໃນມື້ນີ້</Text>
          </View>
        )}
      </View>
    </ScrollView>
  );
}
