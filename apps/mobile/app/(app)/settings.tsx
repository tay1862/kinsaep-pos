import { User, Phone, Shield, LogOut, Store } from 'lucide-react-native';
import { useState } from 'react';
import { View, Text, TouchableOpacity, Alert, ActivityIndicator, ScrollView } from 'react-native';

import { useAuthStore } from '../../src/stores/auth.store';

export default function SettingsScreen() {
  const {
    user,
    logout,
    stores,
    selectedStoreId,
    switchStore,
  } = useAuthStore();
  const [switchingStoreId, setSwitchingStoreId] = useState<string | null>(null);

  const handleSwitchStore = async (storeId: string) => {
    if (storeId === selectedStoreId || switchingStoreId) return;

    setSwitchingStoreId(storeId);
    try {
      await switchStore(storeId);
      Alert.alert('ສຳເລັດ', 'ປ່ຽນສາຂາສຳເລັດ');
    } catch {
      Alert.alert('ຜິດພາດ', 'ບໍ່ສາມາດປ່ຽນສາຂາໄດ້');
    } finally {
      setSwitchingStoreId(null);
    }
  };

  return (
    <ScrollView className="flex-1 bg-gray-50 p-4">
      {/* Profile Card */}
      <View className="bg-white rounded-xl p-5 shadow-sm mb-4">
        <View className="flex-row items-center gap-3 mb-3">
          <View className="bg-orange-100 rounded-full w-12 h-12 items-center justify-center">
            <User size={24} color="#EA580C" />
          </View>
          <View className="flex-1">
            <Text className="text-lg font-bold text-gray-900">{user?.fullName}</Text>
            <View className="flex-row items-center gap-1 mt-0.5">
              <Shield size={12} color="#9CA3AF" />
              <Text className="text-xs text-gray-400 capitalize">{user?.role}</Text>
            </View>
          </View>
        </View>
        <View className="border-t border-gray-100 pt-3">
          <View className="flex-row items-center gap-2">
            <Phone size={14} color="#6B7280" />
            <Text className="text-sm text-gray-500">{user?.phone}</Text>
          </View>
        </View>
      </View>

      {/* Store Switching */}
      <View className="bg-white rounded-xl p-5 shadow-sm mb-4">
        <View className="flex-row items-center gap-2 mb-3">
          <Store size={16} color="#EA580C" />
          <Text className="text-base font-semibold text-gray-900">ປ່ຽນສາຂາ</Text>
        </View>

        {stores.length <= 1 ? (
          <Text className="text-sm text-gray-500">
            ບັນຊີນີ້ມີສາຂາດຽວ
          </Text>
        ) : (
          stores.map((store) => {
            const isActive = selectedStoreId === store.id;
            const isLoading = switchingStoreId === store.id;
            return (
              <TouchableOpacity
                key={store.id}
                onPress={() => handleSwitchStore(store.id)}
                disabled={isLoading}
                className={`mb-2 rounded-lg border px-3 py-3 ${
                  isActive
                    ? 'border-orange-400 bg-orange-50'
                    : 'border-gray-200 bg-white'
                }`}
              >
                <View className="flex-row items-center justify-between">
                  <View className="flex-1 pr-3">
                    <Text className={`font-semibold ${isActive ? 'text-orange-700' : 'text-gray-900'}`}>
                      {store.name}
                    </Text>
                    <Text className="text-xs text-gray-500 capitalize mt-0.5">
                      {store.businessType}
                    </Text>
                  </View>
                  {isLoading ? (
                    <ActivityIndicator size="small" color="#EA580C" />
                  ) : (
                    <Text className={`text-xs font-medium ${isActive ? 'text-orange-700' : 'text-gray-400'}`}>
                      {isActive ? 'Current' : 'Switch'}
                    </Text>
                  )}
                </View>
              </TouchableOpacity>
            );
          })
        )}
      </View>

      {/* Logout */}
      <TouchableOpacity
        onPress={logout}
        className="bg-red-500 rounded-xl py-4 flex-row items-center justify-center gap-2"
        activeOpacity={0.8}
      >
        <LogOut size={18} color="#FFFFFF" />
        <Text className="text-white font-semibold">ອອກຈາກລະບົບ</Text>
      </TouchableOpacity>
      <View style={{ height: 24 }} />
    </ScrollView>
  );
}
