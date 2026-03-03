# 03 — Database Schema

> ERD, tables, columns, relations, indexes สำหรับ KINSAEP POS  
> ใช้ **Prisma** ORM กับ **PostgreSQL 16**

---

## 1. Schema Strategy

ดู [02-ARCHITECTURE.md → Section 3](./02-ARCHITECTURE.md#3-multi-tenant-architecture) สำหรับ multi-tenant strategy

- **`public` schema** — shared data (tenants, users, subscriptions)
- **`tenant_<uuid>` schema** — business data per tenant (products, orders, inventory, ...)

---

## 2. Entity Relationship Diagram (ERD)

```
┌─────────────────── PUBLIC SCHEMA ───────────────────┐
│                                                      │
│  ┌──────────┐     ┌──────────────┐    ┌───────────┐ │
│  │  Tenant   │──┬─│     User      │    │Subscription│ │
│  │           │  │ │  (all users)  │    │  (billing) │ │
│  └──────────┘  │ └──────────────┘    └───────────┘ │
│                │                                     │
└────────────────┼─────────────────────────────────────┘
                 │
┌────────────────┼── TENANT SCHEMA (per tenant) ──────────────────────┐
│                │                                                     │
│  ┌─────────┐  │                                                     │
│  │  Store   │◄─┘  (1 tenant has many stores)                        │
│  └────┬────┘                                                        │
│       │                                                              │
│       ├──────────────┬──────────────┬──────────────┐                │
│       ▼              ▼              ▼              ▼                │
│  ┌─────────┐   ┌──────────┐  ┌──────────┐  ┌──────────┐           │
│  │Register │   │ Employee │  │  Table    │  │Inventory │           │
│  │  (POS)  │   │ (staff)  │  │(restaurant)│ │ (stock)  │           │
│  └─────────┘   └──────────┘  └──────────┘  └────┬─────┘           │
│                                                   │                 │
│  ┌──────────┐   ┌──────────┐                     │                 │
│  │ Category │◄──│ Product  │◄────────────────────┘                 │
│  └──────────┘   └────┬─────┘                                       │
│                      │                                              │
│              ┌───────┼───────┐                                     │
│              ▼       ▼       ▼                                     │
│        ┌─────────┐ ┌──────┐ ┌──────────────┐                      │
│        │ Variant │ │Image │ │ModifierGroup │                       │
│        │  (SKU)  │ │      │ │  ├─Modifier  │                       │
│        └─────────┘ └──────┘ └──────────────┘                       │
│                                                                     │
│  ┌──────────┐   ┌──────────┐   ┌──────────┐                       │
│  │  Order   │──►│OrderItem │   │ Payment  │                        │
│  │(receipt) │   │(line item)│   │          │                        │
│  └────┬─────┘   └──────────┘   └──────────┘                       │
│       │                                                             │
│       ├──► Customer ──► LoyaltyCard                                │
│       └──► Shift                                                    │
│                                                                     │
│  ┌──────────────┐  ┌───────────────┐  ┌──────────┐                │
│  │PurchaseOrder │  │TransferOrder  │  │ Supplier │                 │
│  │  ├─POItem    │  │  ├─TOItem     │  │          │                 │
│  └──────────────┘  └───────────────┘  └──────────┘                │
│                                                                     │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐                         │
│  │   Tax    │  │ Discount │  │  Coupon   │                         │
│  └──────────┘  └──────────┘  └──────────┘                         │
│                                                                     │
│  ┌──────────┐  ┌──────────────┐                                    │
│  │Notification│ │ ActivityLog  │                                    │
│  └──────────┘  └──────────────┘                                    │
└─────────────────────────────────────────────────────────────────────┘
```

---

## 3. Table Definitions

### 3.1 PUBLIC Schema Tables

#### `tenants`

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | UUID | PK, default uuid_generate_v4() | Tenant ID |
| `name` | VARCHAR(255) | NOT NULL | ชื่อธุรกิจ |
| `slug` | VARCHAR(100) | UNIQUE, NOT NULL | URL-friendly identifier |
| `schema_name` | VARCHAR(100) | UNIQUE, NOT NULL | PostgreSQL schema name |
| `owner_id` | UUID | FK → users.id | เจ้าของธุรกิจ |
| `plan` | ENUM | DEFAULT 'free' | free, standard, professional, enterprise |
| `status` | ENUM | DEFAULT 'active' | active, suspended, cancelled |
| `settings` | JSONB | DEFAULT '{}' | ตั้งค่าทั่วไป (timezone, currency, etc.) |
| `created_at` | TIMESTAMP | DEFAULT NOW() | |
| `updated_at` | TIMESTAMP | DEFAULT NOW() | |

#### `users`

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | UUID | PK | User ID |
| `tenant_id` | UUID | FK → tenants.id, INDEX | สังกัด tenant |
| `email` | VARCHAR(255) | UNIQUE, nullable | อีเมล |
| `phone` | VARCHAR(20) | UNIQUE, nullable | เบอร์โทร |
| `password_hash` | VARCHAR(255) | NOT NULL | รหัสผ่าน (bcrypt/argon2) |
| `full_name` | VARCHAR(255) | NOT NULL | ชื่อเต็ม |
| `avatar_url` | TEXT | nullable | รูปโปรไฟล์ |
| `role` | ENUM | NOT NULL | owner, manager, cashier, kitchen, warehouse |
| `is_active` | BOOLEAN | DEFAULT true | |
| `last_login_at` | TIMESTAMP | nullable | |
| `created_at` | TIMESTAMP | DEFAULT NOW() | |
| `updated_at` | TIMESTAMP | DEFAULT NOW() | |

**Indexes**: `(tenant_id)`, `(email)`, `(phone)`

#### `refresh_tokens`

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | UUID | PK | |
| `user_id` | UUID | FK → users.id | |
| `token_hash` | VARCHAR(255) | UNIQUE, NOT NULL | Hashed refresh token |
| `device_info` | JSONB | nullable | Device name, OS, app version |
| `expires_at` | TIMESTAMP | NOT NULL | วันหมดอายุ |
| `revoked_at` | TIMESTAMP | nullable | ถ้า revoke แล้ว |
| `created_at` | TIMESTAMP | DEFAULT NOW() | |

#### `subscriptions`

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | UUID | PK | |
| `tenant_id` | UUID | FK → tenants.id | |
| `plan` | ENUM | NOT NULL | free, standard, professional, enterprise |
| `status` | ENUM | DEFAULT 'active' | active, past_due, cancelled, trial |
| `current_period_start` | TIMESTAMP | NOT NULL | |
| `current_period_end` | TIMESTAMP | NOT NULL | |
| `cancelled_at` | TIMESTAMP | nullable | |
| `payment_method` | JSONB | nullable | ข้อมูลวิธีจ่าย |
| `created_at` | TIMESTAMP | DEFAULT NOW() | |

---

### 3.2 TENANT Schema Tables

#### `stores`

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | UUID | PK | |
| `name` | VARCHAR(255) | NOT NULL | ชื่อสาขา |
| `code` | VARCHAR(20) | UNIQUE | รหัสสาขา (e.g. "HQ", "BR01") |
| `type` | ENUM | DEFAULT 'retail' | retail, restaurant, cafe, warehouse |
| `address` | TEXT | nullable | ที่อยู่ |
| `phone` | VARCHAR(20) | nullable | |
| `email` | VARCHAR(255) | nullable | |
| `logo_url` | TEXT | nullable | โลโก้สาขา |
| `timezone` | VARCHAR(50) | DEFAULT 'Asia/Vientiane' | |
| `currency` | VARCHAR(3) | DEFAULT 'LAK' | LAK, THB, USD |
| `locale` | VARCHAR(5) | DEFAULT 'lo' | lo, th, en |
| `tax_id` | VARCHAR(50) | nullable | เลขประจำตัวผู้เสียภาษี |
| `settings` | JSONB | DEFAULT '{}' | Store-specific settings |
| `is_active` | BOOLEAN | DEFAULT true | |
| `created_at` | TIMESTAMP | DEFAULT NOW() | |
| `updated_at` | TIMESTAMP | DEFAULT NOW() | |

#### `registers`

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | UUID | PK | |
| `store_id` | UUID | FK → stores.id | |
| `name` | VARCHAR(100) | NOT NULL | ชื่อ register (e.g. "POS 1") |
| `device_id` | VARCHAR(255) | nullable | Device identifier |
| `is_active` | BOOLEAN | DEFAULT true | |
| `created_at` | TIMESTAMP | DEFAULT NOW() | |

#### `employees`

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | UUID | PK | |
| `user_id` | UUID | FK → public.users.id | ลิงค์กับ user account |
| `store_id` | UUID | FK → stores.id | สาขาที่สังกัด |
| `employee_code` | VARCHAR(20) | UNIQUE | รหัสพนักงาน |
| `pin` | VARCHAR(255) | NOT NULL | PIN hash (4-6 digits) |
| `role` | ENUM | NOT NULL | owner, manager, cashier, kitchen, warehouse |
| `permissions` | JSONB | DEFAULT '[]' | สิทธิ์ละเอียด |
| `commission_rate` | DECIMAL(5,2) | DEFAULT 0 | อัตราค่าคอมฯ (%) |
| `hourly_rate` | DECIMAL(12,2) | DEFAULT 0 | ค่าจ้างรายชั่วโมง |
| `is_active` | BOOLEAN | DEFAULT true | |
| `created_at` | TIMESTAMP | DEFAULT NOW() | |
| `updated_at` | TIMESTAMP | DEFAULT NOW() | |

#### `categories`

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | UUID | PK | |
| `name` | VARCHAR(255) | NOT NULL | ชื่อหมวดหมู่ |
| `name_lo` | VARCHAR(255) | nullable | ชื่อภาษาลาว |
| `name_th` | VARCHAR(255) | nullable | ชื่อภาษาไทย |
| `name_en` | VARCHAR(255) | nullable | ชื่อภาษาอังกฤษ |
| `parent_id` | UUID | FK → categories.id, nullable | หมวดหมู่แม่ (สำหรับ nested) |
| `color` | VARCHAR(7) | nullable | สี hex (#FF6B35) |
| `icon` | VARCHAR(50) | nullable | ชื่อ icon (Lucide) |
| `sort_order` | INT | DEFAULT 0 | ลำดับการแสดง |
| `is_active` | BOOLEAN | DEFAULT true | |
| `created_at` | TIMESTAMP | DEFAULT NOW() | |
| `updated_at` | TIMESTAMP | DEFAULT NOW() | |

#### `products`

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | UUID | PK | |
| `name` | VARCHAR(255) | NOT NULL | ชื่อสินค้า |
| `name_lo` | VARCHAR(255) | nullable | |
| `name_th` | VARCHAR(255) | nullable | |
| `name_en` | VARCHAR(255) | nullable | |
| `description` | TEXT | nullable | คำอธิบาย |
| `category_id` | UUID | FK → categories.id, INDEX | |
| `sku` | VARCHAR(100) | UNIQUE, nullable | Stock Keeping Unit |
| `barcode` | VARCHAR(100) | INDEX, nullable | Barcode (EAN-13, Code128) |
| `type` | ENUM | DEFAULT 'standard' | standard, composite, service |
| `price` | DECIMAL(15,2) | NOT NULL | ราคาขาย |
| `cost_price` | DECIMAL(15,2) | DEFAULT 0 | ราคาทุน |
| `tax_id` | UUID | FK → taxes.id, nullable | อัตราภาษี |
| `tax_inclusive` | BOOLEAN | DEFAULT false | ราคารวมภาษีหรือไม่ |
| `track_inventory` | BOOLEAN | DEFAULT true | ติดตาม stock หรือไม่ |
| `sold_by` | ENUM | DEFAULT 'each' | each, weight |
| `image_url` | TEXT | nullable | รูปหลัก |
| `has_variants` | BOOLEAN | DEFAULT false | มี variants หรือไม่ |
| `is_active` | BOOLEAN | DEFAULT true | |
| `sort_order` | INT | DEFAULT 0 | |
| `created_at` | TIMESTAMP | DEFAULT NOW() | |
| `updated_at` | TIMESTAMP | DEFAULT NOW() | |
| `deleted_at` | TIMESTAMP | nullable | Soft delete |

**Indexes**: `(category_id)`, `(sku)`, `(barcode)`, `(deleted_at)`, `(name) GIN trgm` (for search)

#### `product_variants`

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | UUID | PK | |
| `product_id` | UUID | FK → products.id | |
| `name` | VARCHAR(255) | NOT NULL | e.g. "Size L - Red" |
| `sku` | VARCHAR(100) | UNIQUE, nullable | |
| `barcode` | VARCHAR(100) | nullable | |
| `price` | DECIMAL(15,2) | NOT NULL | ราคาของ variant นี้ |
| `cost_price` | DECIMAL(15,2) | DEFAULT 0 | |
| `option_values` | JSONB | NOT NULL | e.g. {"size": "L", "color": "Red"} |
| `image_url` | TEXT | nullable | |
| `is_active` | BOOLEAN | DEFAULT true | |
| `created_at` | TIMESTAMP | DEFAULT NOW() | |

#### `product_images`

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | UUID | PK | |
| `product_id` | UUID | FK → products.id | |
| `url` | TEXT | NOT NULL | Image URL |
| `thumbnail_url` | TEXT | nullable | Thumbnail URL |
| `sort_order` | INT | DEFAULT 0 | |
| `created_at` | TIMESTAMP | DEFAULT NOW() | |

#### `modifier_groups`

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | UUID | PK | |
| `name` | VARCHAR(255) | NOT NULL | e.g. "Toppings", "ระดับความเผ็ด" |
| `name_lo` | VARCHAR(255) | nullable | |
| `name_th` | VARCHAR(255) | nullable | |
| `name_en` | VARCHAR(255) | nullable | |
| `min_selections` | INT | DEFAULT 0 | ขั้นต่ำที่ต้องเลือก |
| `max_selections` | INT | DEFAULT 1 | สูงสุดที่เลือกได้ |
| `is_required` | BOOLEAN | DEFAULT false | |
| `created_at` | TIMESTAMP | DEFAULT NOW() | |

#### `modifiers`

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | UUID | PK | |
| `group_id` | UUID | FK → modifier_groups.id | |
| `name` | VARCHAR(255) | NOT NULL | e.g. "ไข่ดาว" |
| `name_lo` | VARCHAR(255) | nullable | |
| `name_th` | VARCHAR(255) | nullable | |
| `name_en` | VARCHAR(255) | nullable | |
| `price` | DECIMAL(15,2) | DEFAULT 0 | ราคาเพิ่ม |
| `sort_order` | INT | DEFAULT 0 | |
| `is_active` | BOOLEAN | DEFAULT true | |
| `created_at` | TIMESTAMP | DEFAULT NOW() | |

#### `product_modifier_groups` (junction)

| Column | Type | Constraints |
|--------|------|-------------|
| `product_id` | UUID | FK → products.id, PK |
| `modifier_group_id` | UUID | FK → modifier_groups.id, PK |

#### `taxes`

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | UUID | PK | |
| `name` | VARCHAR(100) | NOT NULL | e.g. "VAT 10%" |
| `rate` | DECIMAL(5,2) | NOT NULL | e.g. 10.00 (= 10%) |
| `is_default` | BOOLEAN | DEFAULT false | ภาษีหลัก |
| `is_active` | BOOLEAN | DEFAULT true | |
| `created_at` | TIMESTAMP | DEFAULT NOW() | |

#### `customers`

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | UUID | PK | |
| `code` | VARCHAR(20) | UNIQUE | รหัสลูกค้า (auto-gen) |
| `full_name` | VARCHAR(255) | NOT NULL | |
| `phone` | VARCHAR(20) | INDEX, nullable | |
| `email` | VARCHAR(255) | nullable | |
| `address` | TEXT | nullable | |
| `date_of_birth` | DATE | nullable | วันเกิด (สำหรับ birthday reward) |
| `group` | ENUM | DEFAULT 'retail' | retail, wholesale, vip, employee |
| `notes` | TEXT | nullable | |
| `total_spent` | DECIMAL(15,2) | DEFAULT 0 | ยอดซื้อสะสม |
| `total_visits` | INT | DEFAULT 0 | จำนวนครั้งที่ซื้อ |
| `created_at` | TIMESTAMP | DEFAULT NOW() | |
| `updated_at` | TIMESTAMP | DEFAULT NOW() | |

#### `loyalty_cards`

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | UUID | PK | |
| `customer_id` | UUID | FK → customers.id, UNIQUE | |
| `card_number` | VARCHAR(20) | UNIQUE | เลขบัตร |
| `points_balance` | INT | DEFAULT 0 | แต้มคงเหลือ |
| `total_earned` | INT | DEFAULT 0 | แต้มสะสมทั้งหมด |
| `total_redeemed` | INT | DEFAULT 0 | แต้มที่ใช้ไปแล้ว |
| `tier` | ENUM | DEFAULT 'bronze' | bronze, silver, gold, vip |
| `created_at` | TIMESTAMP | DEFAULT NOW() | |
| `updated_at` | TIMESTAMP | DEFAULT NOW() | |

#### `loyalty_transactions`

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | UUID | PK | |
| `loyalty_card_id` | UUID | FK → loyalty_cards.id | |
| `order_id` | UUID | FK → orders.id, nullable | |
| `type` | ENUM | NOT NULL | earn, redeem, adjust, expire |
| `points` | INT | NOT NULL | จำนวนแต้ม (+/-) |
| `description` | VARCHAR(255) | nullable | |
| `created_at` | TIMESTAMP | DEFAULT NOW() | |

#### `orders`

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | UUID | PK | |
| `order_number` | VARCHAR(20) | UNIQUE, NOT NULL | เลขที่บิล (auto: YYMMDD-XXXX) |
| `store_id` | UUID | FK → stores.id, INDEX | |
| `register_id` | UUID | FK → registers.id, nullable | |
| `employee_id` | UUID | FK → employees.id, INDEX | พนักงานที่ขาย |
| `customer_id` | UUID | FK → customers.id, nullable, INDEX | |
| `table_id` | UUID | FK → tables.id, nullable | โต๊ะ (ร้านอาหาร) |
| `shift_id` | UUID | FK → shifts.id, nullable | กะ |
| `type` | ENUM | DEFAULT 'sale' | sale, refund |
| `dining_option` | ENUM | DEFAULT 'takeaway' | dine_in, takeaway, delivery |
| `status` | ENUM | DEFAULT 'open' | open, completed, refunded, voided |
| `subtotal` | DECIMAL(15,2) | NOT NULL | ยอดก่อนส่วนลด/ภาษี |
| `discount_amount` | DECIMAL(15,2) | DEFAULT 0 | ส่วนลดรวม |
| `discount_type` | ENUM | nullable | percentage, fixed |
| `discount_value` | DECIMAL(15,2) | DEFAULT 0 | ค่าส่วนลด (%, หรือจำนวนเงิน) |
| `tax_amount` | DECIMAL(15,2) | DEFAULT 0 | ภาษีรวม |
| `tip_amount` | DECIMAL(15,2) | DEFAULT 0 | ทิป |
| `total` | DECIMAL(15,2) | NOT NULL | ยอดรวมสุทธิ |
| `note` | TEXT | nullable | หมายเหตุ |
| `refund_reason` | TEXT | nullable | เหตุผลการคืนเงิน |
| `original_order_id` | UUID | FK → orders.id, nullable | ถ้าเป็น refund: อ้างอิงบิลเดิม |
| `points_earned` | INT | DEFAULT 0 | แต้มที่ได้รับ |
| `points_redeemed` | INT | DEFAULT 0 | แต้มที่ใช้ |
| `completed_at` | TIMESTAMP | nullable | |
| `created_at` | TIMESTAMP | DEFAULT NOW(), INDEX | |
| `updated_at` | TIMESTAMP | DEFAULT NOW() | |

**Indexes**: `(store_id, created_at)`, `(employee_id)`, `(customer_id)`, `(status)`, `(order_number)`

#### `order_items`

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | UUID | PK | |
| `order_id` | UUID | FK → orders.id | |
| `product_id` | UUID | FK → products.id | |
| `variant_id` | UUID | FK → product_variants.id, nullable | |
| `name` | VARCHAR(255) | NOT NULL | ชื่อสินค้า (snapshot ณ เวลาขาย) |
| `quantity` | DECIMAL(10,3) | NOT NULL | จำนวน (รองรับน้ำหนัก) |
| `unit_price` | DECIMAL(15,2) | NOT NULL | ราคาต่อหน่วย |
| `cost_price` | DECIMAL(15,2) | DEFAULT 0 | ต้นทุนต่อหน่วย |
| `discount_amount` | DECIMAL(15,2) | DEFAULT 0 | ส่วนลดรายการ |
| `tax_amount` | DECIMAL(15,2) | DEFAULT 0 | ภาษีรายการ |
| `total` | DECIMAL(15,2) | NOT NULL | ยอดรวมรายการ |
| `modifiers` | JSONB | DEFAULT '[]' | [{name, price}] snapshot |
| `note` | VARCHAR(255) | nullable | หมายเหตุ (e.g. "ไม่ใส่ผักชี") |
| `course` | INT | DEFAULT 1 | ลำดับ course (ร้านอาหาร) |
| `kitchen_status` | ENUM | DEFAULT 'pending' | pending, preparing, ready, served |
| `kitchen_station` | VARCHAR(50) | nullable | ครัวที่รับผิดชอบ |
| `created_at` | TIMESTAMP | DEFAULT NOW() | |

#### `payments`

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | UUID | PK | |
| `order_id` | UUID | FK → orders.id | |
| `method` | ENUM | NOT NULL | cash, bank_transfer, qr, card, credit, points |
| `amount` | DECIMAL(15,2) | NOT NULL | จำนวนเงินที่จ่าย |
| `received_amount` | DECIMAL(15,2) | DEFAULT 0 | เงินที่รับมา (สำหรับเงินสด) |
| `change_amount` | DECIMAL(15,2) | DEFAULT 0 | เงินทอน |
| `reference` | VARCHAR(255) | nullable | เลขอ้างอิง (transfer, card) |
| `status` | ENUM | DEFAULT 'completed' | pending, completed, refunded |
| `created_at` | TIMESTAMP | DEFAULT NOW() | |

#### `shifts`

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | UUID | PK | |
| `store_id` | UUID | FK → stores.id | |
| `register_id` | UUID | FK → registers.id | |
| `employee_id` | UUID | FK → employees.id | |
| `status` | ENUM | DEFAULT 'open' | open, closed |
| `opening_amount` | DECIMAL(15,2) | DEFAULT 0 | เงินเปิดกะ |
| `closing_amount` | DECIMAL(15,2) | nullable | เงินปิดกะ |
| `expected_amount` | DECIMAL(15,2) | nullable | เงินที่ควรจะมี (คำนวณ) |
| `difference` | DECIMAL(15,2) | nullable | ส่วนต่าง |
| `total_sales` | DECIMAL(15,2) | DEFAULT 0 | ยอดขายในกะ |
| `total_refunds` | DECIMAL(15,2) | DEFAULT 0 | ยอดคืนเงินในกะ |
| `total_orders` | INT | DEFAULT 0 | จำนวนบิล |
| `cash_in` | DECIMAL(15,2) | DEFAULT 0 | เงินนำเข้า |
| `cash_out` | DECIMAL(15,2) | DEFAULT 0 | เงินนำออก |
| `opened_at` | TIMESTAMP | DEFAULT NOW() | |
| `closed_at` | TIMESTAMP | nullable | |
| `note` | TEXT | nullable | |

#### `cash_entries`

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | UUID | PK | |
| `shift_id` | UUID | FK → shifts.id | |
| `type` | ENUM | NOT NULL | cash_in, cash_out |
| `amount` | DECIMAL(15,2) | NOT NULL | |
| `reason` | VARCHAR(255) | NOT NULL | |
| `employee_id` | UUID | FK → employees.id | |
| `created_at` | TIMESTAMP | DEFAULT NOW() | |

#### `inventory`

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | UUID | PK | |
| `product_id` | UUID | FK → products.id | |
| `variant_id` | UUID | FK → product_variants.id, nullable | |
| `store_id` | UUID | FK → stores.id | |
| `quantity` | DECIMAL(10,3) | DEFAULT 0 | จำนวนคงเหลือ |
| `low_stock_threshold` | DECIMAL(10,3) | DEFAULT 0 | จุด reorder |
| `updated_at` | TIMESTAMP | DEFAULT NOW() | |

**Indexes**: `(product_id, store_id)` UNIQUE, `(variant_id, store_id)`

#### `inventory_movements`

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | UUID | PK | |
| `inventory_id` | UUID | FK → inventory.id | |
| `type` | ENUM | NOT NULL | sale, refund, adjustment, purchase, transfer_in, transfer_out, production |
| `quantity_change` | DECIMAL(10,3) | NOT NULL | +/- |
| `quantity_before` | DECIMAL(10,3) | NOT NULL | |
| `quantity_after` | DECIMAL(10,3) | NOT NULL | |
| `reference_type` | VARCHAR(50) | nullable | order, purchase_order, transfer, adjustment |
| `reference_id` | UUID | nullable | ID ของ reference |
| `note` | TEXT | nullable | |
| `employee_id` | UUID | FK → employees.id | |
| `created_at` | TIMESTAMP | DEFAULT NOW(), INDEX | |

#### `suppliers`

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | UUID | PK | |
| `name` | VARCHAR(255) | NOT NULL | ชื่อ supplier |
| `contact_name` | VARCHAR(255) | nullable | |
| `phone` | VARCHAR(20) | nullable | |
| `email` | VARCHAR(255) | nullable | |
| `address` | TEXT | nullable | |
| `notes` | TEXT | nullable | |
| `is_active` | BOOLEAN | DEFAULT true | |
| `created_at` | TIMESTAMP | DEFAULT NOW() | |
| `updated_at` | TIMESTAMP | DEFAULT NOW() | |

#### `purchase_orders`

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | UUID | PK | |
| `po_number` | VARCHAR(20) | UNIQUE, NOT NULL | |
| `supplier_id` | UUID | FK → suppliers.id | |
| `store_id` | UUID | FK → stores.id | ร้าน/โกดังที่รับสินค้า |
| `status` | ENUM | DEFAULT 'draft' | draft, sent, partial, received, cancelled |
| `total` | DECIMAL(15,2) | DEFAULT 0 | |
| `note` | TEXT | nullable | |
| `expected_date` | DATE | nullable | วันที่คาดว่าจะรับ |
| `received_at` | TIMESTAMP | nullable | |
| `created_by` | UUID | FK → employees.id | |
| `created_at` | TIMESTAMP | DEFAULT NOW() | |
| `updated_at` | TIMESTAMP | DEFAULT NOW() | |

#### `purchase_order_items`

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | UUID | PK | |
| `purchase_order_id` | UUID | FK → purchase_orders.id | |
| `product_id` | UUID | FK → products.id | |
| `variant_id` | UUID | FK → product_variants.id, nullable | |
| `quantity_ordered` | DECIMAL(10,3) | NOT NULL | จำนวนที่สั่ง |
| `quantity_received` | DECIMAL(10,3) | DEFAULT 0 | จำนวนที่รับ |
| `unit_cost` | DECIMAL(15,2) | NOT NULL | ราคาต่อหน่วย |
| `total` | DECIMAL(15,2) | NOT NULL | |
| `created_at` | TIMESTAMP | DEFAULT NOW() | |

#### `transfer_orders`

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | UUID | PK | |
| `transfer_number` | VARCHAR(20) | UNIQUE, NOT NULL | |
| `from_store_id` | UUID | FK → stores.id | สาขาต้นทาง |
| `to_store_id` | UUID | FK → stores.id | สาขาปลายทาง |
| `status` | ENUM | DEFAULT 'draft' | draft, shipped, received, cancelled |
| `note` | TEXT | nullable | |
| `shipped_at` | TIMESTAMP | nullable | |
| `received_at` | TIMESTAMP | nullable | |
| `created_by` | UUID | FK → employees.id | |
| `created_at` | TIMESTAMP | DEFAULT NOW() | |
| `updated_at` | TIMESTAMP | DEFAULT NOW() | |

#### `transfer_order_items`

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | UUID | PK | |
| `transfer_order_id` | UUID | FK → transfer_orders.id | |
| `product_id` | UUID | FK → products.id | |
| `variant_id` | UUID | FK → product_variants.id, nullable | |
| `quantity` | DECIMAL(10,3) | NOT NULL | จำนวนที่โอน |
| `created_at` | TIMESTAMP | DEFAULT NOW() | |

#### `inventory_counts`

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | UUID | PK | |
| `store_id` | UUID | FK → stores.id | |
| `status` | ENUM | DEFAULT 'in_progress' | in_progress, completed, cancelled |
| `created_by` | UUID | FK → employees.id | |
| `completed_at` | TIMESTAMP | nullable | |
| `created_at` | TIMESTAMP | DEFAULT NOW() | |

#### `inventory_count_items`

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | UUID | PK | |
| `inventory_count_id` | UUID | FK → inventory_counts.id | |
| `product_id` | UUID | FK → products.id | |
| `variant_id` | UUID | FK → product_variants.id, nullable | |
| `system_quantity` | DECIMAL(10,3) | NOT NULL | จำนวนในระบบ |
| `counted_quantity` | DECIMAL(10,3) | nullable | จำนวนที่นับได้ |
| `difference` | DECIMAL(10,3) | nullable | ส่วนต่าง |
| `created_at` | TIMESTAMP | DEFAULT NOW() | |

#### `bill_of_materials` (composite/recipe items)

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | UUID | PK | |
| `product_id` | UUID | FK → products.id | สินค้าที่ผลิต |
| `component_product_id` | UUID | FK → products.id | วัตถุดิบ |
| `component_variant_id` | UUID | FK → product_variants.id, nullable | |
| `quantity` | DECIMAL(10,3) | NOT NULL | จำนวนที่ใช้ |
| `unit` | VARCHAR(20) | DEFAULT 'each' | หน่วย (g, ml, each) |

#### `tables` (restaurant)

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | UUID | PK | |
| `store_id` | UUID | FK → stores.id | |
| `name` | VARCHAR(50) | NOT NULL | ชื่อโต๊ะ (e.g. "T1", "VIP-3") |
| `section` | VARCHAR(50) | nullable | โซน (ในร้าน, นอกร้าน) |
| `capacity` | INT | DEFAULT 4 | จำนวนที่นั่ง |
| `status` | ENUM | DEFAULT 'available' | available, occupied, reserved, dirty |
| `position_x` | INT | DEFAULT 0 | ตำแหน่ง X (สำหรับ map) |
| `position_y` | INT | DEFAULT 0 | ตำแหน่ง Y |
| `shape` | ENUM | DEFAULT 'square' | square, round, rectangle |
| `sort_order` | INT | DEFAULT 0 | |
| `is_active` | BOOLEAN | DEFAULT true | |
| `created_at` | TIMESTAMP | DEFAULT NOW() | |

#### `reservations`

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | UUID | PK | |
| `table_id` | UUID | FK → tables.id | |
| `customer_id` | UUID | FK → customers.id, nullable | |
| `customer_name` | VARCHAR(255) | NOT NULL | |
| `customer_phone` | VARCHAR(20) | nullable | |
| `party_size` | INT | NOT NULL | จำนวนคน |
| `reserved_at` | TIMESTAMP | NOT NULL | วัน-เวลาที่จอง |
| `duration_minutes` | INT | DEFAULT 120 | ระยะเวลา |
| `status` | ENUM | DEFAULT 'confirmed' | confirmed, seated, completed, no_show, cancelled |
| `note` | TEXT | nullable | |
| `created_at` | TIMESTAMP | DEFAULT NOW() | |

#### `discounts`

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | UUID | PK | |
| `name` | VARCHAR(255) | NOT NULL | |
| `type` | ENUM | NOT NULL | percentage, fixed |
| `value` | DECIMAL(15,2) | NOT NULL | ค่าส่วนลด |
| `scope` | ENUM | DEFAULT 'order' | order, item |
| `min_order_amount` | DECIMAL(15,2) | DEFAULT 0 | ยอดขั้นต่ำ |
| `is_active` | BOOLEAN | DEFAULT true | |
| `created_at` | TIMESTAMP | DEFAULT NOW() | |

#### `coupons`

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | UUID | PK | |
| `code` | VARCHAR(50) | UNIQUE, NOT NULL | รหัสคูปอง |
| `discount_id` | UUID | FK → discounts.id | |
| `usage_limit` | INT | nullable | จำนวนครั้งที่ใช้ได้ |
| `used_count` | INT | DEFAULT 0 | จำนวนครั้งที่ใช้แล้ว |
| `valid_from` | TIMESTAMP | nullable | |
| `valid_until` | TIMESTAMP | nullable | |
| `is_active` | BOOLEAN | DEFAULT true | |
| `created_at` | TIMESTAMP | DEFAULT NOW() | |

#### `time_entries` (employee clock in/out)

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | UUID | PK | |
| `employee_id` | UUID | FK → employees.id | |
| `store_id` | UUID | FK → stores.id | |
| `clock_in` | TIMESTAMP | NOT NULL | เวลาเข้างาน |
| `clock_out` | TIMESTAMP | nullable | เวลาออกงาน |
| `hours_worked` | DECIMAL(5,2) | nullable | ชั่วโมงทำงาน (คำนวณ) |
| `note` | TEXT | nullable | |
| `created_at` | TIMESTAMP | DEFAULT NOW() | |

#### `activity_logs`

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | UUID | PK | |
| `employee_id` | UUID | FK → employees.id, nullable | |
| `action` | VARCHAR(50) | NOT NULL, INDEX | e.g. "product.create", "order.refund" |
| `entity_type` | VARCHAR(50) | NOT NULL | e.g. "Product", "Order" |
| `entity_id` | UUID | nullable | ID ของ entity ที่เกี่ยวข้อง |
| `details` | JSONB | DEFAULT '{}' | รายละเอียด (before/after) |
| `ip_address` | VARCHAR(45) | nullable | |
| `created_at` | TIMESTAMP | DEFAULT NOW(), INDEX | |

#### `notifications`

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | UUID | PK | |
| `type` | VARCHAR(50) | NOT NULL | low_stock, daily_summary, new_order, etc. |
| `title` | VARCHAR(255) | NOT NULL | |
| `body` | TEXT | NOT NULL | |
| `data` | JSONB | DEFAULT '{}' | payload สำหรับ deep link |
| `is_read` | BOOLEAN | DEFAULT false | |
| `created_at` | TIMESTAMP | DEFAULT NOW() | |

#### `receipt_settings`

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | UUID | PK | |
| `store_id` | UUID | FK → stores.id, UNIQUE | |
| `header_text` | TEXT | nullable | ข้อความหัวใบเสร็จ |
| `footer_text` | TEXT | nullable | ข้อความท้ายใบเสร็จ |
| `show_logo` | BOOLEAN | DEFAULT true | |
| `show_store_name` | BOOLEAN | DEFAULT true | |
| `show_store_address` | BOOLEAN | DEFAULT true | |
| `show_store_phone` | BOOLEAN | DEFAULT true | |
| `show_tax_id` | BOOLEAN | DEFAULT false | |
| `show_cashier_name` | BOOLEAN | DEFAULT true | |
| `paper_size` | ENUM | DEFAULT '80mm' | 58mm, 80mm |
| `updated_at` | TIMESTAMP | DEFAULT NOW() | |

#### `loyalty_settings`

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | UUID | PK | |
| `is_enabled` | BOOLEAN | DEFAULT false | |
| `points_per_currency` | DECIMAL(10,4) | DEFAULT 0.01 | แต้มต่อ 1 หน่วยเงิน |
| `points_value` | DECIMAL(15,2) | DEFAULT 1 | มูลค่าต่อ 1 แต้ม (สกุลเงิน) |
| `min_redeem_points` | INT | DEFAULT 100 | แต้มขั้นต่ำที่แลกได้ |
| `points_expiry_days` | INT | DEFAULT 365 | แต้มหมดอายุ (วัน) |
| `silver_threshold` | INT | DEFAULT 500 | แต้มเลื่อนขั้น Silver |
| `gold_threshold` | INT | DEFAULT 2000 | Gold |
| `vip_threshold` | INT | DEFAULT 5000 | VIP |
| `updated_at` | TIMESTAMP | DEFAULT NOW() | |

---

## 4. Prisma Schema Reference

ไฟล์ `prisma/schema.prisma` จะถูกสร้างตาม table definitions ด้านบน

```prisma
// ตัวอย่าง snippet — ดู full schema ใน prisma/schema.prisma

generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

model Tenant {
  id          String   @id @default(uuid())
  name        String
  slug        String   @unique
  schemaName  String   @unique @map("schema_name")
  ownerId     String   @map("owner_id")
  plan        Plan     @default(FREE)
  status      TenantStatus @default(ACTIVE)
  settings    Json     @default("{}")
  createdAt   DateTime @default(now()) @map("created_at")
  updatedAt   DateTime @updatedAt @map("updated_at")

  owner       User     @relation(fields: [ownerId], references: [id])
  users       User[]   @relation("TenantUsers")

  @@map("tenants")
}

model Product {
  id             String    @id @default(uuid())
  name           String
  nameLo         String?   @map("name_lo")
  nameTh         String?   @map("name_th")
  nameEn         String?   @map("name_en")
  description    String?
  categoryId     String?   @map("category_id")
  sku            String?   @unique
  barcode        String?
  type           ProductType @default(STANDARD)
  price          Decimal   @db.Decimal(15, 2)
  costPrice      Decimal   @default(0) @map("cost_price") @db.Decimal(15, 2)
  taxId          String?   @map("tax_id")
  taxInclusive   Boolean   @default(false) @map("tax_inclusive")
  trackInventory Boolean   @default(true) @map("track_inventory")
  soldBy         SoldBy    @default(EACH) @map("sold_by")
  imageUrl       String?   @map("image_url")
  hasVariants    Boolean   @default(false) @map("has_variants")
  isActive       Boolean   @default(true) @map("is_active")
  sortOrder      Int       @default(0) @map("sort_order")
  createdAt      DateTime  @default(now()) @map("created_at")
  updatedAt      DateTime  @updatedAt @map("updated_at")
  deletedAt      DateTime? @map("deleted_at")

  category       Category? @relation(fields: [categoryId], references: [id])
  tax            Tax?      @relation(fields: [taxId], references: [id])
  variants       ProductVariant[]
  images         ProductImage[]
  orderItems     OrderItem[]
  inventory      Inventory[]

  @@index([categoryId])
  @@index([barcode])
  @@index([deletedAt])
  @@map("products")
}

// ... ดูเพิ่มเติมใน prisma/schema.prisma
```

---

## 5. Indexing Strategy

### 5.1 Primary Indexes (Auto)
ทุกตาราง PK (`id`) มี index อัตโนมัติ

### 5.2 Foreign Key Indexes
ทุก FK column ต้องมี index (Prisma สร้างให้อัตโนมัติ)

### 5.3 Business Logic Indexes

| Table | Index | Purpose |
|-------|-------|---------|
| `orders` | `(store_id, created_at DESC)` | Query orders by store + date |
| `orders` | `(status)` | Filter open/completed orders |
| `orders` | `(order_number)` | Search by receipt number |
| `order_items` | `(order_id)` | Get items for an order |
| `products` | `(barcode)` | Barcode lookup |
| `products` | `(name) GIN trgm` | Fuzzy name search |
| `inventory` | `(product_id, store_id) UNIQUE` | Stock per product per store |
| `inventory_movements` | `(inventory_id, created_at)` | Stock history |
| `customers` | `(phone)` | Phone lookup |
| `activity_logs` | `(action, created_at)` | Activity search |

### 5.4 Partial Indexes

```sql
-- Only index active products
CREATE INDEX idx_products_active ON products(name) WHERE deleted_at IS NULL;

-- Only index open orders
CREATE INDEX idx_orders_open ON orders(store_id, created_at) WHERE status = 'open';
```

---

## 6. Data Migration Strategy

### 6.1 Migration Naming Convention

```
YYYYMMDDHHMMSS_description_of_change

Examples:
20260301120000_initial_schema
20260315140000_add_loyalty_tables
20260401100000_add_expiry_date_to_inventory
```

### 6.2 Migration Commands

```bash
# สร้าง migration ใหม่
pnpm prisma migrate dev --name add_loyalty_tables

# ดูสถานะ migration
pnpm prisma migrate status

# Apply migrations (production)
pnpm prisma migrate deploy

# Reset database (⚠️ dev only!)
pnpm prisma migrate reset
```

### 6.3 Multi-Tenant Migration

เมื่อเพิ่ม table/column ใหม่ ต้อง migrate ทุก tenant schema:

```typescript
// server/src/prisma/multi-tenant-migrate.ts
async function migrateAllTenants() {
  const tenants = await prisma.tenant.findMany();
  for (const tenant of tenants) {
    await prisma.$executeRawUnsafe(
      `SET search_path TO ${tenant.schemaName}`
    );
    // Run migration SQL
  }
}
```

---

> 📖 **เอกสารที่เกี่ยวข้อง:**
> - [02-ARCHITECTURE.md](./02-ARCHITECTURE.md) — สถาปัตยกรรมระบบ
> - [04-API-DESIGN.md](./04-API-DESIGN.md) — API endpoints
> - [06-DEVELOPMENT-GUIDE.md](./06-DEVELOPMENT-GUIDE.md) — วิธี run migrations
