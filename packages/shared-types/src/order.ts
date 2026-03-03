import { DiningOption, DiscountType, OrderStatus, PaymentMethod } from './enums';

export interface Order {
  id: string;
  orderNumber: string;
  storeId: string;
  registerId?: string;
  employeeId: string;
  customerId?: string;
  tableId?: string;
  status: OrderStatus;
  diningOption?: DiningOption;
  subtotal: number;
  discountType?: DiscountType;
  discountValue: number;
  discountAmount: number;
  taxAmount: number;
  tipAmount: number;
  total: number;
  note?: string;
  items: OrderItem[];
  payments: OrderPayment[];
  pointsEarned: number;
  pointsRedeemed: number;
  refundedOrderId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface OrderItem {
  id: string;
  orderId: string;
  productId: string;
  variantId?: string;
  productName: string;
  variantName?: string;
  quantity: number;
  unitPrice: number;
  discountType?: DiscountType;
  discountValue: number;
  discountAmount: number;
  taxAmount: number;
  total: number;
  note?: string;
  course?: number;
  modifiers: OrderItemModifier[];
}

export interface OrderItemModifier {
  id: string;
  modifierId: string;
  name: string;
  price: number;
}

export interface OrderPayment {
  id: string;
  orderId: string;
  method: PaymentMethod;
  amount: number;
  receivedAmount?: number;
  changeAmount?: number;
  reference?: string;
  createdAt: string;
}

export interface CreateOrderRequest {
  storeId: string;
  registerId?: string;
  customerId?: string;
  tableId?: string;
  diningOption?: DiningOption;
  items: CreateOrderItemRequest[];
  discountType?: DiscountType;
  discountValue?: number;
  couponCode?: string;
  tipAmount?: number;
  note?: string;
  payments?: CreatePaymentRequest[];
  redeemPoints?: number;
}

export interface CreateOrderItemRequest {
  productId: string;
  variantId?: string;
  quantity: number;
  unitPrice: number;
  modifiers?: Array<{ modifierId: string; name: string; price: number }>;
  discountType?: DiscountType;
  discountValue?: number;
  note?: string;
  course?: number;
}

export interface CreatePaymentRequest {
  method: PaymentMethod;
  amount: number;
  receivedAmount?: number;
  reference?: string;
}

export interface RefundRequest {
  items?: Array<{ orderItemId: string; quantity: number }>;
  reason: string;
  refundMethod: 'cash' | 'original_method';
}

export interface OrderQuery {
  page?: number;
  limit?: number;
  storeId?: string;
  status?: OrderStatus;
  dateFrom?: string;
  dateTo?: string;
  employeeId?: string;
  customerId?: string;
  search?: string;
}
