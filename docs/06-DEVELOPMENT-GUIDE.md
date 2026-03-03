# 06 — Development Guide

> วิธีตั้งค่า development environment, monorepo structure, coding conventions, Git workflow

---

## 1. Prerequisites

### 1.1 Required Software

| Software | Version | Installation |
|----------|---------|-------------|
| **Node.js** | 20 LTS+ | [nodejs.org](https://nodejs.org/) หรือ `nvm install 20` |
| **pnpm** | 9+ | `npm install -g pnpm` |
| **Docker** | 24+ | [docker.com](https://www.docker.com/products/docker-desktop/) |
| **Docker Compose** | v2+ | มาพร้อม Docker Desktop |
| **Git** | 2.40+ | [git-scm.com](https://git-scm.com/) |
| **Expo CLI** | latest | `npx expo` (ไม่ต้อง install globally) |
| **VS Code** | latest | [code.visualstudio.com](https://code.visualstudio.com/) |

### 1.2 Required Accounts

| Account | Purpose | URL |
|---------|---------|-----|
| **GitHub** | Source code | github.com |
| **Expo** | Mobile builds (EAS) | expo.dev |
| **Apple Developer** | iOS distribution ($99/yr) | developer.apple.com |
| **Google Play Console** | Android distribution ($25) | play.google.com/console |

### 1.3 Recommended VS Code Extensions

```json
// .vscode/extensions.json
{
  "recommendations": [
    "dbaeumer.vscode-eslint",
    "esbenp.prettier-vscode",
    "prisma.prisma",
    "bradlc.vscode-tailwindcss",
    "mikestead.dotenv",
    "ms-azuretools.vscode-docker",
    "eamodio.gitlens",
    "usernamehw.errorlens",
    "streetsidesoftware.code-spell-checker"
  ]
}
```

### 1.4 Recommended Mobile Development

| Platform | Tool |
|----------|------|
| **iOS** | Xcode 15+ (macOS only) + iOS Simulator |
| **Android** | Android Studio + Android Emulator (API 34+) |
| **Physical device** | Expo Go app (for development) |

---

## 2. Initial Setup

### 2.1 Clone & Install

```bash
# Clone repository
git clone https://github.com/your-org/kinsaep-pos.git
cd kinsaep-pos

# Install all dependencies (monorepo — pnpm handles workspaces)
pnpm install
```

### 2.2 Environment Variables

```bash
# Copy example env files
cp .env.example .env
cp apps/mobile/.env.example apps/mobile/.env
cp apps/web/.env.example apps/web/.env
cp server/.env.example server/.env
```

**Root `.env` (shared):**
```env
# Database
DATABASE_URL=postgresql://kinsaep:kinsaep_dev@localhost:5432/kinsaep_dev
REDIS_URL=redis://localhost:6379

# JWT
JWT_SECRET=your-super-secret-key-change-in-production
JWT_EXPIRES_IN=1h
JWT_REFRESH_EXPIRES_IN=30d

# File Storage (dev — local or S3-compatible)
STORAGE_PROVIDER=local
# STORAGE_PROVIDER=s3
# S3_ENDPOINT=https://your-r2-endpoint
# S3_BUCKET=kinsaep-files
# S3_ACCESS_KEY=...
# S3_SECRET_KEY=...

# Meilisearch
MEILISEARCH_HOST=http://localhost:7700
MEILISEARCH_API_KEY=masterKey

# SMS (OTP)
# SMS_PROVIDER=twilio
# TWILIO_ACCOUNT_SID=...
# TWILIO_AUTH_TOKEN=...
# TWILIO_PHONE_NUMBER=...

# Push Notifications
# FIREBASE_PROJECT_ID=...
# FIREBASE_PRIVATE_KEY=...
# FIREBASE_CLIENT_EMAIL=...
```

**`server/.env`:**
```env
PORT=3001
NODE_ENV=development
DATABASE_URL=postgresql://kinsaep:kinsaep_dev@localhost:5432/kinsaep_dev
```

**`apps/mobile/.env`:**
```env
EXPO_PUBLIC_API_URL=http://localhost:3001/v1
```

**`apps/web/.env`:**
```env
NEXT_PUBLIC_API_URL=http://localhost:3001/v1
```

### 2.3 Start Docker Services

```bash
# Start PostgreSQL + Redis + Meilisearch
docker-compose up -d

# Verify services are running
docker-compose ps
```

**`docker-compose.yml`:**
```yaml
version: '3.8'
services:
  postgres:
    image: postgres:16-alpine
    environment:
      POSTGRES_USER: kinsaep
      POSTGRES_PASSWORD: kinsaep_dev
      POSTGRES_DB: kinsaep_dev
    ports:
      - '5432:5432'
    volumes:
      - postgres_data:/var/lib/postgresql/data

  redis:
    image: redis:7-alpine
    ports:
      - '6379:6379'
    volumes:
      - redis_data:/data

  meilisearch:
    image: getmeili/meilisearch:v1.6
    environment:
      MEILI_MASTER_KEY: masterKey
    ports:
      - '7700:7700'
    volumes:
      - meilisearch_data:/meili_data

volumes:
  postgres_data:
  redis_data:
  meilisearch_data:
```

### 2.4 Database Setup

```bash
# Generate Prisma client
pnpm db:generate

# Run migrations
pnpm db:migrate

# Seed sample data
pnpm db:seed

# Open Prisma Studio (visual DB browser)
pnpm db:studio
```

### 2.5 Start Development

```bash
# Start all services simultaneously (via Turborepo)
pnpm dev

# Or start individually:
pnpm dev:api      # NestJS API → http://localhost:3001
pnpm dev:web      # Next.js Dashboard → http://localhost:3000
pnpm dev:mobile   # Expo Dev Server → Expo Go or Simulator
pnpm dev:kds      # Kitchen Display → http://localhost:3002
```

---

## 3. Monorepo Structure

### 3.1 Workspace Layout

```
KINSAEP_POS/
├── apps/
│   ├── mobile/                 # React Native (Expo)
│   │   ├── app/                # Expo Router pages
│   │   │   ├── _layout.tsx     # Root layout
│   │   │   ├── index.tsx       # Entry → redirect to auth or main
│   │   │   ├── (auth)/         # Auth group
│   │   │   │   ├── _layout.tsx
│   │   │   │   ├── login.tsx
│   │   │   │   ├── register.tsx
│   │   │   │   ├── pin.tsx
│   │   │   │   └── onboarding.tsx
│   │   │   ├── (main)/         # Main app (authenticated)
│   │   │   │   ├── _layout.tsx # Tab navigator layout
│   │   │   │   ├── (pos)/      # POS tab
│   │   │   │   │   ├── index.tsx          # Sale screen
│   │   │   │   │   ├── checkout.tsx       # Payment
│   │   │   │   │   ├── success.tsx        # Payment success
│   │   │   │   │   ├── open-tickets.tsx   # Open tickets list
│   │   │   │   │   └── scanner.tsx        # Barcode scanner
│   │   │   │   ├── (products)/  # Products tab
│   │   │   │   │   ├── index.tsx          # Product list
│   │   │   │   │   ├── [id].tsx           # Product detail
│   │   │   │   │   ├── create.tsx         # Add product
│   │   │   │   │   └── categories.tsx     # Category manager
│   │   │   │   ├── (reports)/   # Reports tab
│   │   │   │   │   ├── index.tsx          # Dashboard
│   │   │   │   │   ├── sales.tsx          # Sales report
│   │   │   │   │   └── products.tsx       # Product report
│   │   │   │   └── (more)/     # More tab
│   │   │   │       ├── index.tsx          # More menu
│   │   │   │       ├── inventory/         # Inventory screens
│   │   │   │       ├── customers/         # Customer screens
│   │   │   │       ├── employees/         # Employee screens
│   │   │   │       ├── restaurant/        # Table, KDS
│   │   │   │       └── settings/          # Settings screens
│   │   │   └── modals/         # Modal routes
│   │   │       ├── discount.tsx
│   │   │       ├── customer-select.tsx
│   │   │       └── modifier-select.tsx
│   │   ├── components/         # Reusable UI components
│   │   │   ├── ui/             # Primitives (Button, Input, Card, ...)
│   │   │   ├── pos/            # POS-specific (CartItem, ProductGrid, ...)
│   │   │   ├── common/         # Shared (Header, EmptyState, ...)
│   │   │   └── charts/         # Chart components
│   │   ├── hooks/              # Custom React hooks
│   │   │   ├── useAuth.ts
│   │   │   ├── useCart.ts
│   │   │   ├── usePrinter.ts
│   │   │   ├── useOffline.ts
│   │   │   └── useSync.ts
│   │   ├── stores/             # Zustand stores
│   │   │   ├── authStore.ts
│   │   │   ├── cartStore.ts
│   │   │   ├── settingsStore.ts
│   │   │   └── syncStore.ts
│   │   ├── services/           # API + external services
│   │   │   ├── api.ts          # Axios/fetch client
│   │   │   ├── auth.ts
│   │   │   ├── products.ts
│   │   │   ├── orders.ts
│   │   │   ├── printer.ts      # ESC/POS + Bluetooth
│   │   │   └── sync.ts         # WatermelonDB sync
│   │   ├── db/                 # WatermelonDB models + schema
│   │   │   ├── schema.ts
│   │   │   ├── models/
│   │   │   └── sync.ts
│   │   ├── i18n/               # Internationalization
│   │   │   ├── index.ts        # i18next config
│   │   │   ├── lo.json         # ລາວ
│   │   │   ├── th.json         # ไทย
│   │   │   └── en.json         # English
│   │   ├── theme/              # Design system
│   │   │   ├── colors.ts
│   │   │   ├── typography.ts
│   │   │   ├── spacing.ts
│   │   │   └── index.ts
│   │   ├── utils/              # Helpers
│   │   │   ├── currency.ts     # Format currency per locale
│   │   │   ├── date.ts         # Date formatting
│   │   │   └── validation.ts
│   │   ├── constants/          # App constants
│   │   ├── types/              # App-specific types
│   │   ├── assets/             # Images, fonts, Lottie files
│   │   ├── app.json            # Expo config
│   │   ├── eas.json            # EAS Build config
│   │   ├── tailwind.config.js  # NativeWind config
│   │   ├── tsconfig.json
│   │   └── package.json
│   │
│   ├── web/                    # Next.js Dashboard
│   │   ├── app/                # App Router
│   │   │   ├── layout.tsx      # Root layout
│   │   │   ├── page.tsx        # Home → redirect
│   │   │   ├── login/
│   │   │   ├── dashboard/
│   │   │   ├── products/
│   │   │   ├── inventory/
│   │   │   ├── orders/
│   │   │   ├── customers/
│   │   │   ├── employees/
│   │   │   ├── reports/
│   │   │   └── settings/
│   │   ├── components/
│   │   ├── lib/
│   │   └── package.json
│   │
│   └── kds/                    # Kitchen Display System (React PWA)
│       ├── src/
│       └── package.json
│
├── server/                     # NestJS Backend
│   ├── src/
│   │   ├── main.ts             # Entry point
│   │   ├── app.module.ts       # Root module
│   │   ├── modules/
│   │   │   ├── auth/
│   │   │   │   ├── auth.module.ts
│   │   │   │   ├── auth.controller.ts
│   │   │   │   ├── auth.service.ts
│   │   │   │   ├── strategies/         # JWT, Local strategies
│   │   │   │   ├── guards/             # JwtGuard, RolesGuard
│   │   │   │   ├── decorators/         # @CurrentUser, @Roles
│   │   │   │   └── dto/               # LoginDto, RegisterDto
│   │   │   ├── tenant/
│   │   │   ├── product/
│   │   │   │   ├── product.module.ts
│   │   │   │   ├── product.controller.ts
│   │   │   │   ├── product.service.ts
│   │   │   │   └── dto/
│   │   │   ├── order/
│   │   │   ├── payment/
│   │   │   ├── inventory/
│   │   │   ├── customer/
│   │   │   ├── loyalty/
│   │   │   ├── employee/
│   │   │   ├── restaurant/
│   │   │   ├── report/
│   │   │   ├── shift/
│   │   │   ├── notification/
│   │   │   ├── upload/
│   │   │   ├── sync/
│   │   │   └── subscription/
│   │   ├── common/
│   │   │   ├── interceptors/
│   │   │   │   ├── response.interceptor.ts    # Wrap response
│   │   │   │   └── logging.interceptor.ts
│   │   │   ├── filters/
│   │   │   │   └── http-exception.filter.ts
│   │   │   ├── pipes/
│   │   │   │   └── validation.pipe.ts
│   │   │   ├── middleware/
│   │   │   │   └── tenant.middleware.ts       # Set schema
│   │   │   └── decorators/
│   │   ├── config/
│   │   │   └── configuration.ts
│   │   └── prisma/
│   │       ├── prisma.module.ts
│   │       └── prisma.service.ts
│   ├── test/
│   │   ├── unit/
│   │   ├── integration/
│   │   └── e2e/
│   ├── nest-cli.json
│   ├── tsconfig.json
│   └── package.json
│
├── packages/
│   ├── shared-types/           # Shared TypeScript types
│   │   ├── src/
│   │   │   ├── product.ts
│   │   │   ├── order.ts
│   │   │   ├── user.ts
│   │   │   ├── enums.ts
│   │   │   └── index.ts
│   │   ├── tsconfig.json
│   │   └── package.json
│   │
│   ├── validators/             # Shared Zod schemas
│   │   ├── src/
│   │   │   ├── product.schema.ts
│   │   │   ├── order.schema.ts
│   │   │   ├── auth.schema.ts
│   │   │   └── index.ts
│   │   └── package.json
│   │
│   ├── api-client/             # Generated/typed API client
│   │   ├── src/
│   │   │   ├── client.ts
│   │   │   ├── endpoints/
│   │   │   └── index.ts
│   │   └── package.json
│   │
│   └── utils/                  # Shared utility functions
│       ├── src/
│       │   ├── currency.ts
│       │   ├── date.ts
│       │   ├── receipt.ts
│       │   └── index.ts
│       └── package.json
│
├── prisma/
│   ├── schema.prisma           # Database schema
│   ├── migrations/             # Migration files
│   └── seed.ts                 # Seed script
│
├── .github/
│   └── workflows/
│       ├── ci.yml              # Lint + Test + Build
│       └── deploy.yml          # Deploy pipeline
│
├── .vscode/
│   ├── settings.json
│   └── extensions.json
│
├── docker-compose.yml
├── turbo.json
├── package.json
├── pnpm-workspace.yaml
├── .gitignore
├── .eslintrc.js
├── .prettierrc
├── tsconfig.base.json
├── README.md
└── docs/                       # Project documentation
```

### 3.2 Turborepo Configuration

```json
// turbo.json
{
  "$schema": "https://turbo.build/schema.json",
  "globalDependencies": [".env"],
  "pipeline": {
    "build": {
      "dependsOn": ["^build"],
      "outputs": ["dist/**", ".next/**", "build/**"]
    },
    "dev": {
      "cache": false,
      "persistent": true
    },
    "lint": {
      "dependsOn": ["^build"]
    },
    "test": {
      "dependsOn": ["^build"]
    },
    "test:e2e": {
      "dependsOn": ["^build"]
    },
    "db:generate": {
      "cache": false
    },
    "db:migrate": {
      "cache": false
    },
    "db:seed": {
      "cache": false
    },
    "db:studio": {
      "cache": false,
      "persistent": true
    }
  }
}
```

### 3.3 pnpm Workspace

```yaml
# pnpm-workspace.yaml
packages:
  - 'apps/*'
  - 'packages/*'
  - 'server'
```

---

## 4. Coding Conventions

### 4.1 TypeScript

```typescript
// ✅ Use interfaces for data shapes
interface Product {
  id: string;
  name: string;
  price: number;
}

// ✅ Use type for unions/intersections
type OrderStatus = 'open' | 'completed' | 'refunded' | 'voided';

// ✅ Use enums sparingly (prefer union types)
// Exception: shared enums used across packages
enum PaymentMethod {
  CASH = 'cash',
  BANK_TRANSFER = 'bank_transfer',
  QR = 'qr',
  CARD = 'card',
}

// ✅ Strict null checks — always handle null/undefined
const product = await findProduct(id);
if (!product) {
  throw new NotFoundException('Product not found');
}

// ✅ Prefer const assertions
const CURRENCIES = ['LAK', 'THB', 'USD'] as const;
type Currency = typeof CURRENCIES[number];
```

### 4.2 Naming Conventions

| Type | Convention | Example |
|------|-----------|---------|
| **Files** | kebab-case | `product-list.tsx`, `auth.service.ts` |
| **Components** | PascalCase | `ProductCard`, `CartItem` |
| **Functions** | camelCase | `calculateTotal()`, `formatCurrency()` |
| **Constants** | UPPER_SNAKE | `MAX_CART_ITEMS`, `API_URL` |
| **Types/Interfaces** | PascalCase | `Product`, `OrderItem` |
| **Enums** | PascalCase + UPPER_SNAKE values | `PaymentMethod.CASH` |
| **Database tables** | snake_case (plural) | `products`, `order_items` |
| **Database columns** | snake_case | `created_at`, `unit_price` |
| **API endpoints** | kebab-case (plural) | `/purchase-orders` |
| **Environment vars** | UPPER_SNAKE | `DATABASE_URL` |
| **Zustand stores** | camelCase + Store | `cartStore`, `authStore` |
| **Hooks** | use + PascalCase | `useCart`, `useAuth` |

### 4.3 File Organization per Module (NestJS)

```
modules/product/
├── product.module.ts       # Module definition
├── product.controller.ts   # HTTP endpoints
├── product.service.ts      # Business logic
├── product.repository.ts   # Database queries (optional, or use Prisma directly)
├── dto/
│   ├── create-product.dto.ts
│   ├── update-product.dto.ts
│   └── product-query.dto.ts
├── entities/               # Response shapes
│   └── product.entity.ts
└── tests/
    ├── product.controller.spec.ts
    └── product.service.spec.ts
```

### 4.4 Component Structure (React Native)

```typescript
// components/ui/Button.tsx

import { TouchableOpacity, Text, ActivityIndicator } from 'react-native';
import { styled } from 'nativewind';

interface ButtonProps {
  title: string;
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  disabled?: boolean;
  onPress: () => void;
}

export function Button({
  title,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  onPress,
}: ButtonProps) {
  // ... implementation
}
```

### 4.5 API Service Pattern (Mobile)

```typescript
// services/api.ts
import axios from 'axios';
import { useAuthStore } from '../stores/authStore';

const api = axios.create({
  baseURL: process.env.EXPO_PUBLIC_API_URL,
  headers: { 'Content-Type': 'application/json' },
});

// Request interceptor: add auth token
api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().accessToken;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Response interceptor: handle 401 → refresh token
api.interceptors.response.use(
  (response) => response.data,
  async (error) => {
    if (error.response?.status === 401) {
      // Try refresh token
      const refreshed = await refreshAccessToken();
      if (refreshed) {
        return api(error.config); // Retry original request
      }
      // Redirect to login
      useAuthStore.getState().logout();
    }
    throw error;
  },
);

export default api;
```

### 4.6 Zustand Store Pattern

```typescript
// stores/cartStore.ts
import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';

interface CartItem {
  productId: string;
  variantId?: string;
  name: string;
  price: number;
  quantity: number;
  modifiers: Array<{ name: string; price: number }>;
  note?: string;
}

interface CartStore {
  items: CartItem[];
  customerId?: string;
  discountType?: 'percentage' | 'fixed';
  discountValue: number;

  // Actions
  addItem: (item: CartItem) => void;
  removeItem: (index: number) => void;
  updateQuantity: (index: number, qty: number) => void;
  setCustomer: (customerId: string) => void;
  setDiscount: (type: 'percentage' | 'fixed', value: number) => void;
  clear: () => void;

  // Computed
  subtotal: () => number;
  discountAmount: () => number;
  total: () => number;
}

export const useCartStore = create<CartStore>()(
  immer((set, get) => ({
    items: [],
    discountValue: 0,

    addItem: (item) => set((state) => {
      const existing = state.items.findIndex(
        (i) => i.productId === item.productId && i.variantId === item.variantId
      );
      if (existing >= 0) {
        state.items[existing].quantity += item.quantity;
      } else {
        state.items.push(item);
      }
    }),

    removeItem: (index) => set((state) => {
      state.items.splice(index, 1);
    }),

    // ... other actions

    subtotal: () => {
      return get().items.reduce((sum, item) => {
        const modifierTotal = item.modifiers.reduce((s, m) => s + m.price, 0);
        return sum + (item.price + modifierTotal) * item.quantity;
      }, 0);
    },

    total: () => {
      return get().subtotal() - get().discountAmount();
    },

    clear: () => set({ items: [], customerId: undefined, discountValue: 0 }),
  })),
);
```

---

## 5. Git Workflow

### 5.1 Branch Strategy

```
main          ← Production (protected, deploy on merge)
├── develop   ← Development integration (default branch)
│   ├── feature/pos-checkout      ← Feature branches
│   ├── feature/inventory-count
│   ├── fix/cart-calculation
│   └── chore/update-deps
├── release/v1.0.0                ← Release preparation
└── hotfix/critical-payment-fix   ← Emergency production fixes
```

### 5.2 Branch Naming

```
feature/<short-description>     # New feature
fix/<short-description>          # Bug fix
chore/<short-description>        # Maintenance, deps, tooling
docs/<short-description>         # Documentation only
refactor/<short-description>     # Code refactoring (no behavior change)
```

### 5.3 Commit Message Convention

ใช้ [Conventional Commits](https://www.conventionalcommits.org/):

```
<type>(<scope>): <short description>

<optional body>

<optional footer>
```

**Types:**
| Type | Description |
|------|-------------|
| `feat` | New feature |
| `fix` | Bug fix |
| `docs` | Documentation |
| `style` | Formatting (no logic change) |
| `refactor` | Code restructuring |
| `test` | Adding/fixing tests |
| `chore` | Build, deps, tooling |
| `perf` | Performance improvement |

**Examples:**
```
feat(pos): add split payment support
fix(inventory): correct stock deduction on refund
docs(api): add order endpoint examples
chore(deps): update expo to SDK 52
test(auth): add login flow integration tests
```

### 5.4 Pull Request Process

1. สร้าง branch จาก `develop`
2. ทำงาน + commit (conventional commits)
3. Push + สร้าง Pull Request → `develop`
4. CI runs: lint, type-check, tests
5. Code review (at least 1 approval)
6. Squash merge → `develop`
7. Delete feature branch

### 5.5 Release Process

```bash
# 1. Create release branch from develop
git checkout develop
git pull origin develop
git checkout -b release/v1.0.0

# 2. Update version numbers
# - package.json (root + all apps)
# - app.json (Expo)
# - CHANGELOG.md

# 3. Final testing on release branch

# 4. Merge to main + tag
git checkout main
git merge release/v1.0.0
git tag v1.0.0
git push origin main --tags

# 5. Merge back to develop
git checkout develop
git merge main
git push origin develop

# 6. Delete release branch
git branch -d release/v1.0.0
```

---

## 6. Code Quality Tools

### 6.1 ESLint Configuration

```javascript
// .eslintrc.js
module.exports = {
  root: true,
  extends: [
    'eslint:recommended',
    'plugin:@typescript-eslint/recommended',
    'plugin:react/recommended',
    'plugin:react-hooks/recommended',
    'prettier', // Must be last
  ],
  parser: '@typescript-eslint/parser',
  plugins: ['@typescript-eslint', 'react', 'import'],
  rules: {
    'react/react-in-jsx-scope': 'off',
    '@typescript-eslint/no-unused-vars': ['warn', { argsIgnorePattern: '^_' }],
    '@typescript-eslint/explicit-function-return-type': 'off',
    'import/order': [
      'warn',
      {
        groups: ['builtin', 'external', 'internal', 'parent', 'sibling', 'index'],
        'newlines-between': 'always',
      },
    ],
  },
  settings: {
    react: { version: 'detect' },
  },
};
```

### 6.2 Prettier Configuration

```json
// .prettierrc
{
  "semi": true,
  "singleQuote": true,
  "trailingComma": "all",
  "printWidth": 100,
  "tabWidth": 2,
  "arrowParens": "always",
  "endOfLine": "lf"
}
```

### 6.3 Pre-commit Hooks (Husky + lint-staged)

```json
// package.json
{
  "scripts": {
    "prepare": "husky install"
  },
  "lint-staged": {
    "*.{ts,tsx}": ["eslint --fix", "prettier --write"],
    "*.{json,md,yml}": ["prettier --write"]
  }
}
```

---

## 7. Common Development Tasks

### 7.1 Quick Reference Commands

```bash
# Development
pnpm dev                    # Start all dev servers
pnpm dev:api                # API only
pnpm dev:web                # Web dashboard only
pnpm dev:mobile             # Mobile app only

# Database
pnpm db:generate            # Generate Prisma Client
pnpm db:migrate             # Run migrations
pnpm db:migrate:create      # Create new migration
pnpm db:seed                # Seed data
pnpm db:studio              # Open Prisma Studio
pnpm db:reset               # Reset database (⚠️ destructive)

# Code Quality
pnpm lint                   # Lint all packages
pnpm lint:fix               # Auto-fix lint errors
pnpm format                 # Format all files
pnpm type-check             # TypeScript check

# Testing
pnpm test                   # Run all tests
pnpm test:api               # API tests only
pnpm test:mobile            # Mobile tests only
pnpm test:e2e               # E2E tests

# Building
pnpm build                  # Build all packages
pnpm build:api              # Build API
pnpm build:web              # Build web dashboard

# Mobile-specific
pnpm mobile:ios             # Run on iOS simulator
pnpm mobile:android         # Run on Android emulator
pnpm mobile:build:dev       # EAS Build (development)
pnpm mobile:build:preview   # EAS Build (preview/staging)
pnpm mobile:build:prod      # EAS Build (production)
```

### 7.2 Adding a New API Module

```bash
# 1. Generate NestJS module
cd server
npx nest g module modules/new-feature
npx nest g controller modules/new-feature
npx nest g service modules/new-feature

# 2. Create DTOs
mkdir src/modules/new-feature/dto
touch src/modules/new-feature/dto/create-new-feature.dto.ts

# 3. Add Prisma model (if new table)
# Edit prisma/schema.prisma
pnpm db:migrate:create --name add_new_feature_table
pnpm db:generate

# 4. Add tests
mkdir src/modules/new-feature/tests
touch src/modules/new-feature/tests/new-feature.service.spec.ts

# 5. Register module in app.module.ts
```

### 7.3 Adding a New Mobile Screen

```bash
# Expo Router: just create the file in the right directory

# Example: new settings screen
touch apps/mobile/app/(main)/(more)/settings/notifications.tsx

# The route is automatically: /settings/notifications
```

---

## 8. Troubleshooting

### 8.1 Common Issues

| Issue | Solution |
|-------|----------|
| `pnpm install` fails | Delete `node_modules` + `pnpm-lock.yaml`, retry |
| Docker container won't start | `docker-compose down -v` then `docker-compose up -d` |
| Prisma migration error | `pnpm db:reset` (⚠️ drops all data) |
| Expo build fails | `npx expo prebuild --clean` |
| Port already in use | `lsof -i :3001` then `kill -9 <PID>` |
| Mobile app can't connect API | Check `EXPO_PUBLIC_API_URL`, use device IP not localhost |
| TypeScript errors after pull | `pnpm db:generate` then `pnpm build` |

### 8.2 Useful Debug Commands

```bash
# Check which port is in use
lsof -i :3001

# Check Docker containers
docker-compose ps
docker-compose logs postgres

# Check Prisma
npx prisma db pull    # Introspect current DB
npx prisma validate   # Validate schema

# Check Expo
npx expo doctor       # Diagnose Expo issues
```

---

> 📖 **เอกสารที่เกี่ยวข้อง:**
> - [01-PROJECT-ROADMAP.md](./01-PROJECT-ROADMAP.md) — ทำอะไรก่อน/หลัง
> - [02-ARCHITECTURE.md](./02-ARCHITECTURE.md) — ภาพรวมสถาปัตยกรรม
> - [03-DATABASE-SCHEMA.md](./03-DATABASE-SCHEMA.md) — Database tables
> - [04-API-DESIGN.md](./04-API-DESIGN.md) — API endpoints
> - [07-TESTING-STRATEGY.md](./07-TESTING-STRATEGY.md) — วิธีเขียน test
> - [08-DEPLOYMENT-GUIDE.md](./08-DEPLOYMENT-GUIDE.md) — วิธี deploy
