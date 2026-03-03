# 05 — UX/UI Design System

> Brand identity, color palette, typography, components, screen wireframes, interaction patterns  
> "KINSAEP Design Language" — ทันสมัย เป็นเอกลักษณ์ ใช้ง่าย

---

## 1. Brand Identity

### 1.1 Brand Name & Meaning

| Item | Value |
|------|-------|
| **Name** | KINSAEP POS (ກິນແຊບ POS) |
| **Meaning** | "ກິນແຊບ" = กินอร่อย / Eat deliciously — สื่อถึงความเป็นลาว |
| **Tagline (ລາວ)** | ຄົບຈົບໃນມືທ່ານ |
| **Tagline (ไทย)** | ครบจบในมือคุณ |
| **Tagline (EN)** | Your Business, Simplified |

### 1.2 Logo Guidelines

```
Logo Concept:
┌──────────────────────────────────────────────────┐
│                                                  │
│   🔶  KINSAEP                                    │
│       ─────── P O S                              │
│                                                  │
│   Logo mark: Stylized "K" ผสมกับรูป shopping bag │
│   + steam/flame motif (สื่อถึง "แซบ/ร้อน")       │
│                                                  │
│   Variants:                                      │
│   - Full logo (icon + text)                      │
│   - Icon only (for app icon, favicon)            │
│   - Text only (for small spaces)                 │
│   - Monochrome (for receipts, single-color)      │
│                                                  │
└──────────────────────────────────────────────────┘

App Icon Sizes Required:
├── iOS: 1024x1024 (App Store), 180x180 (@3x), 120x120 (@2x), 60x60 (@1x)
├── Android: 512x512 (Play Store), 192x192 (xxxhdpi), 144x144 (xxhdpi)
└── Adaptive Icon (Android): foreground layer + background layer
```

### 1.3 Design Philosophy

| Principle | Description |
|-----------|-------------|
| **"Soft Power"** | มุมโค้งมน, เงาเบาๆ, สีนุ่มตา — ไม่ก้าวร้าว |
| **"One-Thumb"** | ทุกอย่างทำมือเดียวบนมือถือ — ปุ่มสำคัญอยู่ล่าง |
| **"Speed First"** | ขายได้ภายใน 3 tap — เลือกสินค้า → ชำระ → เสร็จ |
| **"Joyful"** | Micro-animations, haptic feedback — ทำให้รู้สึกดีเมื่อใช้ |
| **"Inclusive"** | รองรับ 3 ภาษา, font ที่อ่านง่าย, contrast เพียงพอ |

---

## 2. Color System

### 2.1 Primary Palette

```
┌─────────────────────────────────────────────────────────────┐
│  PRIMARY — Spicy Orange (สื่อถึงความ "แซบ" ของลาว)          │
│  ┌─────────┬─────────┬─────────┬─────────┬─────────┐       │
│  │  50     │  100    │  300    │  500    │  700    │       │
│  │ #FFF4ED │ #FFE0CC │ #FFB088 │ #FF6B35 │ #CC4A1A │       │
│  └─────────┴─────────┴─────────┴─────────┴─────────┘       │
│                                                              │
│  SECONDARY — Teal Green (ความน่าเชื่อถือ / เงิน)            │
│  ┌─────────┬─────────┬─────────┬─────────┬─────────┐       │
│  │  50     │  100    │  300    │  500    │  700    │       │
│  │ #F0FDFB │ #CCFBF1 │ #6EE7C2 │ #1B998B │ #0F6E64 │       │
│  └─────────┴─────────┴─────────┴─────────┴─────────┘       │
└─────────────────────────────────────────────────────────────┘
```

### 2.2 Semantic Colors

| Role | Light Mode | Dark Mode | Usage |
|------|-----------|-----------|-------|
| **Primary** | `#FF6B35` | `#FF8A5C` | ปุ่มหลัก, links, active states |
| **Secondary** | `#1B998B` | `#2ECDC1` | ปุ่มรอง, icons, badges |
| **Background** | `#F8F9FA` | `#0F0F0F` | พื้นหลังหน้าจอ |
| **Surface** | `#FFFFFF` | `#1A1A1A` | Cards, modals, sheets |
| **Surface Elevated** | `#FFFFFF` | `#252525` | Elevated cards, popovers |
| **Border** | `#E5E7EB` | `#2D2D2D` | เส้นขอบ, dividers |
| **Text Primary** | `#111827` | `#F9FAFB` | ข้อความหลัก |
| **Text Secondary** | `#6B7280` | `#9CA3AF` | ข้อความรอง, labels |
| **Text Disabled** | `#D1D5DB` | `#4B5563` | Disabled state |
| **Success** | `#10B981` | `#34D399` | สำเร็จ, รายรับ, stock เพียงพอ |
| **Warning** | `#F59E0B` | `#FBBF24` | เตือน, low stock |
| **Error** | `#EF4444` | `#F87171` | ผิดพลาด, รายจ่าย, ลบ |
| **Info** | `#3B82F6` | `#60A5FA` | ข้อมูล, links |

### 2.3 Custom Theme Accents (User Selectable)

ผู้ใช้สามารถเลือก accent color สำหรับร้านของตัวเอง:

```
Preset accents:
🟠 Spicy Orange   #FF6B35  (default)
🔵 Ocean Blue     #3B82F6
🟣 Royal Purple   #8B5CF6
🔴 Cherry Red     #EF4444
🟢 Forest Green   #22C55E
🩷 Rose Pink      #F43F5E
🟡 Golden Yellow  #EAB308
⚫ Slate Gray     #64748B
```

### 2.4 Gradient (Brand Signature)

```css
/* KINSAEP signature gradient — ใช้สำหรับ headers, splash, special elements */
background: linear-gradient(135deg, #FF6B35 0%, #1B998B 100%);

/* Subtle version for backgrounds */
background: linear-gradient(135deg, #FFF4ED 0%, #F0FDFB 100%);
```

---

## 3. Typography

### 3.1 Font Families

| Language | Font | Fallback | Weight Available |
|----------|------|----------|-----------------|
| **ລາວ (Lao)** | Noto Sans Lao | Phetsarath OT, sans-serif | 300, 400, 500, 600, 700 |
| **ไทย (Thai)** | Noto Sans Thai | IBM Plex Sans Thai, sans-serif | 300, 400, 500, 600, 700 |
| **English** | Inter | SF Pro (iOS), Roboto (Android), sans-serif | 300, 400, 500, 600, 700 |
| **Monospace** | JetBrains Mono | SF Mono, monospace | 400, 700 |

### 3.2 Type Scale

| Name | Size (px) | Line Height | Weight | Usage |
|------|----------|-------------|--------|-------|
| `display` | 32 | 40 | Bold (700) | หน้า splash, welcome |
| `h1` | 28 | 36 | Bold (700) | หัวข้อหน้า |
| `h2` | 22 | 28 | Semibold (600) | หัวข้อส่วน |
| `h3` | 18 | 24 | Semibold (600) | หัวข้อย่อย, card title |
| `body-lg` | 16 | 24 | Regular (400) | ข้อความหลัก |
| `body` | 14 | 20 | Regular (400) | ข้อความทั่วไป |
| `body-sm` | 13 | 18 | Regular (400) | ข้อความรอง |
| `caption` | 12 | 16 | Regular (400) | Labels, hints |
| `overline` | 11 | 16 | Medium (500) | Category labels, badges |
| `price` | 24 | 32 | Bold (700) | ราคาสินค้า (Mono font) |
| `price-lg` | 32 | 40 | Bold (700) | ยอดรวม, total |
| `price-sm` | 16 | 20 | Semibold (600) | ราคาในรายการ |

### 3.3 Currency Formatting

| Currency | Format | Example |
|----------|--------|---------|
| LAK (₭) | `₭ #,###` | ₭ 250,000 |
| THB (฿) | `฿#,###.##` | ฿1,500.00 |
| USD ($) | `$#,###.##` | $12.50 |

> 📖 ดูเพิ่มเติม: [10-LOCALIZATION.md](./10-LOCALIZATION.md)

---

## 4. Spacing & Layout

### 4.1 Spacing Scale (8px base)

```
xs:   4px    (padding ข้างใน icon, badges)
sm:   8px    (gap ระหว่าง elements ใกล้กัน)
md:   12px   (padding ใน input fields)
base: 16px   (padding ใน cards, spacing ทั่วไป)
lg:   20px   (spacing ระหว่าง sections)
xl:   24px   (margin ระหว่าง sections ใหญ่)
2xl:  32px   (page padding top/bottom)
3xl:  40px   (hero sections)
4xl:  48px   (tab bar height)
```

### 4.2 Border Radius

```
none: 0px     (tables, เส้นตรง)
sm:   6px     (badges, small buttons)
md:   10px    (input fields, small cards)
lg:   16px    (cards, modals)  ← DEFAULT for most elements
xl:   20px    (large cards, sheets)
2xl:  24px    (floating buttons)
full: 9999px  (pills, circular avatars)
```

### 4.3 Shadows (Elevation)

```css
/* Level 0: flat */
shadow-none

/* Level 1: subtle card */
shadow-sm:  0 1px 2px rgba(0,0,0,0.05)

/* Level 2: card, dropdown */
shadow-md:  0 4px 6px -1px rgba(0,0,0,0.07), 0 2px 4px rgba(0,0,0,0.05)

/* Level 3: modal, popover */
shadow-lg:  0 10px 15px -3px rgba(0,0,0,0.08), 0 4px 6px rgba(0,0,0,0.04)

/* Level 4: floating button */
shadow-xl:  0 20px 25px -5px rgba(0,0,0,0.1), 0 8px 10px rgba(0,0,0,0.04)
```

### 4.4 Safe Areas

```
iOS:    SafeAreaView (top notch, bottom home indicator)
Android: StatusBar padding, navigation bar padding
Tab Bar: 60px height + safe area bottom
```

---

## 5. Component Library

### 5.1 Buttons

```
┌─────────────────────────────────────────────────────┐
│  Primary Button                                      │
│  ┌─────────────────────────────────┐                 │
│  │     ✅ ຢືນຢັນການຊຳລະ           │ bg: primary    │
│  └─────────────────────────────────┘ text: white     │
│                                      radius: lg      │
│  Secondary Button                    height: 48px    │
│  ┌─────────────────────────────────┐                 │
│  │     📦 ເພີ່ມສິນຄ້າ              │ bg: secondary  │
│  └─────────────────────────────────┘                 │
│                                                      │
│  Outline Button                                      │
│  ┌─────────────────────────────────┐                 │
│  │     🔙 ຍົກເລີກ                 │ border: primary │
│  └─────────────────────────────────┘ bg: transparent │
│                                                      │
│  Ghost Button                                        │
│  ┌─────────────────────────────────┐                 │
│  │     ⚙️ ຕັ້ງຄ່າ                  │ bg: transparent │
│  └─────────────────────────────────┘ text: primary   │
│                                                      │
│  Danger Button                                       │
│  ┌─────────────────────────────────┐                 │
│  │     🗑️ ລຶບ                     │ bg: error       │
│  └─────────────────────────────────┘                 │
│                                                      │
│  Icon Button (round)                                 │
│  ┌───┐                                              │
│  │ + │  size: 44x44, radius: full                    │
│  └───┘                                              │
│                                                      │
│  Sizes: sm (36px), md (44px), lg (52px)              │
│  States: default, pressed, disabled, loading         │
└─────────────────────────────────────────────────────┘
```

### 5.2 Input Fields

```
┌─────────────────────────────────────────────────────┐
│  Text Input                                          │
│  ┌─────────────────────────────────────────────┐     │
│  │ 🔍  ຄົ້ນຫາສິນຄ້າ...                        │     │
│  └─────────────────────────────────────────────┘     │
│  border: 1px border-color, radius: md               │
│  height: 48px, padding: 12px 16px                   │
│  Focus: border-color → primary, shadow glow          │
│                                                      │
│  Variants: default, error, disabled, with-icon       │
│  Types: text, number, password, search, phone        │
│                                                      │
│  Number Pad (for POS amounts)                        │
│  ┌─────┬─────┬─────┐                                │
│  │  1  │  2  │  3  │                                │
│  ├─────┼─────┼─────┤  height per key: 56px          │
│  │  4  │  5  │  6  │  font: price (mono, bold)      │
│  ├─────┼─────┼─────┤  gap: 4px                      │
│  │  7  │  8  │  9  │  haptic: light on tap          │
│  ├─────┼─────┼─────┤                                │
│  │  .  │  0  │  ⌫  │                                │
│  └─────┴─────┴─────┘                                │
│                                                      │
│  Quick Amount Buttons (LAK)                          │
│  ┌──────┐ ┌──────┐ ┌──────┐ ┌──────┐                │
│  │ 50K  │ │ 100K │ │ 200K │ │ 500K │                │
│  └──────┘ └──────┘ └──────┘ └──────┘                │
└─────────────────────────────────────────────────────┘
```

### 5.3 Cards

```
┌─────────────────────────────────────────────────────┐
│  Product Card (Grid View)                            │
│  ┌───────────────────┐                               │
│  │   ┌───────────┐   │  size: ~110x140              │
│  │   │   🖼️      │   │  image: 100%, aspect 1:1     │
│  │   │  (image)  │   │  radius: lg                  │
│  │   └───────────┘   │  shadow: sm                  │
│  │  ສົ້ມຕຳ           │  name: body-sm, 1-2 lines    │
│  │  ₭ 20,000         │  price: price-sm, primary    │
│  └───────────────────┘                               │
│                                                      │
│  Product Card (List View)                            │
│  ┌─────────────────────────────────────────────┐     │
│  │ 🖼️ │ ສົ້ມຕຳ                      ₭ 20,000  │     │
│  │    │ ອາຫານ • SKU: ST-001           qty: 48 │     │
│  └─────────────────────────────────────────────┘     │
│  height: 64px, image: 48x48 rounded                 │
│                                                      │
│  Order/Receipt Card                                  │
│  ┌─────────────────────────────────────────────┐     │
│  │ #260303-0001              09:15              │     │
│  │ ─────────────────────────────────────────── │     │
│  │ 3 items              ₭ 85,000               │     │
│  │ 💵 ເງິນສົດ           ສົມຈິດ                  │     │
│  └─────────────────────────────────────────────┘     │
│                                                      │
│  Dashboard Stat Card                                 │
│  ┌───────────────────────┐                           │
│  │ 📈 ລາຍຮັບມື້ນີ້        │                           │
│  │ ₭ 3,500,000           │  value: price-lg          │
│  │ ▲ 12.5% vs ມື້ວານ    │  change: success/error    │
│  └───────────────────────┘                           │
└─────────────────────────────────────────────────────┘
```

### 5.4 Bottom Sheet

```
┌─────────────────────────────────────────────────────┐
│  Bottom Sheet (ใช้แทน modal บน mobile)              │
│                                                      │
│  ┌─────────────────────────────────────────────┐     │
│  │ ════════ (drag handle, 36x4, radius full)   │     │
│  │                                              │     │
│  │  Title                            ✕ Close   │     │
│  │  ──────────────────────────────────────────  │     │
│  │                                              │     │
│  │  Content area                                │     │
│  │  (scrollable if needed)                      │     │
│  │                                              │     │
│  │  ┌────────────────────────────────────────┐  │     │
│  │  │         Primary Action Button          │  │     │
│  │  └────────────────────────────────────────┘  │     │
│  └─────────────────────────────────────────────┘     │
│                                                      │
│  radius: xl (top corners only)                       │
│  backdrop: rgba(0,0,0,0.5)                          │
│  animation: slide up 300ms ease-out                  │
│  snap points: 25%, 50%, 90% of screen height         │
└─────────────────────────────────────────────────────┘
```

### 5.5 Navigation

```
┌─────────────────────────────────────────────────────┐
│  Tab Bar (Bottom Navigation)                         │
│                                                      │
│  ┌─────────────────────────────────────────────┐     │
│  │  🛒        📦        📊       ☰            │     │
│  │  ຂາຍ      ສິນຄ້າ    ລາຍງານ   ເພີ່ມເຕີມ     │     │
│  └─────────────────────────────────────────────┘     │
│                                                      │
│  - Height: 60px + safe area                          │
│  - Active: primary color, icon filled                │
│  - Inactive: text-secondary, icon outlined           │
│  - Background: surface color                         │
│  - Max 5 tabs                                        │
│  - Animation: scale 1.0 → 1.1 on active             │
│                                                      │
│  Header Bar                                          │
│  ┌─────────────────────────────────────────────┐     │
│  │ ← Back    Title                    🔔  ⚙️   │     │
│  └─────────────────────────────────────────────┘     │
│  height: 56px, bg: surface or transparent            │
│  title: h3, centered or left-aligned                 │
└─────────────────────────────────────────────────────┘
```

### 5.6 Toast / Snackbar

```
┌─────────────────────────────────────────────────────┐
│  Toast Notification                                  │
│  ┌─────────────────────────────────────────────┐     │
│  │ ✅  ສ້າງສິນຄ້າສຳເລັດແລ້ວ           Undo   │     │
│  └─────────────────────────────────────────────┘     │
│                                                      │
│  Position: bottom (above tab bar), 16px margin       │
│  Duration: 3 seconds auto-dismiss                    │
│  Variants: success (green), error (red),             │
│            warning (yellow), info (blue)              │
│  Animation: slide up + fade in                       │
│  Swipe to dismiss                                    │
└─────────────────────────────────────────────────────┘
```

### 5.7 Badges & Tags

```
┌─────────────────────────────────────────────────────┐
│  Status Badge                                        │
│  ┌───────────┐ ┌───────────┐ ┌───────────┐          │
│  │ 🟢 Open   │ │ 🟡 Pending│ │ 🔴 Closed │          │
│  └───────────┘ └───────────┘ └───────────┘          │
│                                                      │
│  Count Badge (on icons)                              │
│  🔔³  — small circle, bg: error, text: white        │
│        size: 18x18, font: 11px bold                  │
│                                                      │
│  Category Tag                                        │
│  ┌──────────────┐                                    │
│  │ 🍔 ອາຫານ     │  radius: full, height: 28px      │
│  └──────────────┘  bg: category color (10% opacity) │
│                    text: category color              │
└─────────────────────────────────────────────────────┘
```

### 5.8 Empty States

```
┌─────────────────────────────────────────────────────┐
│  Empty State (ใช้ Lottie animation)                  │
│                                                      │
│  ┌─────────────────────────────────────────────┐     │
│  │                                              │     │
│  │          🎨 [Lottie Animation]               │     │
│  │          (shopping bag, empty box, etc.)      │     │
│  │                                              │     │
│  │      ยังไม่มีสินค้า                           │     │
│  │      เพิ่มสินค้าเพื่อเริ่มขาย                 │     │
│  │                                              │     │
│  │      ┌─────────────────────────┐             │     │
│  │      │   + ເພີ່ມສິນຄ້າ         │             │     │
│  │      └─────────────────────────┘             │     │
│  └─────────────────────────────────────────────┘     │
│                                                      │
│  Every list should have an empty state with:         │
│  1. Illustration/animation                           │
│  2. Title explaining what's missing                  │
│  3. CTA button to fix it                             │
└─────────────────────────────────────────────────────┘
```

### 5.9 Skeleton Loading

```
┌─────────────────────────────────────────────────────┐
│  Skeleton (แทน spinner — ดูดีกว่า)                  │
│                                                      │
│  ┌───────────────────┐ ┌───────────────────┐         │
│  │ ░░░░░░░░░░░░░░░░░ │ │ ░░░░░░░░░░░░░░░░░ │         │
│  │ ░░░░░░░░░         │ │ ░░░░░░░░░         │         │
│  │ ░░░░░             │ │ ░░░░░             │         │
│  └───────────────────┘ └───────────────────┘         │
│                                                      │
│  bg: surface, pulse animation 1.5s ease-in-out       │
│  radius: matches actual content shape                │
└─────────────────────────────────────────────────────┘
```

---

## 6. Screen Wireframes

### 6.1 POS / Sale Screen (Main)

```
┌──────────────────────────────────────────────────────────────┐
│ 📍 ສາຂາຕົ້ນຕານ              🔍 ค้นหา        📷 Scan       │
├────────────────────────┬─────────────────────────────────────┤
│ [ທັງໝົດ] [ອາຫານ]      │                                     │
│ [ເຄື່ອງດື່ມ] [ຂອງຫວານ]│         🛒 Cart                    │
├────────────────────────┤─────────────────────────────────────│
│ ┌─────┐ ┌─────┐ ┌─────┐│  ┌──────────────────────────────┐  │
│ │ 🖼️  │ │ 🖼️  │ │ 🖼️  ││  │ ສົ້ມຕຳ         x2   ₭40,000 │  │
│ │ສົ້ມຕຳ│ │ລາບ  │ │ຕຳໝາກ││  │  + ໄຂ່ດາວ          ₭ 5,000 │  │
│ │20,000│ │25,000│ │15,000││  │  📝 ບໍ່ໃສ່ຜັກຊີ              │  │
│ └─────┘ └─────┘ └─────┘│  ├──────────────────────────────┤  │
│ ┌─────┐ ┌─────┐ ┌─────┐│  │ ເບຍລາວ 640ml   x1   ₭25,000 │  │
│ │ 🖼️  │ │ 🖼️  │ │ 🖼️  ││  └──────────────────────────────┘  │
│ │ເບຍລາວ│ │ນ້ຳດື່ມ│ │ກາເຟ ││                                     │
│ │15,000│ │5,000 │ │12,000││                                     │
│ └─────┘ └─────┘ └─────┘│                                     │
│ ┌─────┐ ┌─────┐ ┌─────┐│  ───────────────────────────────── │
│ │ 🖼️  │ │ 🖼️  │ │ 🖼️  ││  ລວມ 3 ລາຍການ                    │
│ │ເຂົ້າໜຽວ│ │ປິ້ງໄກ່│ │ປາດັກ││  ລາຄາ              ₭ 110,000   │
│ │3,000 │ │18,000│ │20,000││  ສ່ວນຫຼຸດ              -₭ 5,000  │
│ └─────┘ └─────┘ └─────┘│  ພາສີ (10%)           ₭ 10,500   │
│                        │  ──────────────────────────────── │
│                        │  ຍອດລວມ          ₭ 115,500       │
│                        │                                     │
│                        │  ┌──────────────────────────────┐  │
│                        │  │    💳 ຊຳລະເງິນ  ₭115,500     │  │
│                        │  └──────────────────────────────┘  │
├────────────────────────┴─────────────────────────────────────┤
│  🛒 ຂາຍ     📦 ສິນຄ້າ    📊 ລາຍງານ    👥 ລູກຄ້າ    ☰ ອື່ນ  │
└──────────────────────────────────────────────────────────────┘
```

**Notes:**
- Product grid: 3 columns (phone), 4-5 columns (tablet)
- Category tabs: horizontal scroll
- Cart: right panel on tablet, bottom sheet on phone
- "ชำระเงิน" button: always visible, shows total, primary color
- Swipe right on product → quick add (haptic feedback)

### 6.2 Payment Screen

```
┌──────────────────────────────────────────────────────────────┐
│ ← ກັບຄືນ              ຊຳລະເງິນ                             │
├──────────────────────────────────────────────────────────────┤
│                                                              │
│  ยอดที่ต้องชำระ                                              │
│  ┌──────────────────────────────────────────────────────┐    │
│  │              ₭ 115,500                                │    │
│  └──────────────────────────────────────────────────────┘    │
│                                                              │
│  เลือกวิธีชำระ:                                             │
│  ┌────────────┐ ┌────────────┐ ┌────────────┐               │
│  │   💵       │ │   📱       │ │   💳       │               │
│  │  ເງິນສົດ   │ │  ໂອນເງິນ   │ │  QR Code  │               │
│  └────────────┘ └────────────┘ └────────────┘               │
│  ┌────────────┐ ┌────────────┐                               │
│  │   📝       │ │   🎁       │                               │
│  │ ເຊື່ອ/ໜີ້  │ │  ແຕ້ມ      │                               │
│  └────────────┘ └────────────┘                               │
│                                                              │
│  ── Cash Selected ──                                        │
│  จำนวนเงินที่รับ:                                            │
│  ┌──────────────────────────────────────────────────────┐    │
│  │  ₭ 200,000                                           │    │
│  └──────────────────────────────────────────────────────┘    │
│                                                              │
│  ┌──────┐ ┌──────┐ ┌──────┐ ┌──────┐                       │
│  │ 50K  │ │ 100K │ │ 200K │ │ พอดี  │                       │
│  └──────┘ └──────┘ └──────┘ └──────┘                       │
│                                                              │
│  เงินทอน:  ₭ 84,500                                        │
│                                                              │
│  ┌──────────────────────────────────────────────────────┐    │
│  │              ✅ ຢືນຢັນການຊຳລະ                        │    │
│  └──────────────────────────────────────────────────────┘    │
└──────────────────────────────────────────────────────────────┘
```

### 6.3 Payment Success Screen

```
┌──────────────────────────────────────────────────────────────┐
│                                                              │
│                     ✅ (Lottie checkmark)                    │
│                                                              │
│                   ຊຳລະສຳເລັດແລ້ວ!                            │
│                                                              │
│                   ₭ 115,500                                  │
│                   ເງິນທອນ: ₭ 84,500                         │
│                                                              │
│                   #260303-0001                               │
│                   03/03/2026 09:15                           │
│                                                              │
│               ┌──────────┐ ┌──────────┐                      │
│               │ 🖨️ ພິມ   │ │ 📤 ແຊຣ໌  │                      │
│               └──────────┘ └──────────┘                      │
│                                                              │
│  ┌──────────────────────────────────────────────────────┐    │
│  │              🛒 ຂາຍລາຍການໃໝ່                         │    │
│  └──────────────────────────────────────────────────────┘    │
└──────────────────────────────────────────────────────────────┘
```

### 6.4 Dashboard Screen

```
┌──────────────────────────────────────────────────────────────┐
│ 👋 ສະບາຍດີ, ສົມຈິດ            🔔²  ⚙️                       │
│ ຮ້ານກິນແຊບ • ສາຂາຕົ້ນຕານ                                   │
├──────────────────────────────────────────────────────────────┤
│                                                              │
│  ┌─────────────────────┐ ┌─────────────────────┐            │
│  │ 📈 ລາຍຮັບມື້ນີ້       │ │ 🧾 ຈຳນວນບິນ         │            │
│  │ ₭ 3,500,000         │ │ 52                  │            │
│  │ ▲ 12.5%             │ │ ▼ 3.7%              │            │
│  └─────────────────────┘ └─────────────────────┘            │
│  ┌─────────────────────┐ ┌─────────────────────┐            │
│  │ 💰 ກຳໄລ             │ │ 🎫 ຕັ໋ວສະເລ່ຍ        │            │
│  │ ₭ 1,200,000         │ │ ₭ 67,307            │            │
│  └─────────────────────┘ └─────────────────────┘            │
│                                                              │
│  ── ຍອດຂາຍ 7 ມື້ ──                                       │
│  ┌──────────────────────────────────────────────────┐        │
│  │   📊 [Bar Chart: daily revenue last 7 days]      │        │
│  │   ████                                           │        │
│  │   ████ ████                                      │        │
│  │   ████ ████ ████     ████                        │        │
│  │   ████ ████ ████ ████ ████ ████ ████             │        │
│  │   Mon  Tue  Wed  Thu  Fri  Sat  Sun              │        │
│  └──────────────────────────────────────────────────┘        │
│                                                              │
│  ── ສິນຄ້າຍອດນິຍົມ ──                                      │
│  ┌──────────────────────────────────────────────────┐        │
│  │ 1. ສົ້ມຕຳ          28 sold    ₭ 560,000         │        │
│  │ 2. ເບຍລາວ          22 sold    ₭ 550,000         │        │
│  │ 3. ລາບ             18 sold    ₭ 450,000         │        │
│  └──────────────────────────────────────────────────┘        │
│                                                              │
├──────────────────────────────────────────────────────────────┤
│  🛒 ຂາຍ     📦 ສິນຄ້າ    📊 ລາຍງານ    👥 ລູກຄ້າ    ☰ ອື່ນ  │
└──────────────────────────────────────────────────────────────┘
```

### 6.5 Table Map Screen (Restaurant)

```
┌──────────────────────────────────────────────────────────────┐
│ ← ກັບຄືນ            ແຜນຜັງໂຕະ            [ພາຍໃນ ▼]       │
├──────────────────────────────────────────────────────────────┤
│                                                              │
│  Legend: 🟢 ว่าง  🔴 มีลูกค้า  🟡 จอง  ⚫ ปิด              │
│                                                              │
│  ┌──────┐    ┌──────┐    ┌──────┐    ┌──────┐              │
│  │  T1  │    │  T2  │    │  T3  │    │  T4  │              │
│  │  🟢  │    │  🔴  │    │  🟢  │    │  🟡  │              │
│  │ 4 ที่ │    │ 4 ที่ │    │ 2 ที่ │    │ 6 ที่ │              │
│  └──────┘    │₭85K  │    └──────┘    │19:00 │              │
│              │ 45min│               └──────┘              │
│              └──────┘                                       │
│                                                              │
│  ┌──────┐    ┌──────────────┐    ┌──────┐                   │
│  │  T5  │    │     T6       │    │  T7  │                   │
│  │  🔴  │    │     🔴       │    │  🟢  │                   │
│  │ 2 ที่ │    │    8 ที่      │    │ 4 ที่ │                   │
│  │₭42K  │    │   ₭180K      │    └──────┘                   │
│  │ 20min│    │    1hr        │                               │
│  └──────┘    └──────────────┘                               │
│                                                              │
│  ── VIP Zone ──                                             │
│  ┌──────────────┐    ┌──────────────┐                       │
│  │    VIP-1     │    │    VIP-2     │                       │
│  │     🟢      │    │     🔴      │                       │
│  │    10 ที่     │    │    10 ที่     │                       │
│  └──────────────┘    │   ₭350K     │                       │
│                      │    2hr       │                       │
│                      └──────────────┘                       │
│                                                              │
│  ┌──────────────────────────────────────────────────────┐    │
│  │              + ເປີດໂຕະໃໝ່                             │    │
│  └──────────────────────────────────────────────────────┘    │
└──────────────────────────────────────────────────────────────┘
```

---

## 7. Interaction Patterns

### 7.1 Gestures

| Gesture | Action | Haptic |
|---------|--------|--------|
| **Tap** | Select item, press button | Light |
| **Long press** | Show context menu (edit, delete) | Medium |
| **Swipe right** (product) | Quick add to cart | Light |
| **Swipe left** (cart item) | Delete from cart | Medium |
| **Pull down** | Refresh list | None |
| **Pinch** (table map) | Zoom in/out | None |
| **Drag** (table map edit) | Move table position | None |

### 7.2 Haptic Feedback Schedule

| Event | Haptic Type |
|-------|-------------|
| Add item to cart | `impactLight` |
| Remove item from cart | `impactMedium` |
| Complete payment | `notificationSuccess` |
| Error / validation fail | `notificationError` |
| Scan barcode success | `impactLight` |
| Button press (primary) | `impactLight` |
| Delete action | `impactHeavy` |

### 7.3 Animation Specs

| Animation | Duration | Easing | Library |
|-----------|----------|--------|---------|
| Screen transition | 300ms | ease-in-out | React Navigation |
| Bottom sheet open | 300ms | spring (damping 20) | Reanimated |
| Bottom sheet close | 250ms | ease-out | Reanimated |
| Cart item add | 200ms | spring | Moti |
| Cart item remove | 200ms | ease-out | Moti |
| Success checkmark | 1000ms | — | Lottie |
| Skeleton pulse | 1500ms | ease-in-out | Reanimated |
| Toast slide up | 300ms | spring | Moti |
| Number counter | 500ms | ease-out | Reanimated |
| Page refresh (pull) | 300ms | ease-out | Native |

### 7.4 Sound Effects (Optional)

| Event | Sound |
|-------|-------|
| Barcode scan success | Soft "beep" |
| Payment complete | Soft "cha-ching" |
| New kitchen order (KDS) | Alert chime |

---

## 8. Responsive Breakpoints

| Device | Width | Layout |
|--------|-------|--------|
| **Phone (portrait)** | < 428px | Single column, bottom sheet cart |
| **Phone (landscape)** | < 926px | Two column (products + cart side by side) |
| **Tablet (portrait)** | 768-1024px | Two column, sidebar cart |
| **Tablet (landscape)** | > 1024px | Three column (categories + products + cart) |
| **Web Dashboard** | > 1280px | Full sidebar + main content |

---

## 9. Accessibility

| Requirement | Implementation |
|-------------|---------------|
| **Contrast ratio** | ≥ 4.5:1 for text, ≥ 3:1 for large text |
| **Touch target** | Minimum 44x44 px |
| **Font size** | Respect system font scaling (up to 200%) |
| **Screen reader** | All images have alt text, buttons have labels |
| **Color alone** | Never use color as sole indicator (add icons/text) |
| **Focus** | Visible focus ring for keyboard navigation (web) |
| **Motion** | Respect "reduce motion" system setting |

---

## 10. Dark Mode

ทุก screen ต้องรองรับ Dark Mode โดยใช้ semantic color tokens:

```typescript
// theme/colors.ts
const colors = {
  light: {
    background: '#F8F9FA',
    surface: '#FFFFFF',
    text: '#111827',
    textSecondary: '#6B7280',
    border: '#E5E7EB',
    primary: '#FF6B35',
    // ...
  },
  dark: {
    background: '#0F0F0F',
    surface: '#1A1A1A',
    text: '#F9FAFB',
    textSecondary: '#9CA3AF',
    border: '#2D2D2D',
    primary: '#FF8A5C',
    // ...
  }
};
```

System preference detection + manual override in settings.

---

> 📖 **เอกสารที่เกี่ยวข้อง:**
> - [06-DEVELOPMENT-GUIDE.md](./06-DEVELOPMENT-GUIDE.md) — วิธี implement components
> - [10-LOCALIZATION.md](./10-LOCALIZATION.md) — Multi-language text
