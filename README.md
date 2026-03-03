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

### Mobile App (iOS + Android)
| Technology | Purpose |
|-----------|---------|
| React Native + Expo (SDK 52+) | Cross-platform framework |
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

## 🚀 Quick Start (Development)

### Prerequisites

- Node.js 20+
- pnpm 9+
- Docker & Docker Compose (สำหรับ PostgreSQL + Redis)
- Expo CLI (`npx expo`)
- iOS Simulator (macOS) หรือ Android Emulator

### Setup

```bash
# 1. Clone repository
git clone https://github.com/your-org/kinsaep-pos.git
cd kinsaep-pos

# 2. Install dependencies
pnpm install

# 3. Start database services
docker-compose up -d

# 4. Setup environment variables
cp .env.example .env
# แก้ไข .env ตามต้องการ

# 5. Run database migrations
pnpm db:migrate

# 6. Seed initial data
pnpm db:seed

# 7. Start development servers
pnpm dev          # Start all (API + Web + Mobile)
pnpm dev:api      # API server only (port 3001)
pnpm dev:web      # Web dashboard only (port 3000)
pnpm dev:mobile   # Mobile app (Expo)
```

> 📖 คู่มือละเอียด: [06-DEVELOPMENT-GUIDE.md](docs/06-DEVELOPMENT-GUIDE.md)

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

## 📊 Development Progress

> อัพเดทสถานะล่าสุดที่ [01-PROJECT-ROADMAP.md](docs/01-PROJECT-ROADMAP.md)

| Phase | Status | Progress |
|-------|--------|----------|
| Phase 1: Foundation | � In Progress | 75% |
| Phase 2: Core POS | � In Progress | 30% |
| Phase 3: Inventory | 🔲 Not Started | 0% |
| Phase 4: Restaurant | 🔲 Not Started | 0% |
| Phase 5: Analytics | 🔲 Not Started | 0% |
| Phase 6: CRM & Loyalty | 🔲 Not Started | 0% |
| Phase 7: Employee | 🔲 Not Started | 0% |
| Phase 8: Web Dashboard | � In Progress | 40% |
| Phase 9: Polish & QA | 🔲 Not Started | 0% |
| Phase 10: Launch | 🔲 Not Started | 0% |

### What's Built So Far

**Backend (NestJS)**
- Auth module (login, register, refresh, logout, JWT guards)
- Product CRUD with search, pagination, category filter
- Category CRUD
- Order creation, listing, detail, refund
- Dashboard stats & sales summary endpoints
- Prisma schema (15 models), migration applied, seed data
- Swagger docs at `/docs`

**Web Dashboard (Next.js)**
- Login page with auth flow
- Sidebar navigation layout
- Dashboard with live stats from API
- Products CRUD (list, create, edit, delete)
- Categories management (cards layout)
- Orders list with status filters + detail modal
- Customers page
- Settings page (profile, language, currency)
- Auth middleware for protected routes

**Mobile App (Expo)**
- Login screen with SecureStore token persistence
- Tab navigation (Home, POS, Orders, Settings)
- POS screen with product grid, search, cart, checkout
- Orders list with pull-to-refresh from API
- Settings screen with logout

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
