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
  Modal,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import {
  Package,
  X,
  Search,
  Banknote,
  QrCode,
  CreditCard,
  Percent,
  CheckCircle,
  ArrowLeft,
} from 'lucide-react-native';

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

type PaymentMethod = 'cash' | 'qr' | 'card';

const QUICK_AMOUNTS = [5000, 10000, 20000, 50000, 100000];

export default function POSScreen() {
  const [products, setProducts] = useState<Product[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  // Checkout modal state
  const [showCheckout, setShowCheckout] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash');
  const [receivedText, setReceivedText] = useState('');
  const [discountText, setDiscountText] = useState('');
  const [discountType, setDiscountType] = useState<'fixed' | 'percentage'>('fixed');
  const [checkingOut, setCheckingOut] = useState(false);
  const [orderComplete, setOrderComplete] = useState(false);
  const [changeAmount, setChangeAmount] = useState(0);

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

  const subtotal = cart.reduce((sum, item) => sum + item.product.price * item.quantity, 0);

  const discountValue = parseFloat(discountText) || 0;
  const discountAmount =
    discountType === 'percentage'
      ? Math.round(subtotal * (discountValue / 100))
      : discountValue;
  const total = Math.max(0, subtotal - discountAmount);

  const receivedAmount = parseFloat(receivedText) || 0;

  const openCheckout = () => {
    setPaymentMethod('cash');
    setReceivedText('');
    setDiscountText('');
    setDiscountType('fixed');
    setOrderComplete(false);
    setChangeAmount(0);
    setShowCheckout(true);
  };

  const handleConfirmPayment = async () => {
    if (paymentMethod === 'cash' && receivedAmount < total) {
      Alert.alert('ເງິນບໍ່ພໍ', 'ກະລຸນາໃສ່ຈຳນວນເງິນທີ່ໄດ້ຮັບໃຫ້ຖືກຕ້ອງ');
      return;
    }

    setCheckingOut(true);
    try {
      const orderData: Record<string, unknown> = {
        items: cart.map((item) => ({
          productId: item.product.id,
          quantity: item.quantity,
          unitPrice: item.product.price,
        })),
        payments: [
          {
            method: paymentMethod === 'cash' ? 'cash' : paymentMethod === 'qr' ? 'qr' : 'card',
            amount: total,
            receivedAmount: paymentMethod === 'cash' ? receivedAmount : total,
          },
        ],
      };

      if (discountValue > 0) {
        orderData.discountType = discountType;
        orderData.discountValue = discountValue;
      }

      await api.post('/orders', orderData);

      const change = paymentMethod === 'cash' ? receivedAmount - total : 0;
      setChangeAmount(change);
      setOrderComplete(true);
    } catch {
      Alert.alert('ຜິດພາດ', 'ບໍ່ສາມາດສ້າງອໍເດີໄດ້');
    } finally {
      setCheckingOut(false);
    }
  };

  const handleDone = () => {
    setShowCheckout(false);
    setCart([]);
    setOrderComplete(false);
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
        <View className="flex-row items-center bg-gray-100 rounded-lg px-3">
          <Search size={16} color="#9CA3AF" />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="ຄົ້ນຫາສິນຄ້າ..."
            className="flex-1 px-2 py-2.5 text-sm"
          />
          {search.length > 0 && (
            <TouchableOpacity onPress={() => setSearch('')}>
              <X size={16} color="#9CA3AF" />
            </TouchableOpacity>
          )}
        </View>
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
            <Package size={40} color="#D1D5DB" style={{ marginBottom: 8 }} />
            <Text className="text-gray-400">ບໍ່ພົບສິນຄ້າ</Text>
          </View>
        }
      />

      {/* Cart Summary Bar */}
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
              <Text className="text-xl font-bold text-green-600">₭{subtotal.toLocaleString()}</Text>
            </View>
            <TouchableOpacity
              onPress={openCheckout}
              className="bg-orange-600 rounded-xl px-8 py-3"
              activeOpacity={0.8}
            >
              <Text className="text-white font-bold text-base">ຊຳລະເງິນ</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* Checkout Modal */}
      <Modal visible={showCheckout} animationType="slide" presentationStyle="pageSheet">
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          className="flex-1"
        >
          {orderComplete ? (
            /* Success Screen */
            <View className="flex-1 bg-green-50 items-center justify-center px-6">
              <CheckCircle size={64} color="#16A34A" />
              <Text className="text-2xl font-bold text-green-700 mt-4">ສຳເລັດແລ້ວ!</Text>
              <Text className="text-gray-500 mt-2 text-center">ອໍເດີຖືກບັນທຶກສຳເລັດ</Text>

              <View className="bg-white rounded-2xl p-6 mt-6 w-full shadow-sm">
                <View className="flex-row justify-between mb-2">
                  <Text className="text-gray-500">ຍອດລວມ</Text>
                  <Text className="font-bold">₭{total.toLocaleString()}</Text>
                </View>
                {paymentMethod === 'cash' && (
                  <>
                    <View className="flex-row justify-between mb-2">
                      <Text className="text-gray-500">ຮັບມາ</Text>
                      <Text className="font-medium">₭{receivedAmount.toLocaleString()}</Text>
                    </View>
                    <View className="flex-row justify-between pt-2 border-t border-gray-100">
                      <Text className="text-gray-500">ເງິນທອນ</Text>
                      <Text className="font-bold text-green-600 text-lg">
                        ₭{changeAmount.toLocaleString()}
                      </Text>
                    </View>
                  </>
                )}
              </View>

              <TouchableOpacity
                onPress={handleDone}
                className="bg-green-600 rounded-xl py-4 px-12 mt-8"
                activeOpacity={0.8}
              >
                <Text className="text-white font-bold text-base">ອໍເດີໃໝ່</Text>
              </TouchableOpacity>
            </View>
          ) : (
            /* Payment Screen */
            <ScrollView className="flex-1 bg-gray-50">
              {/* Header */}
              <View className="bg-white px-4 py-4 border-b border-gray-200 flex-row items-center">
                <TouchableOpacity onPress={() => setShowCheckout(false)} className="mr-3">
                  <ArrowLeft size={24} color="#374151" />
                </TouchableOpacity>
                <Text className="text-lg font-bold text-gray-900">ຊຳລະເງິນ</Text>
              </View>

              {/* Order Summary */}
              <View className="bg-white mx-4 mt-4 rounded-xl p-4 shadow-sm">
                <Text className="font-semibold text-gray-700 mb-2">ສະຫຼຸບອໍເດີ</Text>
                {cart.map((item) => (
                  <View key={item.product.id} className="flex-row justify-between py-1">
                    <Text className="text-sm text-gray-600">
                      {item.product.nameLo || item.product.name} x{item.quantity}
                    </Text>
                    <Text className="text-sm font-medium">
                      ₭{(item.product.price * item.quantity).toLocaleString()}
                    </Text>
                  </View>
                ))}
                <View className="border-t border-gray-100 mt-2 pt-2 flex-row justify-between">
                  <Text className="text-gray-500">ລວມ</Text>
                  <Text className="font-bold">₭{subtotal.toLocaleString()}</Text>
                </View>
              </View>

              {/* Discount */}
              <View className="bg-white mx-4 mt-3 rounded-xl p-4 shadow-sm">
                <Text className="font-semibold text-gray-700 mb-2">ສ່ວນຫຼຸດ</Text>
                <View className="flex-row gap-2 mb-2">
                  <TouchableOpacity
                    onPress={() => setDiscountType('fixed')}
                    className={`flex-1 py-2 rounded-lg items-center border ${
                      discountType === 'fixed'
                        ? 'bg-orange-50 border-orange-300'
                        : 'border-gray-200'
                    }`}
                  >
                    <Text className={discountType === 'fixed' ? 'text-orange-600 font-semibold' : 'text-gray-500'}>
                      ₭ ຈຳນວນ
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => setDiscountType('percentage')}
                    className={`flex-1 py-2 rounded-lg items-center flex-row justify-center gap-1 border ${
                      discountType === 'percentage'
                        ? 'bg-orange-50 border-orange-300'
                        : 'border-gray-200'
                    }`}
                  >
                    <Percent size={14} color={discountType === 'percentage' ? '#EA580C' : '#6B7280'} />
                    <Text className={discountType === 'percentage' ? 'text-orange-600 font-semibold' : 'text-gray-500'}>
                      ເປີເຊັນ
                    </Text>
                  </TouchableOpacity>
                </View>
                <TextInput
                  value={discountText}
                  onChangeText={setDiscountText}
                  placeholder={discountType === 'fixed' ? 'ໃສ່ຈຳນວນເງິນ' : 'ໃສ່ % (ເຊັ່ນ 10)'}
                  keyboardType="numeric"
                  className="bg-gray-100 rounded-lg px-4 py-2.5 text-sm"
                />
                {discountAmount > 0 && (
                  <Text className="text-red-500 text-sm mt-1">
                    -₭{discountAmount.toLocaleString()}
                  </Text>
                )}
              </View>

              {/* Total */}
              <View className="bg-orange-600 mx-4 mt-3 rounded-xl p-4">
                <Text className="text-orange-100 text-sm">ຍອດຕ້ອງຊຳລະ</Text>
                <Text className="text-white text-3xl font-bold mt-1">₭{total.toLocaleString()}</Text>
              </View>

              {/* Payment Method */}
              <View className="bg-white mx-4 mt-3 rounded-xl p-4 shadow-sm">
                <Text className="font-semibold text-gray-700 mb-3">ວິທີຊຳລະ</Text>
                <View className="flex-row gap-2">
                  {([
                    { key: 'cash' as PaymentMethod, label: 'ເງິນສົດ', Icon: Banknote },
                    { key: 'qr' as PaymentMethod, label: 'QR Code', Icon: QrCode },
                    { key: 'card' as PaymentMethod, label: 'ບັດ', Icon: CreditCard },
                  ]).map(({ key, label, Icon }) => (
                    <TouchableOpacity
                      key={key}
                      onPress={() => setPaymentMethod(key)}
                      className={`flex-1 py-3 rounded-xl items-center border ${
                        paymentMethod === key
                          ? 'bg-orange-50 border-orange-400'
                          : 'border-gray-200'
                      }`}
                    >
                      <Icon
                        size={20}
                        color={paymentMethod === key ? '#EA580C' : '#6B7280'}
                      />
                      <Text
                        className={`text-xs mt-1 ${
                          paymentMethod === key
                            ? 'text-orange-600 font-semibold'
                            : 'text-gray-500'
                        }`}
                      >
                        {label}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              {/* Cash Received (only for cash) */}
              {paymentMethod === 'cash' && (
                <View className="bg-white mx-4 mt-3 rounded-xl p-4 shadow-sm">
                  <Text className="font-semibold text-gray-700 mb-2">ເງິນທີ່ໄດ້ຮັບ</Text>
                  <TextInput
                    value={receivedText}
                    onChangeText={setReceivedText}
                    placeholder="ໃສ່ຈຳນວນເງິນ..."
                    keyboardType="numeric"
                    className="bg-gray-100 rounded-lg px-4 py-3 text-lg font-bold text-center"
                  />
                  {/* Quick amounts */}
                  <View className="flex-row flex-wrap gap-2 mt-3">
                    {QUICK_AMOUNTS.map((amt) => (
                      <TouchableOpacity
                        key={amt}
                        onPress={() => setReceivedText(String(amt))}
                        className="bg-gray-100 rounded-lg px-3 py-2"
                      >
                        <Text className="text-sm font-medium text-gray-700">
                          ₭{amt.toLocaleString()}
                        </Text>
                      </TouchableOpacity>
                    ))}
                    <TouchableOpacity
                      onPress={() => setReceivedText(String(total))}
                      className="bg-orange-100 rounded-lg px-3 py-2"
                    >
                      <Text className="text-sm font-medium text-orange-700">ພໍດີ</Text>
                    </TouchableOpacity>
                  </View>

                  {receivedAmount >= total && receivedAmount > 0 && (
                    <View className="bg-green-50 rounded-lg p-3 mt-3 flex-row justify-between">
                      <Text className="text-green-700">ເງິນທອນ</Text>
                      <Text className="text-green-700 font-bold text-lg">
                        ₭{(receivedAmount - total).toLocaleString()}
                      </Text>
                    </View>
                  )}
                </View>
              )}

              {/* Confirm Button */}
              <View className="mx-4 mt-4 mb-8">
                <TouchableOpacity
                  onPress={handleConfirmPayment}
                  disabled={checkingOut || (paymentMethod === 'cash' && receivedAmount < total)}
                  className={`rounded-xl py-4 items-center ${
                    checkingOut || (paymentMethod === 'cash' && receivedAmount < total)
                      ? 'bg-gray-300'
                      : 'bg-green-600'
                  }`}
                  activeOpacity={0.8}
                >
                  {checkingOut ? (
                    <ActivityIndicator color="white" />
                  ) : (
                    <Text className="text-white font-bold text-base">ຢືນຢັນການຊຳລະ</Text>
                  )}
                </TouchableOpacity>
              </View>
            </ScrollView>
          )}
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}
