import { Plus, Pencil, Trash2, User, X } from 'lucide-react-native';
import { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  ActivityIndicator,
  FlatList,
  Modal,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

import { api, unwrapData } from '../../src/lib/api';

interface Customer {
  id: string;
  name: string;
  phone?: string;
  email?: string;
  points?: number;
  totalSpent?: number;
  visitCount?: number;
}

export default function CustomersManagementScreen() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');
  const [modalVisible, setModalVisible] = useState(false);
  const [editing, setEditing] = useState<Customer | null>(null);

  const [form, setForm] = useState({
    name: '',
    phone: '',
    email: '',
  });

  const fetchCustomers = useCallback(async () => {
    try {
      const res = await api.get('/customers', { params: { limit: 200, search: search || undefined } });
      const payload = unwrapData<Customer[] | { items?: Customer[] }>(res);
      setCustomers(Array.isArray(payload) ? payload : payload.items || []);
    } catch {
      setCustomers([]);
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    fetchCustomers();
  }, [fetchCustomers]);

  const openCreate = () => {
    setEditing(null);
    setForm({ name: '', phone: '', email: '' });
    setModalVisible(true);
  };

  const openEdit = (customer: Customer) => {
    setEditing(customer);
    setForm({
      name: customer.name || '',
      phone: customer.phone || '',
      email: customer.email || '',
    });
    setModalVisible(true);
  };

  const saveCustomer = async () => {
    if (!form.name.trim()) {
      Alert.alert('ກະລຸນາ', 'ກະລຸນາໃສ່ຊື່ລູກຄ້າ');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        phone: form.phone.trim() || undefined,
        email: form.email.trim() || undefined,
      };

      if (editing) {
        await api.patch(`/customers/${editing.id}`, payload);
      } else {
        await api.post('/customers', payload);
      }

      setModalVisible(false);
      fetchCustomers();
    } catch {
      Alert.alert('ຜິດພາດ', 'ບໍ່ສາມາດບັນທຶກລູກຄ້າໄດ້');
    } finally {
      setSaving(false);
    }
  };

  const deleteCustomer = (id: string) => {
    Alert.alert('ຢືນຢັນ', 'ລຶບລູກຄ້ານີ້?', [
      { text: 'ຍົກເລີກ', style: 'cancel' },
      {
        text: 'ລຶບ',
        style: 'destructive',
        onPress: async () => {
          try {
            await api.delete(`/customers/${id}`);
            fetchCustomers();
          } catch {
            Alert.alert('ຜິດພາດ', 'ບໍ່ສາມາດລຶບລູກຄ້າໄດ້');
          }
        },
      },
    ]);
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
      <View className="border-b border-gray-200 bg-white px-4 py-3">
        <View className="flex-row items-center gap-2">
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="ຄົ້ນຫາລູກຄ້າ..."
            className="flex-1 rounded-lg border border-gray-200 bg-gray-50 px-3 py-2"
          />
          <TouchableOpacity
            onPress={openCreate}
            className="rounded-lg bg-orange-600 px-3 py-2"
          >
            <Plus size={16} color="#fff" />
          </TouchableOpacity>
        </View>
      </View>

      <FlatList
        data={customers}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ padding: 12, paddingBottom: 24 }}
        ItemSeparatorComponent={() => <View style={{ height: 8 }} />}
        renderItem={({ item }) => (
          <View className="rounded-xl border border-gray-100 bg-white p-4 shadow-sm">
            <View className="flex-row items-start justify-between">
              <View className="flex-1 pr-3">
                <Text className="text-base font-semibold text-gray-900">{item.name}</Text>
                <Text className="mt-1 text-xs text-gray-500">Phone: {item.phone || '—'}</Text>
                <Text className="mt-0.5 text-xs text-gray-500">Email: {item.email || '—'}</Text>
                <Text className="mt-0.5 text-xs text-gray-500">
                  Points: {item.points || 0} | Visits: {item.visitCount || 0}
                </Text>
              </View>
              <Text className="text-xs font-semibold text-green-600">₭{Number(item.totalSpent || 0).toLocaleString()}</Text>
            </View>
            <View className="mt-3 flex-row justify-end gap-2">
              <TouchableOpacity onPress={() => openEdit(item)} className="rounded-md border border-blue-300 px-3 py-1.5">
                <Pencil size={14} color="#2563EB" />
              </TouchableOpacity>
              <TouchableOpacity onPress={() => deleteCustomer(item.id)} className="rounded-md border border-red-300 px-3 py-1.5">
                <Trash2 size={14} color="#DC2626" />
              </TouchableOpacity>
            </View>
          </View>
        )}
        ListEmptyComponent={
          <View className="items-center py-20">
            <User size={36} color="#9CA3AF" />
            <Text className="mt-2 text-gray-400">ຍັງບໍ່ມີລູກຄ້າ</Text>
          </View>
        }
      />

      <Modal visible={modalVisible} transparent animationType="slide">
        <View className="flex-1 justify-end bg-black/50">
          <View className="rounded-t-2xl bg-white p-5">
            <View className="mb-4 flex-row items-center justify-between">
              <Text className="text-lg font-bold">{editing ? 'ແກ້ໄຂລູກຄ້າ' : 'ເພີ່ມລູກຄ້າ'}</Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <X size={18} color="#6B7280" />
              </TouchableOpacity>
            </View>

            <Text className="mb-1 text-sm font-medium">ຊື່ລູກຄ້າ</Text>
            <TextInput value={form.name} onChangeText={(v) => setForm({ ...form, name: v })} className="mb-3 rounded-lg border border-gray-300 px-3 py-2" />

            <Text className="mb-1 text-sm font-medium">ເບີໂທ</Text>
            <TextInput value={form.phone} onChangeText={(v) => setForm({ ...form, phone: v })} className="mb-3 rounded-lg border border-gray-300 px-3 py-2" autoCapitalize="none" />

            <Text className="mb-1 text-sm font-medium">Email</Text>
            <TextInput value={form.email} onChangeText={(v) => setForm({ ...form, email: v })} className="mb-3 rounded-lg border border-gray-300 px-3 py-2" autoCapitalize="none" keyboardType="email-address" />

            <View className="mt-3 flex-row gap-2">
              <TouchableOpacity onPress={() => setModalVisible(false)} className="flex-1 rounded-lg border border-gray-300 py-3 items-center">
                <Text className="font-medium text-gray-600">ຍົກເລີກ</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={saveCustomer} disabled={saving} className="flex-1 rounded-lg bg-orange-600 py-3 items-center">
                {saving ? <ActivityIndicator color="#fff" /> : <Text className="font-semibold text-white">ບັນທຶກ</Text>}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}
