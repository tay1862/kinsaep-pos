import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import * as request from 'supertest';

import { AppModule } from '../src/app.module';
import { HttpExceptionFilter } from '../src/common/filters/http-exception.filter';
import { ResponseInterceptor } from '../src/common/interceptors/response.interceptor';

describe('KINSAEP POS API (e2e)', () => {
  let app: INestApplication;
  let accessToken: string;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('v1');
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, transform: true, forbidNonWhitelisted: true }),
    );
    app.useGlobalFilters(new HttpExceptionFilter());
    app.useGlobalInterceptors(new ResponseInterceptor());
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  // ═══════════════════════════════════════
  // HEALTH
  // ═══════════════════════════════════════
  describe('Health', () => {
    it('GET /v1/health should return ok', () => {
      return request(app.getHttpServer())
        .get('/v1/health')
        .expect(200)
        .expect((res) => {
          expect(res.body.data.status).toBe('ok');
        });
    });
  });

  // ═══════════════════════════════════════
  // AUTH
  // ═══════════════════════════════════════
  describe('Auth', () => {
    it('POST /v1/auth/login with valid credentials returns 200', async () => {
      const res = await request(app.getHttpServer())
        .post('/v1/auth/login')
        .send({ phone: process.env.SEED_USERNAME || 'aphiluck', password: process.env.SEED_PASSWORD || 'changeme123' })
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(res.body.data.accessToken).toBeDefined();
      expect(res.body.data.user).toBeDefined();
      expect(res.body.data.user.role).toBeDefined();
      accessToken = res.body.data.accessToken;
    });

    it('POST /v1/auth/login with wrong password should 401', () => {
      return request(app.getHttpServer())
        .post('/v1/auth/login')
        .send({ phone: 'aphiluck', password: 'wrongpassword' })
        .expect(401);
    });

    it('Protected endpoint without token should 401', () => {
      return request(app.getHttpServer())
        .get('/v1/products')
        .expect(401);
    });

    it('POST /v1/auth/login with missing fields should 400', () => {
      return request(app.getHttpServer())
        .post('/v1/auth/login')
        .send({})
        .expect(400);
    });
  });

  // ═══════════════════════════════════════
  // DASHBOARD
  // ═══════════════════════════════════════
  describe('Dashboard', () => {
    it('GET /v1/dashboard/stats', async () => {
      const res = await request(app.getHttpServer())
        .get('/v1/dashboard/stats')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(res.body.data.todayOrders).toBeDefined();
      expect(res.body.data.totalProducts).toBeDefined();
    });

    it('GET /v1/dashboard/sales-summary', async () => {
      const res = await request(app.getHttpServer())
        .get('/v1/dashboard/sales-summary?days=7')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
    });

    it('GET /v1/dashboard/top-products', async () => {
      const res = await request(app.getHttpServer())
        .get('/v1/dashboard/top-products')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
    });

    it('GET /v1/dashboard/payment-methods', async () => {
      const res = await request(app.getHttpServer())
        .get('/v1/dashboard/payment-methods')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
    });

    it('GET /v1/dashboard/hourly-sales returns 24 hours', async () => {
      const res = await request(app.getHttpServer())
        .get('/v1/dashboard/hourly-sales')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
      expect(res.body.data).toHaveLength(24);
    });
  });

  // ═══════════════════════════════════════
  // STORES
  // ═══════════════════════════════════════
  describe('Stores', () => {
    it('GET /v1/stores should return list with at least 1 store', async () => {
      const res = await request(app.getHttpServer())
        .get('/v1/stores')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
      expect(res.body.data.length).toBeGreaterThanOrEqual(1);
    });

    it('GET /v1/stores/settings should return store config', async () => {
      const res = await request(app.getHttpServer())
        .get('/v1/stores/settings')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(res.body.data.name).toBeDefined();
      expect(res.body.data.currency).toBeDefined();
    });
  });

  // ═══════════════════════════════════════
  // PRODUCTS
  // ═══════════════════════════════════════
  describe('Products', () => {
    it('GET /v1/products should return paginated list', async () => {
      const res = await request(app.getHttpServer())
        .get('/v1/products')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
      expect(res.body.meta).toBeDefined();
      expect(res.body.meta.total).toBeDefined();
    });
  });

  // ═══════════════════════════════════════
  // CATEGORIES
  // ═══════════════════════════════════════
  describe('Categories', () => {
    it('GET /v1/categories should return list', async () => {
      const res = await request(app.getHttpServer())
        .get('/v1/categories')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
    });
  });

  // ═══════════════════════════════════════
  // CUSTOMERS
  // ═══════════════════════════════════════
  describe('Customers', () => {
    let customerId: string;

    it('POST /v1/customers should create', async () => {
      const res = await request(app.getHttpServer())
        .post('/v1/customers')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ name: 'E2E Test Customer', phone: '2091234567' })
        .expect(201);

      expect(res.body.success).toBe(true);
      expect(res.body.data.id).toBeDefined();
      expect(res.body.data.name).toBe('E2E Test Customer');
      customerId = res.body.data.id;
    });

    it('GET /v1/customers should return paginated list', async () => {
      const res = await request(app.getHttpServer())
        .get('/v1/customers')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
      expect(res.body.meta).toBeDefined();
    });

    it('GET /v1/customers/:id should return detail with orders', async () => {
      const res = await request(app.getHttpServer())
        .get(`/v1/customers/${customerId}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(res.body.data.name).toBe('E2E Test Customer');
      expect(res.body.data.orders).toBeDefined();
    });

    it('PATCH /v1/customers/:id should update', async () => {
      const res = await request(app.getHttpServer())
        .patch(`/v1/customers/${customerId}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ name: 'Updated Customer' })
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(res.body.data.name).toBe('Updated Customer');
    });

    it('DELETE /v1/customers/:id should remove', async () => {
      const res = await request(app.getHttpServer())
        .delete(`/v1/customers/${customerId}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(res.body.success).toBe(true);
    });
  });

  // ═══════════════════════════════════════
  // EMPLOYEES
  // ═══════════════════════════════════════
  describe('Employees', () => {
    let employeeId: string;

    it('POST /v1/employees should create', async () => {
      const res = await request(app.getHttpServer())
        .post('/v1/employees')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ fullName: 'E2E Test Employee', role: 'cashier' })
        .expect(201);

      expect(res.body.success).toBe(true);
      expect(res.body.data.id).toBeDefined();
      expect(res.body.data.fullName).toBe('E2E Test Employee');
      employeeId = res.body.data.id;
    });

    it('GET /v1/employees should return list', async () => {
      const res = await request(app.getHttpServer())
        .get('/v1/employees')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
    });

    it('PATCH /v1/employees/:id should update', async () => {
      const res = await request(app.getHttpServer())
        .patch(`/v1/employees/${employeeId}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ fullName: 'Updated Employee' })
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(res.body.data.fullName).toBe('Updated Employee');
    });

    it('DELETE /v1/employees/:id should remove', async () => {
      const res = await request(app.getHttpServer())
        .delete(`/v1/employees/${employeeId}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(res.body.success).toBe(true);
    });
  });

  // ═══════════════════════════════════════
  // TAXES
  // ═══════════════════════════════════════
  describe('Taxes', () => {
    let taxId: string;

    it('POST /v1/taxes should create', async () => {
      const res = await request(app.getHttpServer())
        .post('/v1/taxes')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ name: 'E2E Test Tax', rate: 5 })
        .expect(201);

      expect(res.body.success).toBe(true);
      expect(res.body.data.id).toBeDefined();
      expect(res.body.data.rate).toBe(5);
      taxId = res.body.data.id;
    });

    it('GET /v1/taxes should return list', async () => {
      const res = await request(app.getHttpServer())
        .get('/v1/taxes')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
    });

    it('DELETE /v1/taxes/:id should remove', async () => {
      const res = await request(app.getHttpServer())
        .delete(`/v1/taxes/${taxId}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(res.body.success).toBe(true);
    });
  });

  // ═══════════════════════════════════════
  // INVENTORY
  // ═══════════════════════════════════════
  describe('Inventory', () => {
    it('GET /v1/inventory should return list', async () => {
      const res = await request(app.getHttpServer())
        .get('/v1/inventory')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
    });

    it('GET /v1/inventory/summary should return counts', async () => {
      const res = await request(app.getHttpServer())
        .get('/v1/inventory/summary')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(res.body.data.totalItems).toBeDefined();
      expect(res.body.data.lowStockCount).toBeDefined();
      expect(res.body.data.outOfStockCount).toBeDefined();
    });

    it('GET /v1/inventory/low-stock should return list', async () => {
      const res = await request(app.getHttpServer())
        .get('/v1/inventory/low-stock')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
    });
  });

  // ═══════════════════════════════════════
  // SHIFTS
  // ═══════════════════════════════════════
  describe('Shifts', () => {
    it('GET /v1/shifts should return paginated data', async () => {
      const res = await request(app.getHttpServer())
        .get('/v1/shifts')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
      expect(res.body.meta).toBeDefined();
    });
  });

  // ═══════════════════════════════════════
  // ORDERS (Full flow)
  // ═══════════════════════════════════════
  describe('Orders', () => {
    let orderId: string;
    let productId: string;
    let activeShiftId: string | null = null;
    let createdProductId: string | null = null;
    let openedShiftForTest = false;

    beforeAll(async () => {
      const activeShiftRes = await request(app.getHttpServer())
        .get('/v1/shifts/active')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      activeShiftId = activeShiftRes.body?.data?.id || null;
      if (!activeShiftId) {
        const openShiftRes = await request(app.getHttpServer())
          .post('/v1/shifts/open')
          .set('Authorization', `Bearer ${accessToken}`)
          .send({ openingAmount: 100000, note: 'E2E auto-open shift' })
          .expect(201);
        activeShiftId = openShiftRes.body?.data?.id || null;
        openedShiftForTest = !!activeShiftId;
      }

      const createProductRes = await request(app.getHttpServer())
        .post('/v1/products')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ name: `E2E Test Product ${Date.now()}`, price: 50000, trackInventory: false });

      if (createProductRes.status === 201 && createProductRes.body?.data?.id) {
        productId = createProductRes.body.data.id;
        createdProductId = productId;
      } else {
        const fallbackProductRes = await request(app.getHttpServer())
          .get('/v1/products?limit=1')
          .set('Authorization', `Bearer ${accessToken}`)
          .expect(200);
        productId = fallbackProductRes.body?.data?.[0]?.id;
      }

      if (!productId) {
        throw new Error('Unable to resolve product id for order tests');
      }
    });

    afterAll(async () => {
      if (createdProductId) {
        await request(app.getHttpServer())
          .delete(`/v1/products/${createdProductId}`)
          .set('Authorization', `Bearer ${accessToken}`);
      }

      if (openedShiftForTest) {
        await request(app.getHttpServer())
          .post('/v1/shifts/close')
          .set('Authorization', `Bearer ${accessToken}`)
          .send({ closingAmount: 100000, note: 'E2E auto-close shift' });
      }
    });

    it('POST /v1/orders should create order with payment', async () => {
      const res = await request(app.getHttpServer())
        .post('/v1/orders')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          shiftId: activeShiftId,
          items: [{ productId, quantity: 2, unitPrice: 50000 }],
          payments: [{ method: 'cash', amount: 100000, receivedAmount: 100000 }],
        })
        .expect(201);

      expect(res.body.success).toBe(true);
      expect(res.body.data.id).toBeDefined();
      expect(res.body.data.status).toBe('completed');
      expect(Number(res.body.data.total)).toBeGreaterThan(0);
      orderId = res.body.data.id;
    });

    it('GET /v1/orders should return paginated list', async () => {
      const res = await request(app.getHttpServer())
        .get('/v1/orders')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
      expect(res.body.meta).toBeDefined();
    });

    it('GET /v1/orders/:id/receipt should return full receipt', async () => {
      const res = await request(app.getHttpServer())
        .get(`/v1/orders/${orderId}/receipt`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(res.body.data.orderNumber).toBeDefined();
      expect(res.body.data.items).toBeDefined();
      expect(res.body.data.payments).toBeDefined();
      expect(res.body.data.store).toBeDefined();
    });

    it('POST /v1/orders with percentage discount should calculate correctly', async () => {
      const res = await request(app.getHttpServer())
        .post('/v1/orders')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          shiftId: activeShiftId,
          items: [{ productId, quantity: 1, unitPrice: 100000 }],
          discountType: 'percentage',
          discountValue: 10,
          payments: [{ method: 'cash', amount: 90000, receivedAmount: 100000 }],
        })
        .expect(201);

      expect(res.body.success).toBe(true);
      expect(res.body.data.discountType).toBe('percentage');
      expect(Number(res.body.data.discountValue)).toBe(10);
      expect(Number(res.body.data.discountAmount)).toBeGreaterThan(0);
    });

    it('POST /v1/orders without items should 400', () => {
      return request(app.getHttpServer())
        .post('/v1/orders')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ payments: [{ method: 'cash', amount: 100 }] })
        .expect(400);
    });
  });

  // ═══════════════════════════════════════
  // ACTIVITY LOG
  // ═══════════════════════════════════════
  describe('Activity Log', () => {
    it('GET /v1/activity-log should return list', async () => {
      const res = await request(app.getHttpServer())
        .get('/v1/activity-logs')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
    });
  });

  // ═══════════════════════════════════════
  // EXPORT
  // ═══════════════════════════════════════
  describe('Export', () => {
    it('GET /v1/export/products should return CSV', async () => {
      const res = await request(app.getHttpServer())
        .get('/v1/export/products')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(res.headers['content-type']).toContain('text/csv');
    });

    it('GET /v1/export/orders should return CSV', async () => {
      const res = await request(app.getHttpServer())
        .get('/v1/export/orders')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(res.headers['content-type']).toContain('text/csv');
    });
  });
});
