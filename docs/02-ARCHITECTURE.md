# 02 — System Architecture

> สถาปัตยกรรมระบบ KINSAEP POS — tech stack, design decisions, data flow, multi-tenant, offline-sync

---

## 1. Architecture Overview

KINSAEP POS ใช้สถาปัตยกรรม **Client-Server** แบบ **Multi-Tenant SaaS** พร้อม **Offline-First** capability บน mobile

```
                           ┌──────────────────────────────────────────────┐
                           │              KINSAEP POS Cloud               │
                           │                                              │
 ┌─────────────┐           │  ┌──────────────────────────────────────┐   │
 │  Mobile App │◄──────────┼─►│          API Gateway (NestJS)        │   │
 │ (React Native)          │  │  ┌──────┐ ┌──────┐ ┌──────┐        │   │
 │  iOS / Android │        │  │  │ Auth │ │ POS  │ │ Inv  │ ...    │   │
 └─────────────┘           │  │  └──┬───┘ └──┬───┘ └──┬───┘        │   │
                           │  └─────┼────────┼────────┼─────────────┘   │
 ┌─────────────┐           │        │        │        │                  │
 │ Web Dashboard│◄─────────┼────────┘        │        │                  │
 │  (Next.js)  │           │                 │        │                  │
 └─────────────┘           │  ┌──────────────▼────────▼──────────────┐  │
                           │  │           Prisma ORM                  │  │
 ┌─────────────┐           │  └──────────────┬───────────────────────┘  │
 │   KDS       │◄──────────┼─── WebSocket ───┘        │                  │
 │ (React PWA) │           │                           │                  │
 └─────────────┘           │  ┌────────┐  ┌──────┐  ┌─▼──────┐         │
                           │  │ Redis  │  │  S3  │  │PostgreSQL│        │
                           │  │(Cache) │  │(Files)│  │  (Data) │        │
                           │  └────────┘  └──────┘  └─────────┘         │
                           └──────────────────────────────────────────────┘
```

---

## 2. Tech Stack — Decision Rationale

### 2.1 Mobile: React Native + Expo

| Decision | Reason |
|----------|--------|
| **React Native** over Flutter | JavaScript ecosystem, larger hiring pool in SE Asia, easier web code sharing |
| **Expo** (managed) | Simplified build/deploy (EAS), OTA updates, push notifications built-in |
| **Expo SDK 52+** | Latest stable, Expo Router v4, New Architecture support |
| **Expo Router** | File-based routing (ง่ายต่อการจัดการ), deep linking built-in |

> 📖 Reference: [Expo Documentation](https://docs.expo.dev/)

### 2.2 Backend: NestJS

| Decision | Reason |
|----------|--------|
| **NestJS** over Express | Modular architecture, built-in DI, decorators, guards, interceptors, pipes |
| **TypeScript** | Type safety shared with frontend, better developer experience |
| **Modular design** | Each feature = 1 module (auth, product, order, ...) → easy to maintain |

> 📖 Reference: [NestJS Documentation](https://docs.nestjs.com/)

### 2.3 Database: PostgreSQL + Prisma

| Decision | Reason |
|----------|--------|
| **PostgreSQL** | ACID, JSON support, full-text search, row-level security, mature |
| **Prisma** | Type-safe queries, auto-generated client, migrations, great DX |
| **Schema-per-tenant** | Strong data isolation, simple queries, no need for WHERE tenant_id everywhere |

> 📖 Reference:
> - [Prisma Documentation](https://www.prisma.io/docs)
> - [PostgreSQL Schemas](https://www.postgresql.org/docs/current/ddl-schemas.html)

### 2.4 State Management: Zustand + TanStack Query

| Decision | Reason |
|----------|--------|
| **Zustand** | Lightweight, simple API, no boilerplate (vs Redux), works great with RN |
| **TanStack Query** | Server state management, caching, background refetch, optimistic updates |
| **Separation** | Zustand = client state (cart, UI), TanStack Query = server state (products, orders) |

### 2.5 Offline: WatermelonDB

| Decision | Reason |
|----------|--------|
| **WatermelonDB** | SQLite-backed, lazy loading, built-in sync protocol, performant with 10K+ records |
| Over AsyncStorage | AsyncStorage ไม่รองรับ relational queries, slow with large datasets |
| Over Realm | WatermelonDB มี sync protocol ที่ดีกว่า, open-source |

> 📖 Reference: [WatermelonDB Docs](https://watermelondb.dev/docs)

### 2.6 Web Dashboard: Next.js 15

| Decision | Reason |
|----------|--------|
| **Next.js 15** | App Router, RSC, API routes, SSR, great performance |
| **shadcn/ui** | Beautiful components, fully customizable, TailwindCSS based |
| **TailwindCSS 4** | Utility-first CSS, consistent with mobile (NativeWind) |

---

## 3. Multi-Tenant Architecture

### 3.1 Strategy: Schema-per-Tenant

เราใช้ **Schema-per-Tenant** approach ใน PostgreSQL:

```
PostgreSQL Instance
├── public schema (shared)
│   ├── tenants          — ข้อมูล tenant ทั้งหมด
│   ├── users            — users across tenants (with tenant_id FK)
│   ├── subscriptions    — แพ็กเกจ/billing
│   └── global_config    — system-wide settings
│
├── tenant_<uuid> schema (per tenant)
│   ├── stores
│   ├── products
│   ├── categories
│   ├── orders
│   ├── order_items
│   ├── payments
│   ├── inventory
│   ├── customers
│   ├── employees
│   ├── tables
│   └── ... (all business data)
│
├── tenant_<uuid2> schema
│   └── ... (isolated data)
```

### 3.2 Tenant Resolution Flow

```
Request → Extract JWT → Get tenant_id from token → Set PostgreSQL search_path → Execute query

1. Client sends request with Authorization: Bearer <token>
2. JwtGuard validates token, extracts payload { userId, tenantId, role }
3. TenantMiddleware sets: SET search_path TO tenant_<tenantId>, public
4. All subsequent queries run within that schema
5. Data isolation guaranteed at database level
```

### 3.3 Tenant Lifecycle

```
[Sign Up] → Create tenant record (public.tenants)
          → Create user record (public.users)
          → Create schema: tenant_<uuid>
          → Run migrations on new schema
          → Create default store
          → Create default categories
          → Assign owner role
          → [Ready to use]
```

### 3.4 Advantages

- ✅ **Strong isolation** — ไม่มีทาง query ข้ามข้อมูล tenant
- ✅ **Simple queries** — ไม่ต้อง WHERE tenant_id ทุก query
- ✅ **Independent migrations** — upgrade schema ทีละ tenant ได้
- ✅ **Easy backup/restore** — backup ทีละ schema ได้
- ✅ **GDPR compliance** — ลบ tenant = DROP SCHEMA

### 3.5 Limitations & Mitigations

| Limitation | Mitigation |
|-----------|-----------|
| Schema proliferation (1000+ tenants) | Monitor, shard at >5000 tenants |
| Migration complexity | Automated migration runner across schemas |
| Connection pooling | PgBouncer with schema routing |

---

## 4. API Architecture

### 4.1 RESTful API Design

```
Base URL: https://api.kinsaep.com/v1

Convention:
  GET    /resources          → List (paginated)
  GET    /resources/:id      → Get single
  POST   /resources          → Create
  PATCH  /resources/:id      → Update (partial)
  DELETE /resources/:id      → Soft delete
  POST   /resources/:id/action → Custom action (e.g., /orders/:id/refund)
```

### 4.2 Request/Response Format

```json
// Success Response
{
  "success": true,
  "data": { ... },
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 150,
    "totalPages": 8
  }
}

// Error Response
{
  "success": false,
  "error": {
    "code": "PRODUCT_NOT_FOUND",
    "message": "Product with ID abc123 not found",
    "details": []
  }
}
```

### 4.3 Authentication Flow

```
┌────────┐                          ┌────────┐
│ Client │                          │ Server │
└───┬────┘                          └───┬────┘
    │                                   │
    │  POST /auth/login                 │
    │  { phone, password }              │
    │──────────────────────────────────►│
    │                                   │ Validate credentials
    │  { accessToken, refreshToken }    │ Generate JWT pair
    │◄──────────────────────────────────│
    │                                   │
    │  GET /products                    │
    │  Authorization: Bearer <access>   │
    │──────────────────────────────────►│
    │                                   │ Validate JWT
    │  { data: [...] }                  │ Set tenant schema
    │◄──────────────────────────────────│
    │                                   │
    │  ─── Access token expires ───     │
    │                                   │
    │  POST /auth/refresh               │
    │  { refreshToken }                 │
    │──────────────────────────────────►│
    │                                   │ Validate refresh token
    │  { accessToken, refreshToken }    │ Rotate: new pair, old invalidated
    │◄──────────────────────────────────│
    │                                   │
```

### 4.4 JWT Payload

```json
{
  "sub": "user_uuid",
  "tenantId": "tenant_uuid",
  "storeId": "store_uuid",
  "role": "owner",
  "permissions": ["create_sale", "manage_products", "view_reports"],
  "iat": 1709500000,
  "exp": 1709503600
}
```

- **Access Token**: 1 hour expiry
- **Refresh Token**: 30 days expiry, stored in DB, single-use (rotation)

### 4.5 API Versioning

```
/v1/products    ← Current stable version
/v2/products    ← Future breaking changes (when needed)
```

Versioning ผ่าน URL path (ไม่ใช้ header) เพื่อความชัดเจน

---

## 5. Offline-First Architecture

### 5.1 Overview

```
┌────────────────────────────────────────┐
│           Mobile App                    │
│                                        │
│  ┌──────────────────────────────────┐  │
│  │       Application Layer          │  │
│  │  (React Native + Zustand)        │  │
│  └──────────┬───────────────────────┘  │
│             │                          │
│  ┌──────────▼───────────────────────┐  │
│  │      Data Access Layer           │  │
│  │  ┌─────────────┐ ┌────────────┐ │  │
│  │  │ WatermelonDB│ │TanStack    │ │  │
│  │  │ (Offline)   │ │Query (API) │ │  │
│  │  └──────┬──────┘ └─────┬──────┘ │  │
│  └─────────┼──────────────┼────────┘  │
│            │              │            │
│  ┌─────────▼──────────────▼────────┐  │
│  │        Sync Engine              │  │
│  │  - Pull: server → local         │  │
│  │  - Push: local → server         │  │
│  │  - Conflict resolution          │  │
│  └──────────────┬──────────────────┘  │
└─────────────────┼──────────────────────┘
                  │ (when online)
                  ▼
            ┌──────────┐
            │  Server  │
            └──────────┘
```

### 5.2 Data Classification

| Data Type | Storage | Sync Direction | Priority |
|-----------|---------|---------------|----------|
| **Products** | Local + Server | Pull (server → local) | High — sync immediately |
| **Categories** | Local + Server | Pull | High |
| **Orders** | Local + Server | Push (local → server) | Critical — must not lose |
| **Payments** | Local + Server | Push | Critical |
| **Customers** | Local + Server | Bidirectional | Medium |
| **Settings** | Local + Server | Pull | Low |
| **Reports** | Server only | N/A (calculated) | N/A |
| **Images** | Local cache + S3 | Pull (lazy) | Low |

### 5.3 Sync Protocol

```
Sync Cycle (ทำทุก 30 วินาที เมื่อ online):

1. PULL PHASE
   Client → Server: GET /sync/pull?last_pulled_at=<timestamp>
   Server responds with:
   {
     "changes": {
       "products": {
         "created": [...],
         "updated": [...],
         "deleted": [...]
       },
       "categories": { ... },
       ...
     },
     "timestamp": 1709500000
   }
   Client applies changes to WatermelonDB

2. PUSH PHASE
   Client collects local changes since last push
   Client → Server: POST /sync/push
   {
     "changes": {
       "orders": {
         "created": [...],
         "updated": [...]
       },
       "payments": { ... },
       ...
     },
     "lastPulledAt": 1709500000
   }
   Server applies changes to PostgreSQL
   Server responds with conflict resolutions (if any)
```

### 5.4 Conflict Resolution

| Scenario | Strategy |
|----------|---------|
| Product updated on both sides | **Server wins** — server is source of truth for products |
| Order created offline | **Client wins** — order data always preserved |
| Customer updated on both sides | **Last-write-wins** with timestamp comparison |
| Inventory quantity conflict | **Server wins** + notify user of discrepancy |

### 5.5 Offline Queue

```typescript
// เมื่อ offline: orders ถูกเก็บใน local queue
interface OfflineQueueItem {
  id: string;
  type: 'CREATE_ORDER' | 'UPDATE_ORDER' | 'CREATE_PAYMENT';
  payload: any;
  createdAt: Date;
  retryCount: number;
  status: 'pending' | 'syncing' | 'synced' | 'failed';
}

// เมื่อกลับมา online: process queue ตามลำดับ (FIFO)
// ถ้า sync ล้มเหลว: retry 3 ครั้ง → แจ้ง user
```

---

## 6. Real-time Architecture (WebSocket)

### 6.1 Use Cases

| Feature | Event | Direction |
|---------|-------|-----------|
| KDS (Kitchen Display) | New order, status update | Server → KDS |
| Multi-register POS | Inventory update | Server → All POS |
| Customer Display | Cart update | POS → Display |
| Notifications | Alert messages | Server → Mobile |
| Sync trigger | Data changed | Server → Mobile |

### 6.2 Socket.IO Implementation

```
Server (NestJS Gateway):
  @WebSocketGateway()
  export class EventsGateway {
    // Rooms: tenant:<id>, store:<id>, kitchen:<id>
    // Events: order:created, order:updated, inventory:updated
  }

Client (React Native):
  const socket = io('wss://api.kinsaep.com', {
    auth: { token: accessToken }
  });
  socket.on('order:created', handleNewOrder);

KDS (React PWA):
  // Same socket connection, different room
  socket.join('kitchen:store_123');
  socket.on('order:created', displayOrderCard);
```

---

## 7. File Storage Architecture

### 7.1 Storage Provider: Cloudflare R2 (S3-compatible)

```
R2 Bucket: kinsaep-files
├── tenants/
│   ├── <tenant_id>/
│   │   ├── products/
│   │   │   ├── <product_id>_original.jpg
│   │   │   ├── <product_id>_thumb_200.webp
│   │   │   └── <product_id>_thumb_400.webp
│   │   ├── receipts/
│   │   │   └── <receipt_id>.pdf
│   │   ├── exports/
│   │   │   └── products_2024_03.csv
│   │   └── logo/
│   │       └── logo.png
```

### 7.2 Image Processing Pipeline

```
Upload → Validate (type, size <5MB)
       → Generate thumbnails (200px, 400px)
       → Convert to WebP
       → Upload to R2
       → Save URL in database
       → Return CDN URL to client
```

---

## 8. Caching Strategy

### 8.1 Cache Layers

| Layer | Tool | TTL | Data |
|-------|------|-----|------|
| **Client** | TanStack Query | 5 min (stale) | Products, categories |
| **Local DB** | WatermelonDB | Until sync | All offline data |
| **API Cache** | Redis | 1-60 min | Reports, aggregations |
| **CDN** | Cloudflare | 1 hour | Images, static files |
| **DB** | PostgreSQL | N/A | Source of truth |

### 8.2 Cache Invalidation

```
Product updated → Invalidate Redis cache → Emit WebSocket event
                → Clients receive event → Invalidate TanStack Query
                → Re-fetch fresh data → WatermelonDB synced
```

---

## 9. Background Jobs

### 9.1 Job Queue: BullMQ + Redis

| Job | Schedule | Description |
|-----|----------|------------|
| `send-receipt-email` | On demand | ส่ง e-receipt ทาง email |
| `send-receipt-sms` | On demand | ส่ง e-receipt ทาง SMS |
| `generate-report` | On demand | สร้าง PDF report |
| `daily-summary` | Daily 23:00 | สรุปยอดขายประจำวัน → push notification |
| `low-stock-check` | Every 1 hour | เช็ค low stock → send alert |
| `expiry-check` | Daily 08:00 | เช็คสินค้าใกล้หมดอายุ |
| `points-expiry` | Daily 00:00 | เช็คแต้มใกล้หมดอายุ |
| `backup-database` | Daily 03:00 | Backup PostgreSQL |
| `cleanup-temp-files` | Daily 04:00 | ลบไฟล์ temp เก่า |
| `sync-meilisearch` | On data change | Sync products → search index |

---

## 10. Search Architecture

### 10.1 Meilisearch

```
Product created/updated → BullMQ job → Index in Meilisearch

Search flow:
  Mobile app → GET /products/search?q=ເບຍລາວ
             → API queries Meilisearch (not PostgreSQL)
             → Returns results with typo tolerance, relevance ranking

Index: products_<tenant_id>
  - name (lo, th, en)
  - sku
  - barcode
  - category_name
  - description
```

> 📖 Reference: [Meilisearch Documentation](https://www.meilisearch.com/docs)

---

## 11. Monitoring & Observability

### 11.1 Stack

| Tool | Purpose |
|------|---------|
| **Sentry** | Error tracking (mobile + API) |
| **Grafana + Prometheus** | Metrics dashboard (API latency, DB queries, memory) |
| **Loki** | Log aggregation |
| **Uptime Robot** | Uptime monitoring + alerts |
| **PgHero** | PostgreSQL performance dashboard |

### 11.2 Key Metrics

- API response time (p50, p95, p99)
- Error rate (% of 5xx responses)
- Database query time
- Active WebSocket connections
- Background job queue depth
- Mobile app crash rate (via Sentry)
- Sync success/failure rate

---

## 12. Security Architecture

> รายละเอียดเพิ่มเติม: [09-SECURITY.md](./09-SECURITY.md)

```
┌───────────┐    HTTPS/TLS    ┌──────────────┐
│  Client   │ ──────────────► │  Cloudflare  │  DDoS protection
└───────────┘                 │  (WAF/CDN)   │  Rate limiting
                              └──────┬───────┘
                                     │
                              ┌──────▼───────┐
                              │  API Server  │  JWT validation
                              │  (NestJS)    │  RBAC
                              └──────┬───────┘  Input validation
                                     │          SQL injection (Prisma)
                              ┌──────▼───────┐
                              │  PostgreSQL  │  Schema isolation
                              │              │  Encryption at rest
                              └──────────────┘  Encrypted backups
```

---

## 13. Deployment Architecture

> รายละเอียดเพิ่มเติม: [08-DEPLOYMENT-GUIDE.md](./08-DEPLOYMENT-GUIDE.md)

### 13.1 Environments

| Environment | Purpose | URL |
|-------------|---------|-----|
| **Local** | Development | localhost:3001 (API), Expo Go (mobile) |
| **Staging** | Testing, QA | staging-api.kinsaep.com |
| **Production** | Live users | api.kinsaep.com |

### 13.2 CI/CD Pipeline

```
Push to main → GitHub Actions
  ├── Lint + Type Check
  ├── Run unit tests
  ├── Run integration tests
  ├── Build API → Docker image → Deploy to staging
  ├── Build Web → Deploy to Vercel (staging)
  ├── Build Mobile → EAS Build (staging profile)
  └── Run E2E tests against staging
       ├── Pass → Auto-deploy to production
       └── Fail → Block + notify team
```

---

> 📖 **เอกสารที่เกี่ยวข้อง:**
> - [01-PROJECT-ROADMAP.md](./01-PROJECT-ROADMAP.md) — แผนพัฒนา
> - [03-DATABASE-SCHEMA.md](./03-DATABASE-SCHEMA.md) — Database schema ละเอียด
> - [04-API-DESIGN.md](./04-API-DESIGN.md) — API endpoints ทั้งหมด
> - [08-DEPLOYMENT-GUIDE.md](./08-DEPLOYMENT-GUIDE.md) — วิธี deploy
> - [09-SECURITY.md](./09-SECURITY.md) — ความปลอดภัย
