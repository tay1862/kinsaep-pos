import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import * as request from 'supertest';

import { AppModule } from '../src/app.module';

describe('KINSAEP POS API (e2e)', () => {
  let app: INestApplication;
  let accessToken: string;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('v1');
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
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
          expect(res.body.status).toBe('ok');
        });
    });
  });

  // ═══════════════════════════════════════
  // AUTH
  // ═══════════════════════════════════════
  describe('Auth', () => {
    it('POST /v1/auth/login with demo credentials', async () => {
      const res = await request(app.getHttpServer())
        .post('/v1/auth/login')
        .send({ phone: '+8562012345678', password: 'password123' })
        .expect(201);

      expect(res.body.accessToken).toBeDefined();
      expect(res.body.user).toBeDefined();
      accessToken = res.body.accessToken;
    });

    it('POST /v1/auth/login with wrong password should 401', () => {
      return request(app.getHttpServer())
        .post('/v1/auth/login')
        .send({ phone: '+8562012345678', password: 'wrong' })
        .expect(401);
    });

    it('Protected endpoint without token should 401', () => {
      return request(app.getHttpServer())
        .get('/v1/products')
        .expect(401);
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

      expect(res.body.todayOrders).toBeDefined();
      expect(res.body.totalProducts).toBeDefined();
    });

    it('GET /v1/dashboard/sales-summary', async () => {
      const res = await request(app.getHttpServer())
        .get('/v1/dashboard/sales-summary?days=7')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(Array.isArray(res.body)).toBe(true);
    });

    it('GET /v1/dashboard/top-products', async () => {
      const res = await request(app.getHttpServer())
        .get('/v1/dashboard/top-products')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(Array.isArray(res.body)).toBe(true);
    });

    it('GET /v1/dashboard/payment-methods', async () => {
      const res = await request(app.getHttpServer())
        .get('/v1/dashboard/payment-methods')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(Array.isArray(res.body)).toBe(true);
    });

    it('GET /v1/dashboard/hourly-sales', async () => {
      const res = await request(app.getHttpServer())
        .get('/v1/dashboard/hourly-sales')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(Array.isArray(res.body)).toBe(true);
      expect(res.body).toHaveLength(24);
    });
  });

  // ═══════════════════════════════════════
  // PRODUCTS
  // ═══════════════════════════════════════
  describe('Products', () => {
    it('GET /v1/products should return list', async () => {
      const res = await request(app.getHttpServer())
        .get('/v1/products')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(res.body.data).toBeDefined();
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

      expect(Array.isArray(res.body)).toBe(true);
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
        .send({ name: 'Test Customer', phone: '2099999999' })
        .expect(201);

      expect(res.body.id).toBeDefined();
      customerId = res.body.id;
    });

    it('GET /v1/customers should return list', async () => {
      const res = await request(app.getHttpServer())
        .get('/v1/customers')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(res.body.items).toBeDefined();
    });

    it('GET /v1/customers/:id should return detail with orders', async () => {
      const res = await request(app.getHttpServer())
        .get(`/v1/customers/${customerId}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(res.body.name).toBe('Test Customer');
      expect(res.body.orders).toBeDefined();
    });

    it('DELETE /v1/customers/:id should remove', async () => {
      await request(app.getHttpServer())
        .delete(`/v1/customers/${customerId}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);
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
        .send({ fullName: 'Test Employee', role: 'cashier' })
        .expect(201);

      expect(res.body.id).toBeDefined();
      employeeId = res.body.id;
    });

    it('GET /v1/employees should return list', async () => {
      const res = await request(app.getHttpServer())
        .get('/v1/employees')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(Array.isArray(res.body)).toBe(true);
    });

    it('PATCH /v1/employees/:id should update', async () => {
      const res = await request(app.getHttpServer())
        .patch(`/v1/employees/${employeeId}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ fullName: 'Updated Employee' })
        .expect(200);

      expect(res.body.fullName).toBe('Updated Employee');
    });

    it('DELETE /v1/employees/:id should remove', async () => {
      await request(app.getHttpServer())
        .delete(`/v1/employees/${employeeId}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);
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
        .send({ name: 'Test Tax', rate: 5 })
        .expect(201);

      expect(res.body.id).toBeDefined();
      taxId = res.body.id;
    });

    it('GET /v1/taxes should return list', async () => {
      const res = await request(app.getHttpServer())
        .get('/v1/taxes')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(Array.isArray(res.body)).toBe(true);
    });

    it('DELETE /v1/taxes/:id should remove', async () => {
      await request(app.getHttpServer())
        .delete(`/v1/taxes/${taxId}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);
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

      expect(Array.isArray(res.body)).toBe(true);
    });

    it('GET /v1/inventory/summary should return counts', async () => {
      const res = await request(app.getHttpServer())
        .get('/v1/inventory/summary')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(res.body.totalItems).toBeDefined();
    });

    it('GET /v1/inventory/low-stock should return list', async () => {
      const res = await request(app.getHttpServer())
        .get('/v1/inventory/low-stock')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(Array.isArray(res.body)).toBe(true);
    });
  });

  // ═══════════════════════════════════════
  // STORES
  // ═══════════════════════════════════════
  describe('Stores', () => {
    it('GET /v1/stores should return list', async () => {
      const res = await request(app.getHttpServer())
        .get('/v1/stores')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(Array.isArray(res.body)).toBe(true);
      expect(res.body.length).toBeGreaterThanOrEqual(1);
    });
  });

  // ═══════════════════════════════════════
  // SHIFTS
  // ═══════════════════════════════════════
  describe('Shifts', () => {
    it('GET /v1/shifts should return data', async () => {
      const res = await request(app.getHttpServer())
        .get('/v1/shifts')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(res.body.data).toBeDefined();
    });
  });

  // ═══════════════════════════════════════
  // ORDERS (Full flow)
  // ═══════════════════════════════════════
  describe('Orders', () => {
    let orderId: string;
    let productId: string;

    it('should get a product for order creation', async () => {
      const res = await request(app.getHttpServer())
        .get('/v1/products?limit=1')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      const items = res.body.data?.items || res.body.data || [];
      expect(items.length).toBeGreaterThan(0);
      productId = items[0].id;
    });

    it('POST /v1/orders should create order with payment', async () => {
      const res = await request(app.getHttpServer())
        .post('/v1/orders')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          items: [
            { productId, quantity: 2, unitPrice: 50000 },
          ],
          payments: [
            { method: 'cash', amount: 100000, receivedAmount: 100000 },
          ],
        })
        .expect(201);

      expect(res.body.id).toBeDefined();
      expect(res.body.status).toBe('completed');
      expect(res.body.total).toBeGreaterThan(0);
      orderId = res.body.id;
    });

    it('GET /v1/orders should return list', async () => {
      const res = await request(app.getHttpServer())
        .get('/v1/orders')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(res.body.data).toBeDefined();
    });

    it('GET /v1/orders/:id/receipt should return receipt data', async () => {
      const res = await request(app.getHttpServer())
        .get(`/v1/orders/${orderId}/receipt`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(res.body.orderNumber).toBeDefined();
      expect(res.body.items).toBeDefined();
      expect(res.body.payments).toBeDefined();
      expect(res.body.store).toBeDefined();
    });

    it('POST /v1/orders with discount should calculate correctly', async () => {
      const res = await request(app.getHttpServer())
        .post('/v1/orders')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          items: [
            { productId, quantity: 1, unitPrice: 100000 },
          ],
          discountType: 'percentage',
          discountValue: 10,
          payments: [
            { method: 'cash', amount: 90000, receivedAmount: 100000 },
          ],
        })
        .expect(201);

      expect(res.body.discountType).toBe('percentage');
      expect(res.body.discountValue).toBe(10);
      expect(res.body.discountAmount).toBeGreaterThan(0);
    });
  });
});
