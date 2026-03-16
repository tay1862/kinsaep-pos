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

import { api, unwrapData } from '../../src/lib/api';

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

interface ActiveShiftSummary {
  id: string;
  openingAmount: number;
  completedSalesTotal?: number;
  completedOrders?: number;
}

interface PosCustomer {
  id: string;
  name: string;
  phone?: string;
  email?: string;
}

type PaymentMethod = 'cash' | 'qr' | 'card';

const QUICK_AMOUNTS = [5000, 10000, 20000, 50000, 100000];

export default function POSScreen() {
  const [products, setProducts] = useState<Product[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const [activeShift, setActiveShift] = useState<ActiveShiftSummary | null>(null);

  const [customerSearch, setCustomerSearch] = useState('');
  const [selectedCustomer, setSelectedCustomer] = useState<PosCustomer | null>(null);
  const [customerResults, setCustomerResults] = useState<PosCustomer[]>([]);
  const [customerLookupLoading, setCustomerLookupLoading] = useState(false);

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
      const payload = unwrapData<Product[] | { items?: Product[] }>(res);
      setProducts(Array.isArray(payload) ? payload : payload.items || []);
    } catch {
      setProducts([]);
    }
  }, []);

  const fetchActiveShift = useCallback(async () => {
    try {
      const res = await api.get('/shifts/active');
      setActiveShift(unwrapData<ActiveShiftSummary | null>(res));
    } catch {
      setActiveShift(null);
    }
  }, []);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      await Promise.all([fetchProducts(), fetchActiveShift()]);
      setLoading(false);
    };
    load();
  }, [fetchProducts, fetchActiveShift]);

  useEffect(() => {
    const keyword = customerSearch.trim();
    if (!keyword || selectedCustomer?.id) {
      setCustomerResults([]);
      setCustomerLookupLoading(false);
      return;
    }

    const timer = setTimeout(async () => {
      setCustomerLookupLoading(true);
      try {
        const res = await api.get('/customers', { params: { search: keyword, limit: 6 } });
        const payload = unwrapData<PosCustomer[] | { items?: PosCustomer[] }>(res);
        setCustomerResults(Array.isArray(payload) ? payload : payload.items || []);
      } catch {
        setCustomerResults([]);
      } finally {
        setCustomerLookupLoading(false);
      }
    }, 280);

    return () => clearTimeout(timer);
  }, [customerSearch, selectedCustomer?.id]);

  const selectCustomer = (customer: PosCustomer) => {
    setSelectedCustomer(customer);
    setCustomerSearch(customer.phone || customer.name);
    setCustomerResults([]);
  };

  const clearCustomer = () => {
    setSelectedCustomer(null);
    setCustomerSearch('');
    setCustomerResults([]);
  };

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

  const resolveCustomerForCheckout = async (): Promise<string | null> => {
    if (selectedCustomer) return selectedCustomer.id;

    const keyword = customerSearch.trim();
    if (!keyword) return null;

    // Try direct customer ID lookup first
    if (/^[0-9a-fA-F-]{36}$/.test(keyword)) {
      try {
        const byId = await api.get(`/customers/${keyword}`);
        const customer = unwrapData<PosCustomer>(byId);
        selectCustomer(customer);
        return customer.id;
      } catch {
        return null;
      }
    }

    // Fallback to exact phone/name match from search endpoint
    try {
      const res = await api.get('/customers', { params: { search: keyword, limit: 10 } });
      const payload = unwrapData<PosCustomer[] | { items?: PosCustomer[] }>(res);
      const items = Array.isArray(payload) ? payload : payload.items || [];
      const exact = items.find((customer) => customer.phone === keyword || customer.name === keyword);
      if (exact) {
        selectCustomer(exact);
        return exact.id;
      }
    } catch {
      return null;
    }

    return null;
  };

  const openCheckout = () => {
    if (!activeShift?.id) {
      Alert.alert('ຍັງບໍ່ເປີດກະ', 'ກະລຸນາໄປເປີດກະໃນໜ້າ Shifts ກ່ອນ');
      return;
    }

    setPaymentMethod('cash');
    setReceivedText('');
    setDiscountText('');
    setDiscountType('fixed');
    setOrderComplete(false);
    setChangeAmount(0);
    setShowCheckout(true);
  };

  const handleConfirmPayment = async () => {
    if (!activeShift?.id) {
      Alert.alert('ຍັງບໍ່ເປີດກະ', 'ກະລຸນາເປີດກະກ່ອນຮັບເງິນ');
      return;
    }

    if (paymentMethod === 'cash' && receivedAmount < total) {
      Alert.alert('ເງິນບໍ່ພໍ', 'ກະລຸນາໃສ່ຈຳນວນເງິນທີ່ໄດ້ຮັບໃຫ້ຖືກຕ້ອງ');
      return;
    }

    setCheckingOut(true);
    try {
      const customerId = await resolveCustomerForCheckout();

      const orderData: Record<string, unknown> = {
        shiftId: activeShift.id,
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

      if (customerId) {
        orderData.customerId = customerId;
      }

      await api.post('/orders', orderData);

      const change = paymentMethod === 'cash' ? receivedAmount - total : 0;
      setChangeAmount(change);
      setOrderComplete(true);
      fetchActiveShift();
    } catch (err: unknown) {
      const message =
        (err as { response?: { data?: { error?: { message?: string } } } })?.response?.data?.error?.message ||
        'ບໍ່ສາມາດສ້າງອໍເດີໄດ້';
      Alert.alert('ຜິດພາດ', message);
    } finally {
      setCheckingOut(false);
    }
  };

  const handleDone = () => {
    setShowCheckout(false);
    setCart([]);
    setOrderComplete(false);
    clearCustomer();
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
      {/* Shift status */}
      {activeShift ? (
        <View className="border-b border-green-200 bg-green-50 px-4 py-2.5">
          <Text className="text-xs font-semibold text-green-700">ກະເປີດຢູ່</Text>
          <Text className="mt-0.5 text-xs text-green-700">
            ເງິນເປີດ: ₭{Number(activeShift.openingAmount || 0).toLocaleString()} | ຍອດຂາຍ: ₭
            {Number(activeShift.completedSalesTotal || 0).toLocaleString()}
          </Text>
        </View>
      ) : (
        <View className="border-b border-red-200 bg-red-50 px-4 py-2.5">
          <Text className="text-xs font-semibold text-red-700">ຍັງບໍ່ເປີດກະ</Text>
          <Text className="mt-0.5 text-xs text-red-700">ກະລຸນາໄປເປີດກະໃນໜ້າ Shifts ກ່ອນຂາຍ</Text>
        </View>
      )}

      {/* Search + Customer */}
      <View className="border-b border-gray-200 bg-white px-4 py-3">
        <View className="flex-row items-center rounded-lg bg-gray-100 px-3">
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

        <View className="mt-2.5 rounded-lg border border-gray-200 bg-white px-3 py-2.5">
          <Text className="mb-1 text-xs text-gray-500">ລູກຄ້າ (ເບີໂທ ຫຼື customer ID)</Text>
          <View className="flex-row items-center gap-2">
            <TextInput
              value={customerSearch}
              onChangeText={(value) => {
                setCustomerSearch(value);
                if (selectedCustomer && value !== (selectedCustomer.phone || selectedCustomer.name)) {
                  setSelectedCustomer(null);
                }
              }}
              placeholder="ບໍ່ໃສ່ = walk-in"
              className="flex-1 rounded-md bg-gray-100 px-3 py-2 text-sm"
              autoCapitalize="none"
            />
            {selectedCustomer ? (
              <TouchableOpacity onPress={clearCustomer} className="rounded-md bg-gray-200 px-3 py-2">
                <Text className="text-xs font-medium text-gray-700">Clear</Text>
              </TouchableOpacity>
            ) : null}
          </View>

          {selectedCustomer ? (
            <Text className="mt-1.5 text-xs text-green-700">
              ເລືອກ: {selectedCustomer.name}{selectedCustomer.phone ? ` (${selectedCustomer.phone})` : ''}
            </Text>
          ) : null}

          {!selectedCustomer && customerSearch.trim().length > 0 ? (
            <View className="mt-2 rounded-md border border-gray-100 bg-gray-50 p-2">
              {customerLookupLoading ? (
                <Text className="text-xs text-gray-500">ກຳລັງຄົ້ນຫາ...</Text>
              ) : customerResults.length === 0 ? (
                <Text className="text-xs text-gray-500">ບໍ່ພົບລູກຄ້າ (ລະບົບຈະບັນທຶກເປັນ walk-in)</Text>
              ) : (
                customerResults.map((customer) => (
                  <TouchableOpacity
                    key={customer.id}
                    className="mb-1 rounded-md bg-white px-2 py-2"
                    onPress={() => selectCustomer(customer)}
                  >
                    <Text className="text-sm font-medium text-gray-800">{customer.name}</Text>
                    <Text className="text-xs text-gray-500">{customer.phone || customer.id}</Text>
                  </TouchableOpacity>
                ))
              )}
            </View>
          ) : null}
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
            className="flex-1 rounded-xl border border-gray-100 bg-white p-4 shadow-sm"
            activeOpacity={0.7}
          >
            <View className="mb-2 h-16 items-center justify-center rounded-lg bg-orange-50">
              <Package size={24} color="#EA580C" />
            </View>
            <Text className="text-sm font-semibold text-gray-900" numberOfLines={1}>
              {item.nameLo || item.name}
            </Text>
            <Text className="mt-1 font-bold text-orange-600">₭{item.price.toLocaleString()}</Text>
            {item.category && (
              <Text className="mt-0.5 text-xs text-gray-400">{item.category.name}</Text>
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
        <View className="border-t border-gray-200 bg-white px-4 pb-6 pt-3">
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
                    className="h-7 w-7 items-center justify-center rounded-full bg-gray-200"
                  >
                    <Text className="font-bold">−</Text>
                  </TouchableOpacity>
                  <Text className="w-6 text-center font-semibold">{item.quantity}</Text>
                  <TouchableOpacity
                    onPress={() => updateQuantity(item.product.id, 1)}
                    className="h-7 w-7 items-center justify-center rounded-full bg-orange-100"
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

          <View className="mt-3 flex-row items-center justify-between border-t border-gray-200 pt-3">
            <View>
              <Text className="text-xs text-gray-500">{cart.length} ລາຍການ</Text>
              <Text className="text-xl font-bold text-green-600">₭{subtotal.toLocaleString()}</Text>
            </View>
            <TouchableOpacity
              onPress={openCheckout}
              disabled={!activeShift}
              className={`rounded-xl px-8 py-3 ${activeShift ? 'bg-orange-600' : 'bg-gray-300'}`}
              activeOpacity={0.8}
            >
              <Text className="text-base font-bold text-white">ຊຳລະເງິນ</Text>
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
            <View className="flex-1 items-center justify-center bg-green-50 px-6">
              <CheckCircle size={64} color="#16A34A" />
              <Text className="mt-4 text-2xl font-bold text-green-700">ສຳເລັດແລ້ວ!</Text>
              <Text className="mt-2 text-center text-gray-500">ອໍເດີຖືກບັນທຶກສຳເລັດ</Text>

              <View className="mt-6 w-full rounded-2xl bg-white p-6 shadow-sm">
                <View className="mb-2 flex-row justify-between">
                  <Text className="text-gray-500">ຍອດລວມ</Text>
                  <Text className="font-bold">₭{total.toLocaleString()}</Text>
                </View>
                {paymentMethod === 'cash' && (
                  <>
                    <View className="mb-2 flex-row justify-between">
                      <Text className="text-gray-500">ຮັບມາ</Text>
                      <Text className="font-medium">₭{receivedAmount.toLocaleString()}</Text>
                    </View>
                    <View className="flex-row justify-between border-t border-gray-100 pt-2">
                      <Text className="text-gray-500">ເງິນທອນ</Text>
                      <Text className="text-lg font-bold text-green-600">
                        ₭{changeAmount.toLocaleString()}
                      </Text>
                    </View>
                  </>
                )}
              </View>

              <TouchableOpacity
                onPress={handleDone}
                className="mt-8 rounded-xl bg-green-600 px-12 py-4"
                activeOpacity={0.8}
              >
                <Text className="text-base font-bold text-white">ອໍເດີໃໝ່</Text>
              </TouchableOpacity>
            </View>
          ) : (
            /* Payment Screen */
            <ScrollView className="flex-1 bg-gray-50">
              {/* Header */}
              <View className="flex-row items-center border-b border-gray-200 bg-white px-4 py-4">
                <TouchableOpacity onPress={() => setShowCheckout(false)} className="mr-3">
                  <ArrowLeft size={24} color="#374151" />
                </TouchableOpacity>
                <Text className="text-lg font-bold text-gray-900">ຊຳລະເງິນ</Text>
              </View>

              {/* Order Summary */}
              <View className="mx-4 mt-4 rounded-xl bg-white p-4 shadow-sm">
                <Text className="mb-2 font-semibold text-gray-700">ສະຫຼຸບອໍເດີ</Text>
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
                <View className="mt-2 flex-row justify-between border-t border-gray-100 pt-2">
                  <Text className="text-gray-500">ລວມ</Text>
                  <Text className="font-bold">₭{subtotal.toLocaleString()}</Text>
                </View>
              </View>

              {/* Discount */}
              <View className="mx-4 mt-3 rounded-xl bg-white p-4 shadow-sm">
                <Text className="mb-2 font-semibold text-gray-700">ສ່ວນຫຼຸດ</Text>
                <View className="mb-2 flex-row gap-2">
                  <TouchableOpacity
                    onPress={() => setDiscountType('fixed')}
                    className={`flex-1 items-center rounded-lg border py-2 ${
                      discountType === 'fixed'
                        ? 'border-orange-300 bg-orange-50'
                        : 'border-gray-200'
                    }`}
                  >
                    <Text className={discountType === 'fixed' ? 'font-semibold text-orange-600' : 'text-gray-500'}>
                      ₭ ຈຳນວນ
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => setDiscountType('percentage')}
                    className={`flex-1 flex-row items-center justify-center gap-1 rounded-lg border py-2 ${
                      discountType === 'percentage'
                        ? 'border-orange-300 bg-orange-50'
                        : 'border-gray-200'
                    }`}
                  >
                    <Percent size={14} color={discountType === 'percentage' ? '#EA580C' : '#6B7280'} />
                    <Text className={discountType === 'percentage' ? 'font-semibold text-orange-600' : 'text-gray-500'}>
                      ເປີເຊັນ
                    </Text>
                  </TouchableOpacity>
                </View>
                <TextInput
                  value={discountText}
                  onChangeText={setDiscountText}
                  placeholder={discountType === 'fixed' ? 'ໃສ່ຈຳນວນເງິນ' : 'ໃສ່ % (ເຊັ່ນ 10)'}
                  keyboardType="numeric"
                  className="rounded-lg bg-gray-100 px-4 py-2.5 text-sm"
                />
                {discountAmount > 0 && (
                  <Text className="mt-1 text-sm text-red-500">
                    -₭{discountAmount.toLocaleString()}
                  </Text>
                )}
              </View>

              {/* Total */}
              <View className="mx-4 mt-3 rounded-xl bg-orange-600 p-4">
                <Text className="text-sm text-orange-100">ຍອດຕ້ອງຊຳລະ</Text>
                <Text className="mt-1 text-3xl font-bold text-white">₭{total.toLocaleString()}</Text>
              </View>

              {/* Payment Method */}
              <View className="mx-4 mt-3 rounded-xl bg-white p-4 shadow-sm">
                <Text className="mb-3 font-semibold text-gray-700">ວິທີຊຳລະ</Text>
                <View className="flex-row gap-2">
                  {([
                    { key: 'cash' as PaymentMethod, label: 'ເງິນສົດ', Icon: Banknote },
                    { key: 'qr' as PaymentMethod, label: 'QR Code', Icon: QrCode },
                    { key: 'card' as PaymentMethod, label: 'ບັດ', Icon: CreditCard },
                  ]).map(({ key, label, Icon }) => (
                    <TouchableOpacity
                      key={key}
                      onPress={() => setPaymentMethod(key)}
                      className={`flex-1 items-center rounded-xl border py-3 ${
                        paymentMethod === key
                          ? 'border-orange-400 bg-orange-50'
                          : 'border-gray-200'
                      }`}
                    >
                      <Icon
                        size={20}
                        color={paymentMethod === key ? '#EA580C' : '#6B7280'}
                      />
                      <Text
                        className={`mt-1 text-xs ${
                          paymentMethod === key
                            ? 'font-semibold text-orange-600'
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
                <View className="mx-4 mt-3 rounded-xl bg-white p-4 shadow-sm">
                  <Text className="mb-2 font-semibold text-gray-700">ເງິນທີ່ໄດ້ຮັບ</Text>
                  <TextInput
                    value={receivedText}
                    onChangeText={setReceivedText}
                    placeholder="ໃສ່ຈຳນວນເງິນ..."
                    keyboardType="numeric"
                    className="rounded-lg bg-gray-100 px-4 py-3 text-center text-lg font-bold"
                  />
                  {/* Quick amounts */}
                  <View className="mt-3 flex-row flex-wrap gap-2">
                    {QUICK_AMOUNTS.map((amt) => (
                      <TouchableOpacity
                        key={amt}
                        onPress={() => setReceivedText(String(amt))}
                        className="rounded-lg bg-gray-100 px-3 py-2"
                      >
                        <Text className="text-sm font-medium text-gray-700">
                          ₭{amt.toLocaleString()}
                        </Text>
                      </TouchableOpacity>
                    ))}
                    <TouchableOpacity
                      onPress={() => setReceivedText(String(total))}
                      className="rounded-lg bg-orange-100 px-3 py-2"
                    >
                      <Text className="text-sm font-medium text-orange-700">ພໍດີ</Text>
                    </TouchableOpacity>
                  </View>

                  {receivedAmount >= total && receivedAmount > 0 && (
                    <View className="mt-3 flex-row justify-between rounded-lg bg-green-50 p-3">
                      <Text className="text-green-700">ເງິນທອນ</Text>
                      <Text className="text-lg font-bold text-green-700">
                        ₭{(receivedAmount - total).toLocaleString()}
                      </Text>
                    </View>
                  )}
                </View>
              )}

              {/* Confirm Button */}
              <View className="mx-4 mb-8 mt-4">
                <TouchableOpacity
                  onPress={handleConfirmPayment}
                  disabled={checkingOut || (paymentMethod === 'cash' && receivedAmount < total)}
                  className={`items-center rounded-xl py-4 ${
                    checkingOut || (paymentMethod === 'cash' && receivedAmount < total)
                      ? 'bg-gray-300'
                      : 'bg-green-600'
                  }`}
                  activeOpacity={0.8}
                >
                  {checkingOut ? (
                    <ActivityIndicator color="white" />
                  ) : (
                    <Text className="text-base font-bold text-white">ຢືນຢັນການຊຳລະ</Text>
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
