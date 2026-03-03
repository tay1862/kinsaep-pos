# 07 — Testing Strategy

> Unit, Integration, E2E testing, tools, coverage targets, QA checklist per phase

---

## 1. Testing Pyramid

```
          ┌───────┐
         ╱  E2E   ╲          ← น้อย แต่ครอบคลุม critical paths
        ╱  Tests   ╲         ← Slow, expensive
       ╱─────────────╲
      ╱  Integration   ╲      ← API + DB integration
     ╱    Tests         ╲     ← Medium speed
    ╱─────────────────────╲
   ╱     Unit Tests        ╲   ← มากที่สุด, ทดสอบ logic ย่อย
  ╱                         ╲  ← Fast, cheap
 ╱───────────────────────────╲
```

| Layer | Count | Speed | Tools |
|-------|-------|-------|-------|
| **Unit** | 300+ | <1 sec each | Jest, React Testing Library |
| **Integration** | 100+ | 1-5 sec each | Jest + Supertest + Test DB |
| **E2E** | 20-30 | 10-60 sec each | Detox (mobile), Playwright (web) |

---

## 2. Testing Tools

### 2.1 Backend (NestJS)

| Tool | Purpose | Reference |
|------|---------|-----------|
| **Jest** | Test runner + assertions | [jestjs.io](https://jestjs.io/) |
| **Supertest** | HTTP assertion for API endpoints | [github.com/ladjs/supertest](https://github.com/ladjs/supertest) |
| **@nestjs/testing** | NestJS test module creation | [NestJS Testing](https://docs.nestjs.com/fundamentals/testing) |
| **Prisma (test DB)** | Isolated test database | Use Docker test container |
| **Faker.js** | Generate test data | [@faker-js/faker](https://fakerjs.dev/) |

### 2.2 Mobile (React Native)

| Tool | Purpose | Reference |
|------|---------|-----------|
| **Jest** | Test runner | Built into Expo |
| **React Testing Library (RN)** | Component testing | [testing-library.com](https://testing-library.com/docs/react-native-testing-library/intro/) |
| **MSW** | Mock API calls | [mswjs.io](https://mswjs.io/) |
| **Detox** | E2E mobile testing | [wix.github.io/Detox](https://wix.github.io/Detox/) |

### 2.3 Web Dashboard (Next.js)

| Tool | Purpose | Reference |
|------|---------|-----------|
| **Jest** | Unit tests | — |
| **React Testing Library** | Component testing | — |
| **Playwright** | E2E browser testing | [playwright.dev](https://playwright.dev/) |

---

## 3. Coverage Targets

| Package | Unit | Integration | E2E |
|---------|------|-------------|-----|
| **server/** | 80%+ | All endpoints | Critical flows |
| **apps/mobile/** | 70%+ | — | 10 critical flows |
| **apps/web/** | 60%+ | — | 5 critical flows |
| **packages/** | 90%+ | — | — |

---

## 4. Backend Testing

### 4.1 Unit Tests — Services

ทดสอบ business logic โดย mock dependencies:

```typescript
// server/src/modules/order/tests/order.service.spec.ts

import { Test, TestingModule } from '@nestjs/testing';
import { OrderService } from '../order.service';
import { PrismaService } from '../../prisma/prisma.service';

describe('OrderService', () => {
  let service: OrderService;
  let prisma: PrismaService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        OrderService,
        {
          provide: PrismaService,
          useValue: {
            order: {
              create: jest.fn(),
              findMany: jest.fn(),
              findUnique: jest.fn(),
            },
            inventory: {
              update: jest.fn(),
            },
          },
        },
      ],
    }).compile();

    service = module.get<OrderService>(OrderService);
    prisma = module.get<PrismaService>(PrismaService);
  });

  describe('calculateOrderTotal', () => {
    it('should calculate subtotal correctly', () => {
      const items = [
        { unitPrice: 20000, quantity: 2, modifiers: [], discountAmount: 0 },
        { unitPrice: 15000, quantity: 1, modifiers: [{ price: 5000 }], discountAmount: 0 },
      ];
      const result = service.calculateSubtotal(items);
      expect(result).toBe(60000); // (20000*2) + (15000+5000)*1
    });

    it('should apply percentage discount correctly', () => {
      const subtotal = 100000;
      const discount = service.calculateDiscount(subtotal, 'percentage', 10);
      expect(discount).toBe(10000);
    });

    it('should apply fixed discount correctly', () => {
      const subtotal = 100000;
      const discount = service.calculateDiscount(subtotal, 'fixed', 5000);
      expect(discount).toBe(5000);
    });

    it('should not allow discount greater than subtotal', () => {
      const subtotal = 100000;
      const discount = service.calculateDiscount(subtotal, 'fixed', 150000);
      expect(discount).toBe(100000);
    });

    it('should calculate tax correctly (exclusive)', () => {
      const tax = service.calculateTax(100000, 10, false);
      expect(tax).toBe(10000);
    });

    it('should calculate tax correctly (inclusive)', () => {
      const tax = service.calculateTax(110000, 10, true);
      expect(tax).toBe(10000);
    });
  });

  describe('createOrder', () => {
    it('should deduct inventory on completed order', async () => {
      // ... test implementation
    });

    it('should not deduct inventory on open ticket', async () => {
      // ... test implementation
    });

    it('should earn loyalty points for registered customer', async () => {
      // ... test implementation
    });
  });

  describe('processRefund', () => {
    it('should restore inventory on refund', async () => {
      // ... test implementation
    });

    it('should create refund order linked to original', async () => {
      // ... test implementation
    });

    it('should fail if order already refunded', async () => {
      // ... test implementation
    });
  });
});
```

### 4.2 Integration Tests — Controllers

ทดสอบ full request/response cycle กับ test database:

```typescript
// server/test/integration/product.integration.spec.ts

import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from '../../src/app.module';
import { PrismaService } from '../../src/prisma/prisma.service';

describe('ProductController (Integration)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let authToken: string;

  beforeAll(async () => {
    const module: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = module.createNestApplication();
    prisma = module.get<PrismaService>(PrismaService);
    await app.init();

    // Setup: create test tenant + user + login
    authToken = await setupTestTenant(app);
  });

  afterAll(async () => {
    await cleanupTestData(prisma);
    await app.close();
  });

  describe('POST /v1/products', () => {
    it('should create a product', async () => {
      const response = await request(app.getHttpServer())
        .post('/v1/products')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          name: 'ເບຍລາວ',
          price: 15000,
          sku: 'BL-001',
          trackInventory: true,
        })
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.data.name).toBe('ເບຍລາວ');
      expect(response.body.data.price).toBe(15000);
      expect(response.body.data.id).toBeDefined();
    });

    it('should fail with duplicate SKU', async () => {
      await request(app.getHttpServer())
        .post('/v1/products')
        .set('Authorization', `Bearer ${authToken}`)
        .send({ name: 'Duplicate', price: 10000, sku: 'BL-001' })
        .expect(409);
    });

    it('should fail without auth', async () => {
      await request(app.getHttpServer())
        .post('/v1/products')
        .send({ name: 'Test', price: 10000 })
        .expect(401);
    });

    it('should fail with cashier role', async () => {
      const cashierToken = await loginAsCashier(app);
      await request(app.getHttpServer())
        .post('/v1/products')
        .set('Authorization', `Bearer ${cashierToken}`)
        .send({ name: 'Test', price: 10000 })
        .expect(403);
    });
  });

  describe('GET /v1/products', () => {
    it('should return paginated products', async () => {
      const response = await request(app.getHttpServer())
        .get('/v1/products?page=1&limit=10')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.data).toBeInstanceOf(Array);
      expect(response.body.meta.page).toBe(1);
      expect(response.body.meta.limit).toBe(10);
    });

    it('should filter by category', async () => {
      // ... test implementation
    });

    it('should search by name', async () => {
      // ... test implementation
    });
  });
});
```

### 4.3 Test Database Setup

```typescript
// server/test/setup.ts

import { execSync } from 'child_process';

// Use separate test database
process.env.DATABASE_URL = 'postgresql://kinsaep:kinsaep_dev@localhost:5432/kinsaep_test';

beforeAll(async () => {
  // Reset test database
  execSync('npx prisma migrate reset --force', {
    env: { ...process.env, DATABASE_URL: process.env.DATABASE_URL },
  });
});
```

```json
// server/jest.config.ts (addition)
{
  "globalSetup": "./test/setup.ts",
  "testTimeout": 30000
}
```

---

## 5. Mobile Testing

### 5.1 Component Unit Tests

```typescript
// apps/mobile/components/ui/__tests__/Button.test.tsx

import { render, fireEvent } from '@testing-library/react-native';
import { Button } from '../Button';

describe('Button', () => {
  it('renders title correctly', () => {
    const { getByText } = render(<Button title="ຢືນຢັນ" onPress={() => {}} />);
    expect(getByText('ຢືນຢັນ')).toBeTruthy();
  });

  it('calls onPress when tapped', () => {
    const onPress = jest.fn();
    const { getByText } = render(<Button title="Press me" onPress={onPress} />);
    fireEvent.press(getByText('Press me'));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('shows loading state', () => {
    const { getByTestId } = render(
      <Button title="Loading" loading onPress={() => {}} />
    );
    expect(getByTestId('loading-indicator')).toBeTruthy();
  });

  it('disables button when disabled prop', () => {
    const onPress = jest.fn();
    const { getByText } = render(
      <Button title="Disabled" disabled onPress={onPress} />
    );
    fireEvent.press(getByText('Disabled'));
    expect(onPress).not.toHaveBeenCalled();
  });
});
```

### 5.2 Store Unit Tests

```typescript
// apps/mobile/stores/__tests__/cartStore.test.ts

import { useCartStore } from '../cartStore';

describe('CartStore', () => {
  beforeEach(() => {
    useCartStore.getState().clear();
  });

  it('adds item to cart', () => {
    useCartStore.getState().addItem({
      productId: '1',
      name: 'ສົ້ມຕຳ',
      price: 20000,
      quantity: 1,
      modifiers: [],
    });

    expect(useCartStore.getState().items).toHaveLength(1);
    expect(useCartStore.getState().items[0].name).toBe('ສົ້ມຕຳ');
  });

  it('increments quantity for existing item', () => {
    const store = useCartStore.getState();
    store.addItem({ productId: '1', name: 'ສົ້ມຕຳ', price: 20000, quantity: 1, modifiers: [] });
    store.addItem({ productId: '1', name: 'ສົ້ມຕຳ', price: 20000, quantity: 2, modifiers: [] });

    expect(useCartStore.getState().items).toHaveLength(1);
    expect(useCartStore.getState().items[0].quantity).toBe(3);
  });

  it('calculates subtotal correctly', () => {
    const store = useCartStore.getState();
    store.addItem({ productId: '1', name: 'A', price: 20000, quantity: 2, modifiers: [] });
    store.addItem({ productId: '2', name: 'B', price: 15000, quantity: 1, modifiers: [{ name: 'Extra', price: 5000 }] });

    expect(store.subtotal()).toBe(60000); // (20000*2) + (15000+5000)*1
  });

  it('applies percentage discount', () => {
    const store = useCartStore.getState();
    store.addItem({ productId: '1', name: 'A', price: 100000, quantity: 1, modifiers: [] });
    store.setDiscount('percentage', 10);

    expect(store.discountAmount()).toBe(10000);
    expect(store.total()).toBe(90000);
  });

  it('clears cart', () => {
    const store = useCartStore.getState();
    store.addItem({ productId: '1', name: 'A', price: 20000, quantity: 1, modifiers: [] });
    store.clear();

    expect(useCartStore.getState().items).toHaveLength(0);
  });
});
```

### 5.3 Hook Tests

```typescript
// apps/mobile/hooks/__tests__/useAuth.test.ts

import { renderHook, act } from '@testing-library/react-hooks';
import { useAuth } from '../useAuth';
import { server } from '../../mocks/server'; // MSW

describe('useAuth', () => {
  it('logs in successfully', async () => {
    const { result } = renderHook(() => useAuth());

    await act(async () => {
      await result.current.login('+8562012345678', 'password123');
    });

    expect(result.current.isAuthenticated).toBe(true);
    expect(result.current.user.phone).toBe('+8562012345678');
  });

  it('handles login failure', async () => {
    server.use(/* mock 401 response */);

    const { result } = renderHook(() => useAuth());

    await act(async () => {
      try {
        await result.current.login('wrong', 'wrong');
      } catch (e) {
        // Expected
      }
    });

    expect(result.current.isAuthenticated).toBe(false);
  });
});
```

### 5.4 E2E Tests (Detox)

```typescript
// apps/mobile/e2e/sale-flow.e2e.ts

describe('Sale Flow', () => {
  beforeAll(async () => {
    await device.launchApp();
    await loginAsTestUser();
  });

  it('should complete a basic sale', async () => {
    // 1. Navigate to POS
    await element(by.id('tab-pos')).tap();

    // 2. Add product to cart
    await element(by.id('product-card-somtam')).tap();
    await expect(element(by.id('cart-count'))).toHaveText('1');

    // 3. Tap checkout
    await element(by.id('btn-checkout')).tap();

    // 4. Select cash payment
    await element(by.id('payment-cash')).tap();

    // 5. Enter amount
    await element(by.id('input-received')).typeText('50000');

    // 6. Confirm payment
    await element(by.id('btn-confirm-payment')).tap();

    // 7. Verify success screen
    await expect(element(by.id('payment-success'))).toBeVisible();
    await expect(element(by.text('ຊຳລະສຳເລັດແລ້ວ'))).toBeVisible();

    // 8. Return to POS
    await element(by.id('btn-new-sale')).tap();
    await expect(element(by.id('cart-count'))).toHaveText('0');
  });

  it('should apply discount to order', async () => {
    // ... test implementation
  });

  it('should work with barcode scanning', async () => {
    // ... test implementation
  });

  it('should save and resume open ticket', async () => {
    // ... test implementation
  });

  it('should process refund', async () => {
    // ... test implementation
  });
});
```

---

## 6. Web Dashboard Testing

### 6.1 E2E Tests (Playwright)

```typescript
// apps/web/tests/dashboard.spec.ts

import { test, expect } from '@playwright/test';

test.describe('Dashboard', () => {
  test.beforeEach(async ({ page }) => {
    await loginAsOwner(page);
  });

  test('should display today KPIs', async ({ page }) => {
    await page.goto('/dashboard');
    await expect(page.locator('[data-testid="revenue-card"]')).toBeVisible();
    await expect(page.locator('[data-testid="orders-card"]')).toBeVisible();
  });

  test('should manage products', async ({ page }) => {
    await page.goto('/products');

    // Create product
    await page.click('[data-testid="btn-add-product"]');
    await page.fill('[name="name"]', 'Test Product');
    await page.fill('[name="price"]', '25000');
    await page.click('[data-testid="btn-save"]');
    await expect(page.locator('text=Test Product')).toBeVisible();

    // Edit product
    await page.click('text=Test Product');
    await page.fill('[name="price"]', '30000');
    await page.click('[data-testid="btn-save"]');

    // Delete product
    await page.click('[data-testid="btn-delete"]');
    await page.click('[data-testid="btn-confirm-delete"]');
    await expect(page.locator('text=Test Product')).not.toBeVisible();
  });
});
```

---

## 7. Test Data & Factories

### 7.1 Test Factory Pattern

```typescript
// server/test/factories/product.factory.ts

import { faker } from '@faker-js/faker';

export function createProductData(overrides = {}) {
  return {
    name: faker.commerce.productName(),
    nameLo: 'ສິນຄ້າທົດສອບ',
    nameTh: 'สินค้าทดสอบ',
    nameEn: faker.commerce.productName(),
    price: faker.number.int({ min: 5000, max: 500000 }),
    costPrice: faker.number.int({ min: 1000, max: 200000 }),
    sku: faker.string.alphanumeric(8).toUpperCase(),
    barcode: faker.string.numeric(13),
    trackInventory: true,
    isActive: true,
    ...overrides,
  };
}

export function createOrderData(overrides = {}) {
  return {
    storeId: 'test-store-id',
    items: [
      {
        productId: 'test-product-id',
        quantity: faker.number.int({ min: 1, max: 5 }),
        unitPrice: 20000,
        modifiers: [],
      },
    ],
    payments: [
      { method: 'cash', amount: 100000, receivedAmount: 100000 },
    ],
    ...overrides,
  };
}
```

### 7.2 Seed Data for Development

```typescript
// prisma/seed.ts

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  // Categories
  const categories = await Promise.all([
    prisma.category.create({ data: { name: 'ອາຫານ', nameEn: 'Food', color: '#FF6B35', icon: 'utensils' } }),
    prisma.category.create({ data: { name: 'ເຄື່ອງດື່ມ', nameEn: 'Beverages', color: '#3B82F6', icon: 'coffee' } }),
    prisma.category.create({ data: { name: 'ຂອງຫວານ', nameEn: 'Desserts', color: '#F59E0B', icon: 'cake' } }),
  ]);

  // Products (30 sample items with Lao food)
  const products = [
    { name: 'ສົ້ມຕຳ', nameEn: 'Papaya Salad', price: 20000, categoryId: categories[0].id },
    { name: 'ລາບ', nameEn: 'Larb', price: 25000, categoryId: categories[0].id },
    { name: 'ເບຍລາວ', nameEn: 'Beerlao', price: 15000, categoryId: categories[1].id },
    // ... 27 more items
  ];

  for (const product of products) {
    await prisma.product.create({ data: product });
  }

  // Customers (10 sample)
  // Suppliers (3 sample)
  // Tables (8 sample for restaurant)
  // Tax rates
  // Modifier groups

  console.log('✅ Seed data created successfully');
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
```

---

## 8. QA Checklist per Phase

### Phase 1: Foundation

- [ ] Register creates tenant + user + store
- [ ] Login returns valid JWT
- [ ] Invalid credentials return 401
- [ ] Protected routes require auth
- [ ] Product CRUD all operations work
- [ ] Pagination works correctly
- [ ] Mobile app connects to API
- [ ] Mobile app displays product list

### Phase 2: Core POS

- [ ] Create order with single item
- [ ] Create order with multiple items
- [ ] Create order with modifiers
- [ ] Apply item-level discount (% and fixed)
- [ ] Apply order-level discount
- [ ] Cash payment with correct change
- [ ] Split payment (2 methods)
- [ ] Print receipt via Bluetooth printer
- [ ] Barcode scan adds correct product
- [ ] Open ticket saves correctly
- [ ] Resume open ticket
- [ ] Full refund works
- [ ] Partial refund works
- [ ] Offline sale syncs correctly
- [ ] Shift open/close with correct totals
- [ ] Tax calculation: exclusive
- [ ] Tax calculation: inclusive
- [ ] Zero-amount item works
- [ ] Maximum discount capped at subtotal
- [ ] Negative quantities prevented

### Phase 3: Inventory

- [ ] Stock deducts on sale
- [ ] Stock restores on refund
- [ ] Low stock alert triggers
- [ ] PO create → receive → stock added
- [ ] Transfer create → ship → receive → stock moved
- [ ] Inventory count → reconcile → adjust
- [ ] Composite item → components deducted
- [ ] Stock never goes negative (or alerts)
- [ ] Expiry tracking works

### Phase 4: Restaurant

- [ ] Table map displays correctly
- [ ] Assign order to table → status updates
- [ ] KDS receives orders real-time
- [ ] KDS bump → status changes
- [ ] Kitchen printer prints correct items
- [ ] Split bill works
- [ ] QR ordering end-to-end
- [ ] Merge tables works

### Phase 5: Analytics

- [ ] Dashboard shows correct today's data
- [ ] Sales trend graph accurate
- [ ] Product report matches actual sales
- [ ] Payment report totals match
- [ ] Tax report correct
- [ ] Export CSV/PDF works
- [ ] Date range filter works

### Phase 6: CRM & Loyalty

- [ ] Create customer
- [ ] Link customer to order
- [ ] Points earned correctly
- [ ] Points redeemed at checkout
- [ ] Tier auto-upgrade works
- [ ] Push notification delivered

### Phase 7: Employee

- [ ] Employee CRUD works
- [ ] PIN login works
- [ ] Cashier cannot access reports
- [ ] Manager cannot void orders (if configured)
- [ ] Time clock in/out works
- [ ] Activity log captures actions

### Phase 8: Web Dashboard

- [ ] Login works
- [ ] Dashboard loads data
- [ ] All CRUD operations work
- [ ] Reports display correctly
- [ ] Responsive on tablet + desktop
- [ ] Language switch works

### Phase 9: Polish

- [ ] App cold start < 2 seconds
- [ ] API p95 < 200ms
- [ ] No memory leaks
- [ ] All 3 languages complete
- [ ] Dark mode looks correct
- [ ] Accessibility: contrast ratios pass
- [ ] All empty states have illustrations
- [ ] All error states have messages

### Phase 10: Launch

- [ ] Production environment stable (48hr soak test)
- [ ] App Store screenshots ready (3 languages)
- [ ] Play Store listing complete
- [ ] Privacy policy published
- [ ] Help center has basic articles
- [ ] First beta user onboarded successfully

---

## 9. CI Testing Pipeline

```yaml
# .github/workflows/ci.yml

name: CI
on:
  pull_request:
    branches: [develop, main]
  push:
    branches: [develop]

jobs:
  lint-and-typecheck:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: pnpm/action-setup@v2
        with: { version: 9 }
      - uses: actions/setup-node@v4
        with: { node-version: 20, cache: 'pnpm' }
      - run: pnpm install --frozen-lockfile
      - run: pnpm lint
      - run: pnpm type-check

  unit-tests:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: pnpm/action-setup@v2
        with: { version: 9 }
      - uses: actions/setup-node@v4
        with: { node-version: 20, cache: 'pnpm' }
      - run: pnpm install --frozen-lockfile
      - run: pnpm test -- --coverage
      - uses: codecov/codecov-action@v3

  integration-tests:
    runs-on: ubuntu-latest
    services:
      postgres:
        image: postgres:16-alpine
        env:
          POSTGRES_USER: kinsaep
          POSTGRES_PASSWORD: test
          POSTGRES_DB: kinsaep_test
        ports: ['5432:5432']
        options: >-
          --health-cmd pg_isready
          --health-interval 10s
          --health-timeout 5s
          --health-retries 5
      redis:
        image: redis:7-alpine
        ports: ['6379:6379']
    steps:
      - uses: actions/checkout@v4
      - uses: pnpm/action-setup@v2
        with: { version: 9 }
      - uses: actions/setup-node@v4
        with: { node-version: 20, cache: 'pnpm' }
      - run: pnpm install --frozen-lockfile
      - run: pnpm db:migrate
        env:
          DATABASE_URL: postgresql://kinsaep:test@localhost:5432/kinsaep_test
      - run: pnpm test:integration
        env:
          DATABASE_URL: postgresql://kinsaep:test@localhost:5432/kinsaep_test
          REDIS_URL: redis://localhost:6379

  build:
    runs-on: ubuntu-latest
    needs: [lint-and-typecheck, unit-tests]
    steps:
      - uses: actions/checkout@v4
      - uses: pnpm/action-setup@v2
        with: { version: 9 }
      - uses: actions/setup-node@v4
        with: { node-version: 20, cache: 'pnpm' }
      - run: pnpm install --frozen-lockfile
      - run: pnpm build
```

---

## 10. Running Tests Locally

```bash
# Run all tests
pnpm test

# Run with coverage
pnpm test -- --coverage

# Run specific package tests
pnpm test:api               # Backend tests only
pnpm test:mobile             # Mobile tests only
pnpm test:web                # Web tests only

# Run specific test file
pnpm test -- --testPathPattern=order.service

# Run in watch mode
pnpm test -- --watch

# Run integration tests (requires Docker)
docker-compose up -d
pnpm test:integration

# Run E2E tests
pnpm test:e2e:mobile         # Detox (requires simulator)
pnpm test:e2e:web            # Playwright
```

---

> 📖 **เอกสารที่เกี่ยวข้อง:**
> - [01-PROJECT-ROADMAP.md](./01-PROJECT-ROADMAP.md) — Milestone checklists
> - [04-API-DESIGN.md](./04-API-DESIGN.md) — Endpoints to test
> - [06-DEVELOPMENT-GUIDE.md](./06-DEVELOPMENT-GUIDE.md) — Dev environment setup
