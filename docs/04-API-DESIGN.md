# 04 — API Design

> REST API endpoints ทั้งหมดสำหรับ KINSAEP POS  
> Base URL: `https://api.kinsaep.com/v1`

---

## 1. API Conventions

### 1.1 Base URL & Versioning

```
Production:  https://api.kinsaep.com/v1
Staging:     https://staging-api.kinsaep.com/v1
Local:       http://localhost:3001/v1
```

### 1.2 HTTP Methods

| Method | Usage |
|--------|-------|
| `GET` | ดึงข้อมูล (ไม่เปลี่ยนแปลง state) |
| `POST` | สร้างข้อมูลใหม่ หรือ custom action |
| `PATCH` | อัพเดทข้อมูลบางส่วน |
| `DELETE` | ลบข้อมูล (soft delete) |

### 1.3 Authentication

ทุก request (ยกเว้น auth endpoints) ต้องมี header:

```
Authorization: Bearer <access_token>
```

### 1.4 Response Format

```json
// ✅ Success (single item)
{
  "success": true,
  "data": {
    "id": "uuid",
    "name": "ເບຍລາວ",
    ...
  }
}

// ✅ Success (list with pagination)
{
  "success": true,
  "data": [ ... ],
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 150,
    "totalPages": 8
  }
}

// ❌ Error
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid input data",
    "details": [
      { "field": "price", "message": "Price must be positive" }
    ]
  }
}
```

### 1.5 Pagination

```
GET /products?page=1&limit=20&sort=name&order=asc
```

| Param | Default | Description |
|-------|---------|------------|
| `page` | 1 | หน้าที่ |
| `limit` | 20 | จำนวนต่อหน้า (max: 100) |
| `sort` | created_at | คอลัมน์ที่ sort |
| `order` | desc | asc หรือ desc |

### 1.6 Filtering

```
GET /products?category_id=uuid&is_active=true&search=ເບຍ
GET /orders?status=completed&date_from=2026-03-01&date_to=2026-03-31
```

### 1.7 Error Codes

| HTTP Status | Code | Description |
|-------------|------|-------------|
| 400 | `VALIDATION_ERROR` | ข้อมูลไม่ถูกต้อง |
| 401 | `UNAUTHORIZED` | ไม่ได้ login หรือ token หมดอายุ |
| 403 | `FORBIDDEN` | ไม่มีสิทธิ์ |
| 404 | `NOT_FOUND` | ไม่พบข้อมูล |
| 409 | `CONFLICT` | ข้อมูลซ้ำ (e.g. duplicate SKU) |
| 422 | `UNPROCESSABLE` | Logic error (e.g. insufficient stock) |
| 429 | `RATE_LIMITED` | Request มากเกินไป |
| 500 | `INTERNAL_ERROR` | Server error |

### 1.8 Rate Limiting

| Endpoint Group | Limit |
|---------------|-------|
| Auth (login, register) | 10 requests/minute |
| General API | 100 requests/minute |
| File Upload | 20 requests/minute |
| Reports | 30 requests/minute |

---

## 2. Auth Module

### 2.1 Register

```
POST /v1/auth/register
```

สร้าง tenant + user + store ใหม่

**Request:**
```json
{
  "fullName": "ສົມຈິດ ແສງສະຫວ່າງ",
  "phone": "+8562012345678",
  "email": "somjit@example.com",        // optional
  "password": "SecureP@ss123",
  "businessName": "ຮ້ານກິນແຊບ",
  "businessType": "restaurant",           // retail, restaurant, cafe, warehouse
  "storeName": "ສາຂາຕົ້ນຕານ",
  "currency": "LAK",                      // LAK, THB, USD
  "locale": "lo"                           // lo, th, en
}
```

**Response (201):**
```json
{
  "success": true,
  "data": {
    "user": {
      "id": "uuid",
      "fullName": "ສົມຈິດ ແສງສະຫວ່າງ",
      "phone": "+8562012345678",
      "role": "owner"
    },
    "tenant": {
      "id": "uuid",
      "name": "ຮ້ານກິນແຊບ",
      "slug": "han-kin-saep"
    },
    "store": {
      "id": "uuid",
      "name": "ສາຂາຕົ້ນຕານ"
    },
    "accessToken": "eyJhbG...",
    "refreshToken": "dGhpcyBpcyBhIH..."
  }
}
```

### 2.2 Login

```
POST /v1/auth/login
```

**Request:**
```json
{
  "phone": "+8562012345678",    // phone OR email
  "password": "SecureP@ss123"
}
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "user": { "id": "uuid", "fullName": "...", "role": "owner" },
    "tenant": { "id": "uuid", "name": "ຮ້ານກິນແຊບ" },
    "stores": [
      { "id": "uuid", "name": "ສາຂາຕົ້ນຕານ", "type": "restaurant" }
    ],
    "accessToken": "eyJhbG...",
    "refreshToken": "dGhpcyBpcyBhIH..."
  }
}
```

### 2.3 Send OTP

```
POST /v1/auth/otp/send
```

**Request:**
```json
{
  "phone": "+8562012345678",
  "purpose": "login"            // login, register, reset_password
}
```

### 2.4 Verify OTP

```
POST /v1/auth/otp/verify
```

**Request:**
```json
{
  "phone": "+8562012345678",
  "code": "123456",
  "purpose": "login"
}
```

### 2.5 Refresh Token

```
POST /v1/auth/refresh
```

**Request:**
```json
{
  "refreshToken": "dGhpcyBpcyBhIH..."
}
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "accessToken": "new_access_token",
    "refreshToken": "new_refresh_token"
  }
}
```

### 2.6 Verify PIN (Employee)

```
POST /v1/auth/pin/verify
```

**Request:**
```json
{
  "pin": "1234",
  "storeId": "uuid"
}
```

### 2.7 Logout

```
POST /v1/auth/logout
```

**Request:**
```json
{
  "refreshToken": "dGhpcyBpcyBhIH..."
}
```

### 2.8 Change Password

```
POST /v1/auth/change-password
```

**Request:**
```json
{
  "currentPassword": "OldP@ss123",
  "newPassword": "NewP@ss456"
}
```

---

## 3. Product Module

### 3.1 List Products

```
GET /v1/products
```

**Query params:**
```
?page=1&limit=20
&search=ເບຍ                       // ค้นหาชื่อ/SKU/barcode
&category_id=uuid                  // กรองหมวดหมู่
&is_active=true                    // กรองสถานะ
&type=standard                     // standard, composite, service
&sort=name&order=asc               // เรียงลำดับ
&store_id=uuid                     // ดู stock ของร้านนี้ (include inventory)
```

**Response (200):**
```json
{
  "success": true,
  "data": [
    {
      "id": "uuid",
      "name": "ເບຍລາວ",
      "nameLo": "ເບຍລາວ",
      "nameTh": "เบียร์ลาว",
      "nameEn": "Beerlao",
      "category": { "id": "uuid", "name": "ເຄື່ອງດື່ມ" },
      "sku": "BL-001",
      "barcode": "8851234567890",
      "price": 15000,
      "costPrice": 10000,
      "imageUrl": "https://cdn.kinsaep.com/...",
      "hasVariants": true,
      "variants": [
        { "id": "uuid", "name": "330ml", "price": 15000, "sku": "BL-330" },
        { "id": "uuid", "name": "640ml", "price": 25000, "sku": "BL-640" }
      ],
      "inventory": { "quantity": 48, "lowStockThreshold": 10 },
      "isActive": true
    }
  ],
  "meta": { "page": 1, "limit": 20, "total": 150, "totalPages": 8 }
}
```

### 3.2 Get Product

```
GET /v1/products/:id
```

### 3.3 Create Product

```
POST /v1/products
```

**Required permission:** `manage_products`

**Request (multipart/form-data OR JSON):**
```json
{
  "name": "ສົ້ມຕຳ",
  "nameLo": "ສົ້ມຕຳ",
  "nameTh": "ส้มตำ",
  "nameEn": "Papaya Salad",
  "categoryId": "uuid",
  "sku": "ST-001",
  "barcode": "8851234567891",
  "type": "composite",
  "price": 20000,
  "costPrice": 8000,
  "taxId": "uuid",
  "taxInclusive": false,
  "trackInventory": true,
  "soldBy": "each",
  "hasVariants": false,
  "modifierGroupIds": ["uuid", "uuid"],
  "billOfMaterials": [
    { "componentProductId": "uuid", "quantity": 200, "unit": "g" },
    { "componentProductId": "uuid", "quantity": 5, "unit": "each" }
  ]
}
```

### 3.4 Update Product

```
PATCH /v1/products/:id
```

**Request:** (partial update — send only changed fields)
```json
{
  "price": 25000,
  "isActive": false
}
```

### 3.5 Delete Product

```
DELETE /v1/products/:id
```

Soft delete — sets `deleted_at` timestamp.

### 3.6 Import Products

```
POST /v1/products/import
Content-Type: multipart/form-data
```

**Request:** Upload CSV/Excel file

**Response:**
```json
{
  "success": true,
  "data": {
    "imported": 95,
    "skipped": 3,
    "errors": [
      { "row": 12, "error": "Duplicate SKU: BL-001" }
    ]
  }
}
```

### 3.7 Export Products

```
GET /v1/products/export?format=csv
```

Returns downloadable CSV/Excel file.

---

## 4. Category Module

```
GET    /v1/categories                   // List all (tree structure)
POST   /v1/categories                   // Create
PATCH  /v1/categories/:id               // Update
DELETE /v1/categories/:id               // Delete
PATCH  /v1/categories/reorder           // Reorder (batch)
```

**Create request:**
```json
{
  "name": "ເຄື່ອງດື່ມ",
  "nameLo": "ເຄື່ອງດື່ມ",
  "nameTh": "เครื่องดื่ม",
  "nameEn": "Beverages",
  "parentId": null,
  "color": "#1B998B",
  "icon": "coffee"
}
```

---

## 5. Modifier Module

```
GET    /v1/modifier-groups               // List all groups with modifiers
POST   /v1/modifier-groups               // Create group
PATCH  /v1/modifier-groups/:id           // Update group
DELETE /v1/modifier-groups/:id           // Delete group
POST   /v1/modifier-groups/:id/modifiers // Add modifier to group
PATCH  /v1/modifiers/:id                 // Update modifier
DELETE /v1/modifiers/:id                 // Delete modifier
```

**Create group request:**
```json
{
  "name": "ລະດັບຄວາມເຜັດ",
  "nameLo": "ລະດັບຄວາມເຜັດ",
  "nameTh": "ระดับความเผ็ด",
  "nameEn": "Spice Level",
  "minSelections": 1,
  "maxSelections": 1,
  "isRequired": true,
  "modifiers": [
    { "name": "ບໍ່ເຜັດ", "price": 0 },
    { "name": "ເຜັດໜ້ອຍ", "price": 0 },
    { "name": "ເຜັດຫຼາຍ", "price": 0 },
    { "name": "ເຜັດຫຼາຍໆ", "price": 2000 }
  ]
}
```

---

## 6. Order Module

### 6.1 Create Order

```
POST /v1/orders
```

**Required permission:** `create_sale`

**Request:**
```json
{
  "storeId": "uuid",
  "registerId": "uuid",
  "customerId": "uuid",                   // optional
  "tableId": "uuid",                      // optional (restaurant)
  "diningOption": "dine_in",              // dine_in, takeaway, delivery
  "items": [
    {
      "productId": "uuid",
      "variantId": "uuid",                 // optional
      "quantity": 2,
      "unitPrice": 20000,
      "modifiers": [
        { "modifierId": "uuid", "name": "ໄຂ່ດາວ", "price": 5000 }
      ],
      "discountType": "percentage",        // optional
      "discountValue": 10,                 // optional
      "note": "ບໍ່ໃສ່ຜັກຊີ",              // optional
      "course": 1                          // optional (restaurant)
    }
  ],
  "discountType": "fixed",                // optional (order-level)
  "discountValue": 5000,
  "couponCode": "NEWYEAR2026",            // optional
  "tipAmount": 10000,                      // optional
  "note": "ລູກຄ້າ VIP",
  "payments": [
    { "method": "cash", "amount": 50000, "receivedAmount": 100000 },
    { "method": "bank_transfer", "amount": 10000, "reference": "TXN123" }
  ],
  "redeemPoints": 100                      // optional
}
```

**Response (201):**
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "orderNumber": "260303-0001",
    "status": "completed",
    "subtotal": 90000,
    "discountAmount": 5000,
    "taxAmount": 8500,
    "tipAmount": 10000,
    "total": 103500,
    "payments": [
      { "method": "cash", "amount": 50000, "receivedAmount": 100000, "changeAmount": 46500 },
      { "method": "bank_transfer", "amount": 10000 }
    ],
    "pointsEarned": 10,
    "pointsRedeemed": 100,
    "receipt": {
      "receiptUrl": "https://api.kinsaep.com/receipts/uuid.pdf"
    },
    "createdAt": "2026-03-03T09:15:00Z"
  }
}
```

### 6.2 List Orders

```
GET /v1/orders?store_id=uuid&status=completed&date_from=2026-03-01&date_to=2026-03-03
```

### 6.3 Get Order Detail

```
GET /v1/orders/:id
```

### 6.4 Open Tickets (Save order without payment)

```
POST /v1/orders
```

Same as create order but **without `payments` field** → status = `open`

### 6.5 Update Open Ticket

```
PATCH /v1/orders/:id
```

Add/remove items, change quantities on open orders only.

### 6.6 Process Refund

```
POST /v1/orders/:id/refund
```

**Required permission:** `process_refund`

**Request:**
```json
{
  "items": [
    { "orderItemId": "uuid", "quantity": 1 }     // partial refund
  ],
  "reason": "ອາຫານບໍ່ແຊບ",
  "refundMethod": "cash"                           // cash, original_method
}
```

### 6.7 Void Order

```
POST /v1/orders/:id/void
```

**Required permission:** `void_order`

**Request:**
```json
{
  "reason": "ສ້າງຜິດ"
}
```

---

## 7. Payment Module

```
GET /v1/payments?order_id=uuid           // Payments for an order
GET /v1/payments?date_from=...&date_to=...&method=cash  // Payment summary
```

---

## 8. Inventory Module

### 8.1 Stock Overview

```
GET /v1/inventory?store_id=uuid&low_stock=true
```

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "productId": "uuid",
      "productName": "ເບຍລາວ 330ml",
      "sku": "BL-330",
      "quantity": 5,
      "lowStockThreshold": 10,
      "isLowStock": true,
      "storeId": "uuid",
      "storeName": "ສາຂາຕົ້ນຕານ"
    }
  ]
}
```

### 8.2 Stock History

```
GET /v1/inventory/:productId/history?store_id=uuid&limit=50
```

### 8.3 Stock Adjustment

```
POST /v1/inventory/adjustments
```

**Required permission:** `manage_inventory`

**Request:**
```json
{
  "storeId": "uuid",
  "items": [
    {
      "productId": "uuid",
      "variantId": "uuid",
      "quantityChange": -5,
      "reason": "damaged"           // damaged, lost, stolen, tasting, correction, other
    }
  ],
  "note": "ເບຍແຕກ 5 ຂວດ"
}
```

### 8.4 Purchase Orders

```
GET    /v1/purchase-orders                     // List POs
POST   /v1/purchase-orders                     // Create PO
GET    /v1/purchase-orders/:id                 // Get PO detail
PATCH  /v1/purchase-orders/:id                 // Update PO
POST   /v1/purchase-orders/:id/send            // Mark as sent to supplier
POST   /v1/purchase-orders/:id/receive         // Receive items → add to stock
DELETE /v1/purchase-orders/:id                 // Cancel PO
```

**Create PO request:**
```json
{
  "supplierId": "uuid",
  "storeId": "uuid",
  "expectedDate": "2026-03-15",
  "items": [
    { "productId": "uuid", "variantId": "uuid", "quantityOrdered": 100, "unitCost": 10000 },
    { "productId": "uuid", "quantityOrdered": 50, "unitCost": 5000 }
  ],
  "note": "ສັ່ງປະຈຳອາທິດ"
}
```

**Receive PO request:**
```json
{
  "items": [
    { "purchaseOrderItemId": "uuid", "quantityReceived": 98 },
    { "purchaseOrderItemId": "uuid", "quantityReceived": 50 }
  ]
}
```

### 8.5 Transfer Orders

```
GET    /v1/transfers                           // List
POST   /v1/transfers                           // Create
GET    /v1/transfers/:id                       // Detail
POST   /v1/transfers/:id/ship                  // Ship items
POST   /v1/transfers/:id/receive               // Receive items
DELETE /v1/transfers/:id                       // Cancel
```

### 8.6 Inventory Count

```
POST   /v1/inventory/counts                    // Start count session
GET    /v1/inventory/counts/:id                // Get count detail
PATCH  /v1/inventory/counts/:id/items          // Submit counted quantities
POST   /v1/inventory/counts/:id/complete       // Apply adjustments
```

### 8.7 Suppliers

```
GET    /v1/suppliers
POST   /v1/suppliers
PATCH  /v1/suppliers/:id
DELETE /v1/suppliers/:id
```

---

## 9. Restaurant Module

### 9.1 Tables

```
GET    /v1/tables?store_id=uuid               // List tables (with status)
POST   /v1/tables                              // Create table
PATCH  /v1/tables/:id                          // Update table
DELETE /v1/tables/:id                          // Delete table
PATCH  /v1/tables/:id/status                   // Update status only
POST   /v1/tables/merge                        // Merge tables
```

**Table map response:**
```json
{
  "data": [
    {
      "id": "uuid",
      "name": "T1",
      "section": "ພາຍໃນ",
      "capacity": 4,
      "status": "occupied",
      "positionX": 100,
      "positionY": 200,
      "shape": "square",
      "currentOrder": {
        "id": "uuid",
        "orderNumber": "260303-0012",
        "total": 85000,
        "itemCount": 4,
        "duration": "00:45:00"
      }
    }
  ]
}
```

### 9.2 Kitchen Display (WebSocket Events)

```
// Server → KDS events
order:created      { orderId, items, table, diningOption, timestamp }
order:updated      { orderId, updatedItems }
order:cancelled    { orderId }
item:statusChanged { orderItemId, status }     // preparing, ready, served

// KDS → Server events
item:bump          { orderItemId, newStatus }   // advance status
order:bump         { orderId }                  // mark all items ready
```

### 9.3 QR Self-Ordering

```
GET  /v1/menu/:storeId                         // Public — get menu for QR ordering
POST /v1/menu/:storeId/orders                   // Public — submit customer order
GET  /v1/menu/:storeId/orders/:id/status        // Public — check order status
```

---

## 10. Customer Module

```
GET    /v1/customers?search=ສົມ&group=vip       // List + search
POST   /v1/customers                              // Create
GET    /v1/customers/:id                          // Detail
PATCH  /v1/customers/:id                          // Update
DELETE /v1/customers/:id                          // Delete
GET    /v1/customers/:id/purchases                // Purchase history
GET    /v1/customers/:id/loyalty                  // Loyalty card + transactions
POST   /v1/customers/import                       // Import CSV
GET    /v1/customers/export?format=csv            // Export
```

---

## 11. Loyalty Module

```
GET    /v1/loyalty/settings                       // Get loyalty program settings
PATCH  /v1/loyalty/settings                       // Update settings
GET    /v1/loyalty/cards/:customerId              // Get card info
POST   /v1/loyalty/adjust                         // Manual point adjustment
GET    /v1/loyalty/transactions?customer_id=uuid  // Transaction history
```

---

## 12. Employee Module

```
GET    /v1/employees?store_id=uuid               // List
POST   /v1/employees                              // Create (invite)
GET    /v1/employees/:id                          // Detail
PATCH  /v1/employees/:id                          // Update
DELETE /v1/employees/:id                          // Deactivate
PATCH  /v1/employees/:id/permissions              // Update permissions
POST   /v1/employees/:id/reset-pin                // Reset PIN
```

---

## 13. Time Clock Module

```
POST   /v1/time-clock/in                          // Clock in (with PIN)
POST   /v1/time-clock/out                         // Clock out
GET    /v1/time-clock/entries?employee_id=uuid&date_from=...  // Timesheet
GET    /v1/time-clock/current                     // Current clock status
```

---

## 14. Shift Module

```
POST   /v1/shifts/open                            // Open shift
GET    /v1/shifts/current                         // Current open shift
PATCH  /v1/shifts/:id/close                       // Close shift
POST   /v1/shifts/:id/cash-in                     // Add cash
POST   /v1/shifts/:id/cash-out                    // Remove cash
GET    /v1/shifts/:id/summary                     // Shift summary report
GET    /v1/shifts?store_id=uuid&date_from=...     // List shifts
```

**Open shift request:**
```json
{
  "storeId": "uuid",
  "registerId": "uuid",
  "openingAmount": 500000
}
```

**Close shift request:**
```json
{
  "closingAmount": 2350000,
  "note": "ກະປົກກະຕິ"
}
```

**Shift summary response:**
```json
{
  "data": {
    "id": "uuid",
    "employee": { "name": "ສົມຈິດ" },
    "openedAt": "2026-03-03T08:00:00Z",
    "closedAt": "2026-03-03T17:00:00Z",
    "openingAmount": 500000,
    "closingAmount": 2350000,
    "expectedAmount": 2380000,
    "difference": -30000,
    "totalSales": 1950000,
    "totalRefunds": 70000,
    "totalOrders": 45,
    "cashIn": 0,
    "cashOut": 0,
    "paymentBreakdown": {
      "cash": 1200000,
      "bank_transfer": 600000,
      "qr": 150000
    }
  }
}
```

---

## 15. Report Module

```
GET /v1/reports/dashboard                          // Today's KPIs
GET /v1/reports/sales/summary?period=daily&date_from=...&date_to=...
GET /v1/reports/sales/trend?period=daily&date_from=...&date_to=...
GET /v1/reports/sales/by-product?date_from=...&date_to=...&limit=20
GET /v1/reports/sales/by-category?date_from=...&date_to=...
GET /v1/reports/sales/by-employee?date_from=...&date_to=...
GET /v1/reports/sales/by-payment-method?date_from=...&date_to=...
GET /v1/reports/sales/by-hour?date=2026-03-03
GET /v1/reports/sales/by-store?date_from=...&date_to=...
GET /v1/reports/tax?date_from=...&date_to=...
GET /v1/reports/profit?date_from=...&date_to=...
GET /v1/reports/inventory/valuation?store_id=uuid
GET /v1/reports/receipts?date_from=...&search=...
GET /v1/reports/export?type=sales_summary&format=pdf&date_from=...
```

**Dashboard response:**
```json
{
  "data": {
    "today": {
      "revenue": 3500000,
      "orders": 52,
      "averageTicket": 67307,
      "profit": 1200000,
      "refunds": 50000,
      "newCustomers": 3
    },
    "comparison": {
      "revenue": { "value": 3500000, "change": 12.5, "direction": "up" },
      "orders": { "value": 52, "change": -3.7, "direction": "down" }
    },
    "topProducts": [
      { "name": "ສົ້ມຕຳ", "quantity": 28, "revenue": 560000 }
    ],
    "recentOrders": [ ... ]
  }
}
```

---

## 16. Store Settings Module

```
GET    /v1/stores                                  // List all stores
POST   /v1/stores                                  // Create new store
GET    /v1/stores/:id                              // Store detail
PATCH  /v1/stores/:id                              // Update store
DELETE /v1/stores/:id                              // Deactivate store
GET    /v1/stores/:id/receipt-settings              // Receipt settings
PATCH  /v1/stores/:id/receipt-settings              // Update receipt settings
```

---

## 17. Tax Module

```
GET    /v1/taxes                                   // List tax rates
POST   /v1/taxes                                   // Create tax rate
PATCH  /v1/taxes/:id                               // Update tax rate
DELETE /v1/taxes/:id                               // Delete tax rate
```

---

## 18. Notification Module

```
GET    /v1/notifications?is_read=false             // List notifications
PATCH  /v1/notifications/:id/read                   // Mark as read
POST   /v1/notifications/read-all                   // Mark all as read
DELETE /v1/notifications/:id                        // Delete
```

---

## 19. Sync Module (Offline)

```
POST /v1/sync/pull
```

**Request:**
```json
{
  "lastPulledAt": 1709500000,        // Unix timestamp (0 for first sync)
  "storeId": "uuid",
  "tables": ["products", "categories", "modifiers", "customers", "taxes"]
}
```

**Response:**
```json
{
  "changes": {
    "products": {
      "created": [ { "id": "uuid", ... } ],
      "updated": [ { "id": "uuid", ... } ],
      "deleted": [ "uuid1", "uuid2" ]
    },
    "categories": { ... },
    "modifiers": { ... }
  },
  "timestamp": 1709503600
}
```

```
POST /v1/sync/push
```

**Request:**
```json
{
  "lastPulledAt": 1709503600,
  "changes": {
    "orders": {
      "created": [ { ... } ],
      "updated": [ { ... } ]
    },
    "payments": {
      "created": [ { ... } ]
    }
  }
}
```

---

## 20. File Upload Module

```
POST /v1/uploads/image
Content-Type: multipart/form-data

// Field: file (image file, max 5MB)
// Field: type (product, logo, avatar)
```

**Response:**
```json
{
  "data": {
    "url": "https://cdn.kinsaep.com/tenants/uuid/products/img.webp",
    "thumbnailUrl": "https://cdn.kinsaep.com/tenants/uuid/products/img_thumb.webp"
  }
}
```

---

## 21. Subscription Module

```
GET    /v1/subscription                            // Current subscription
POST   /v1/subscription/upgrade                    // Upgrade plan
POST   /v1/subscription/cancel                     // Cancel subscription
GET    /v1/subscription/invoices                   // Invoice history
```

---

## 22. Activity Log

```
GET /v1/activity-logs?action=order.refund&employee_id=uuid&date_from=...
```

---

> 📖 **เอกสารที่เกี่ยวข้อง:**
> - [02-ARCHITECTURE.md](./02-ARCHITECTURE.md) — สถาปัตยกรรม API
> - [03-DATABASE-SCHEMA.md](./03-DATABASE-SCHEMA.md) — Database schema ที่ API ใช้
> - [09-SECURITY.md](./09-SECURITY.md) — Authentication & authorization
