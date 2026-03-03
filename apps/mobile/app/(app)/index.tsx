import { View, Text, ScrollView } from 'react-native';

import { useAuthStore } from '../../src/stores/auth.store';

export default function HomeScreen() {
  const user = useAuthStore((s) => s.user);

  return (
    <ScrollView className="flex-1 bg-gray-50">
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
          <Text className="text-xl font-bold text-green-600 mt-1">₭2,450,000</Text>
        </View>
        <View className="flex-1 min-w-[45%] bg-white rounded-xl p-4 shadow-sm">
          <Text className="text-sm text-gray-500">ອໍເດີມື້ນີ້</Text>
          <Text className="text-xl font-bold text-blue-600 mt-1">32</Text>
        </View>
        <View className="flex-1 min-w-[45%] bg-white rounded-xl p-4 shadow-sm">
          <Text className="text-sm text-gray-500">ສິນຄ້າ</Text>
          <Text className="text-xl font-bold text-purple-600 mt-1">8</Text>
        </View>
        <View className="flex-1 min-w-[45%] bg-white rounded-xl p-4 shadow-sm">
          <Text className="text-sm text-gray-500">ລູກຄ້າ</Text>
          <Text className="text-xl font-bold text-orange-600 mt-1">1</Text>
        </View>
      </View>

      {/* Recent Orders */}
      <View className="mt-6 px-4">
        <Text className="text-lg font-semibold text-gray-900 mb-3">ອໍເດີລ່າສຸດ</Text>
        <View className="bg-white rounded-xl p-8 items-center shadow-sm">
          <Text className="text-gray-400">ຍັງບໍ່ມີອໍເດີໃນມື້ນີ້</Text>
        </View>
      </View>
    </ScrollView>
  );
}
