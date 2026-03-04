# 🧪 KINSAEP POS - Testing Guide

## การทดสอบก่อน Deploy ใช้งานจริง

---

## 1️⃣ ทดสอบ Backend API

### เริ่มต้น Backend
```bash
cd server
npm run dev
```

Backend จะรันที่: http://localhost:3001  
Swagger Docs: http://localhost:3001/docs

### ทดสอบ Health Check
```bash
curl http://localhost:3001/v1/health
# ควรได้: {"status":"ok","timestamp":"..."}
```

### ทดสอบ Login
```bash
curl -X POST http://localhost:3001/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "phone": "+8562012345678",
    "password": "password123"
  }'
```

คุณจะได้ `accessToken` กลับมา — เก็บไว้ใช้ทดสอบ endpoint อื่นๆ

### รัน E2E Tests (อัตโนมัติ)
```bash
cd server
npm run test:e2e
```

ควรผ่านทั้งหมด 25+ test cases:
- ✅ Health check
- ✅ Auth (login, wrong password, unauthorized)
- ✅ Dashboard (stats, sales, top products, payment methods, hourly)
- ✅ Products CRUD
- ✅ Categories
- ✅ Customers CRUD with detail
- ✅ Employees CRUD
- ✅ Taxes CRUD
- ✅ Inventory (list, summary, low-stock)
- ✅ Stores
- ✅ Shifts
- ✅ Orders (create, list, receipt, discount calculation)

---

## 2️⃣ ทดสอบ Web Dashboard

### เริ่มต้น Web
```bash
cd apps/web
npm run dev
```

Web จะรันที่: http://localhost:3000

### Checklist การทดสอบ

#### 🔐 Authentication
- [ ] เปิด http://localhost:3000
- [ ] ควรถูก redirect ไป `/login`
- [ ] Login ด้วย: `+8562012345678` / `password123`
- [ ] ควรเข้าสู่ Dashboard สำเร็จ
- [ ] ลอง Logout แล้ว login อีกครั้ง

#### 📊 Dashboard
- [ ] เห็นสถิติ: Today Orders, Today Revenue, Total Products, etc.
- [ ] เห็นกราฟ Sales Summary (7 วัน)
- [ ] เห็น Recent Orders (10 รายการล่าสุด)

#### 🛒 POS (Point of Sale)
- [ ] ไปที่ `/dashboard/pos`
- [ ] เห็นสินค้าทั้งหมดในตาราง
- [ ] ค้นหาสินค้าได้
- [ ] กรองตาม Category ได้
- [ ] คลิกสินค้าเพื่อเพิ่มเข้าตะกร้า
- [ ] ปรับจำนวนสินค้าในตะกร้า (+/-)
- [ ] ลบสินค้าออกจากตะกร้า
- [ ] ใส่ส่วนลด (Fixed/Percentage)
- [ ] คลิก "ชำระเงิน"
- [ ] เลือกวิธีชำระ (เงินสด/QR/บัตร)
- [ ] ถ้าเงินสด: ใส่เงินที่ได้รับ → เห็นเงินทอน
- [ ] กด "ยืนยันการชำระเงิน"
- [ ] เห็นหน้า Success
- [ ] กด "อันเดอร์ใหม่"

#### 📦 Products
- [ ] ไปที่ `/dashboard/products`
- [ ] เห็นรายการสินค้าทั้งหมด
- [ ] คลิก "เพิ่มสินค้า"
- [ ] กรอกข้อมูล: ชื่อ, ราคา, SKU, Category
- [ ] บันทึกสำเร็จ
- [ ] แก้ไขสินค้า
- [ ] ลบสินค้า (ถ้าไม่มี order)

#### 🏷️ Categories
- [ ] ไปที่ `/dashboard/categories`
- [ ] เห็น Category cards
- [ ] เพิ่ม Category ใหม่
- [ ] แก้ไข Category
- [ ] ลบ Category (ถ้าไม่มีสินค้า)

#### 🧾 Orders
- [ ] ไปที่ `/dashboard/orders`
- [ ] เห็นรายการ Orders ทั้งหมด
- [ ] กรองตามสถานะ (All/Open/Completed/Voided)
- [ ] คลิกดู Order detail
- [ ] เห็นรายการสินค้า, ยอดรวม, การชำระเงิน
- [ ] คลิก "พิมพ์ใบเสร็จ" (เปิดหน้าต่างใหม่)

#### 👥 Customers
- [ ] ไปที่ `/dashboard/customers`
- [ ] เห็นรายการลูกค้า
- [ ] คลิก "เพิ่มลูกค้า"
- [ ] กรอก: ชื่อ, เบอร์โทร, อีเมล
- [ ] บันทึกสำเร็จ
- [ ] คลิกชื่อลูกค้าเพื่อดูรายละเอียด
- [ ] เห็น: ข้อมูลลูกค้า, แต้มสะสม, ยอดใช้จ่ายรวม, ประวัติ Orders

#### 👔 Employees
- [ ] ไปที่ `/dashboard/employees`
- [ ] เห็นรายการพนักงาน
- [ ] คลิก "เพิ่มพนักงาน"
- [ ] กรอก: ชื่อ, เบอร์โทร, บทบาท (Owner/Manager/Cashier), PIN
- [ ] บันทึกสำเร็จ
- [ ] แก้ไขพนักงาน
- [ ] Toggle สถานะ Active/Inactive
- [ ] ลบพนักงาน

#### 📊 Inventory
- [ ] ไปที่ `/dashboard/inventory`
- [ ] เห็น Summary cards (Total/Low Stock/Out of Stock)
- [ ] เห็นตารางสินค้าพร้อมจำนวนคงเหลือ
- [ ] กรอง: ทั้งหมด/ใกล้หมด/หมดแล้ว
- [ ] คลิก "ปรับ" เพื่อแก้ไขจำนวน
- [ ] แก้ไข Threshold (เตือนเมื่อเหลือน้อยกว่า)
- [ ] บันทึกสำเร็จ

#### 📈 Reports
- [ ] ไปที่ `/dashboard/reports`
- [ ] เห็นกราฟยอดขายรายวัน (7/14/30 วัน)
- [ ] เห็นสินค้าขายดี Top 10
- [ ] เห็นสัดส่วนวิธีชำระเงิน (เงินสด/QR/บัตร)
- [ ] เห็นกราฟยอดขายตามชั่วโมง (วันนี้)
- [ ] สลับช่วงเวลา (7/14/30 วัน)

#### 💰 Shifts
- [ ] ไปที่ `/dashboard/shifts`
- [ ] ถ้ายังไม่มี Shift: คลิก "เปิดกะ"
- [ ] ใส่เงินเริ่มต้น
- [ ] เปิดกะสำเร็จ
- [ ] ทำ Order 2-3 รายการ
- [ ] คลิก "ปิดกะ"
- [ ] เห็นสรุป: เงินเริ่มต้น, ยอดขาย, จำนวน Orders
- [ ] ปิดกะสำเร็จ
- [ ] เห็นประวัติกะที่ผ่านมา
- [ ] คลิกดูรายละเอียดกะ

#### ⚙️ Settings
- [ ] ไปที่ `/dashboard/settings`
- [ ] เห็นข้อมูลผู้ใช้
- [ ] คลิก "Tax Settings"
- [ ] เพิ่ม/แก้ไข/ลบ Tax rate
- [ ] Toggle Default/Active

#### 🏪 Multi-Store (ถ้ามีหลายสาขา)
- [ ] เห็น Store switcher ใน Sidebar
- [ ] คลิกเปลี่ยนสาขา
- [ ] หน้าเว็บ reload
- [ ] ข้อมูลเปลี่ยนตามสาขาที่เลือก

---

## 3️⃣ ทดสอบ Mobile App

### เริ่มต้น Mobile
```bash
cd apps/mobile
npx expo start
```

กด `i` สำหรับ iOS Simulator หรือ `a` สำหรับ Android Emulator

### Checklist การทดสอบ

#### 🔐 Login
- [ ] เปิดแอพ
- [ ] เห็นหน้า Login
- [ ] Login ด้วย: `+8562012345678` / `password123`
- [ ] เข้าสู่แอพสำเร็จ

#### 🏠 Home Tab
- [ ] เห็นสถิติ Dashboard
- [ ] เห็น Recent Orders

#### 🛒 POS Tab
- [ ] เห็นสินค้าทั้งหมดในตาราง
- [ ] ค้นหาสินค้าได้
- [ ] กรองตาม Category
- [ ] แตะสินค้าเพื่อเพิ่มเข้าตะกร้า
- [ ] ปรับจำนวน (+/-)
- [ ] ลบสินค้าออกจากตะกร้า
- [ ] แตะ "ชำระเงิน"
- [ ] เห็น Payment Modal
- [ ] เลือกวิธีชำระ (เงินสด/QR/บัตร)
- [ ] ถ้าเงินสด: ใส่เงินที่ได้รับ
- [ ] แตะปุ่มจำนวนเงินด่วน (5,000 / 10,000 / 20,000 ฯลฯ)
- [ ] เห็นเงินทอนคำนวณถูกต้อง
- [ ] แตะ "ยืนยัน"
- [ ] Order สำเร็จ
- [ ] Modal ปิดอัตโนมัติ
- [ ] ตะกร้าว่างเปล่า

#### 🧾 Orders Tab
- [ ] เห็นรายการ Orders
- [ ] Pull-to-refresh
- [ ] แตะดู Order detail
- [ ] เห็นรายการสินค้า, ยอดรวม

#### ⏰ Shifts Tab
- [ ] เห็นสถานะกะปัจจุบัน
- [ ] ถ้ายังไม่เปิด: แตะ "เปิดกะ"
- [ ] ใส่เงินเริ่มต้น
- [ ] เปิดกะสำเร็จ
- [ ] ทำ Order 2-3 รายการ
- [ ] แตะ "ปิดกะ"
- [ ] เห็นสรุปกะ
- [ ] ปิดกะสำเร็จ
- [ ] เห็นประวัติกะ
- [ ] แตะดูรายละเอียดกะ

#### ⚙️ Settings Tab
- [ ] เห็นข้อมูลผู้ใช้
- [ ] แตะ "Logout"
- [ ] กลับไปหน้า Login

---

## 4️⃣ ทดสอบ Integration (ทั้งระบบ)

### Scenario 1: ขายสินค้าครบวงจร
1. **Web**: Login → เปิดกะใหม่
2. **Mobile**: Login → สร้าง Order (สินค้า 3 รายการ, ส่วนลด 10%, ชำระเงินสด)
3. **Web**: ไป Orders → เห็น Order ที่เพิ่งสร้าง
4. **Web**: คลิกดู Order detail → พิมพ์ใบเสร็จ
5. **Web**: ไป Reports → เห็นยอดขายเพิ่มขึ้น
6. **Web**: ไป Inventory → เห็นจำนวนสินค้าลดลง
7. **Web**: ปิดกะ → เห็นยอดขายสรุปถูกต้อง

### Scenario 2: จัดการลูกค้า + Loyalty
1. **Web**: สร้างลูกค้าใหม่ (ชื่อ: Test Customer)
2. **Mobile**: สร้าง Order โดยเลือกลูกค้า Test Customer (ยอด ₭100,000)
3. **Web**: ไป Customers → คลิกดู Test Customer
4. **Web**: เห็นแต้มสะสม = 10 points (100,000 / 10,000)
5. **Web**: เห็นยอดใช้จ่ายรวม = ₭100,000
6. **Web**: เห็นประวัติ Order 1 รายการ

### Scenario 3: Multi-Store (ถ้ามีหลายสาขา)
1. **Web**: Login → เห็น Store switcher
2. **Web**: สร้าง Order ที่สาขา A
3. **Web**: Switch ไปสาขา B
4. **Web**: ไป Orders → ไม่เห็น Order ของสาขา A
5. **Web**: Switch กลับสาขา A → เห็น Order อีกครั้ง

---

## 5️⃣ ทดสอบ Performance

### Load Testing (Backend)
```bash
# ติดตั้ง Apache Bench
sudo apt-get install apache2-utils

# ทดสอบ 1000 requests, 10 concurrent
ab -n 1000 -c 10 http://localhost:3001/v1/health

# ควรได้ >100 req/sec
```

### Database Query Performance
```bash
cd server
npx prisma studio
# เปิด Prisma Studio → ดูข้อมูลในตาราง
# ตรวจสอบว่า indexes ทำงานถูกต้อง
```

---

## 6️⃣ ทดสอบ Security

### ✅ Checklist
- [ ] ไม่สามารถเข้า `/dashboard` โดยไม่ login
- [ ] Token หมดอายุหลัง 15 นาที → ต้อง refresh
- [ ] Refresh token หมดอายุหลัง 7 วัน → ต้อง login ใหม่
- [ ] Password ถูก hash (bcrypt) ใน database
- [ ] JWT secret ไม่ถูก commit ใน Git
- [ ] CORS เปิดเฉพาะ origin ที่กำหนด
- [ ] Rate limiting ทำงาน (ลอง login ผิด 10 ครั้ง → ถูกบล็อค)
- [ ] SQL injection ป้องกันด้วย Prisma (parameterized queries)
- [ ] XSS ป้องกันด้วย React (auto-escape)

---

## 7️⃣ ทดสอบ Error Handling

### ทดสอบ Error Cases
- [ ] Login ด้วย password ผิด → เห็น error message
- [ ] สร้าง Product โดยไม่ใส่ชื่อ → validation error
- [ ] สร้าง Order โดยไม่มีสินค้า → error
- [ ] ชำระเงินสดน้อยกว่ายอดรวม → error
- [ ] ลบ Category ที่มีสินค้าอยู่ → error
- [ ] Backend ปิด → Web/Mobile แสดง error message
- [ ] Network timeout → แสดง error และ retry ได้

---

## 8️⃣ ทดสอบ Data Integrity

### ตรวจสอบข้อมูลใน Database
```bash
cd server
npx prisma studio
```

#### ตรวจสอบ:
- [ ] Order.total = sum(OrderItem.total) + tax - discount + tip
- [ ] OrderItem.total = quantity × unitPrice - discount
- [ ] Customer.points เพิ่มขึ้นเมื่อ Order completed
- [ ] Customer.totalSpent = sum(completed orders)
- [ ] Inventory.quantity ลดลงเมื่อ Order completed
- [ ] Shift.totalSales = sum(orders in shift)
- [ ] Payment.changeAmount = receivedAmount - amount (สำหรับเงินสด)

---

## 9️⃣ Browser Compatibility (Web)

### ทดสอบบน Browsers
- [ ] Chrome (latest)
- [ ] Firefox (latest)
- [ ] Safari (latest)
- [ ] Edge (latest)
- [ ] Mobile Safari (iOS)
- [ ] Chrome Mobile (Android)

### ทดสอบ Responsive
- [ ] Desktop (1920×1080)
- [ ] Laptop (1366×768)
- [ ] Tablet (768×1024)
- [ ] Mobile (375×667)

---

## 🔟 Final Checklist ก่อน Deploy

### Code Quality
- [ ] ไม่มี console.log ที่ไม่จำเป็น
- [ ] ไม่มี TODO comments
- [ ] ไม่มี hardcoded secrets
- [ ] ไม่มี unused imports
- [ ] Code formatted (Prettier)
- [ ] TypeScript errors = 0

### Environment
- [ ] .env.example อัพเดทครบ
- [ ] .env ไม่ถูก commit
- [ ] .gitignore ครบถ้วน

### Database
- [ ] Migrations ทั้งหมด applied
- [ ] Seed data ทำงาน
- [ ] Backup strategy พร้อม

### Documentation
- [ ] README.md อัพเดท
- [ ] DEPLOYMENT.md ครบถ้วน
- [ ] API docs (Swagger) ถูกต้อง

### Testing
- [ ] E2E tests ผ่านทั้งหมด
- [ ] Manual testing checklist ครบ
- [ ] Performance acceptable

### Security
- [ ] Secrets ใช้ environment variables
- [ ] HTTPS enabled (production)
- [ ] CORS configured
- [ ] Rate limiting enabled

---

## 📞 หากพบปัญหา

### Debug Steps
1. ตรวจสอบ logs: `pm2 logs` (backend) หรือ Console (web/mobile)
2. ตรวจสอบ Network tab ใน DevTools
3. ตรวจสอบ Database ใน Prisma Studio
4. ลอง restart services
5. ลบ `node_modules` และ install ใหม่

### Common Issues
- **CORS error**: ตรวจสอบ `CORS_ORIGINS` ใน backend .env
- **Database connection failed**: ตรวจสอบ `DATABASE_URL`
- **Token expired**: Login ใหม่
- **Mobile can't connect**: ตรวจสอบ `EXPO_PUBLIC_API_URL`

---

## ✅ เมื่อทดสอบครบแล้ว

คุณพร้อม Deploy แล้ว! 🚀

ดูคู่มือ Deploy ที่: [DEPLOYMENT.md](DEPLOYMENT.md)
