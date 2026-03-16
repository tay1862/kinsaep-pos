import { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, Alert, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';

import { useAuthStore } from '../../src/stores/auth.store';

export default function LoginScreen() {
  const router = useRouter();
  const login = useAuthStore((s) => s.login);
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    setLoading(true);
    try {
      await login(phone, password);
      router.replace('/(app)');
    } catch (err: unknown) {
      const message =
        (err as { response?: { data?: { error?: { message?: string } } } })?.response?.data?.error?.message ||
        'ເບີໂທ ຫຼື ລະຫັດຜ່ານບໍ່ຖືກຕ້ອງ';
      Alert.alert('ຜິດພາດ', message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View className="flex-1 justify-center bg-orange-50 px-8">
      <View className="items-center mb-10">
        <Text className="text-4xl font-bold text-orange-600">KINSAEP</Text>
        <Text className="text-sm text-gray-500 mt-1">ລະບົບ POS ສຳລັບທຸລະກິດລາວ</Text>
      </View>

      <View className="bg-white rounded-2xl p-6 shadow-lg">
        <Text className="text-sm font-medium text-gray-700 mb-1">ຊື່ຜູ້ໃຊ້ / ເບີໂທ</Text>
        <TextInput
          value={phone}
          onChangeText={setPhone}
          placeholder="Username"
          autoCapitalize="none"
          className="border border-gray-300 rounded-lg px-4 py-3 mb-4 text-base"
        />

        <Text className="text-sm font-medium text-gray-700 mb-1">ລະຫັດຜ່ານ</Text>
        <TextInput
          value={password}
          onChangeText={setPassword}
          placeholder="••••••••"
          secureTextEntry
          className="border border-gray-300 rounded-lg px-4 py-3 mb-6 text-base"
        />

        <TouchableOpacity
          onPress={handleLogin}
          disabled={loading}
          className="bg-orange-600 rounded-lg py-4 items-center"
          activeOpacity={0.8}
        >
          {loading ? (
            <ActivityIndicator color="white" />
          ) : (
            <Text className="text-white font-semibold text-base">ເຂົ້າສູ່ລະບົບ</Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity onPress={() => router.push('./register')} className="mt-4">
          <Text className="text-center text-sm text-orange-600">ລົງທະບຽນທຸລະກິດໃໝ່</Text>
        </TouchableOpacity>
      </View>

      <Text className="text-center text-xs text-gray-400 mt-6">
        KINSAEP POS
      </Text>
    </View>
  );
}
