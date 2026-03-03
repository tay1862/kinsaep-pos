import { View, Text, TouchableOpacity } from 'react-native';

import { useAuthStore } from '../../src/stores/auth.store';

export default function SettingsScreen() {
  const { user, logout } = useAuthStore();

  return (
    <View className="flex-1 bg-gray-50 p-4">
      <View className="bg-white rounded-xl p-4 shadow-sm mb-4">
        <Text className="text-lg font-bold text-gray-900">{user?.fullName}</Text>
        <Text className="text-sm text-gray-500 mt-1">{user?.phone}</Text>
        <Text className="text-xs text-gray-400 mt-1 capitalize">{user?.role}</Text>
      </View>

      <TouchableOpacity
        onPress={logout}
        className="bg-red-500 rounded-xl py-4 items-center"
        activeOpacity={0.8}
      >
        <Text className="text-white font-semibold">ອອກຈາກລະບົບ</Text>
      </TouchableOpacity>
    </View>
  );
}
