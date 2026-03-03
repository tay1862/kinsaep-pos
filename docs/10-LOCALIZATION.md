# 10 — Localization (i18n / L10n)

> Multi-language support (ລາວ, ไทย, English), currency formatting, date/time, translation workflow

---

## 1. Supported Languages & Locales

| Language | Code | Locale | Currency | Calendar | Number Format |
|----------|------|--------|----------|----------|--------------|
| **ລາວ (Lao)** | `lo` | `lo-LA` | LAK (₭) | Buddhist Era optional | 1.234.567 |
| **ไทย (Thai)** | `th` | `th-TH` | THB (฿) | Buddhist Era optional | 1,234,567.00 |
| **English** | `en` | `en-US` | USD ($) | Gregorian | 1,234,567.00 |

**Default language:** ລາວ (lo)  
**Fallback language:** English (en) — if translation key is missing

---

## 2. i18n Architecture

### 2.1 Library

| Platform | Library | Reference |
|----------|---------|-----------|
| **Mobile** (React Native) | `i18next` + `react-i18next` + `expo-localization` | [i18next.com](https://www.i18next.com/) |
| **Web** (Next.js) | `next-intl` or `i18next` + `react-i18next` | [next-intl.dev](https://next-intl-dev.vercel.app/) |
| **Server** (NestJS) | `nestjs-i18n` | [nestjs-i18n](https://nestjs-i18n.com/) |

### 2.2 Translation File Structure

```
apps/mobile/i18n/
├── index.ts           # i18next configuration
├── lo.json            # ລາວ translations
├── th.json            # ไทย translations
└── en.json            # English translations

server/src/i18n/
├── lo/
│   └── messages.json  # Server error messages (Lao)
├── th/
│   └── messages.json
└── en/
    └── messages.json
```

### 2.3 i18next Configuration (Mobile)

```typescript
// apps/mobile/i18n/index.ts

import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import * as Localization from 'expo-localization';

import lo from './lo.json';
import th from './th.json';
import en from './en.json';

const deviceLanguage = Localization.getLocales()[0]?.languageCode || 'lo';

i18n.use(initReactI18next).init({
  resources: {
    lo: { translation: lo },
    th: { translation: th },
    en: { translation: en },
  },
  lng: deviceLanguage,           // Auto-detect device language
  fallbackLng: 'en',             // Fallback to English
  interpolation: {
    escapeValue: false,           // React already escapes
  },
  react: {
    useSuspense: false,
  },
});

export default i18n;
```

### 2.4 Usage in Components

```typescript
import { useTranslation } from 'react-i18next';

function PaymentScreen() {
  const { t } = useTranslation();

  return (
    <View>
      <Text>{t('payment.title')}</Text>
      <Text>{t('payment.total', { amount: formatCurrency(115500) })}</Text>
      <Button title={t('payment.confirm')} onPress={handlePayment} />
    </View>
  );
}
```

---

## 3. Translation Keys

### 3.1 Naming Convention

```
<module>.<section>.<element>

Examples:
  common.save              → ບັນທຶກ / บันทึก / Save
  common.cancel            → ຍົກເລີກ / ยกเลิก / Cancel
  common.delete            → ລຶບ / ลบ / Delete
  pos.title                → ຂາຍ / ขาย / Sale
  pos.cart.empty           → ຍັງບໍ່ມີສິນຄ້າ / ยังไม่มีสินค้า / No items yet
  product.create.title     → ເພີ່ມສິນຄ້າ / เพิ่มสินค้า / Add Product
  payment.method.cash      → ເງິນສົດ / เงินสด / Cash
  error.network            → ບໍ່ສາມາດເຊື່ອມຕໍ່... / ไม่สามารถเชื่อมต่อ... / Cannot connect...
```

### 3.2 Complete Translation File (Structure)

```json
// lo.json (ລາວ)
{
  "common": {
    "save": "ບັນທຶກ",
    "cancel": "ຍົກເລີກ",
    "delete": "ລຶບ",
    "edit": "ແກ້ໄຂ",
    "search": "ຄົ້ນຫາ",
    "confirm": "ຢືນຢັນ",
    "back": "ກັບຄືນ",
    "close": "ປິດ",
    "loading": "ກຳລັງໂຫລດ...",
    "noData": "ບໍ່ມີຂໍ້ມູນ",
    "retry": "ລອງໃໝ່",
    "yes": "ແມ່ນ",
    "no": "ບໍ່",
    "all": "ທັງໝົດ",
    "done": "ສຳເລັດ",
    "next": "ຕໍ່ໄປ",
    "previous": "ກ່ອນໜ້າ",
    "add": "ເພີ່ມ",
    "remove": "ເອົາອອກ",
    "share": "ແຊຣ໌",
    "print": "ພິມ",
    "export": "ສົ່ງອອກ",
    "import": "ນຳເຂົ້າ"
  },

  "auth": {
    "login": {
      "title": "ເຂົ້າສູ່ລະບົບ",
      "phone": "ເບີໂທລະສັບ",
      "password": "ລະຫັດຜ່ານ",
      "loginButton": "ເຂົ້າສູ່ລະບົບ",
      "forgotPassword": "ລືມລະຫັດຜ່ານ?",
      "register": "ສ້າງບັນຊີໃໝ່",
      "loginWithOtp": "ເຂົ້າດ້ວຍ OTP",
      "enterPin": "ໃສ່ລະຫັດ PIN"
    },
    "register": {
      "title": "ລົງທະບຽນ",
      "fullName": "ຊື່-ນາມສະກຸນ",
      "businessName": "ຊື່ທຸລະກິດ",
      "businessType": "ປະເພດທຸລະກິດ",
      "storeName": "ຊື່ສາຂາ",
      "createAccount": "ສ້າງບັນຊີ",
      "termsAgree": "ຂ້ອຍຍອมຮັບເງື່ອນໄຂການໃຊ້ງານ"
    },
    "otp": {
      "title": "ຢືນຢັນ OTP",
      "sent": "ສົ່ງ OTP ໄປທີ່ {{phone}}",
      "enter": "ໃສ່ລະຫັດ 6 ຫລັກ",
      "resend": "ສົ່ງ OTP ໃໝ່",
      "resendIn": "ສົ່ງໃໝ່ໃນ {{seconds}} ວິນາທີ",
      "expired": "OTP ໝົດອາຍຸ, ກະລຸນາສົ່ງໃໝ່"
    }
  },

  "pos": {
    "title": "ຂາຍ",
    "searchProduct": "ຄົ້ນຫາສິນຄ້າ...",
    "scan": "ສະແກນ",
    "cart": {
      "title": "ກະຕ່າ",
      "empty": "ຍັງບໍ່ມີສິນຄ້າ",
      "emptyHint": "ແຕະສິນຄ້າເພື່ອເພີ່ມ",
      "items": "{{count}} ລາຍການ",
      "subtotal": "ລາຄາ",
      "discount": "ສ່ວນຫຼຸດ",
      "tax": "ພາສີ",
      "total": "ຍອດລວມ",
      "clear": "ລ້າງກະຕ່າ",
      "note": "ໝາຍເຫດ"
    },
    "checkout": "ຊຳລະເງິນ",
    "openTickets": "ບິນຄ້າງ",
    "saveTicket": "ບັນທຶກບິນ"
  },

  "payment": {
    "title": "ຊຳລະເງິນ",
    "amountDue": "ຍອດທີ່ຕ້ອງຊຳລະ",
    "method": {
      "cash": "ເງິນສົດ",
      "bankTransfer": "ໂອນເງິນ",
      "qr": "QR Code",
      "credit": "ເຊື່ອ/ໜີ້",
      "points": "ແຕ້ມ"
    },
    "receivedAmount": "ຈຳນວນເງິນທີ່ຮັບ",
    "change": "ເງິນທອນ",
    "exact": "ພໍດີ",
    "confirm": "ຢືນຢັນການຊຳລະ",
    "splitPayment": "ແບ່ງຊຳລະ",
    "success": {
      "title": "ຊຳລະສຳເລັດແລ້ວ!",
      "receipt": "ໃບບິນ",
      "print": "ພິມ",
      "share": "ແຊຣ໌",
      "newSale": "ຂາຍລາຍການໃໝ່",
      "changeAmount": "ເງິນທອນ: {{amount}}"
    }
  },

  "product": {
    "title": "ສິນຄ້າ",
    "create": {
      "title": "ເພີ່ມສິນຄ້າ",
      "name": "ຊື່ສິນຄ້າ",
      "price": "ລາຄາຂາຍ",
      "costPrice": "ລາຄາທຶນ",
      "sku": "ລະຫັດ SKU",
      "barcode": "ບາໂຄ້ດ",
      "category": "ໝວດໝູ່",
      "trackInventory": "ຕິດຕາມສະຕັອກ",
      "addImage": "ເພີ່ມຮູບ"
    },
    "variant": "ຕົວເລືອກ",
    "modifier": "ສ່ວນເພີ່ມ",
    "active": "ເປີດໃຊ້ງານ",
    "inactive": "ປິດໃຊ້ງານ"
  },

  "category": {
    "title": "ໝວດໝູ່",
    "all": "ທັງໝົດ",
    "create": "ເພີ່ມໝວດໝູ່"
  },

  "inventory": {
    "title": "ສະຕັອກ",
    "quantity": "ຈຳນວນ",
    "lowStock": "ສະຕັອກຕ່ຳ",
    "outOfStock": "ໝົດສະຕັອກ",
    "adjustment": "ປັບສະຕັອກ",
    "purchaseOrder": "ໃບສັ່ງຊື້",
    "transfer": "ໂອນສະຕັອກ",
    "count": "ນັບສະຕັອກ",
    "supplier": "ຜູ້ສະໜອງ",
    "reason": {
      "damaged": "ເສຍຫາຍ",
      "lost": "ສູນຫາຍ",
      "stolen": "ຖືກລັກ",
      "tasting": "ຊິມ",
      "correction": "ແກ້ໄຂ",
      "other": "ອື່ນໆ"
    }
  },

  "customer": {
    "title": "ລູກຄ້າ",
    "create": "ເພີ່ມລູກຄ້າ",
    "name": "ຊື່ລູກຄ້າ",
    "phone": "ເບີໂທ",
    "email": "ອີເມວ",
    "group": "ກຸ່ມ",
    "points": "ແຕ້ມ",
    "purchaseHistory": "ປະຫວັດການຊື້"
  },

  "employee": {
    "title": "ພະນັກງານ",
    "create": "ເພີ່ມພະນັກງານ",
    "role": {
      "owner": "ເຈົ້າຂອງ",
      "manager": "ຜູ້ຈັດການ",
      "cashier": "ພະນັກງານຂາຍ",
      "kitchen": "ພະນັກງານຄົວ",
      "warehouse": "ພະນັກງານໂກດັງ"
    },
    "pin": "ລະຫັດ PIN",
    "permissions": "ສິດການໃຊ້ງານ"
  },

  "restaurant": {
    "tableMap": "ແຜນຜັງໂຕະ",
    "table": "ໂຕະ",
    "section": "ໂຊນ",
    "status": {
      "available": "ວ່າງ",
      "occupied": "ມີລູກຄ້າ",
      "reserved": "ຈອງ",
      "closed": "ປິດ"
    },
    "diningOption": {
      "dineIn": "ທານທີ່ຮ້ານ",
      "takeaway": "ຫໍ່ກັບ",
      "delivery": "ສົ່ງ"
    },
    "kitchen": "ຄົວ",
    "kds": "ຈໍສະແດງຄົວ"
  },

  "shift": {
    "title": "ກະ",
    "open": "ເປີດກະ",
    "close": "ປິດກະ",
    "openingAmount": "ເງິນເປີດກະ",
    "closingAmount": "ເງິນປິດກະ",
    "expectedAmount": "ເງິນທີ່ຄວນມີ",
    "difference": "ຜົນຕ່າງ",
    "cashIn": "ເງິນເຂົ້າ",
    "cashOut": "ເງິນອອກ",
    "summary": "ສະຫຼຸບກະ"
  },

  "report": {
    "title": "ລາຍງານ",
    "dashboard": "ພາບລວມ",
    "sales": "ຍອດຂາຍ",
    "products": "ສິນຄ້າ",
    "revenue": "ລາຍຮັບ",
    "orders": "ຈຳນວນບິນ",
    "profit": "ກຳໄລ",
    "averageTicket": "ຕັ໋ວສະເລ່ຍ",
    "topProducts": "ສິນຄ້າຍອດນິຍົມ",
    "today": "ມື້ນີ້",
    "yesterday": "ມື້ວານ",
    "thisWeek": "ອາທິດນີ້",
    "thisMonth": "ເດືອນນີ້",
    "custom": "ກຳນົດເອງ",
    "vs": "ທຽບກັບ",
    "up": "ເພີ່ມ",
    "down": "ຫຼຸດ"
  },

  "settings": {
    "title": "ຕັ້ງຄ່າ",
    "store": "ຮ້ານ",
    "receipt": "ໃບບິນ",
    "tax": "ພາສີ",
    "language": "ພາສາ",
    "currency": "ສະກຸນເງິນ",
    "theme": "ຮູບແບບ",
    "darkMode": "ໂໝດມືດ",
    "notification": "ແຈ້ງເຕືອນ",
    "printer": "ເຄື່ອງພິມ",
    "about": "ກ່ຽວກັບ",
    "logout": "ອອກຈາກລະບົບ",
    "subscription": "ແພັກເກດ"
  },

  "notification": {
    "title": "ແຈ້ງເຕືອນ",
    "lowStock": "{{product}} ສະຕັອກຕ່ຳ (ເຫຼືອ {{count}})",
    "newOrder": "ມີອໍເດີໃໝ່ #{{orderNumber}}",
    "shiftReminder": "ກະລຸນາປິດກະກ່ອນອອກ",
    "markAllRead": "ອ່ານທັງໝົດ"
  },

  "error": {
    "network": "ບໍ່ສາມາດເຊື່ອມຕໍ່ກັບເຊີບເວີ",
    "timeout": "ໝົດເວລາ ກະລຸນາລອງໃໝ່",
    "unauthorized": "ກະລຸນາເຂົ້າສູ່ລະບົບໃໝ່",
    "forbidden": "ທ່ານບໍ່ມີສິດເຂົ້າເຖິງ",
    "notFound": "ບໍ່ພົບຂໍ້ມູນ",
    "validation": "ກະລຸນາກວດສອບຂໍ້ມູນ",
    "server": "ເກີດຂໍ້ຜິດພາດ ກະລຸນາລອງໃໝ່",
    "offline": "ທ່ານກຳລັງໃຊ້ງານແບບ Offline"
  },

  "time": {
    "justNow": "ຫາກໍ",
    "minutesAgo": "{{count}} ນາທີກ່ອນ",
    "hoursAgo": "{{count}} ຊົ່ວໂມງກ່ອນ",
    "daysAgo": "{{count}} ມື້ກ່ອນ"
  },

  "onboarding": {
    "welcome": "ຍິນດີຕ້ອນຮັບ!",
    "step1Title": "ເພີ່ມສິນຄ້າ",
    "step1Desc": "ເລີ່ມຕົ້ນດ້ວຍການເພີ່ມສິນຄ້າຂອງທ່ານ",
    "step2Title": "ຕັ້ງຄ່າໃບບິນ",
    "step2Desc": "ໃສ່ຂໍ້ມູນຮ້ານ ໂລໂກ້ ແລະ ຮູບແບບໃບບິນ",
    "step3Title": "ເລີ່ມຂາຍ!",
    "step3Desc": "ທຸກຢ່າງພ້ອມແລ້ວ ເລີ່ມຂາຍໄດ້ເລີຍ",
    "skip": "ຂ້າມ",
    "getStarted": "ເລີ່ມຕົ້ນ"
  }
}
```

> **Note:** Thai (`th.json`) and English (`en.json`) follow the exact same key structure with translated values.

---

## 4. Currency Formatting

### 4.1 Currency Configuration

```typescript
// packages/utils/src/currency.ts

export const CURRENCY_CONFIG = {
  LAK: {
    code: 'LAK',
    symbol: '₭',
    name: { lo: 'ກີບ', th: 'กีบ', en: 'Kip' },
    decimals: 0,            // LAK ไม่มีทศนิยม
    thousandSep: ',',
    decimalSep: '.',
    symbolPosition: 'before', // ₭ 250,000
    symbolSpace: true,        // ₭ 250,000 (with space)
  },
  THB: {
    code: 'THB',
    symbol: '฿',
    name: { lo: 'ບາດ', th: 'บาท', en: 'Baht' },
    decimals: 2,
    thousandSep: ',',
    decimalSep: '.',
    symbolPosition: 'before', // ฿1,500.00
    symbolSpace: false,
  },
  USD: {
    code: 'USD',
    symbol: '$',
    name: { lo: 'ໂດລາ', th: 'ดอลลาร์', en: 'Dollar' },
    decimals: 2,
    thousandSep: ',',
    decimalSep: '.',
    symbolPosition: 'before', // $12.50
    symbolSpace: false,
  },
} as const;

export type CurrencyCode = keyof typeof CURRENCY_CONFIG;
```

### 4.2 Format Function

```typescript
export function formatCurrency(amount: number, currency: CurrencyCode): string {
  const config = CURRENCY_CONFIG[currency];
  const fixed = amount.toFixed(config.decimals);
  const [integer, decimal] = fixed.split('.');

  // Add thousand separators
  const formatted = integer.replace(/\B(?=(\d{3})+(?!\d))/g, config.thousandSep);

  const value = decimal ? `${formatted}${config.decimalSep}${decimal}` : formatted;
  const space = config.symbolSpace ? ' ' : '';

  return config.symbolPosition === 'before'
    ? `${config.symbol}${space}${value}`
    : `${value}${space}${config.symbol}`;
}

// Examples:
// formatCurrency(250000, 'LAK')  → "₭ 250,000"
// formatCurrency(1500, 'THB')    → "฿1,500.00"
// formatCurrency(12.5, 'USD')    → "$12.50"
// formatCurrency(0, 'LAK')       → "₭ 0"
```

### 4.3 Input Parsing

```typescript
export function parseCurrencyInput(input: string, currency: CurrencyCode): number {
  const config = CURRENCY_CONFIG[currency];
  // Remove symbol and spaces
  const cleaned = input.replace(/[^\d.,]/g, '');
  // Replace thousand separators
  const normalized = cleaned.replace(new RegExp(`\\${config.thousandSep}`, 'g'), '');
  return parseFloat(normalized) || 0;
}
```

---

## 5. Date & Time Formatting

### 5.1 Date Format per Locale

| Locale | Short Date | Long Date | Time |
|--------|-----------|-----------|------|
| `lo-LA` | 03/03/2026 | 3 ມີນາ 2026 | 09:15 |
| `th-TH` | 03/03/2569 | 3 มี.ค. 2569 | 09:15 น. |
| `en-US` | 03/03/2026 | Mar 3, 2026 | 9:15 AM |

### 5.2 Date Utility

```typescript
// packages/utils/src/date.ts

import { format, formatDistanceToNow } from 'date-fns';
import { lo } from 'date-fns/locale/lo';
import { th } from 'date-fns/locale/th';
import { enUS } from 'date-fns/locale/en-US';

const localeMap = { lo, th, en: enUS };

export function formatDate(
  date: Date | string,
  formatStr: string = 'dd/MM/yyyy',
  locale: 'lo' | 'th' | 'en' = 'lo'
): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return format(d, formatStr, { locale: localeMap[locale] });
}

export function formatTime(
  date: Date | string,
  locale: 'lo' | 'th' | 'en' = 'lo'
): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  if (locale === 'en') return format(d, 'h:mm a');
  if (locale === 'th') return format(d, 'HH:mm น.');
  return format(d, 'HH:mm');
}

export function formatRelative(
  date: Date | string,
  locale: 'lo' | 'th' | 'en' = 'lo'
): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return formatDistanceToNow(d, { addSuffix: true, locale: localeMap[locale] });
}

// Examples:
// formatDate('2026-03-03', 'dd/MM/yyyy', 'lo')  → "03/03/2026"
// formatDate('2026-03-03', 'd MMMM yyyy', 'lo')  → "3 ມີນາ 2026"
// formatTime('2026-03-03T09:15:00', 'en')         → "9:15 AM"
// formatRelative('2026-03-03T09:00:00', 'lo')      → "15 ນາທີກ່ອນ"
```

### 5.3 Buddhist Era (Thai)

```typescript
// Thai dates optionally use Buddhist Era (พ.ศ.) = Gregorian + 543
export function toBuddhistYear(gregorianYear: number): number {
  return gregorianYear + 543;
}

// formatDate('2026-03-03', 'dd/MM/yyyy', 'th') → "03/03/2569"
// (if Buddhist Era enabled in settings)
```

---

## 6. Number Formatting

```typescript
export function formatNumber(
  value: number,
  locale: 'lo' | 'th' | 'en' = 'lo',
  options?: { decimals?: number }
): string {
  const localeStr = { lo: 'lo-LA', th: 'th-TH', en: 'en-US' }[locale];
  return new Intl.NumberFormat(localeStr, {
    minimumFractionDigits: options?.decimals ?? 0,
    maximumFractionDigits: options?.decimals ?? 0,
  }).format(value);
}

// formatNumber(1234567, 'lo')     → "1,234,567"
// formatNumber(1234567, 'en')     → "1,234,567"
// formatNumber(99.5, 'th', { decimals: 2 }) → "99.50"
```

---

## 7. Multi-Language Product Names

### 7.1 Database Schema

Each product stores names in all 3 languages:

```prisma
model Product {
  name     String     // Primary name (in tenant's default language)
  nameLo   String?    // ລາວ
  nameTh   String?    // ไทย
  nameEn   String?    // English
}
```

### 7.2 Display Logic

```typescript
function getProductName(product: Product, locale: string): string {
  switch (locale) {
    case 'lo': return product.nameLo || product.name;
    case 'th': return product.nameTh || product.name;
    case 'en': return product.nameEn || product.name;
    default: return product.name;
  }
}
```

### 7.3 Receipt Language

Receipt prints in the store's configured language, regardless of user's app language:

```
Store language: lo → Receipt in ລາວ
Store language: th → Receipt in ไทย
Store language: en → Receipt in English
```

---

## 8. RTL & Text Direction

All 3 supported languages (Lao, Thai, English) are **LTR** (Left-to-Right).
No RTL support needed for current language set.

If future languages require RTL (e.g., Arabic):
- Use `I18nManager.forceRTL(true)` in React Native
- Use `dir="rtl"` in web

---

## 9. Language Switching

### 9.1 Settings Screen

```typescript
// User can switch language in Settings
const languages = [
  { code: 'lo', name: 'ລາວ', flag: '🇱🇦' },
  { code: 'th', name: 'ไทย', flag: '🇹🇭' },
  { code: 'en', name: 'English', flag: '🇺🇸' },
];

function changeLanguage(langCode: string) {
  i18n.changeLanguage(langCode);
  // Persist preference
  AsyncStorage.setItem('preferredLanguage', langCode);
  // Update currency if linked
  const currencyMap = { lo: 'LAK', th: 'THB', en: 'USD' };
  useSettingsStore.getState().setCurrency(currencyMap[langCode]);
}
```

### 9.2 Language Detection Priority

```
1. User's saved preference (AsyncStorage)
2. Device language (expo-localization)
3. Default: 'lo' (ລາວ)
```

---

## 10. Server-Side Localization

### 10.1 Error Messages

```typescript
// Server returns error codes, client translates
// server/src/common/filters/http-exception.filter.ts

// Server response:
{
  "error": {
    "code": "INSUFFICIENT_STOCK",
    "message": "Not enough stock",    // Default English
    "params": { "product": "ເບຍລາວ", "available": 5, "requested": 10 }
  }
}

// Client translates using error code:
// t('error.INSUFFICIENT_STOCK', { product: 'ເບຍລາວ', available: 5, requested: 10 })
// → "ເບຍລາວ ສະຕັອກບໍ່ພໍ (ມີ 5, ຕ້ອງການ 10)"
```

### 10.2 Notification Messages

```typescript
// Notifications stored with translation key + params
{
  titleKey: 'notification.lowStock',
  params: { product: 'ເບຍລາວ', count: 5 },
}

// Client renders:
t(notification.titleKey, notification.params)
// → "ເບຍລາວ ສະຕັອກຕ່ຳ (ເຫຼືອ 5)"
```

---

## 11. Translation Workflow

### 11.1 Process

```
1. Developer adds new key to en.json (English first)
2. Copy key structure to lo.json and th.json with placeholder
3. Translate Lao text (native speaker review)
4. Translate Thai text (native speaker review)
5. Test all 3 languages in app
6. PR review: check all 3 files have matching keys
```

### 11.2 Missing Translation Detection

```typescript
// i18n config: log missing keys in development
i18n.init({
  saveMissing: true,
  missingKeyHandler: (lng, ns, key) => {
    if (__DEV__) {
      console.warn(`⚠️ Missing translation: [${lng}] ${key}`);
    }
  },
});
```

### 11.3 CI Check — All Keys Present

```bash
# scripts/check-translations.js
const lo = require('./i18n/lo.json');
const th = require('./i18n/th.json');
const en = require('./i18n/en.json');

function getKeys(obj, prefix = '') {
  return Object.entries(obj).flatMap(([key, value]) =>
    typeof value === 'object' ? getKeys(value, `${prefix}${key}.`) : [`${prefix}${key}`]
  );
}

const enKeys = getKeys(en);
const loKeys = getKeys(lo);
const thKeys = getKeys(th);

const missingLo = enKeys.filter(k => !loKeys.includes(k));
const missingTh = enKeys.filter(k => !thKeys.includes(k));

if (missingLo.length) {
  console.error('❌ Missing Lao translations:', missingLo);
  process.exit(1);
}
if (missingTh.length) {
  console.error('❌ Missing Thai translations:', missingTh);
  process.exit(1);
}
console.log('✅ All translations present');
```

---

## 12. App Store / Play Store Localization

| Asset | Lao (lo) | Thai (th) | English (en) |
|-------|----------|-----------|-------------|
| App name | ກິນແຊບ POS | KINSAEP POS | KINSAEP POS |
| Subtitle | ຄົບຈົບໃນມືທ່ານ | ครบจบในมือคุณ | Your Business, Simplified |
| Description | ລາວ description | ไทย description | English description |
| Screenshots | ລາວ UI captures | ไทย UI captures | English UI captures |
| Keywords | ລາວ keywords | ไทย keywords | English keywords |
| What's New | ລາວ changelog | ไทย changelog | English changelog |

---

> 📖 **เอกสารที่เกี่ยวข้อง:**
> - [05-UX-UI-DESIGN-SYSTEM.md](./05-UX-UI-DESIGN-SYSTEM.md) — Typography & fonts per language
> - [06-DEVELOPMENT-GUIDE.md](./06-DEVELOPMENT-GUIDE.md) — i18n setup in project
> - [08-DEPLOYMENT-GUIDE.md](./08-DEPLOYMENT-GUIDE.md) — Store listing localization
