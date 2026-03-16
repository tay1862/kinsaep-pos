# 🏪 KINSAEP POS (ກິນແຊບ POS)

> **"ຄົບຈົບໃນມືທ່ານ"** — ระบบ SaaS POS ครบวงจรสำหรับร้านค้า ร้านอาหาร คาเฟ่ และทุกธุรกิจ

[![Platform](https://img.shields.io/badge/Platform-iOS%20%7C%20Android%20%7C%20Web-blue)]()
[![Language](https://img.shields.io/badge/Languages-ລາວ%20%7C%20ไทย%20%7C%20English-green)]()
[![License](https://img.shields.io/badge/License-Proprietary-red)]()

---

## 📖 สารบัญ (Table of Contents)

| # | เอกสาร | คำอธิบาย |
|---|--------|---------|
| 1 | [Project Roadmap](docs/01-PROJECT-ROADMAP.md) | แผนพัฒนา 10 เฟส พร้อม checklist ละเอียด |
| 2 | [Architecture](docs/02-ARCHITECTURE.md) | สถาปัตยกรรมระบบ, tech stack, multi-tenant, offline-sync |
| 3 | [Database Schema](docs/03-DATABASE-SCHEMA.md) | ERD, ตาราง, ความสัมพันธ์, Prisma schema |
| 4 | [API Design](docs/04-API-DESIGN.md) | REST API endpoints, auth flow, request/response ตัวอย่าง |
| 5 | [UX/UI Design System](docs/05-UX-UI-DESIGN-SYSTEM.md) | Brand identity, สี, typography, components, wireframes |
| 6 | [Development Guide](docs/06-DEVELOPMENT-GUIDE.md) | วิธีตั้งค่า dev environment, conventions, Git workflow |
| 7 | [Testing Strategy](docs/07-TESTING-STRATEGY.md) | Unit/Integration/E2E testing, QA checklist |
| 8 | [Deployment Guide](docs/08-DEPLOYMENT-GUIDE.md) | CI/CD, App Store, Play Store, Production infrastructure |
| 9 | [Security](docs/09-SECURITY.md) | Authentication, authorization, data protection |
| 10 | [Localization](docs/10-LOCALIZATION.md) | i18n, ภาษา, สกุลเงิน, รูปแบบวันที่/ตัวเลข |

---

## 🎯 Overview

**KINSAEP POS** คือแอปพลิเคชัน SaaS POS (Point of Sale) สำหรับคนลาว ออกแบบมาเพื่อใช้ได้กับทุกประเภทธุรกิจ:

- 🛒 **ร้านค้าปลีก** — ร้านขายของชำ, มินิมาร์ท, ร้านเสื้อผ้า
- 🍽️ **ร้านอาหาร & คาเฟ่** — จัดการโต๊ะ, ครัว, เมนู
- 🏭 **โกดังสินค้า** — สต๊อก, purchase order, transfer
- 💈 **ร้านบริการ** — ซาลอน, สปา, ร้านซ่อม

### ฟีเจอร์หลัก

- ✅ ระบบขายหน้าร้าน (POS) ครบจบ
- ✅ จัดการสินค้า & สต๊อก (Inventory)
- ✅ ร้านอาหาร: โต๊ะ, ครัว, KDS, QR สั่งอาหาร
- ✅ รายงาน & วิเคราะห์ยอดขาย (Analytics)
- ✅ CRM & ระบบสะสมแต้ม (Loyalty)
- ✅ จัดการพนักงาน & กะ (Employee)
- ✅ หลายสาขา (Multi-store)
- ✅ ทำงาน Offline ได้
- ✅ 3 ภาษา: ລາວ, ไทย, English
- ✅ 3 สกุลเงิน: ₭ LAK, ฿ THB, $ USD

---

## 🛠️ Tech Stack

### Mobile Experience
| Technology | Purpose |
|-----------|---------|
| React Native + Expo (Android) | Native APK distribution |
| Next.js PWA (iOS default) | iPhone/iPad standalone install via Safari |
| Expo Router | File-based navigation |
| Zustand | State management |
| TanStack Query | Server state & caching |
| NativeWind (TailwindCSS) | Styling |
| Reanimated 3 + Moti | Animations |
| WatermelonDB | Offline database + sync |
| i18next | Internationalization |
| Zod + React Hook Form | Validation & forms |

### Backend API
| Technology | Purpose |
|-----------|---------|
| Node.js 20+ | Runtime |
| NestJS (TypeScript) | API framework |
| Prisma | ORM |
| PostgreSQL 16 | Primary database |
| Redis | Cache & sessions |
| BullMQ | Background jobs |
| Socket.IO | Real-time (KDS, sync) |
| Meilisearch | Product search |

### Web Dashboard (Back Office)
| Technology | Purpose |
|-----------|---------|
| Next.js 15 (App Router) | Web framework |
| shadcn/ui + TailwindCSS 4 | UI components |
| Recharts | Charts & analytics |
| TanStack Query | Data fetching |

### Infrastructure
| Technology | Purpose |
|-----------|---------|
| AWS / Railway | Cloud hosting |
| Cloudflare R2 | File storage |
| GitHub Actions | CI/CD |
| EAS Build (Expo) | Mobile app builds |
| Sentry | Error monitoring |
| Cloudflare | CDN |

> 📖 รายละเอียดเพิ่มเติม: [02-ARCHITECTURE.md](docs/02-ARCHITECTURE.md)

---

## 🚀 Quick Start — Docker (Production)

### Prerequisites
- Docker & Docker Compose

### Deploy in 3 Steps

```bash
# 1. Clone repository
git clone https://github.com/tay1862/kinsaeo-pos.git
cd kinsaeo-pos

# 2. Setup environment
cp .env.production.example .env
# Edit .env — set real DB_PASSWORD, JWT secrets, and public URLs

# 3. Start everything
docker compose up -d --build

# 4. Seed database (first time only)
docker compose exec api npx prisma db seed
```

**Done!** 🎉
- **API**: http://localhost:3007/v1
- **Web**: http://localhost:3000
- **Login**: `SEED_USERNAME` / `SEED_PASSWORD`

---

## 🛠️ Quick Start — Development

### Prerequisites
- Node.js 20+
- pnpm 9+
- PostgreSQL 16

### Setup

```bash
# 1. Install dependencies
pnpm install

# 2. Setup environment
cp .env.example .env
# Edit .env with your database connection

# 3. Run migrations & seed
cd server
npx prisma migrate deploy
npx prisma db seed

# 4. Start servers
npm run dev              # API server (port 3007)
cd ../apps/web && npm run dev   # Web (port 3000)
cd ../apps/mobile && npx expo start  # Mobile
```

> 📖 คู่มือ Deploy เพิ่มเติม: [DEPLOYMENT.md](DEPLOYMENT.md)

---

## 📁 Project Structure (Monorepo)

```
KINSAEP_POS/
├── apps/
│   ├── mobile/          # React Native (Expo) — iOS & Android
│   ├── web/             # Next.js — Web Dashboard
│   └── kds/             # Kitchen Display System (PWA)
├── server/              # NestJS — Backend API
├── packages/
│   ├── shared-types/    # TypeScript type definitions
│   ├── validators/      # Zod schemas (shared validation)
│   ├── api-client/      # Generated API client
│   └── utils/           # Shared utility functions
├── prisma/              # Database schema & migrations
├── docs/                # 📚 Project documentation (คุณอยู่ที่นี่)
├── docker-compose.yml   # Local dev services
├── turbo.json           # Turborepo config
├── package.json         # Root workspace
└── README.md            # ← คุณอยู่ที่นี่
```

---

## 📊 Development Status

### ✅ **PRODUCTION READY** — Version 2.0

All core features are complete and tested. Ready for deployment!

| Component | Status | Coverage |
|-----------|--------|----------|
| Backend API | ✅ Complete | 100% |
| Web Dashboard | ✅ Complete | 100% |
| Mobile App | ✅ Complete | 100% |
| E2E Tests | ✅ Complete | 25+ tests |
| Documentation | ✅ Complete | Full |

### 🎯 Completed Features

**Backend (NestJS) — Port 3007**
- ✅ Auth: Register, Login, JWT refresh, Change password, Role guards
- ✅ Products: CRUD with variants, modifiers, inventory tracking
- ✅ Categories: Hierarchical management
- ✅ Orders: Create, List, Receipt, Void, Refund with discount & tax
- ✅ Customers: CRUD with loyalty points (1pt/₭10,000) and order history
- ✅ Employees: CRUD with roles (owner/manager/cashier) and PIN
- ✅ Inventory: Stock levels, low-stock alerts, adjustments, thresholds
- ✅ Taxes: Multi-tax support per store
- ✅ Shifts: Open/close cash register with reconciliation
- ✅ Stores: Multi-store listing and switching
- ✅ Dashboard: Stats, sales summary, top products, payment methods, hourly sales
- ✅ Swagger API docs at `/docs`
- ✅ E2E test suite (25+ tests)

**Web Dashboard (Next.js) — Port 3000**
- ✅ Login with auth middleware
- ✅ Dashboard with live stats and charts
- ✅ POS interface with cart, discount, payment methods
- ✅ Products management (CRUD, search, filters)
- ✅ Categories management
- ✅ Orders list with filters and detail view
- ✅ Customers list with detail page and order history
- ✅ Employees management with role badges
- ✅ Inventory management with low-stock filters
- ✅ Reports & analytics (daily sales, top products, payment breakdown, hourly)
- ✅ Tax settings
- ✅ Shift management
- ✅ Store switcher (multi-store support)
- ✅ Dark mode support
- ✅ Responsive design

**Mobile App (Expo) — Android**
- ✅ Login with SecureStore token persistence
- ✅ Tab navigation (Home, POS, Orders, Shifts, Settings)
- ✅ POS screen with product grid, cart, checkout
- ✅ Payment modal (cash, QR, card) with change calculation
- ✅ Orders list with pull-to-refresh
- ✅ Shift management (open/close, history, detail)
- ✅ Settings with logout
- ✅ NativeWind styling (Tailwind for React Native)

**iOS via Web PWA (Default)**
- ✅ Install via Safari Add to Home Screen
- ✅ Standalone mode (manifest + service worker + offline fallback)
- ✅ POS/Orders/Shifts flow in iPhone/iPad browser app shell
- ✅ Receipt print + share/save PDF fallback

### 📦 Database
- PostgreSQL with Prisma ORM
- 15 models (multi-tenant architecture)
- Migrations applied
- Production seed creates superadmin account

### 🚀 Ready to Deploy
See [DEPLOYMENT.md](DEPLOYMENT.md) for complete deployment guide including:
- Environment setup
- Database configuration (Railway/Supabase/Self-hosted)
- Backend deployment (Railway/Render/VPS)
- Web deployment (Vercel/Netlify)
- Mobile deployment (EAS Build → App Store/Play Store)
- Security checklist
- Monitoring & maintenance

---

## 👥 Team & Contacts

| Role | Name | Responsibility |
|------|------|---------------|
| Project Owner | — | Business decisions, requirements |
| Lead Developer | — | Architecture, code review |
| Mobile Developer | — | React Native app |
| Backend Developer | — | NestJS API |
| Frontend Developer | — | Next.js dashboard |
| UI/UX Designer | — | Design system, wireframes |
| QA Engineer | — | Testing, quality assurance |

---

## 📝 License

Proprietary — © 2026 KINSAEP POS. All rights reserved.
