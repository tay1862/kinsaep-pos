import { Package, Plus, Pencil, Trash2, X } from 'lucide-react-native';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  ActivityIndicator,
  FlatList,
  Modal,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

import { api, unwrapData } from '../../src/lib/api';

interface Product {
  id: string;
  name: string;
  nameLo?: string;
  sku?: string;
  price: number;
  isActive: boolean;
  category?: { id: string; name: string };
}

interface Category {
  id: string;
  name: string;
}

export default function ProductsManagementScreen() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [search, setSearch] = useState('');

  const [form, setForm] = useState({
    name: '',
    nameLo: '',
    sku: '',
    price: '',
    categoryId: '',
  });

  const fetchProducts = useCallback(async () => {
    try {
      const res = await api.get('/products', { params: { limit: 200, search: search || undefined } });
      const payload = unwrapData<Product[] | { items?: Product[] }>(res);
      setProducts(Array.isArray(payload) ? payload : payload.items || []);
    } catch {
      setProducts([]);
    } finally {
      setLoading(false);
    }
  }, [search]);

  const fetchCategories = useCallback(async () => {
    try {
      const res = await api.get('/categories');
      setCategories(unwrapData<Category[]>(res) || []);
    } catch {
      setCategories([]);
    }
  }, []);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  const categoryNameMap = useMemo(() => {
    return new Map(categories.map((c) => [c.id, c.name]));
  }, [categories]);

  const openCreate = () => {
    setEditing(null);
    setForm({ name: '', nameLo: '', sku: '', price: '', categoryId: '' });
    setModalVisible(true);
  };

  const openEdit = (product: Product) => {
    setEditing(product);
    setForm({
      name: product.name,
      nameLo: product.nameLo || '',
      sku: product.sku || '',
      price: String(product.price || ''),
      categoryId: product.category?.id || '',
    });
    setModalVisible(true);
  };

  const saveProduct = async () => {
    if (!form.name.trim()) {
      Alert.alert('ກະລຸນາ', 'ກະລຸນາໃສ່ຊື່ສິນຄ້າ');
      return;
    }
    if (!form.price || Number(form.price) < 0) {
      Alert.alert('ກະລຸນາ', 'ກະລຸນາໃສ່ລາຄາທີ່ຖືກຕ້ອງ');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        nameLo: form.nameLo.trim() || undefined,
        sku: form.sku.trim() || undefined,
        price: Number(form.price),
        categoryId: form.categoryId || undefined,
      };

      if (editing) {
        await api.patch(`/products/${editing.id}`, payload);
      } else {
        await api.post('/products', payload);
      }

      setModalVisible(false);
      fetchProducts();
    } catch {
      Alert.alert('ຜິດພາດ', 'ບໍ່ສາມາດບັນທຶກສິນຄ້າໄດ້');
    } finally {
      setSaving(false);
    }
  };

  const deleteProduct = (id: string) => {
    Alert.alert('ຢືນຢັນ', 'ລຶບສິນຄ້ານີ້?', [
      { text: 'ຍົກເລີກ', style: 'cancel' },
      {
        text: 'ລຶບ',
        style: 'destructive',
        onPress: async () => {
          try {
            await api.delete(`/products/${id}`);
            fetchProducts();
          } catch {
            Alert.alert('ຜິດພາດ', 'ບໍ່ສາມາດລຶບສິນຄ້າໄດ້');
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
            placeholder="ຄົ້ນຫາສິນຄ້າ..."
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
        data={products}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ padding: 12, paddingBottom: 24 }}
        ItemSeparatorComponent={() => <View style={{ height: 8 }} />}
        renderItem={({ item }) => (
          <View className="rounded-xl border border-gray-100 bg-white p-4 shadow-sm">
            <View className="flex-row items-start justify-between">
              <View className="flex-1 pr-3">
                <Text className="text-base font-semibold text-gray-900">{item.nameLo || item.name}</Text>
                <Text className="mt-1 text-xs text-gray-500">SKU: {item.sku || '—'}</Text>
                <Text className="mt-0.5 text-xs text-gray-500">Category: {item.category?.name || '—'}</Text>
              </View>
              <Text className="font-bold text-green-600">₭{Number(item.price).toLocaleString()}</Text>
            </View>
            <View className="mt-3 flex-row justify-end gap-2">
              <TouchableOpacity onPress={() => openEdit(item)} className="rounded-md border border-blue-300 px-3 py-1.5">
                <Pencil size={14} color="#2563EB" />
              </TouchableOpacity>
              <TouchableOpacity onPress={() => deleteProduct(item.id)} className="rounded-md border border-red-300 px-3 py-1.5">
                <Trash2 size={14} color="#DC2626" />
              </TouchableOpacity>
            </View>
          </View>
        )}
        ListEmptyComponent={
          <View className="items-center py-20">
            <Package size={36} color="#9CA3AF" />
            <Text className="mt-2 text-gray-400">ຍັງບໍ່ມີສິນຄ້າ</Text>
          </View>
        }
      />

      <Modal visible={modalVisible} transparent animationType="slide">
        <View className="flex-1 justify-end bg-black/50">
          <View className="max-h-[85%] rounded-t-2xl bg-white p-5">
            <View className="mb-4 flex-row items-center justify-between">
              <Text className="text-lg font-bold">{editing ? 'ແກ້ໄຂສິນຄ້າ' : 'ເພີ່ມສິນຄ້າ'}</Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <X size={18} color="#6B7280" />
              </TouchableOpacity>
            </View>

            <ScrollView>
              <Text className="mb-1 text-sm font-medium">ຊື່ສິນຄ້າ</Text>
              <TextInput value={form.name} onChangeText={(v) => setForm({ ...form, name: v })} className="mb-3 rounded-lg border border-gray-300 px-3 py-2" />

              <Text className="mb-1 text-sm font-medium">ຊື່ລາວ</Text>
              <TextInput value={form.nameLo} onChangeText={(v) => setForm({ ...form, nameLo: v })} className="mb-3 rounded-lg border border-gray-300 px-3 py-2" />

              <Text className="mb-1 text-sm font-medium">SKU</Text>
              <TextInput value={form.sku} onChangeText={(v) => setForm({ ...form, sku: v })} className="mb-3 rounded-lg border border-gray-300 px-3 py-2" autoCapitalize="none" />

              <Text className="mb-1 text-sm font-medium">ລາຄາ</Text>
              <TextInput value={form.price} onChangeText={(v) => setForm({ ...form, price: v })} className="mb-3 rounded-lg border border-gray-300 px-3 py-2" keyboardType="numeric" />

              <Text className="mb-1 text-sm font-medium">ໝວດໝູ່</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mb-3">
                <TouchableOpacity
                  onPress={() => setForm({ ...form, categoryId: '' })}
                  className={`mr-2 rounded-full border px-3 py-1.5 ${form.categoryId === '' ? 'border-orange-400 bg-orange-50' : 'border-gray-300'}`}
                >
                  <Text className={`text-xs ${form.categoryId === '' ? 'text-orange-700' : 'text-gray-600'}`}>ບໍ່ເລືອກ</Text>
                </TouchableOpacity>
                {categories.map((category) => (
                  <TouchableOpacity
                    key={category.id}
                    onPress={() => setForm({ ...form, categoryId: category.id })}
                    className={`mr-2 rounded-full border px-3 py-1.5 ${form.categoryId === category.id ? 'border-orange-400 bg-orange-50' : 'border-gray-300'}`}
                  >
                    <Text className={`text-xs ${form.categoryId === category.id ? 'text-orange-700' : 'text-gray-600'}`}>{category.name}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              {form.categoryId ? (
                <Text className="mb-3 text-xs text-gray-500">Selected: {categoryNameMap.get(form.categoryId) || form.categoryId}</Text>
              ) : null}
            </ScrollView>

            <View className="mt-3 flex-row gap-2">
              <TouchableOpacity onPress={() => setModalVisible(false)} className="flex-1 rounded-lg border border-gray-300 py-3 items-center">
                <Text className="font-medium text-gray-600">ຍົກເລີກ</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={saveProduct} disabled={saving} className="flex-1 rounded-lg bg-orange-600 py-3 items-center">
                {saving ? <ActivityIndicator color="#fff" /> : <Text className="font-semibold text-white">ບັນທຶກ</Text>}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}
