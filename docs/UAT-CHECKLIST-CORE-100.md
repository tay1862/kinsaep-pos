# KINSAEP POS Core-100 UAT Checklist

ใช้สำหรับทดสอบก่อน deploy production และก่อนส่งมอบลูกค้า

Legend:
- `[x]` = ผ่านแล้ว
- `[~]` = ผ่านใน automation/partial ต้องยืนยันจริงบน device เพิ่ม
- `[ ]` = ยังไม่ทดสอบ

## Test Environment
- API: `http://localhost:3007/v1`
- Web: `http://localhost:3000`
- Android: APK build (EAS preview/production)
- iOS: Safari PWA (Add to Home Screen, standalone)
- Test user owner: `aphiluck / changeme123`
- Test date: `2026-03-12`
- Tester: `Codex + aphilack`

## Platform Matrix (ต้องผ่านทุกช่องทาง)
- [x] Desktop Chrome (Web)
- [~] Android APK (Native)
- [~] iPhone Safari PWA (Standalone)
- [~] iPad Safari PWA (Standalone)

## 1. Login / Auth
- [x] Login ด้วย owner สำเร็จ
- [x] Logout แล้ว login ใหม่สำเร็จ
- [x] Token หมดอายุแล้วระบบ refresh token ได้
- [x] ไม่มี redirect loop ระหว่าง `/login`, `/dashboard`, `/admin`

## 2. Shift
- [x] เปิดกะใหม่สำเร็จ
- [x] เห็น active shift banner ในหน้า Shifts
- [x] หน้า POS แสดงสถานะกะเปิด
- [x] ถ้าไม่มีกะเปิด ระบบ block checkout พร้อมข้อความชัดเจน
- [x] ปิดกะสำเร็จ พร้อม expected/difference ถูกต้อง
- [x] ยอดขายในกะและจำนวน completed orders แสดงตรงกับข้อมูลจริง

## 3. POS Checkout
- [x] เพิ่มสินค้าเข้าตะกร้าได้
- [x] ค้นหาสินค้าและกรองหมวดหมู่ได้
- [x] ใช้ส่วนลดแบบจำนวนเงินได้
- [x] ใช้ส่วนลดแบบเปอร์เซ็นต์ได้
- [x] ชำระเงินสดและคำนวณเงินทอนถูกต้อง
- [x] ชำระ QR/Card สำเร็จ
- [x] พักบิลและเรียกบิลกลับมาได้
- [~] หลังชำระเสร็จ พิมพ์ใบเสร็จได้ทันที

## 4. Customer in POS
- [x] เลือกลูกค้าจากเบอร์โทรใน POS ได้
- [x] กรอก customer ID แล้วผูกลูกค้าได้
- [x] ถ้าไม่เลือกลูกค้า ออเดอร์เป็น Walk-in
- [x] ลูกค้าที่ผูกใน POS ไปแสดงในหน้า Orders ถูกต้อง
- [x] สร้างลูกค้าใหม่จากหน้า POS ได้ (เมื่อค้นหาไม่เจอ)

## 5. Orders
- [x] รายการ Orders โหลดได้ไม่ error
- [x] เปิด modal รายละเอียดออเดอร์ได้
- [~] พิมพ์ใบเสร็จจากหน้า Orders ได้
- [x] Void order พร้อม reason ได้
- [x] Refund order พร้อม reason ได้
- [x] สถานะ order เปลี่ยนและรีเฟรชรายการทันที

## 6. Inventory / Loyalty Side Effects
- [x] Completed order ตัดสต็อกถูกต้อง
- [x] Void/Refund คืนสต็อกถูกต้อง
- [x] แต้มลูกค้าเพิ่มเมื่อ completed order
- [x] แต้มลูกค้าถูก rollback เมื่อ refund/void order ที่เคย completed

## 7. Core CRUD Pages
- [x] Products โหลด/เพิ่ม/แก้ไขได้
- [x] Categories โหลด/เพิ่ม/แก้ไขได้
- [x] Customers โหลด/เพิ่ม/ดูรายละเอียดได้
- [x] Employees โหลด/เพิ่ม/แก้ไขได้
- [x] Tax settings โหลดและบันทึกได้

## 8. Superadmin (Owner of platform)
- [x] Login superadmin แล้วเข้า `/admin` ได้
- [x] ดู tenant list ได้
- [x] สร้าง tenant ได้
- [x] approve/reject pending registrations ได้
- [x] เปลี่ยน plan tenant ได้
- [x] ดู system stats และ activity logs ได้

## 9. Registration
- [x] Register web สำเร็จและ status เป็น `pending_approval`
- [x] บัญชี pending ยัง login ไม่ได้
- [x] เมื่อ approve แล้ว login ได้ทันที
- [x] เมื่อ reject แล้ว login ไม่ได้

## 10. Smoke Before Deploy
- [x] รัน `scripts/smoke-core.sh` ผ่าน
- [x] รัน `SMOKE_WRITE=1 scripts/smoke-core.sh` ผ่าน
- [x] ไม่มี error 5xx ใน endpoint หลัก

## 11. PWA-specific (iOS Default)
- [x] เปิด `/manifest.webmanifest` ได้ (ไม่โดน auth redirect)
- [x] เปิด `/sw.js` ได้ (status 200)
- [ ] Add to Home Screen บน iPhone สำเร็จ
- [ ] Add to Home Screen บน iPad สำเร็จ
- [ ] เปิดจาก Home Screen แล้วเข้า standalone mode จริง
- [ ] Login/refresh token/store switch ทำงานปกติใน standalone
- [x] Offline แล้วเปิดหน้า fallback `/offline` ได้
- [~] Offline แล้ว checkout ถูก block พร้อมข้อความชัดเจน
- [ ] Receipt AirPrint เปิดได้จาก POS/Orders
- [~] Receipt Share/Save PDF ทำงานได้อย่างน้อย 1 fallback

## 12. Android Release Readiness
- [x] รัน `scripts/release-android-apk.sh <apk_url>` ได้ผลลัพธ์ครบ
- [x] ได้ไฟล์ `.apk` + `.sha256` + release runbook
- [ ] ติดตั้งจากไฟล์ APK บน Android เครื่องจริงได้

## UAT Sign-off
- [ ] ผ่านทั้งหมด
- [x] ไม่มี P0/P1 ค้าง
- [~] พร้อม deploy production

Approved by: `________________`
