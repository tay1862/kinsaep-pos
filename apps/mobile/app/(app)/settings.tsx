import { View, Text, TouchableOpacity } from 'react-native';
import { User, Phone, Shield, LogOut, ChevronRight } from 'lucide-react-native';

import { useAuthStore } from '../../src/stores/auth.store';

export default function SettingsScreen() {
  const { user, logout } = useAuthStore();

  return (
    <View className="flex-1 bg-gray-50 p-4">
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

      {/* Logout */}
      <TouchableOpacity
        onPress={logout}
        className="bg-red-500 rounded-xl py-4 flex-row items-center justify-center gap-2"
        activeOpacity={0.8}
      >
        <LogOut size={18} color="#FFFFFF" />
        <Text className="text-white font-semibold">ອອກຈາກລະບົບ</Text>
      </TouchableOpacity>
    </View>
  );
}
