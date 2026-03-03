# 01 — Project Roadmap & Checklist

> แผนพัฒนา KINSAEP POS แบ่งเป็น 10 เฟส พร้อม checklist ละเอียดทุกงาน  
> อัพเดทสถานะโดย mark `[x]` เมื่อทำเสร็จ

---

## 📅 Timeline Overview

```
Phase 1 ████████░░░░░░░░░░░░░░░░░░░░░░ Week 1-6    Foundation
Phase 2 ░░░░░░░░████████░░░░░░░░░░░░░░ Week 7-12   Core POS
Phase 3 ░░░░░░░░░░░░░░░░████░░░░░░░░░░ Week 13-16  Inventory
Phase 4 ░░░░░░░░░░░░░░░░░░░░████░░░░░░ Week 17-20  Restaurant
Phase 5 ░░░░░░░░░░░░░░░░░░░░░░░░███░░░ Week 21-23  Analytics
Phase 6 ░░░░░░░░░░░░░░░░░░░░░░░░░░███░ Week 24-26  CRM & Loyalty
Phase 7 ░░░░░░░░░░░░░░░░░░░░░░░░░░░░██ Week 27-28  Employee
Phase 8 ░░░░░░░░░░░░░░░░░░░░░░░████░░░ Week 29-33  Web Dashboard
Phase 9 ░░░░░░░░░░░░░░░░░░░░░░░░░░████ Week 34-37  Polish & QA
Phase 10░░░░░░░░░░░░░░░░░░░░░░░░░░░░██ Week 38-39  Launch
```

**Total estimated: ~8-10 months** (ขึ้นกับขนาดทีม)

---

## Phase 1: Foundation (Week 1-6)

> เป้าหมาย: วางรากฐานโปรเจกต์ — monorepo, database, auth, product CRUD, หน้า POS พื้นฐาน

### 1.1 Project Setup & Monorepo

- [ ] สร้าง Git repository + `.gitignore`
- [ ] ตั้งค่า monorepo ด้วย **Turborepo** + **pnpm workspaces**
- [ ] สร้าง `turbo.json` config (build, dev, lint, test pipelines)
- [ ] สร้าง root `package.json` with workspace definitions
- [ ] สร้าง `docker-compose.yml` (PostgreSQL 16, Redis 7, Meilisearch)
- [ ] สร้าง `.env.example` with all environment variables
- [ ] ตั้งค่า ESLint + Prettier (shared config)
- [ ] ตั้งค่า TypeScript (shared `tsconfig.base.json`)
- [ ] สร้าง `packages/shared-types/` — shared TypeScript types
- [ ] สร้าง `packages/validators/` — shared Zod schemas
- [ ] สร้าง `packages/utils/` — shared utility functions

> 📖 อ้างอิง:
> - [Turborepo Handbook](https://turbo.build/repo/docs/handbook)
> - [pnpm Workspaces](https://pnpm.io/workspaces)

### 1.2 Backend API Setup (NestJS)

- [ ] สร้าง `server/` ด้วย NestJS CLI (`nest new`)
- [ ] ตั้งค่า NestJS modules structure (modular architecture)
- [ ] ติดตั้ง + ตั้งค่า **Prisma** ORM
- [ ] สร้าง `prisma/schema.prisma` — initial schema
- [ ] ตั้งค่า config module (`.env` loading, validation)
- [ ] ตั้งค่า global pipes (ValidationPipe, TransformPipe)
- [ ] ตั้งค่า global interceptors (Response transform, Logging)
- [ ] ตั้งค่า global exception filters
- [ ] ตั้งค่า Swagger/OpenAPI documentation
- [ ] ตั้งค่า CORS
- [ ] ตั้งค่า Rate Limiting
- [ ] ตั้งค่า Health Check endpoint (`/health`)
- [ ] ตั้งค่า Redis connection (via `@nestjs/cache-manager`)
- [ ] ตั้งค่า Logger (structured JSON logging)

> 📖 อ้างอิง:
> - [NestJS Documentation](https://docs.nestjs.com/)
> - [Prisma with NestJS](https://docs.nestjs.com/recipes/prisma)
> - [NestJS OpenAPI](https://docs.nestjs.com/openapi/introduction)

### 1.3 Database Schema — Core Tables

- [ ] ออกแบบ + สร้าง schema: `Tenant` (business/organization)
- [ ] ออกแบบ + สร้าง schema: `User` (owner, employee)
- [ ] ออกแบบ + สร้าง schema: `Store` (location/branch)
- [ ] ออกแบบ + สร้าง schema: `Role` + `Permission`
- [ ] ออกแบบ + สร้าง schema: `Product`
- [ ] ออกแบบ + สร้าง schema: `Category`
- [ ] ออกแบบ + สร้าง schema: `Variant`
- [ ] ออกแบบ + สร้าง schema: `Modifier` + `ModifierGroup`
- [ ] ออกแบบ + สร้าง schema: `Order` + `OrderItem`
- [ ] ออกแบบ + สร้าง schema: `Payment`
- [ ] ออกแบบ + สร้าง schema: `Tax`
- [ ] Run initial migration (`prisma migrate dev`)
- [ ] สร้าง seed script (`prisma/seed.ts`) ด้วยข้อมูลตัวอย่าง

> 📖 อ้างอิง: [03-DATABASE-SCHEMA.md](./03-DATABASE-SCHEMA.md)

### 1.4 Authentication Module

- [ ] `POST /auth/register` — สมัครสมาชิก (สร้าง tenant + user + store)
- [ ] `POST /auth/login` — เข้าสู่ระบบ (email/phone + password)
- [ ] `POST /auth/otp/send` — ส่ง OTP (SMS)
- [ ] `POST /auth/otp/verify` — ยืนยัน OTP
- [ ] `POST /auth/refresh` — Refresh access token
- [ ] `POST /auth/logout` — ออกจากระบบ (invalidate refresh token)
- [ ] `POST /auth/pin/verify` — ยืนยัน PIN สำหรับพนักงาน
- [ ] JWT Guard (access token validation)
- [ ] Refresh Token Guard + rotation
- [ ] Tenant Guard (isolate data per tenant)
- [ ] Role Guard (`@Roles('owner', 'manager')`)
- [ ] Password hashing (bcrypt / argon2)
- [ ] Unit tests for auth module

> 📖 อ้างอิง:
> - [NestJS Authentication](https://docs.nestjs.com/security/authentication)
> - [Passport.js JWT Strategy](http://www.passportjs.org/packages/passport-jwt/)

### 1.5 Product Module (CRUD)

- [ ] `POST /products` — สร้างสินค้าใหม่
- [ ] `GET /products` — รายการสินค้า (pagination, filter, search)
- [ ] `GET /products/:id` — รายละเอียดสินค้า
- [ ] `PATCH /products/:id` — แก้ไขสินค้า
- [ ] `DELETE /products/:id` — ลบสินค้า (soft delete)
- [ ] `POST /products/import` — นำเข้า CSV/Excel
- [ ] `GET /products/export` — ส่งออก CSV
- [ ] `POST /categories` — CRUD หมวดหมู่
- [ ] `POST /modifiers` — CRUD modifiers
- [ ] Image upload (S3/R2)
- [ ] Barcode generation + validation
- [ ] Unit tests for product module

> 📖 อ้างอิง: [04-API-DESIGN.md](./04-API-DESIGN.md) — Product endpoints

### 1.6 Mobile App Setup (Expo)

- [ ] สร้าง `apps/mobile/` ด้วย Expo (`create-expo-app`)
- [ ] ตั้งค่า Expo Router (file-based routing)
- [ ] ตั้งค่า NativeWind (TailwindCSS for RN)
- [ ] สร้าง theme system (colors, spacing, typography)
- [ ] ตั้งค่า i18next (Lao, Thai, English)
- [ ] สร้าง translation files (`lo.json`, `th.json`, `en.json`)
- [ ] ตั้งค่า Zustand stores (auth, cart, settings)
- [ ] ตั้งค่า TanStack Query (API client)
- [ ] สร้าง API service layer (`services/api.ts`)
- [ ] สร้าง Splash Screen (logo animation)
- [ ] สร้าง Onboarding screens (3 slides)
- [ ] สร้าง Login / Register screens
- [ ] สร้าง PIN Entry screen
- [ ] สร้าง Main Tab Navigator layout
- [ ] สร้างหน้า POS (basic product grid + cart)
- [ ] สร้างหน้า Product List
- [ ] เชื่อมต่อ API (auth + products)

> 📖 อ้างอิง:
> - [Expo Documentation](https://docs.expo.dev/)
> - [Expo Router](https://docs.expo.dev/router/introduction/)
> - [NativeWind](https://www.nativewind.dev/)

### 1.7 Phase 1 Milestone Checklist

- [ ] ✅ Monorepo builds successfully (`pnpm build`)
- [ ] ✅ Docker services start correctly
- [ ] ✅ API server starts + health check passes
- [ ] ✅ Database migrations run cleanly
- [ ] ✅ Auth flow works end-to-end (register → login → access protected route)
- [ ] ✅ Products CRUD works via API
- [ ] ✅ Mobile app starts on simulator
- [ ] ✅ Mobile app can login + display products
- [ ] ✅ All unit tests pass
- [ ] ✅ Code review completed

---

## Phase 2: Core POS (Week 7-12)

> เป้าหมาย: ระบบขายหน้าร้านเต็มรูปแบบ — ขายสินค้า, ชำระเงิน, ใบเสร็จ, offline mode

### 2.1 Sale / Order Module (Backend)

- [ ] `POST /orders` — สร้าง order ใหม่
- [ ] `GET /orders` — รายการ orders (filter by date, status, store)
- [ ] `GET /orders/:id` — รายละเอียด order
- [ ] `POST /orders/:id/refund` — คืนเงิน (full/partial)
- [ ] `POST /orders/:id/void` — ยกเลิก order
- [ ] `GET /orders/open-tickets` — รายการบิลค้าง
- [ ] `PATCH /orders/:id` — อัพเดท open ticket (เพิ่ม/ลบ items)
- [ ] Order calculation engine (subtotal, discount, tax, total)
- [ ] Support: item-level discount + order-level discount
- [ ] Support: percentage discount + fixed amount discount
- [ ] Support: coupon codes
- [ ] Support: multiple tax rates
- [ ] Support: tax inclusive / exclusive
- [ ] Inventory deduction on order completion
- [ ] Order number auto-generation (per store, per day)

### 2.2 Payment Module (Backend)

- [ ] `POST /payments` — บันทึกการชำระเงิน
- [ ] Support: Cash (+ change calculation)
- [ ] Support: Bank Transfer / QR
- [ ] Support: Split Payment (หลายวิธีในบิลเดียว)
- [ ] Support: Credit/Debt (ขายเชื่อ)
- [ ] Payment status tracking (pending, completed, refunded)

### 2.3 Receipt / Printing

- [ ] Receipt data model (header, items, totals, footer)
- [ ] Receipt template engine (customizable)
- [ ] ESC/POS command builder (thermal printer 58mm/80mm)
- [ ] Bluetooth printer discovery + connection (react-native-ble-manager)
- [ ] Print receipt via Bluetooth
- [ ] E-receipt: generate receipt as image/PDF
- [ ] E-receipt: share via SMS / messaging app

### 2.4 POS Screen (Mobile — Full Featured)

- [ ] Product Grid View (with images, name, price)
- [ ] Product List View (compact)
- [ ] Category tabs / filter
- [ ] Search bar (product name, SKU, barcode)
- [ ] Barcode scanner (camera-based)
- [ ] Cart panel (items, qty, subtotal)
- [ ] Edit cart item (quantity, modifier, note)
- [ ] Swipe-to-delete cart item
- [ ] Apply discount (per item / whole order)
- [ ] Customer selection (link order to customer)
- [ ] Checkout screen (payment method selection)
- [ ] Cash payment screen (amount input, change calc)
- [ ] QR payment screen
- [ ] Split payment screen
- [ ] Payment success animation
- [ ] Print / Share receipt
- [ ] Open ticket: save order, switch to new
- [ ] Open tickets list: resume, delete
- [ ] Quick-amount buttons for cash (50K, 100K, 200K ₭)
- [ ] Numpad for custom amounts
- [ ] "Swipe right to add" gesture
- [ ] Haptic feedback on add/complete

### 2.5 Offline Mode

- [ ] ตั้งค่า WatermelonDB
- [ ] Define offline models (Product, Order, Payment, Customer)
- [ ] Sync engine: pull products from server → local DB
- [ ] Sync engine: push local orders → server when online
- [ ] Conflict resolution strategy (server wins for products, merge for orders)
- [ ] Network status detection
- [ ] Offline indicator in UI
- [ ] Queue orders when offline
- [ ] Auto-sync when reconnected
- [ ] Sync status indicator

> 📖 อ้างอิง:
> - [WatermelonDB](https://watermelondb.dev/docs)
> - [WatermelonDB Sync](https://watermelondb.dev/docs/Sync/Intro)

### 2.6 Cash Management

- [ ] `POST /shifts` — เปิดกะ (opening cash amount)
- [ ] `PATCH /shifts/:id/close` — ปิดกะ (closing cash, count)
- [ ] Cash In / Cash Out entries (petty cash)
- [ ] Shift summary (sales, payments by method, cash expected vs actual)
- [ ] Shift report screen (mobile)

### 2.7 Phase 2 Milestone Checklist

- [ ] ✅ สร้าง order + ชำระเงิน + ได้ใบเสร็จ end-to-end
- [ ] ✅ Barcode scan → add to cart → pay → print receipt
- [ ] ✅ Discount (item/order, %/fixed) works correctly
- [ ] ✅ Tax calculation correct
- [ ] ✅ Refund works
- [ ] ✅ Open tickets: save, resume, delete
- [ ] ✅ Offline mode: sell without internet, sync later
- [ ] ✅ Bluetooth printer integration tested
- [ ] ✅ Shift open/close works
- [ ] ✅ All unit + integration tests pass

---

## Phase 3: Inventory Management (Week 13-16)

> เป้าหมาย: ระบบจัดการสต๊อกสินค้าครบถ้วน

### 3.1 Stock Tracking (Backend)

- [ ] `Inventory` model — stock per product per store/warehouse
- [ ] Auto-deduct stock on sale
- [ ] Auto-restore stock on refund
- [ ] `GET /inventory` — stock overview (all products, filter by store)
- [ ] `GET /inventory/:productId/history` — ประวัติเคลื่อนไหว
- [ ] Low stock threshold per product
- [ ] Low stock notification (push + in-app)

### 3.2 Stock Adjustments

- [ ] `POST /inventory/adjustments` — ปรับสต๊อก
- [ ] Adjustment reasons (damaged, lost, stolen, tasting, correction)
- [ ] Adjustment history log
- [ ] Stock adjustment screen (mobile)

### 3.3 Purchase Orders

- [ ] `Supplier` model (name, contact, notes)
- [ ] `PurchaseOrder` model (supplier, items, status)
- [ ] `POST /purchase-orders` — สร้าง PO
- [ ] `PATCH /purchase-orders/:id/receive` — รับสินค้าเข้าสต๊อก
- [ ] PO statuses: draft → sent → partial → received → cancelled
- [ ] PO screen (mobile): create, view, receive

### 3.4 Transfer Orders

- [ ] `TransferOrder` model (from store, to store, items, status)
- [ ] `POST /transfers` — สร้าง transfer order
- [ ] `PATCH /transfers/:id/ship` — ส่งสินค้า
- [ ] `PATCH /transfers/:id/receive` — รับสินค้า
- [ ] Transfer statuses: draft → shipped → received → cancelled

### 3.5 Inventory Count

- [ ] `InventoryCount` model (store, date, items, status)
- [ ] `POST /inventory/counts` — เริ่มนับสต๊อก
- [ ] Scan barcode → enter actual qty
- [ ] Compare: system qty vs actual qty → discrepancy report
- [ ] Apply count → adjust stock

### 3.6 Production / Composite Items

- [ ] `BillOfMaterials` model (parent product → component products + qty)
- [ ] `POST /production` — ผลิตสินค้า (deduct components, add finished)
- [ ] Recipe display in product detail

### 3.7 Expiry Tracking

- [ ] `batch_number`, `expiry_date` fields on inventory
- [ ] Expiry warning notification (configurable days before)
- [ ] Expiry report

### 3.8 Barcode Labels

- [ ] Generate barcode image (Code128, EAN-13)
- [ ] Print barcode labels (thermal printer)
- [ ] Batch print labels

### 3.9 Inventory Screens (Mobile)

- [ ] Stock overview list (product name, SKU, qty, status)
- [ ] Stock detail (history, adjustments)
- [ ] Adjustment screen
- [ ] Purchase order screens (list, create, receive)
- [ ] Transfer order screens (list, create, ship, receive)
- [ ] Inventory count screen (scan + count)
- [ ] Supplier list + detail screens

### 3.10 Phase 3 Milestone Checklist

- [ ] ✅ Stock updates automatically on sale + refund
- [ ] ✅ Low stock alerts trigger correctly
- [ ] ✅ PO: create → receive → stock updated
- [ ] ✅ Transfer: create → ship → receive → stock moved
- [ ] ✅ Inventory count: scan → count → reconcile → adjust
- [ ] ✅ Production: composite item → deduct components
- [ ] ✅ Expiry warnings work
- [ ] ✅ Barcode labels print correctly

---

## Phase 4: Restaurant & Café Features (Week 17-20)

> เป้าหมาย: ฟีเจอร์เฉพาะร้านอาหาร — โต๊ะ, ครัว, KDS

### 4.1 Table Management

- [ ] `Table` model (name, capacity, section, status, position x/y)
- [ ] `TableSection` model (ชื่อโซน: ในร้าน, นอกร้าน, VIP)
- [ ] Table map editor (drag & drop)
- [ ] Table statuses: available, occupied, reserved, dirty
- [ ] Link order to table
- [ ] Auto-update table status on order events
- [ ] Merge tables
- [ ] Move order to different table

### 4.2 Dining Options

- [ ] Order type: Dine-in, Takeaway, Delivery
- [ ] Different behavior per type (table required for dine-in only)
- [ ] Delivery info (address, phone, driver)

### 4.3 Kitchen Display System (KDS)

- [ ] สร้าง `apps/kds/` — React PWA for kitchen tablets
- [ ] WebSocket connection (Socket.IO) for real-time orders
- [ ] Order cards with items, modifiers, notes
- [ ] Status flow: New → Preparing → Ready → Served
- [ ] Bump bar / tap to advance status
- [ ] Timer per order (highlight overdue)
- [ ] Station-based filtering (กับข้าว, เครื่องดื่ม, ขนม)
- [ ] Sound notification on new order

### 4.4 Kitchen Printer

- [ ] Route items to different printers by category/station
- [ ] Print kitchen ticket (simplified: item name, qty, modifiers, table)
- [ ] Auto-print on order submission

### 4.5 QR Self-Ordering

- [ ] Generate QR code per table (link to web menu)
- [ ] Web menu page (responsive, multi-language)
- [ ] Customer: browse menu → add to cart → submit order
- [ ] Order goes to POS + KDS automatically
- [ ] Optional: customer pays via QR payment

### 4.6 Restaurant-specific Order Features

- [ ] Course management (เรียงลำดับอาหาร)
- [ ] Running tab / open bill per table
- [ ] Split bill (by person, by item)
- [ ] Add tip to bill
- [ ] Menu schedule (breakfast/lunch/dinner time-based availability)
- [ ] Item notes (e.g. "ไม่ใส่ผักชี")

### 4.7 Restaurant Screens (Mobile)

- [ ] Table Map view (visual layout)
- [ ] Table detail (current order, timer)
- [ ] Order-for-table flow (select table → order → send to kitchen)
- [ ] Running tab view
- [ ] Split bill screen
- [ ] KDS screen (tablet optimized)

### 4.8 Phase 4 Milestone Checklist

- [ ] ✅ Table map: create, assign order, update status
- [ ] ✅ Dine-in order: select table → order → kitchen → serve → pay
- [ ] ✅ KDS: displays orders real-time, status updates
- [ ] ✅ Kitchen printer: auto-print to correct station
- [ ] ✅ QR ordering: scan → menu → order → POS receives
- [ ] ✅ Split bill works
- [ ] ✅ All order types (dine-in, takeaway, delivery) work

---

## Phase 5: Sales Analytics & Reports (Week 21-23)

> เป้าหมาย: Dashboard + รายงานเชิงลึกทุกมิติ

### 5.1 Report Engine (Backend)

- [ ] `GET /reports/sales/summary` — ยอดขายรวม (วัน/สัปดาห์/เดือน/ปี/custom)
- [ ] `GET /reports/sales/trend` — กราฟยอดขายตามช่วงเวลา
- [ ] `GET /reports/sales/by-product` — ยอดขายแยกสินค้า (top/bottom)
- [ ] `GET /reports/sales/by-category` — ยอดขายแยกหมวดหมู่
- [ ] `GET /reports/sales/by-employee` — ยอดขายแยกพนักงาน
- [ ] `GET /reports/sales/by-payment-method` — สรุปวิธีชำระเงิน
- [ ] `GET /reports/sales/by-hour` — ยอดขายรายชั่วโมง (peak time)
- [ ] `GET /reports/sales/by-store` — เปรียบเทียบสาขา
- [ ] `GET /reports/tax` — สรุปภาษี
- [ ] `GET /reports/profit` — กำไรสุทธิ (ราคาขาย - ต้นทุน)
- [ ] `GET /reports/inventory/valuation` — มูลค่า stock
- [ ] `GET /reports/shifts` — สรุปกะ
- [ ] `GET /reports/receipts` — ประวัติบิลทั้งหมด
- [ ] Export: CSV, Excel, PDF generation
- [ ] Scheduled reports (daily/weekly email)

### 5.2 Dashboard Screen (Mobile)

- [ ] Today's overview card (revenue, orders, avg ticket)
- [ ] Sales trend chart (line/bar chart)
- [ ] Top 5 products (horizontal bar)
- [ ] Payment method pie chart
- [ ] Comparison vs yesterday / last week
- [ ] Quick stats: ยอดขาย, จำนวนบิล, ตั๋วเฉลี่ย, กำไร

### 5.3 Report Screens (Mobile)

- [ ] Sales report (date range selector, charts, table)
- [ ] Product report (ranking, qty sold, revenue)
- [ ] Payment report (breakdown by method)
- [ ] Tax report (summary per rate)
- [ ] Shift report (per shift details)
- [ ] Receipt history (search, filter, view detail)
- [ ] Export button (share CSV/PDF)

### 5.4 Phase 5 Milestone Checklist

- [ ] ✅ Dashboard shows today's data correctly
- [ ] ✅ All report endpoints return accurate data
- [ ] ✅ Charts render correctly on mobile
- [ ] ✅ Date range filtering works
- [ ] ✅ Export CSV/PDF works
- [ ] ✅ Multi-store comparison works

---

## Phase 6: CRM & Loyalty Program (Week 24-26)

> เป้าหมาย: ระบบจัดการลูกค้า + สะสมแต้ม

### 6.1 Customer Module (Backend)

- [ ] `Customer` model (name, phone, email, address, notes, group)
- [ ] `POST /customers` — CRUD ลูกค้า
- [ ] `GET /customers/:id/purchases` — ประวัติซื้อ
- [ ] Customer groups (retail, wholesale, VIP, employee)
- [ ] Special pricing per group
- [ ] Import/export customers (CSV)
- [ ] Customer search (name, phone)

### 6.2 Loyalty Program (Backend)

- [ ] `LoyaltyProgram` model (points per currency, redemption rules)
- [ ] `LoyaltyCard` model (customer, points balance, tier)
- [ ] Auto-earn points on purchase
- [ ] Redeem points for discount
- [ ] Loyalty tiers: Bronze → Silver → Gold → VIP (auto-upgrade)
- [ ] Points expiry (configurable)
- [ ] Birthday rewards (auto-apply on birthday month)

### 6.3 Notifications

- [ ] Push notification service (Firebase Cloud Messaging)
- [ ] Welcome notification (new customer)
- [ ] Points earned notification
- [ ] Points expiring soon notification
- [ ] Promotional notifications (owner sends to all/group)
- [ ] Notification preferences (customer opt-in/out)

### 6.4 CRM Screens (Mobile)

- [ ] Customer list (search, filter by group)
- [ ] Customer profile (info, purchase history, points, tier)
- [ ] Add/edit customer screen
- [ ] Loyalty dashboard (program settings)
- [ ] Select customer during checkout
- [ ] Points display on receipt

### 6.5 Phase 6 Milestone Checklist

- [ ] ✅ Customer CRUD works
- [ ] ✅ Link customer to order at checkout
- [ ] ✅ Points auto-earn on purchase
- [ ] ✅ Points redemption at checkout
- [ ] ✅ Tier auto-upgrade works
- [ ] ✅ Push notifications delivered
- [ ] ✅ Customer purchase history shows correctly

---

## Phase 7: Employee Management (Week 27-28)

> เป้าหมาย: จัดการพนักงาน, กะ, สิทธิ์

### 7.1 Employee Module (Backend)

- [ ] `Employee` extends `User` with role, PIN, store assignment
- [ ] `POST /employees` — CRUD พนักงาน
- [ ] Granular permissions matrix (50+ permissions)
- [ ] `TimeEntry` model (clock in/out, hours worked)
- [ ] `POST /time-clock/in` — ลงเวลาเข้า
- [ ] `POST /time-clock/out` — ลงเวลาออก
- [ ] Commission calculation (% of sales)
- [ ] Activity audit log per employee

### 7.2 Permissions Matrix

```
Permission                  Owner  Manager  Cashier  Kitchen  Warehouse
─────────────────────────────────────────────────────────────────────────
view_dashboard               ✅      ✅       ❌       ❌       ❌
manage_products              ✅      ✅       ❌       ❌       ✅
create_sale                  ✅      ✅       ✅       ❌       ❌
apply_discount               ✅      ✅       ❌       ❌       ❌
process_refund               ✅      ✅       ❌       ❌       ❌
void_order                   ✅      ❌       ❌       ❌       ❌
view_reports                 ✅      ✅       ❌       ❌       ❌
manage_employees             ✅      ❌       ❌       ❌       ❌
manage_inventory             ✅      ✅       ❌       ❌       ✅
manage_customers             ✅      ✅       ✅       ❌       ❌
manage_settings              ✅      ❌       ❌       ❌       ❌
open_close_shift             ✅      ✅       ✅       ❌       ❌
view_kitchen_display         ✅      ✅       ❌       ✅       ❌
manage_tables                ✅      ✅       ✅       ❌       ❌
manage_purchase_orders       ✅      ✅       ❌       ❌       ✅
manage_transfers             ✅      ✅       ❌       ❌       ✅
```

### 7.3 Employee Screens (Mobile)

- [ ] Employee list
- [ ] Employee profile + permissions editor
- [ ] Time clock screen (PIN entry → clock in/out)
- [ ] Timesheet view (hours per day/week)
- [ ] Sales by employee screen
- [ ] Commission summary

### 7.4 Phase 7 Milestone Checklist

- [ ] ✅ Employee CRUD + PIN works
- [ ] ✅ Role-based access restricts features correctly
- [ ] ✅ Time clock: in/out with PIN
- [ ] ✅ Commission calculation correct
- [ ] ✅ Activity log captures actions

---

## Phase 8: Web Dashboard (Week 29-33)

> เป้าหมาย: Back-office web app สำหรับ owner/manager

### 8.1 Web App Setup

- [ ] สร้าง `apps/web/` ด้วย Next.js 15 (App Router)
- [ ] ตั้งค่า shadcn/ui + TailwindCSS
- [ ] ตั้งค่า authentication (JWT, refresh token)
- [ ] ตั้งค่า TanStack Query
- [ ] Responsive sidebar layout
- [ ] i18n (Lao, Thai, English)
- [ ] Theme switcher (light/dark)

### 8.2 Dashboard Pages

- [ ] Home Dashboard (KPIs, charts, recent activity)
- [ ] Sales Analytics (advanced charts, date range, drill-down)
- [ ] Products Management (CRUD, bulk edit, import/export)
- [ ] Inventory Management (stock, PO, transfer, count)
- [ ] Orders / Receipts (search, filter, detail, refund)
- [ ] Customers & Loyalty (CRM, points, tiers)
- [ ] Employees (CRUD, permissions, timesheet)
- [ ] Store Settings (profile, receipt, tax, printers)
- [ ] Multi-store management (switch store, compare)
- [ ] Subscription & Billing (plan, invoices, payment method)
- [ ] Activity Log / Audit Trail

### 8.3 Phase 8 Milestone Checklist

- [ ] ✅ Web dashboard loads + authenticates
- [ ] ✅ All CRUD operations work on web
- [ ] ✅ Reports + charts display correctly
- [ ] ✅ Multi-store switching works
- [ ] ✅ Responsive on tablet + desktop
- [ ] ✅ i18n works (3 languages)

---

## Phase 9: Polish & QA (Week 34-37)

> เป้าหมาย: คุณภาพ, performance, UX refinement

### 9.1 Performance Optimization

- [ ] API response time < 200ms (p95)
- [ ] Mobile app cold start < 2 seconds
- [ ] Optimize images (WebP, lazy loading)
- [ ] Reduce bundle size (tree-shaking, code splitting)
- [ ] Database query optimization (indexes, query analysis)
- [ ] Implement caching strategy (Redis, TanStack Query)
- [ ] Memory leak detection + fix
- [ ] Network request batching / deduplication

### 9.2 UX Refinement

- [ ] Animation polish (transitions, micro-interactions)
- [ ] Loading states (skeleton screens, not spinners)
- [ ] Error states (friendly messages, retry buttons)
- [ ] Empty states (illustrated, actionable)
- [ ] Accessibility check (screen reader, contrast ratios)
- [ ] Haptic feedback tuning
- [ ] Onboarding tour (first-time user)
- [ ] Tooltips for complex features

### 9.3 Testing

- [ ] Unit tests: >80% coverage (backend)
- [ ] Unit tests: >70% coverage (mobile)
- [ ] Integration tests: all API endpoints
- [ ] E2E tests: critical flows (register → product → sell → report)
- [ ] Load testing: simulate 100 concurrent users
- [ ] Offline testing: sell 50 items offline → sync
- [ ] Printer testing: test with 3+ printer models
- [ ] Multi-language testing: verify all strings translated
- [ ] Currency formatting testing
- [ ] Edge cases: large orders, zero-price items, max discounts

> 📖 อ้างอิง: [07-TESTING-STRATEGY.md](./07-TESTING-STRATEGY.md)

### 9.4 Security Audit

- [ ] OWASP Top 10 review
- [ ] SQL injection prevention (Prisma parameterized)
- [ ] XSS prevention
- [ ] Rate limiting verified
- [ ] JWT security review
- [ ] Data encryption at rest + in transit
- [ ] API key rotation mechanism
- [ ] Penetration testing (basic)

> 📖 อ้างอิง: [09-SECURITY.md](./09-SECURITY.md)

### 9.5 Phase 9 Milestone Checklist

- [ ] ✅ All performance targets met
- [ ] ✅ Test coverage targets met
- [ ] ✅ No critical bugs remaining
- [ ] ✅ Security audit passed
- [ ] ✅ All 3 languages complete and reviewed
- [ ] ✅ UX review sign-off

---

## Phase 10: Launch (Week 38-39)

> เป้าหมาย: Deploy production + submit to App Store & Play Store

### 10.1 Production Infrastructure

- [ ] Provision production servers (AWS/Railway)
- [ ] Production PostgreSQL (managed, backups)
- [ ] Production Redis (managed)
- [ ] Setup domain + SSL (kinsaep.com)
- [ ] CDN setup (Cloudflare)
- [ ] Setup monitoring (Sentry, uptime)
- [ ] Setup logging (structured, searchable)
- [ ] Setup auto-scaling
- [ ] Database backup schedule (daily)
- [ ] Disaster recovery plan

> 📖 อ้างอิง: [08-DEPLOYMENT-GUIDE.md](./08-DEPLOYMENT-GUIDE.md)

### 10.2 App Store Submission (iOS)

- [ ] Apple Developer Account ($99/year)
- [ ] App icons (1024x1024 + all required sizes)
- [ ] Screenshots: iPhone 6.7", 6.5", 5.5" (3 languages)
- [ ] Screenshots: iPad 12.9", 11" (if supporting iPad)
- [ ] App Store description (3 languages)
- [ ] Privacy Policy URL
- [ ] Terms of Service URL
- [ ] App Review guidelines compliance check
- [ ] TestFlight beta testing (at least 2 weeks)
- [ ] Submit for review
- [ ] Address review feedback (if rejected)

### 10.3 Play Store Submission (Android)

- [ ] Google Play Developer Account ($25 one-time)
- [ ] App icons + feature graphic (1024x500)
- [ ] Screenshots: phone + tablet (3 languages)
- [ ] Play Store listing (3 languages)
- [ ] Privacy Policy URL
- [ ] Content rating questionnaire
- [ ] Data safety section
- [ ] Internal testing → Closed testing → Open testing → Production
- [ ] Submit for review

### 10.4 Marketing & Launch

- [ ] Landing page (kinsaep.com)
- [ ] Social media accounts (Facebook, TikTok for Lao market)
- [ ] Launch announcement
- [ ] Tutorial videos (Lao language)
- [ ] Help center / FAQ
- [ ] Customer support channel (Line, WhatsApp, Facebook Messenger)

### 10.5 Phase 10 Milestone Checklist

- [ ] ✅ Production environment stable
- [ ] ✅ App approved on App Store
- [ ] ✅ App approved on Play Store
- [ ] ✅ Landing page live
- [ ] ✅ First real customer onboarded
- [ ] ✅ Support channel operational
- [ ] 🎉 **LAUNCHED!**

---

## Post-Launch Continuous Improvement

| Priority | Feature | Target |
|----------|---------|--------|
| High | Bug fixes & stability | Ongoing |
| High | User feedback collection | Week 1-4 |
| Medium | Payment gateway integration (BCEL OnePay, JDB) | Month 2 |
| Medium | Advanced loyalty features | Month 2-3 |
| Medium | API for third-party integrations | Month 3 |
| Low | White-label option | Month 4+ |
| Low | AI-powered insights | Month 6+ |

---

## 📊 Progress Tracking

ให้อัพเดทตาราง `README.md` (Progress section) ทุกครั้งที่ทำ phase เสร็จ:

```markdown
| Phase | Status | Progress |
|-------|--------|----------|
| Phase 1 | ✅ Complete | 100% |
| Phase 2 | 🔄 In Progress | 65% |
| Phase 3 | 🔲 Not Started | 0% |
```

---

> 📖 **เอกสารที่เกี่ยวข้อง:**
> - [02-ARCHITECTURE.md](./02-ARCHITECTURE.md) — สถาปัตยกรรมระบบ
> - [03-DATABASE-SCHEMA.md](./03-DATABASE-SCHEMA.md) — Database schema
> - [04-API-DESIGN.md](./04-API-DESIGN.md) — API endpoints
> - [06-DEVELOPMENT-GUIDE.md](./06-DEVELOPMENT-GUIDE.md) — วิธีเริ่ม develop
> - [08-DEPLOYMENT-GUIDE.md](./08-DEPLOYMENT-GUIDE.md) — วิธี deploy
