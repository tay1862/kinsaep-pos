import { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { Package, X } from 'lucide-react-native';

import { api } from '../../src/lib/api';

interface Product {
  id: string;
  name: string;
  nameLo?: string;
  price: number;
  sku: string;
  category?: { name: string };
}

interface CartItem {
  product: Product;
  quantity: number;
}

export default function POSScreen() {
  const [products, setProducts] = useState<Product[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [checkingOut, setCheckingOut] = useState(false);

  const fetchProducts = useCallback(async () => {
    try {
      const res = await api.get('/products', { params: { limit: 100 } });
      setProducts(res.data.data?.items || res.data.data || []);
    } catch {
      setProducts([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  const addToCart = (product: Product) => {
    setCart((prev) => {
      const existing = prev.find((item) => item.product.id === product.id);
      if (existing) {
        return prev.map((item) =>
          item.product.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item,
        );
      }
      return [...prev, { product, quantity: 1 }];
    });
  };

  const removeFromCart = (productId: string) => {
    setCart((prev) => prev.filter((item) => item.product.id !== productId));
  };

  const updateQuantity = (productId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.product.id === productId) {
            const newQty = item.quantity + delta;
            return newQty <= 0 ? null : { ...item, quantity: newQty };
          }
          return item;
        })
        .filter(Boolean) as CartItem[],
    );
  };

  const total = cart.reduce((sum, item) => sum + item.product.price * item.quantity, 0);

  const handleCheckout = async () => {
    if (cart.length === 0) return;
    setCheckingOut(true);
    try {
      await api.post('/orders', {
        items: cart.map((item) => ({
          productId: item.product.id,
          quantity: item.quantity,
          unitPrice: item.product.price,
        })),
        paymentMethod: 'CASH',
      });
      Alert.alert('ສຳເລັດ', `ຍອດລວມ: ₭${total.toLocaleString()}`);
      setCart([]);
    } catch {
      Alert.alert('ຜິດພາດ', 'ບໍ່ສາມາດສ້າງອໍເດີໄດ້');
    } finally {
      setCheckingOut(false);
    }
  };

  const filtered = products.filter(
    (p) =>
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      (p.nameLo && p.nameLo.includes(search)) ||
      p.sku.toLowerCase().includes(search.toLowerCase()),
  );

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center">
        <ActivityIndicator size="large" color="#F97316" />
      </View>
    );
  }

  return (
    <View className="flex-1 bg-gray-50">
      {/* Search */}
      <View className="bg-white px-4 py-3 border-b border-gray-200">
        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder="ຄົ້ນຫາສິນຄ້າ..."
          className="bg-gray-100 rounded-lg px-4 py-2.5 text-sm"
        />
      </View>

      {/* Product Grid */}
      <FlatList
        data={filtered}
        numColumns={2}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ padding: 8 }}
        columnWrapperStyle={{ gap: 8 }}
        ItemSeparatorComponent={() => <View style={{ height: 8 }} />}
        renderItem={({ item }) => (
          <TouchableOpacity
            onPress={() => addToCart(item)}
            className="flex-1 bg-white rounded-xl p-4 shadow-sm border border-gray-100"
            activeOpacity={0.7}
          >
            <View className="bg-orange-50 rounded-lg h-16 items-center justify-center mb-2">
              <Package size={24} color="#EA580C" />
            </View>
            <Text className="font-semibold text-gray-900 text-sm" numberOfLines={1}>
              {item.nameLo || item.name}
            </Text>
            <Text className="text-orange-600 font-bold mt-1">
              ₭{item.price.toLocaleString()}
            </Text>
            {item.category && (
              <Text className="text-xs text-gray-400 mt-0.5">{item.category.name}</Text>
            )}
          </TouchableOpacity>
        )}
        ListEmptyComponent={
          <View className="items-center py-20">
            <Text className="text-gray-400">ບໍ່ພົບສິນຄ້າ</Text>
          </View>
        }
      />

      {/* Cart */}
      {cart.length > 0 && (
        <View className="bg-white border-t border-gray-200 px-4 pt-3 pb-6">
          <ScrollView style={{ maxHeight: 140 }}>
            {cart.map((item) => (
              <View key={item.product.id} className="flex-row items-center justify-between py-1.5">
                <View className="flex-1">
                  <Text className="text-sm font-medium" numberOfLines={1}>
                    {item.product.nameLo || item.product.name}
                  </Text>
                </View>
                <View className="flex-row items-center gap-2">
                  <TouchableOpacity
                    onPress={() => updateQuantity(item.product.id, -1)}
                    className="bg-gray-200 w-7 h-7 rounded-full items-center justify-center"
                  >
                    <Text className="font-bold">−</Text>
                  </TouchableOpacity>
                  <Text className="w-6 text-center font-semibold">{item.quantity}</Text>
                  <TouchableOpacity
                    onPress={() => updateQuantity(item.product.id, 1)}
                    className="bg-orange-100 w-7 h-7 rounded-full items-center justify-center"
                  >
                    <Text className="font-bold text-orange-600">+</Text>
                  </TouchableOpacity>
                  <Text className="w-24 text-right text-sm font-medium">
                    ₭{(item.product.price * item.quantity).toLocaleString()}
                  </Text>
                  <TouchableOpacity onPress={() => removeFromCart(item.product.id)} className="ml-1">
                    <X size={14} color="#EF4444" />
                  </TouchableOpacity>
                </View>
              </View>
            ))}
          </ScrollView>

          <View className="flex-row items-center justify-between mt-3 pt-3 border-t border-gray-200">
            <View>
              <Text className="text-xs text-gray-500">{cart.length} ລາຍການ</Text>
              <Text className="text-xl font-bold text-green-600">₭{total.toLocaleString()}</Text>
            </View>
            <TouchableOpacity
              onPress={handleCheckout}
              disabled={checkingOut}
              className="bg-orange-600 rounded-xl px-8 py-3"
              activeOpacity={0.8}
            >
              {checkingOut ? (
                <ActivityIndicator color="white" />
              ) : (
                <Text className="text-white font-bold text-base">ຊຳລະເງິນ</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      )}
    </View>
  );
}
