'use client';

import { useEffect, useState, useCallback } from 'react';
import { toast } from 'sonner';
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
} from 'lucide-react';

import { api } from '@/lib/api';
import { formatLAK } from '@/lib/utils';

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
type CheckoutStep = 'cart' | 'payment' | 'success';

const QUICK_AMOUNTS = [5000, 10000, 20000, 50000, 100000, 200000, 500000];

export default function WebPOSPage() {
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

  const fetchProducts = useCallback(async () => {
    try {
      const res = await api.get('/products', { params: { limit: 200 } });
      const items: Product[] = res.data.data?.items || res.data.data || [];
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
    if (paymentMethod === 'cash' && receivedAmount < total) {
      toast.error('ເງິນບໍ່ພໍ');
      return;
    }

    setSubmitting(true);
    try {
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
      };

      if (discountValue > 0) {
        orderData.discountType = discountType;
        orderData.discountValue = discountValue;
      }

      await api.post('/orders', orderData);
      setChangeAmount(paymentMethod === 'cash' ? receivedAmount - total : 0);
      setStep('success');
    } catch {
      toast.error('ບໍ່ສາມາດສ້າງອໍເດີໄດ້');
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
  };

  if (loading) {
    return (
      <div className="flex h-[80vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-orange-500 border-t-transparent" />
      </div>
    );
  }

  // Success screen
  if (step === 'success') {
    return (
      <div className="flex h-[80vh] flex-col items-center justify-center">
        <div className="rounded-2xl bg-green-50 p-12 text-center dark:bg-green-950">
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
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-[calc(100vh-2rem)] gap-4">
      {/* Left: Products */}
      <div className="flex flex-1 flex-col overflow-hidden">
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
      <div className="flex w-96 flex-col rounded-xl border bg-card shadow-sm">
        {step === 'cart' ? (
          <>
            {/* Cart Header */}
            <div className="border-b px-4 py-3">
              <h2 className="font-bold">ກະຕ່າ ({cart.length})</h2>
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

            {/* Cart Footer */}
            {cart.length > 0 && (
              <div className="border-t p-4">
                <div className="flex justify-between text-lg font-bold">
                  <span>ລວມ</span>
                  <span className="text-green-600">{formatLAK(subtotal)}</span>
                </div>
                <button
                  onClick={() => setStep('payment')}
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
                disabled={submitting || (paymentMethod === 'cash' && receivedAmount < total)}
                className={`w-full rounded-xl py-3 font-bold text-white transition-colors ${
                  submitting || (paymentMethod === 'cash' && receivedAmount < total)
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
    </div>
  );
}
