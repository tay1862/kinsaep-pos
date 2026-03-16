'use client';

import {
  Search,
  Package,
  X,
  Minus,
  Plus,
  Banknote,
  QrCode,
  CreditCard,
  Percent,
  CheckCircle,
  Trash2,
  PauseCircle,
  FolderOpen,
  KeyRound,
} from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState, useCallback } from 'react';
import { toast } from 'sonner';

import { ReceiptActions } from '@/components/receipt-actions';
import { api, unwrapData } from '@/lib/api';
import { formatLAK } from '@/lib/utils';
import { useAuthStore } from '@/stores/auth.store';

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

interface PosCustomer {
  id: string;
  name: string;
  phone?: string;
  email?: string;
}

interface ActiveShiftSummary {
  id: string;
  openedAt: string;
  openingAmount: number;
  completedOrders?: number;
  completedSalesTotal?: number;
}

interface HeldBill {
  id: string;
  label: string;
  createdAt: string;
  cart: CartItem[];
  discountText: string;
  discountType: 'fixed' | 'percentage';
  customerSearch: string;
  selectedCustomer: PosCustomer | null;
}

interface PinVerifyResponse {
  employee: {
    id: string;
    fullName: string;
    role: string;
  };
  accessToken: string;
  refreshToken: string;
  storeId: string;
}

type PaymentMethod = 'cash' | 'qr' | 'card';
type CheckoutStep = 'cart' | 'payment' | 'success';

const QUICK_AMOUNTS = [5000, 10000, 20000, 50000, 100000, 200000, 500000];
const HELD_BILLS_STORAGE_KEY = 'kinsaep.pos.held-bills';

export default function WebPOSPage() {
  const currentUser = useAuthStore((s) => s.user);
  const [products, setProducts] = useState<Product[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState('');
  const [categories, setCategories] = useState<string[]>([]);

  // Checkout state
  const [step, setStep] = useState<CheckoutStep>('cart');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash');
  const [receivedText, setReceivedText] = useState('');
  const [discountText, setDiscountText] = useState('');
  const [discountType, setDiscountType] = useState<'fixed' | 'percentage'>('fixed');
  const [submitting, setSubmitting] = useState(false);
  const [changeAmount, setChangeAmount] = useState(0);
  const [heldBills, setHeldBills] = useState<HeldBill[]>([]);
  const [showHeldBills, setShowHeldBills] = useState(false);
  const [lastOrderId, setLastOrderId] = useState<string | null>(null);
  const [isOnline, setIsOnline] = useState(true);
  const [customerSearch, setCustomerSearch] = useState('');
  const [customerResults, setCustomerResults] = useState<PosCustomer[]>([]);
  const [selectedCustomer, setSelectedCustomer] = useState<PosCustomer | null>(null);
  const [searchingCustomers, setSearchingCustomers] = useState(false);
  const [showCreateCustomerModal, setShowCreateCustomerModal] = useState(false);
  const [creatingCustomer, setCreatingCustomer] = useState(false);
  const [newCustomer, setNewCustomer] = useState({ name: '', phone: '', email: '' });
  const [activeShift, setActiveShift] = useState<ActiveShiftSummary | null>(null);
  const [loadingShift, setLoadingShift] = useState(true);
  const [showPinModal, setShowPinModal] = useState(false);
  const [pinCode, setPinCode] = useState('');
  const [verifyingPin, setVerifyingPin] = useState(false);
  const [activeCashierName, setActiveCashierName] = useState('');

  const fetchProducts = useCallback(async () => {
    try {
      const res = await api.get('/products', { params: { limit: 200 } });
      const payload = unwrapData<Product[] | { items?: Product[] }>(res);
      const items = Array.isArray(payload) ? payload : payload.items || [];
      setProducts(items);
      const cats = Array.from(new Set(items.map((p) => p.category?.name).filter(Boolean))) as string[];
      setCategories(cats);
    } catch {
      toast.error('ບໍ່ສາມາດໂຫຼດສິນຄ້າໄດ້');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  const fetchActiveShift = useCallback(async () => {
    try {
      const res = await api.get('/shifts/active');
      setActiveShift(unwrapData<ActiveShiftSummary | null>(res));
    } catch {
      setActiveShift(null);
    } finally {
      setLoadingShift(false);
    }
  }, []);

  useEffect(() => {
    void fetchActiveShift();
    const timer = setInterval(() => { void fetchActiveShift(); }, 30000);
    return () => clearInterval(timer);
  }, [fetchActiveShift]);

  useEffect(() => {
    if (!activeCashierName && currentUser?.fullName) {
      setActiveCashierName(currentUser.fullName);
    }
  }, [activeCashierName, currentUser?.fullName]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    setIsOnline(window.navigator.onLine);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const stored = JSON.parse(localStorage.getItem(HELD_BILLS_STORAGE_KEY) || '[]');
      setHeldBills(Array.isArray(stored) ? stored : []);
    } catch {
      setHeldBills([]);
    }
  }, []);

  const persistHeldBills = (nextBills: HeldBill[]) => {
    setHeldBills(nextBills);
    if (typeof window !== 'undefined') {
      localStorage.setItem(HELD_BILLS_STORAGE_KEY, JSON.stringify(nextBills));
    }
  };

  useEffect(() => {
    const keyword = customerSearch.trim();
    if (!keyword) {
      setCustomerResults([]);
      setSearchingCustomers(false);
      return;
    }

    const timer = setTimeout(async () => {
      setSearchingCustomers(true);
      try {
        const res = await api.get('/customers', { params: { search: keyword, limit: 8 } });
        const payload = unwrapData<PosCustomer[] | { items?: PosCustomer[] }>(res);
        const items = Array.isArray(payload) ? payload : payload.items || [];
        setCustomerResults(items);
      } catch {
        setCustomerResults([]);
      } finally {
        setSearchingCustomers(false);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [customerSearch]);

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

  const openCreateCustomerModal = () => {
    const keyword = customerSearch.trim();
    const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    const phoneLikePattern = /^[+0-9][0-9\s-]{4,20}$/;
    setNewCustomer({
      name: '',
      phone: keyword && !uuidPattern.test(keyword) && phoneLikePattern.test(keyword) ? keyword : '',
      email: '',
    });
    setShowCreateCustomerModal(true);
  };

  const handleCreateCustomer = async () => {
    if (!newCustomer.name.trim()) {
      toast.error('ກະລຸນາໃສ່ຊື່ລູກຄ້າ');
      return;
    }

    setCreatingCustomer(true);
    try {
      const res = await api.post('/customers', {
        name: newCustomer.name.trim(),
        phone: newCustomer.phone.trim() || undefined,
        email: newCustomer.email.trim() || undefined,
      });
      const customer = unwrapData<PosCustomer>(res);
      selectCustomer(customer);
      setShowCreateCustomerModal(false);
      toast.success('ສ້າງລູກຄ້າສຳເລັດ');
    } catch (error) {
      toast.error(getApiErrorMessage(error) || 'ບໍ່ສາມາດສ້າງລູກຄ້າໄດ້');
    } finally {
      setCreatingCustomer(false);
    }
  };

  const resolveCustomerForCheckout = async (): Promise<string | undefined> => {
    if (selectedCustomer) return selectedCustomer.id;

    const keyword = customerSearch.trim();
    if (!keyword) return undefined;

    const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    if (uuidPattern.test(keyword)) {
      try {
        const res = await api.get(`/customers/${keyword}`);
        const customer = unwrapData<PosCustomer>(res);
        setSelectedCustomer(customer);
        return customer.id;
      } catch {
        throw new Error('CUSTOMER_NOT_FOUND');
      }
    }

    const exactMatch = customerResults.find((customer) =>
      customer.phone === keyword || customer.name === keyword,
    );
    if (exactMatch) {
      setSelectedCustomer(exactMatch);
      return exactMatch.id;
    }

    try {
      const res = await api.get('/customers', { params: { search: keyword, limit: 5 } });
      const payload = unwrapData<PosCustomer[] | { items?: PosCustomer[] }>(res);
      const items = Array.isArray(payload) ? payload : payload.items || [];
      const best = items.find((customer) => customer.phone === keyword || customer.name === keyword);
      if (best) {
        setSelectedCustomer(best);
        return best.id;
      }
    } catch {
      // Ignore and fall through to not found
    }

    throw new Error('CUSTOMER_NOT_FOUND');
  };

  const getApiErrorMessage = (error: unknown): string | undefined => {
    const body = (error as { response?: { data?: { error?: { message?: string }; message?: string } } })?.response?.data;
    return body?.error?.message || body?.message;
  };

  const addToCart = (product: Product) => {
    setCart((prev) => {
      const existing = prev.find((item) => item.product.id === product.id);
      if (existing) {
        return prev.map((item) =>
          item.product.id === product.id ? { ...item, quantity: item.quantity + 1 } : item,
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
    discountType === 'percentage' ? Math.round(subtotal * (discountValue / 100)) : discountValue;
  const total = Math.max(0, subtotal - discountAmount);
  const receivedAmount = parseFloat(receivedText) || 0;

  const filtered = products.filter((p) => {
    const matchSearch =
      !search ||
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      (p.nameLo && p.nameLo.includes(search)) ||
      p.sku.toLowerCase().includes(search.toLowerCase());
    const matchCategory = !selectedCategory || p.category?.name === selectedCategory;
    return matchSearch && matchCategory;
  });

  const handleCheckout = async () => {
    if (!isOnline) {
      toast.error('ອອຟໄລນ໌: ບໍ່ສາມາດຊຳລະເງິນໄດ້ ກະລຸນາເຊື່ອມຕໍ່ອິນເຕີເນັດ');
      return;
    }
    if (!activeShift?.id) {
      toast.error('ກະລຸນາເປີດກະກ່ອນຊຳລະເງິນ');
      return;
    }
    if (paymentMethod === 'cash' && receivedAmount < total) {
      toast.error('ເງິນບໍ່ພໍ');
      return;
    }

    setSubmitting(true);
    try {
      const customerId = await resolveCustomerForCheckout();
      const orderData: Record<string, unknown> = {
        items: cart.map((item) => ({
          productId: item.product.id,
          quantity: item.quantity,
          unitPrice: item.product.price,
        })),
        payments: [
          {
            method: paymentMethod,
            amount: total,
            receivedAmount: paymentMethod === 'cash' ? receivedAmount : total,
          },
        ],
        shiftId: activeShift.id,
      };

      if (discountValue > 0) {
        orderData.discountType = discountType;
        orderData.discountValue = discountValue;
      }
      if (customerId) {
        orderData.customerId = customerId;
      }

      const createdOrder = unwrapData<{ id: string }>(await api.post('/orders', orderData));
      setLastOrderId(createdOrder.id);
      setChangeAmount(paymentMethod === 'cash' ? receivedAmount - total : 0);
      setStep('success');
      void fetchActiveShift();
    } catch (error) {
      const code = (error as Error)?.message;
      if (code === 'CUSTOMER_NOT_FOUND') {
        toast.error('ບໍ່ພົບລູກຄ້າ (ກວດເບິ່ງເບີໂທ ຫຼື customer ID)');
      } else {
        toast.error(getApiErrorMessage(error) || 'ບໍ່ສາມາດສ້າງອໍເດີໄດ້');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleNewOrder = () => {
    setCart([]);
    setStep('cart');
    setReceivedText('');
    setDiscountText('');
    setDiscountType('fixed');
    setPaymentMethod('cash');
    setChangeAmount(0);
    setLastOrderId(null);
    clearCustomer();
  };

  const handleHoldBill = () => {
    if (!cart.length) {
      toast.error('ບໍ່ມີລາຍການໃນກະຕ່າ');
      return;
    }

    const heldBill: HeldBill = {
      id: `${Date.now()}`,
      label: `ບິນພັກ #${heldBills.length + 1}`,
      createdAt: new Date().toISOString(),
      cart: cart.map((item) => ({ ...item })),
      discountText,
      discountType,
      customerSearch,
      selectedCustomer,
    };

    const nextBills = [heldBill, ...heldBills].slice(0, 20);
    persistHeldBills(nextBills);
    toast.success('ພັກບິນສຳເລັດ');
    handleNewOrder();
  };

  const handleResumeHeldBill = (billId: string) => {
    const heldBill = heldBills.find((bill) => bill.id === billId);
    if (!heldBill) return;

    setCart(heldBill.cart);
    setDiscountText(heldBill.discountText);
    setDiscountType(heldBill.discountType);
    setCustomerSearch(heldBill.customerSearch || '');
    setSelectedCustomer(heldBill.selectedCustomer || null);
    setStep('cart');
    setReceivedText('');
    setPaymentMethod('cash');
    setShowHeldBills(false);
    persistHeldBills(heldBills.filter((bill) => bill.id !== billId));
    toast.success('ເອົາບິນພັກກັບມາແລ້ວ');
  };

  const handleDeleteHeldBill = (billId: string) => {
    persistHeldBills(heldBills.filter((bill) => bill.id !== billId));
  };

  const handleVerifyPin = async () => {
    if (pinCode.length < 4) {
      toast.error('PIN ຕ້ອງຢ່າງໜ້ອຍ 4 ຕົວ');
      return;
    }

    setVerifyingPin(true);
    try {
      const res = await api.post('/auth/pin/verify', { pin: pinCode });
      const result = unwrapData<PinVerifyResponse>(res);

      localStorage.setItem('accessToken', result.accessToken);
      localStorage.setItem('refreshToken', result.refreshToken);
      localStorage.setItem('selectedStoreId', result.storeId);
      document.cookie = `accessToken=${result.accessToken}; path=/; max-age=86400; SameSite=Strict${window.location.protocol === 'https:' ? '; Secure' : ''}`;

      setActiveCashierName(result.employee.fullName);
      setPinCode('');
      setShowPinModal(false);
      toast.success(`ສະຫຼັບເປັນ ${result.employee.fullName}`);
      void fetchActiveShift();
    } catch {
      toast.error('PIN ບໍ່ຖືກຕ້ອງ ຫຼື ບໍ່ສາມາດສະຫຼັບພະນັກງານໄດ້');
    } finally {
      setVerifyingPin(false);
    }
  };

  if (loading || loadingShift) {
    return (
      <div className="flex h-[80vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-orange-500 border-t-transparent" />
      </div>
    );
  }

  // Success screen
  if (step === 'success') {
    return (
      <div className="flex min-h-[70vh] flex-col items-center justify-center">
        <div className="w-full max-w-md rounded-2xl bg-green-50 p-6 text-center sm:p-8 dark:bg-green-950">
          <CheckCircle className="mx-auto h-16 w-16 text-green-500" />
          <h2 className="mt-4 text-2xl font-bold text-green-700 dark:text-green-300">ສຳເລັດແລ້ວ!</h2>
          <p className="mt-2 text-muted-foreground">ອໍເດີຖືກບັນທຶກສຳເລັດ</p>

          <div className="mx-auto mt-6 w-72 rounded-xl bg-card p-4 text-left shadow-sm">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">ຍອດລວມ</span>
              <span className="font-bold">{formatLAK(total)}</span>
            </div>
            {paymentMethod === 'cash' && (
              <>
                <div className="mt-1 flex justify-between text-sm">
                  <span className="text-muted-foreground">ຮັບມາ</span>
                  <span>{formatLAK(receivedAmount)}</span>
                </div>
                <div className="mt-2 flex justify-between border-t pt-2 text-sm">
                  <span className="text-muted-foreground">ເງິນທອນ</span>
                  <span className="text-lg font-bold text-green-600">{formatLAK(changeAmount)}</span>
                </div>
              </>
            )}
          </div>

          <button
            onClick={handleNewOrder}
            className="mt-6 rounded-xl bg-green-600 px-8 py-3 font-bold text-white hover:bg-green-700"
          >
            ອໍເດີໃໝ່
          </button>
          {lastOrderId && <ReceiptActions orderId={lastOrderId} className="mt-3 justify-center" />}
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-[calc(100vh-7.5rem)] flex-col gap-4 lg:h-[calc(100vh-2rem)] lg:min-h-0 lg:flex-row">
      {/* Left: Products */}
      <div className={`flex flex-1 flex-col overflow-hidden ${step === 'payment' ? 'hidden lg:flex' : ''}`}>
        {/* Search + Categories */}
        <div className="mb-3 space-y-2">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="ຄົ້ນຫາສິນຄ້າ..."
              className="w-full rounded-lg border bg-card pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
            />
          </div>
          <div className="flex gap-1.5 overflow-x-auto pb-1">
            <button
              onClick={() => setSelectedCategory('')}
              className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                !selectedCategory ? 'bg-orange-600 text-white' : 'border bg-card hover:bg-accent'
              }`}
            >
              ທັງໝົດ
            </button>
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                  selectedCategory === cat ? 'bg-orange-600 text-white' : 'border bg-card hover:bg-accent'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Product Grid */}
        <div className="flex-1 overflow-y-auto">
          {filtered.length === 0 ? (
            <div className="flex flex-col items-center py-20 text-muted-foreground">
              <Package className="h-10 w-10 mb-2 opacity-40" />
              <p>ບໍ່ພົບສິນຄ້າ</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
              {filtered.map((product) => (
                <button
                  key={product.id}
                  onClick={() => addToCart(product)}
                  className="flex flex-col rounded-xl border bg-card p-3 text-left shadow-sm transition-colors hover:border-orange-300 hover:bg-orange-50/50 dark:hover:bg-orange-950/20"
                >
                  <div className="mb-2 flex h-12 w-full items-center justify-center rounded-lg bg-orange-50 dark:bg-orange-950/30">
                    <Package className="h-5 w-5 text-orange-500" />
                  </div>
                  <span className="text-sm font-medium leading-tight line-clamp-2">
                    {product.nameLo || product.name}
                  </span>
                  <span className="mt-auto pt-1 text-sm font-bold text-orange-600">
                    {formatLAK(product.price)}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Right: Cart / Payment */}
      <div className="flex w-full flex-col rounded-xl border bg-card shadow-sm lg:w-96">
        {step === 'cart' ? (
          <>
            {/* Cart Header */}
            <div className="border-b px-4 py-3">
              <h2 className="font-bold">ກະຕ່າ ({cart.length})</h2>
            </div>

            {/* Shift Status */}
            <div className="border-b px-4 py-3">
              {activeShift ? (
                <div className="rounded-lg border border-green-300 bg-green-50 px-3 py-2 text-xs dark:border-green-800 dark:bg-green-950">
                  <p className="font-semibold text-green-700 dark:text-green-300">ກະເປີດຢູ່</p>
                  <p className="text-green-700/80 dark:text-green-300/80">
                    ຍອດຂາຍໃນກະ: {formatLAK(activeShift.completedSalesTotal || 0)}
                  </p>
                </div>
              ) : (
                <div className="rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-xs dark:border-red-800 dark:bg-red-950">
                  <p className="font-semibold text-red-700 dark:text-red-300">ຍັງບໍ່ມີກະເປີດ</p>
                  <Link href="/dashboard/shifts" className="mt-1 inline-block font-medium text-red-700 underline dark:text-red-300">
                    ໄປເປີດກະກ່ອນຊຳລະ
                  </Link>
                </div>
              )}
              <div className="mt-2 flex items-center justify-between rounded-lg border bg-background px-3 py-2 text-xs">
                <div>
                  <p className="text-muted-foreground">ພະນັກງານປະຈຳ POS</p>
                  <p className="font-semibold">{activeCashierName || currentUser?.fullName || '—'}</p>
                </div>
                <button
                  onClick={() => setShowPinModal(true)}
                  className="inline-flex items-center gap-1 rounded-md border px-2 py-1 font-medium hover:bg-accent"
                >
                  <KeyRound className="h-3.5 w-3.5" />
                  PIN Login
                </button>
              </div>
            </div>

            {/* Customer */}
            <div className="border-b px-4 py-3">
              <label className="mb-1 block text-xs font-medium text-muted-foreground">
                ລູກຄ້າ (ເບີໂທ / customer ID)
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={customerSearch}
                  onChange={(e) => {
                    setCustomerSearch(e.target.value);
                    if (!e.target.value.trim()) setSelectedCustomer(null);
                  }}
                  placeholder="ໃສ່ເບີໂທ ຫຼື customer ID"
                  className="w-full rounded-lg border bg-background px-3 py-2 pr-20 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
                {selectedCustomer && (
                  <button
                    onClick={clearCustomer}
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md border px-2 py-1 text-xs hover:bg-accent"
                  >
                    ລ້າງ
                  </button>
                )}
              </div>
              {selectedCustomer ? (
                <p className="mt-1 text-xs text-green-600">
                  ເລືອກແລ້ວ: {selectedCustomer.name}
                  {selectedCustomer.phone ? ` (${selectedCustomer.phone})` : ''}
                </p>
              ) : (
                <p className="mt-1 text-xs text-muted-foreground">ບໍ່ໃສ່ = Walk-in customer</p>
              )}

              {!selectedCustomer && customerSearch.trim() && (
                <div className="mt-2 max-h-36 overflow-y-auto rounded-lg border bg-card">
                  {searchingCustomers ? (
                    <p className="px-3 py-2 text-xs text-muted-foreground">ກຳລັງຄົ້ນຫາ...</p>
                  ) : customerResults.length === 0 ? (
                    <div className="px-3 py-2">
                      <p className="text-xs text-muted-foreground">ບໍ່ພົບລູກຄ້າ</p>
                      <button
                        onClick={openCreateCustomerModal}
                        className="mt-2 rounded-md border px-2 py-1 text-xs font-medium hover:bg-accent"
                      >
                        + ສ້າງລູກຄ້າໃໝ່
                      </button>
                    </div>
                  ) : (
                    customerResults.map((customer) => (
                      <button
                        key={customer.id}
                        onClick={() => selectCustomer(customer)}
                        className="block w-full border-b px-3 py-2 text-left text-xs last:border-b-0 hover:bg-accent"
                      >
                        <p className="font-medium">{customer.name}</p>
                        <p className="text-muted-foreground">{customer.phone || customer.id}</p>
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>

            {/* Cart Items */}
            <div className="flex-1 overflow-y-auto px-4 py-2">
              {cart.length === 0 ? (
                <div className="flex flex-col items-center py-16 text-muted-foreground">
                  <Package className="h-8 w-8 mb-2 opacity-40" />
                  <p className="text-sm">ເລືອກສິນຄ້າເພື່ອເລີ່ມ</p>
                </div>
              ) : (
                cart.map((item) => (
                  <div key={item.product.id} className="flex items-center gap-2 border-b py-2.5 last:border-0">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{item.product.nameLo || item.product.name}</p>
                      <p className="text-xs text-muted-foreground">{formatLAK(item.product.price)}</p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => updateQuantity(item.product.id, -1)}
                        className="flex h-7 w-7 items-center justify-center rounded-full border hover:bg-accent"
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <span className="w-6 text-center text-sm font-semibold">{item.quantity}</span>
                      <button
                        onClick={() => updateQuantity(item.product.id, 1)}
                        className="flex h-7 w-7 items-center justify-center rounded-full bg-orange-100 text-orange-600 hover:bg-orange-200 dark:bg-orange-900 dark:hover:bg-orange-800"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                    </div>
                    <span className="w-20 text-right text-sm font-medium">
                      {formatLAK(item.product.price * item.quantity)}
                    </span>
                    <button onClick={() => removeFromCart(item.product.id)} className="text-red-400 hover:text-red-600">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>

            {cart.length === 0 && (
              <div className="border-t p-4">
                <button
                  onClick={() => setShowHeldBills(true)}
                  className="w-full inline-flex items-center justify-center gap-1 rounded-xl border py-2 text-sm font-medium hover:bg-accent"
                >
                  <FolderOpen className="h-4 w-4" />
                  ບິນພັກ ({heldBills.length})
                </button>
              </div>
            )}

            {/* Cart Footer */}
            {cart.length > 0 && (
              <div className="border-t p-4">
                <div className="flex justify-between text-lg font-bold">
                  <span>ລວມ</span>
                  <span className="text-green-600">{formatLAK(subtotal)}</span>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <button
                    onClick={handleHoldBill}
                    className="inline-flex items-center justify-center gap-1 rounded-xl border py-2 text-sm font-medium hover:bg-accent"
                  >
                    <PauseCircle className="h-4 w-4" />
                    ພັກບິນ
                  </button>
                  <button
                    onClick={() => setShowHeldBills(true)}
                    className="inline-flex items-center justify-center gap-1 rounded-xl border py-2 text-sm font-medium hover:bg-accent"
                  >
                    <FolderOpen className="h-4 w-4" />
                    ບິນພັກ ({heldBills.length})
                  </button>
                </div>
                <button
                  onClick={() => {
                    if (!activeShift?.id) {
                      toast.error('ກະລຸນາເປີດກະກ່ອນຊຳລະເງິນ');
                      return;
                    }
                    setStep('payment');
                  }}
                  className="mt-3 w-full rounded-xl bg-orange-600 py-3 font-bold text-white hover:bg-orange-700"
                >
                  ຊຳລະເງິນ
                </button>
              </div>
            )}
          </>
        ) : (
          /* Payment Panel */
          <div className="flex flex-1 flex-col overflow-y-auto">
            <div className="border-b px-4 py-3 flex items-center gap-2">
              <button onClick={() => setStep('cart')} className="text-muted-foreground hover:text-foreground">
                <X className="h-5 w-5" />
              </button>
              <h2 className="font-bold">ຊຳລະເງິນ</h2>
            </div>

            {!activeShift && (
              <div className="mx-4 mt-4 rounded-lg border border-red-300 bg-red-50 p-3 text-xs text-red-700 dark:border-red-800 dark:bg-red-950 dark:text-red-300">
                ບໍ່ສາມາດຊຳລະໄດ້ເນື່ອງຈາກຍັງບໍ່ມີກະເປີດ. ກະລຸນາໄປເປີດກະທີ່ໜ້າ Shifts.
              </div>
            )}
            {!isOnline && (
              <div className="mx-4 mt-4 rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs text-amber-700 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-300">
                ຕອນນີ້ອອຟໄລນ໌: ການຊຳລະເງິນຈະຖືກລັອກຈົນກວ່າຈະກັບມາອອນລາຍ.
              </div>
            )}

            <div className="flex-1 space-y-3 p-4">
              {/* Discount */}
              <div>
                <label className="text-xs font-medium text-muted-foreground">ສ່ວນຫຼຸດ</label>
                <div className="mt-1 flex gap-1.5">
                  <button
                    onClick={() => setDiscountType('fixed')}
                    className={`rounded-lg px-2.5 py-1.5 text-xs font-medium border ${
                      discountType === 'fixed' ? 'bg-orange-50 border-orange-300 text-orange-600' : 'border-border'
                    }`}
                  >
                    ₭
                  </button>
                  <button
                    onClick={() => setDiscountType('percentage')}
                    className={`rounded-lg px-2.5 py-1.5 text-xs font-medium border flex items-center gap-1 ${
                      discountType === 'percentage' ? 'bg-orange-50 border-orange-300 text-orange-600' : 'border-border'
                    }`}
                  >
                    <Percent className="h-3 w-3" /> %
                  </button>
                  <input
                    type="number"
                    value={discountText}
                    onChange={(e) => setDiscountText(e.target.value)}
                    placeholder="0"
                    className="flex-1 rounded-lg border bg-background px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
                  />
                </div>
                {discountAmount > 0 && (
                  <p className="mt-1 text-xs text-red-500">-{formatLAK(discountAmount)}</p>
                )}
              </div>

              {/* Total */}
              <div className="rounded-xl bg-orange-600 p-4 text-white">
                <p className="text-xs text-orange-200">ຍອດຕ້ອງຊຳລະ</p>
                <p className="text-3xl font-bold">{formatLAK(total)}</p>
              </div>

              {/* Payment Method */}
              <div>
                <label className="text-xs font-medium text-muted-foreground">ວິທີຊຳລະ</label>
                <div className="mt-1 flex gap-2">
                  {([
                    { key: 'cash' as PaymentMethod, label: 'ເງິນສົດ', Icon: Banknote },
                    { key: 'qr' as PaymentMethod, label: 'QR', Icon: QrCode },
                    { key: 'card' as PaymentMethod, label: 'ບັດ', Icon: CreditCard },
                  ]).map(({ key, label, Icon }) => (
                    <button
                      key={key}
                      onClick={() => setPaymentMethod(key)}
                      className={`flex-1 flex flex-col items-center gap-1 rounded-xl border py-3 text-xs font-medium transition-colors ${
                        paymentMethod === key
                          ? 'border-orange-400 bg-orange-50 text-orange-600 dark:bg-orange-950'
                          : 'hover:bg-accent'
                      }`}
                    >
                      <Icon className="h-5 w-5" />
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Cash received */}
              {paymentMethod === 'cash' && (
                <div>
                  <label className="text-xs font-medium text-muted-foreground">ເງິນທີ່ໄດ້ຮັບ</label>
                  <input
                    type="number"
                    value={receivedText}
                    onChange={(e) => setReceivedText(e.target.value)}
                    placeholder="ໃສ່ຈຳນວນ..."
                    className="mt-1 w-full rounded-lg border bg-background px-4 py-3 text-center text-lg font-bold focus:outline-none focus:ring-2 focus:ring-orange-500"
                  />
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {QUICK_AMOUNTS.map((amt) => (
                      <button
                        key={amt}
                        onClick={() => setReceivedText(String(amt))}
                        className="rounded-lg border bg-background px-2.5 py-1.5 text-xs font-medium hover:bg-accent"
                      >
                        {formatLAK(amt)}
                      </button>
                    ))}
                    <button
                      onClick={() => setReceivedText(String(total))}
                      className="rounded-lg bg-orange-100 px-2.5 py-1.5 text-xs font-medium text-orange-700 dark:bg-orange-900 dark:text-orange-300"
                    >
                      ພໍດີ
                    </button>
                  </div>
                  {receivedAmount >= total && receivedAmount > 0 && (
                    <div className="mt-2 flex justify-between rounded-lg bg-green-50 p-3 dark:bg-green-950">
                      <span className="text-sm text-green-700 dark:text-green-300">ເງິນທອນ</span>
                      <span className="text-lg font-bold text-green-600">{formatLAK(receivedAmount - total)}</span>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Confirm */}
            <div className="border-t p-4">
              <button
                onClick={handleCheckout}
                disabled={submitting || !activeShift || !isOnline || (paymentMethod === 'cash' && receivedAmount < total)}
                className={`w-full rounded-xl py-3 font-bold text-white transition-colors ${
                  submitting || !activeShift || !isOnline || (paymentMethod === 'cash' && receivedAmount < total)
                    ? 'bg-gray-300 cursor-not-allowed dark:bg-gray-700'
                    : 'bg-green-600 hover:bg-green-700'
                }`}
              >
                {submitting ? (
                  <div className="h-5 w-5 mx-auto animate-spin rounded-full border-2 border-white border-t-transparent" />
                ) : (
                  'ຢືນຢັນການຊຳລະ'
                )}
              </button>
            </div>
          </div>
        )}
      </div>

      {showPinModal && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-sm rounded-xl bg-card p-6 shadow-xl">
            <h3 className="text-lg font-bold">PIN Login</h3>
            <p className="mt-1 text-xs text-muted-foreground">ໃຊ້ PIN ເພື່ອສະຫຼັບພະນັກງານໃນ POS</p>
            <div className="mt-4">
              <label className="mb-1 block text-sm font-medium">PIN</label>
              <input
                type="password"
                value={pinCode}
                maxLength={6}
                onChange={(e) => setPinCode(e.target.value.replace(/\D/g, ''))}
                className="w-full rounded-lg border bg-background px-3 py-2 text-center text-lg tracking-[0.35em] focus:outline-none focus:ring-2 focus:ring-orange-500"
                placeholder="••••"
              />
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                onClick={() => {
                  setShowPinModal(false);
                  setPinCode('');
                }}
                className="rounded-lg border px-4 py-2 text-sm hover:bg-muted"
                disabled={verifyingPin}
              >
                ຍົກເລີກ
              </button>
              <button
                onClick={handleVerifyPin}
                className="rounded-lg bg-orange-600 px-4 py-2 text-sm font-medium text-white hover:bg-orange-700 disabled:opacity-50"
                disabled={verifyingPin}
              >
                {verifyingPin ? 'ກຳລັງກວດ PIN...' : 'ຢືນຢັນ'}
              </button>
            </div>
          </div>
        </div>
      )}

      {showCreateCustomerModal && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-xl bg-card p-6 shadow-xl">
            <h3 className="text-lg font-bold">ສ້າງລູກຄ້າໃໝ່</h3>
            <p className="mt-1 text-xs text-muted-foreground">ເພີ່ມລູກຄ້າແລ້ວເລືອກໃຊ້ໃນບິນນີ້ທັນທີ</p>
            <div className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-sm font-medium">ຊື່ລູກຄ້າ</label>
                <input
                  value={newCustomer.name}
                  onChange={(e) => setNewCustomer({ ...newCustomer, name: e.target.value })}
                  className="w-full rounded-lg border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
                  placeholder="ຊື່ລູກຄ້າ"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium">ເບີໂທ (ບໍ່ບັງຄັບ)</label>
                <input
                  value={newCustomer.phone}
                  onChange={(e) => setNewCustomer({ ...newCustomer, phone: e.target.value })}
                  className="w-full rounded-lg border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
                  placeholder="020xxxxxxxx"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium">ອີເມວ (ບໍ່ບັງຄັບ)</label>
                <input
                  value={newCustomer.email}
                  onChange={(e) => setNewCustomer({ ...newCustomer, email: e.target.value })}
                  className="w-full rounded-lg border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
                  placeholder="customer@example.com"
                />
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                onClick={() => setShowCreateCustomerModal(false)}
                className="rounded-lg border px-4 py-2 text-sm hover:bg-muted"
                disabled={creatingCustomer}
              >
                ຍົກເລີກ
              </button>
              <button
                onClick={handleCreateCustomer}
                className="rounded-lg bg-orange-600 px-4 py-2 text-sm font-medium text-white hover:bg-orange-700 disabled:opacity-50"
                disabled={creatingCustomer}
              >
                {creatingCustomer ? 'ກຳລັງບັນທຶກ...' : 'ບັນທຶກລູກຄ້າ'}
              </button>
            </div>
          </div>
        </div>
      )}

      {showHeldBills && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-lg rounded-xl bg-card p-5 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-bold">ລາຍການບິນພັກ</h3>
              <button onClick={() => setShowHeldBills(false)} className="text-muted-foreground hover:text-foreground">
                <X className="h-5 w-5" />
              </button>
            </div>

            {heldBills.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">ຍັງບໍ່ມີບິນພັກ</p>
            ) : (
              <div className="max-h-[50vh] space-y-2 overflow-y-auto">
                {heldBills.map((bill) => {
                  const billTotal = bill.cart.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
                  return (
                    <div key={bill.id} className="rounded-lg border p-3">
                      <div className="flex items-start justify-between">
                        <div>
                          <p className="font-semibold">{bill.label}</p>
                          <p className="text-xs text-muted-foreground">
                            {bill.cart.length} ລາຍການ • {new Date(bill.createdAt).toLocaleTimeString('lo-LA')}
                          </p>
                          <p className="mt-1 text-sm font-medium text-green-600">{formatLAK(billTotal)}</p>
                        </div>
                        <div className="flex gap-2">
                          <button
                            onClick={() => handleResumeHeldBill(bill.id)}
                            className="rounded-lg bg-orange-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-orange-700"
                          >
                            ເອົາກັບມາ
                          </button>
                          <button
                            onClick={() => handleDeleteHeldBill(bill.id)}
                            className="rounded-lg border px-3 py-1.5 text-xs font-medium hover:bg-accent"
                          >
                            ລຶບ
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

    </div>
  );
}
