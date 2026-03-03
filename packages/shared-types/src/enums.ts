// ── Business Types ──
export const BUSINESS_TYPES = ['retail', 'restaurant', 'cafe', 'warehouse', 'other'] as const;
export type BusinessType = (typeof BUSINESS_TYPES)[number];

// ── User Roles ──
export const USER_ROLES = ['owner', 'manager', 'cashier', 'kitchen', 'warehouse'] as const;
export type UserRole = (typeof USER_ROLES)[number];

// ── Order Status ──
export const ORDER_STATUSES = ['open', 'completed', 'refunded', 'voided'] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

// ── Payment Methods ──
export const PAYMENT_METHODS = ['cash', 'bank_transfer', 'qr', 'card', 'credit', 'points'] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

// ── Dining Options ──
export const DINING_OPTIONS = ['dine_in', 'takeaway', 'delivery'] as const;
export type DiningOption = (typeof DINING_OPTIONS)[number];

// ── Product Types ──
export const PRODUCT_TYPES = ['standard', 'composite', 'service'] as const;
export type ProductType = (typeof PRODUCT_TYPES)[number];

// ── Sold By ──
export const SOLD_BY_OPTIONS = ['each', 'weight'] as const;
export type SoldBy = (typeof SOLD_BY_OPTIONS)[number];

// ── Discount Types ──
export const DISCOUNT_TYPES = ['percentage', 'fixed'] as const;
export type DiscountType = (typeof DISCOUNT_TYPES)[number];

// ── Table Status ──
export const TABLE_STATUSES = ['available', 'occupied', 'reserved', 'closed'] as const;
export type TableStatus = (typeof TABLE_STATUSES)[number];

// ── Currencies ──
export const CURRENCIES = ['LAK', 'THB', 'USD'] as const;
export type Currency = (typeof CURRENCIES)[number];

// ── Locales ──
export const LOCALES = ['lo', 'th', 'en'] as const;
export type Locale = (typeof LOCALES)[number];

// ── Tenant Status ──
export const TENANT_STATUSES = ['active', 'suspended', 'deleted'] as const;
export type TenantStatus = (typeof TENANT_STATUSES)[number];

// ── Subscription Plans ──
export const SUBSCRIPTION_PLANS = ['free', 'starter', 'professional', 'enterprise'] as const;
export type SubscriptionPlan = (typeof SUBSCRIPTION_PLANS)[number];

// ── Inventory Adjustment Reasons ──
export const ADJUSTMENT_REASONS = [
  'damaged',
  'lost',
  'stolen',
  'tasting',
  'correction',
  'other',
] as const;
export type AdjustmentReason = (typeof ADJUSTMENT_REASONS)[number];

// ── Purchase Order Status ──
export const PO_STATUSES = ['draft', 'sent', 'partial', 'received', 'cancelled'] as const;
export type POStatus = (typeof PO_STATUSES)[number];

// ── Transfer Status ──
export const TRANSFER_STATUSES = ['draft', 'shipped', 'received', 'cancelled'] as const;
export type TransferStatus = (typeof TRANSFER_STATUSES)[number];
