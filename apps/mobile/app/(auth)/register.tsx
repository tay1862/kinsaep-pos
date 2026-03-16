import { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  ScrollView,
} from 'react-native';
import { useRouter } from 'expo-router';

import { api } from '../../src/lib/api';

export default function RegisterScreen() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [form, setForm] = useState({
    fullName: '',
    phone: '',
    email: '',
    password: '',
    businessName: '',
    storeName: '',
    businessType: 'retail',
    currency: 'LAK',
    locale: 'lo',
  });

  const update = (field: string, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async () => {
    if (!form.fullName || !form.phone || !form.password || !form.businessName || !form.storeName) {
      Alert.alert('ຂໍ້ມູນບໍ່ຄົບ', 'ກະລຸນາກອກຂໍ້ມູນທີ່ຈຳເປັນໃຫ້ຄົບ');
      return;
    }
    if (form.password.length < 8) {
      Alert.alert('ລະຫັດຜ່ານສັ້ນເກີນໄປ', 'ລະຫັດຜ່ານຕ້ອງຢ່າງໜ້ອຍ 8 ຕົວ');
      return;
    }

    setLoading(true);
    try {
      await api.post('/auth/register', form);
      setSubmitted(true);
    } catch {
      Alert.alert('ຜິດພາດ', 'ບໍ່ສາມາດລົງທະບຽນໄດ້');
    } finally {
      setLoading(false);
    }
  };

  if (submitted) {
    return (
      <View className="flex-1 items-center justify-center bg-orange-50 px-6">
        <View className="w-full rounded-2xl bg-white p-6 shadow-sm">
          <Text className="text-center text-2xl font-bold text-green-600">ສຳເລັດ</Text>
          <Text className="mt-3 text-center text-sm text-gray-600">
            ການລົງທະບຽນຖືກສົ່ງແລ້ວ.
            {'\n'}
            ກະລຸນາລໍຖ້າການອະນຸມັດຈາກ Super Admin.
          </Text>
          <TouchableOpacity
            className="mt-6 rounded-lg bg-orange-600 py-3"
            onPress={() => router.replace('/(auth)/login')}
          >
            <Text className="text-center font-semibold text-white">ກັບໄປໜ້າ Login</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <ScrollView className="flex-1 bg-orange-50" contentContainerStyle={{ padding: 16, paddingBottom: 32 }}>
      <View className="mb-6 mt-6 items-center">
        <Text className="text-3xl font-bold text-orange-600">KINSAEP</Text>
        <Text className="mt-1 text-sm text-gray-500">ລົງທະບຽນທຸລະກິດໃໝ່</Text>
      </View>

      <View className="rounded-2xl bg-white p-5 shadow-sm">
        <Text className="mb-3 text-xs font-semibold uppercase tracking-wide text-gray-500">ຂໍ້ມູນທຸລະກິດ</Text>
        <TextInput
          value={form.businessName}
          onChangeText={(value) => update('businessName', value)}
          placeholder="ຊື່ທຸລະກິດ"
          className="mb-3 rounded-lg border border-gray-300 px-3 py-2.5"
        />
        <TextInput
          value={form.storeName}
          onChangeText={(value) => update('storeName', value)}
          placeholder="ຊື່ຮ້ານ"
          className="mb-3 rounded-lg border border-gray-300 px-3 py-2.5"
        />
        <TextInput
          value={form.businessType}
          onChangeText={(value) => update('businessType', value)}
          placeholder="business type (retail/restaurant/cafe)"
          className="mb-1 rounded-lg border border-gray-300 px-3 py-2.5"
        />
      </View>

      <View className="mt-4 rounded-2xl bg-white p-5 shadow-sm">
        <Text className="mb-3 text-xs font-semibold uppercase tracking-wide text-gray-500">ຂໍ້ມູນເຈົ້າຂອງ</Text>
        <TextInput
          value={form.fullName}
          onChangeText={(value) => update('fullName', value)}
          placeholder="ຊື່ເຕັມ"
          className="mb-3 rounded-lg border border-gray-300 px-3 py-2.5"
        />
        <TextInput
          value={form.phone}
          onChangeText={(value) => update('phone', value)}
          placeholder="ເບີໂທ"
          autoCapitalize="none"
          className="mb-3 rounded-lg border border-gray-300 px-3 py-2.5"
        />
        <TextInput
          value={form.email}
          onChangeText={(value) => update('email', value)}
          placeholder="email (optional)"
          autoCapitalize="none"
          className="mb-3 rounded-lg border border-gray-300 px-3 py-2.5"
        />
        <TextInput
          value={form.password}
          onChangeText={(value) => update('password', value)}
          placeholder="ລະຫັດຜ່ານ (>=8)"
          secureTextEntry
          className="rounded-lg border border-gray-300 px-3 py-2.5"
        />
      </View>

      <TouchableOpacity
        onPress={handleSubmit}
        disabled={loading}
        className="mt-5 rounded-lg bg-orange-600 py-3.5"
      >
        {loading ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text className="text-center font-semibold text-white">ລົງທະບຽນ</Text>
        )}
      </TouchableOpacity>

      <TouchableOpacity className="mt-3" onPress={() => router.replace('/(auth)/login')}>
        <Text className="text-center text-sm text-orange-600">ມີບັນຊີແລ້ວ? ເຂົ້າສູ່ລະບົບ</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}
