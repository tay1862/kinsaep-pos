# 09 — Security

> Authentication, authorization, data protection, API security, OWASP compliance, privacy

---

## 1. Security Overview

```
┌─────────────────────────────────────────────────────────────────┐
│                    Security Layers                               │
│                                                                  │
│  Layer 1: Network          Cloudflare WAF + DDoS protection     │
│  Layer 2: Transport        HTTPS/TLS 1.3 everywhere             │
│  Layer 3: Authentication   JWT + Refresh Token + PIN + OTP      │
│  Layer 4: Authorization    RBAC + Tenant isolation              │
│  Layer 5: Input            Validation (Zod) + Sanitization      │
│  Layer 6: Database         Prisma (parameterized) + Schema iso  │
│  Layer 7: Storage          Encrypted at rest + signed URLs      │
│  Layer 8: Monitoring       Sentry + audit logs + alerts         │
└─────────────────────────────────────────────────────────────────┘
```

---

## 2. Authentication

### 2.1 Authentication Methods

| Method | Use Case | Flow |
|--------|----------|------|
| **Phone + Password** | Owner/Manager login | Phone → Password → JWT pair |
| **Phone + OTP** | Alternative login / registration | Phone → SMS OTP → Verify → JWT pair |
| **Email + Password** | Optional login | Email → Password → JWT pair |
| **PIN (4-6 digits)** | Employee quick-switch at POS | PIN → Verify against store employees → Limited JWT |
| **Biometric** | Unlock already-authenticated session | FaceID/Fingerprint → Decrypt stored token |

### 2.2 JWT Token Design

**Access Token (short-lived):**
- Algorithm: HS256 (HMAC) or RS256 (RSA asymmetric)
- Expiry: 1 hour
- Payload: `{ sub, tenantId, storeId, role, permissions, iat, exp, jti }`

**Refresh Token (long-lived):**
- Format: Opaque random string (64 bytes, hex encoded)
- Expiry: 30 days
- Storage: Hashed in database (bcrypt)
- Single-use: Rotation on every refresh (old token invalidated)
- Device-bound: Stored with device info for tracking

### 2.3 Token Lifecycle

```
1. Login → Server issues Access Token (1hr) + Refresh Token (30d)
2. Client stores tokens securely (Keychain/Keystore)
3. API requests include: Authorization: Bearer <access_token>
4. Access token expires → Client calls /auth/refresh with refresh token
5. Server validates refresh token → Issues NEW pair → Invalidates old refresh token
6. If refresh token is reused (stolen) → Invalidate ALL tokens for that user
7. Logout → Revoke refresh token in database
```

### 2.4 Password Security

| Requirement | Value |
|-------------|-------|
| Hashing algorithm | bcrypt (cost factor 12) or argon2id |
| Minimum length | 8 characters |
| Requirements | At least 1 uppercase, 1 lowercase, 1 number |
| Max login attempts | 5 per 15 minutes (then lockout) |
| Lockout duration | 15 minutes (progressive: 15min → 30min → 1hr) |
| Password history | Prevent reusing last 3 passwords |

### 2.5 OTP Security

| Requirement | Value |
|-------------|-------|
| OTP length | 6 digits |
| Expiry | 5 minutes |
| Max attempts | 3 per OTP |
| Rate limit | 1 OTP per 60 seconds per phone number |
| Max OTPs per day | 10 per phone number |
| Delivery | SMS (Twilio/local provider) |

### 2.6 PIN Security

| Requirement | Value |
|-------------|-------|
| PIN length | 4-6 digits |
| Storage | bcrypt hash (same as password) |
| Max attempts | 5 (then require owner password reset) |
| Scope | Per-store (each employee has unique PIN per store) |

### 2.7 Secure Token Storage (Mobile)

```typescript
// iOS: Keychain via expo-secure-store
// Android: Android Keystore via expo-secure-store

import * as SecureStore from 'expo-secure-store';

// Store tokens
await SecureStore.setItemAsync('accessToken', token, {
  keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
});

// Retrieve tokens
const token = await SecureStore.getItemAsync('accessToken');

// NEVER store tokens in:
// ❌ AsyncStorage (unencrypted)
// ❌ Redux/Zustand persisted state (unencrypted)
// ❌ Shared Preferences (Android, unencrypted)
```

---

## 3. Authorization (RBAC)

### 3.1 Role Hierarchy

```
Owner (ເຈົ້າຂອງ)
  └── Manager (ຜູ້ຈັດການ)
       └── Cashier (ພະນັກງານຂາຍ)
       └── Kitchen (ພະນັກງານຄົວ)
       └── Warehouse (ພະນັກງານໂກດັງ)
```

### 3.2 Permission Matrix

| Permission | Owner | Manager | Cashier | Kitchen | Warehouse |
|-----------|:-----:|:-------:|:-------:|:-------:|:---------:|
| **POS** |
| create_sale | ✅ | ✅ | ✅ | ❌ | ❌ |
| apply_discount | ✅ | ✅ | ❌ | ❌ | ❌ |
| process_refund | ✅ | ✅ | ❌ | ❌ | ❌ |
| void_order | ✅ | ❌ | ❌ | ❌ | ❌ |
| open_close_shift | ✅ | ✅ | ✅ | ❌ | ❌ |
| view_open_tickets | ✅ | ✅ | ✅ | ❌ | ❌ |
| **Products** |
| view_products | ✅ | ✅ | ✅ | ✅ | ✅ |
| manage_products | ✅ | ✅ | ❌ | ❌ | ✅ |
| delete_products | ✅ | ❌ | ❌ | ❌ | ❌ |
| **Inventory** |
| view_inventory | ✅ | ✅ | ❌ | ❌ | ✅ |
| manage_inventory | ✅ | ✅ | ❌ | ❌ | ✅ |
| manage_purchase_orders | ✅ | ✅ | ❌ | ❌ | ✅ |
| manage_transfers | ✅ | ✅ | ❌ | ❌ | ✅ |
| **Restaurant** |
| manage_tables | ✅ | ✅ | ✅ | ❌ | ❌ |
| view_kitchen_display | ✅ | ✅ | ❌ | ✅ | ❌ |
| **Customers** |
| view_customers | ✅ | ✅ | ✅ | ❌ | ❌ |
| manage_customers | ✅ | ✅ | ❌ | ❌ | ❌ |
| **Reports** |
| view_dashboard | ✅ | ✅ | ❌ | ❌ | ❌ |
| view_reports | ✅ | ✅ | ❌ | ❌ | ❌ |
| export_reports | ✅ | ✅ | ❌ | ❌ | ❌ |
| **Employees** |
| manage_employees | ✅ | ❌ | ❌ | ❌ | ❌ |
| view_activity_log | ✅ | ✅ | ❌ | ❌ | ❌ |
| **Settings** |
| manage_settings | ✅ | ❌ | ❌ | ❌ | ❌ |
| manage_subscription | ✅ | ❌ | ❌ | ❌ | ❌ |

### 3.3 Implementation (NestJS Guards)

```typescript
// Decorator
@Roles('owner', 'manager')
@UseGuards(JwtAuthGuard, RolesGuard)
@Post('products')
createProduct(@Body() dto: CreateProductDto) { ... }

// Permission-based (more granular)
@RequirePermission('manage_products')
@UseGuards(JwtAuthGuard, PermissionGuard)
@Post('products')
createProduct(@Body() dto: CreateProductDto) { ... }
```

---

## 4. Multi-Tenant Data Isolation

### 4.1 Schema-per-Tenant Isolation

```
Every database query is scoped to the tenant's schema:

1. JWT contains tenantId
2. TenantMiddleware extracts tenantId
3. Sets PostgreSQL search_path: SET search_path TO tenant_<uuid>, public
4. All queries automatically scoped to that schema
5. Impossible to access another tenant's data
```

### 4.2 Additional Safeguards

```typescript
// Middleware: automatically scope every request
@Injectable()
export class TenantMiddleware implements NestMiddleware {
  async use(req: Request, res: Response, next: NextFunction) {
    const tenantId = req.user?.tenantId;
    if (!tenantId) throw new UnauthorizedException();

    // Validate tenant exists and is active
    const tenant = await this.prisma.tenant.findUnique({
      where: { id: tenantId, status: 'ACTIVE' },
    });
    if (!tenant) throw new ForbiddenException('Tenant suspended');

    // Set schema
    await this.prisma.$executeRawUnsafe(
      `SET search_path TO "${tenant.schemaName}", public`
    );

    next();
  }
}
```

### 4.3 Cross-Tenant Prevention

- ❌ No direct SQL queries with user-provided tenant identifiers
- ❌ No URL-based tenant resolution (e.g., `/tenant/123/products`)
- ✅ Tenant always resolved from JWT token (server-controlled)
- ✅ Schema name is server-generated UUID (not user-controllable)
- ✅ Foreign keys within schema prevent orphan references

---

## 5. API Security

### 5.1 Input Validation

```typescript
// All inputs validated with Zod schemas (shared between client and server)

// packages/validators/src/product.schema.ts
import { z } from 'zod';

export const createProductSchema = z.object({
  name: z.string().min(1).max(255).trim(),
  price: z.number().positive().max(999999999),
  sku: z.string().max(100).optional(),
  barcode: z.string().max(100).optional(),
  categoryId: z.string().uuid().optional(),
  // Reject suspicious strings
  description: z.string().max(2000).optional(),
});

// NestJS ValidationPipe uses these schemas
@Post('products')
create(@Body(new ZodValidationPipe(createProductSchema)) dto: CreateProductDto) {
  // dto is guaranteed valid at this point
}
```

### 5.2 SQL Injection Prevention

```
Prisma ORM uses parameterized queries by default:

✅ prisma.product.findMany({ where: { name: userInput } })
   → SELECT * FROM products WHERE name = $1 (parameterized)

❌ NEVER use: prisma.$executeRawUnsafe(`SELECT * FROM products WHERE name = '${userInput}'`)
   → Only exception: schema switching (with validated tenant UUID)
```

### 5.3 XSS Prevention

```typescript
// 1. React Native auto-escapes rendered text
// 2. Server sanitizes HTML in text fields
import { sanitize } from 'class-sanitizer';

// 3. Content-Security-Policy header (web dashboard)
// 4. HttpOnly cookies (web — no JS access to tokens)
```

### 5.4 Rate Limiting

```typescript
// NestJS Throttler
import { ThrottlerModule } from '@nestjs/throttler';

ThrottlerModule.forRoot([
  {
    name: 'short',  // General API
    ttl: 60000,     // 1 minute window
    limit: 100,     // 100 requests per minute
  },
  {
    name: 'auth',   // Auth endpoints
    ttl: 60000,
    limit: 10,      // 10 login attempts per minute
  },
  {
    name: 'upload',
    ttl: 60000,
    limit: 20,
  },
]);

// Per-endpoint override
@Throttle({ auth: { limit: 5, ttl: 900000 } }) // 5 per 15 min
@Post('auth/login')
login() { ... }
```

### 5.5 CORS Configuration

```typescript
// main.ts
app.enableCors({
  origin: [
    'https://app.kinsaep.com',           // Web dashboard
    'https://staging-app.kinsaep.com',    // Staging
    /^http:\/\/localhost:\d+$/,           // Local development
  ],
  methods: ['GET', 'POST', 'PATCH', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true,
  maxAge: 86400, // 24 hours preflight cache
});
```

### 5.6 Security Headers

```typescript
// Applied via Helmet middleware
import helmet from 'helmet';

app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", "https://cdn.kinsaep.com"],
    },
  },
  hsts: { maxAge: 31536000, includeSubDomains: true },
  referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
}));
```

### 5.7 File Upload Security

| Check | Rule |
|-------|------|
| File type | Whitelist: jpg, jpeg, png, webp, gif, csv, xlsx |
| File size | Max 5MB (images), Max 10MB (CSV/Excel) |
| Filename | Sanitize, rename to UUID |
| Content validation | Verify magic bytes (not just extension) |
| Storage | Separate bucket, no execute permissions |
| Access | Signed URLs with expiry (1 hour) |
| Virus scan | Optional: ClamAV for uploaded files |

---

## 6. Data Protection

### 6.1 Encryption

| Layer | Method |
|-------|--------|
| **In transit** | TLS 1.3 (HTTPS everywhere) |
| **At rest (DB)** | PostgreSQL TDE or disk encryption (AWS EBS) |
| **At rest (files)** | S3/R2 server-side encryption (AES-256) |
| **At rest (mobile)** | expo-secure-store (iOS Keychain / Android Keystore) |
| **Passwords** | bcrypt (cost 12) or argon2id |
| **PINs** | bcrypt (cost 10) |
| **Tokens** | Hashed before storage (SHA-256 for refresh tokens) |

### 6.2 Sensitive Data Handling

| Data | Classification | Storage | Logging |
|------|---------------|---------|---------|
| Password | Critical | Hashed only, never stored raw | ❌ Never log |
| PIN | Critical | Hashed only | ❌ Never log |
| Access Token | High | Client memory + SecureStore | ❌ Never log |
| Refresh Token | High | Hashed in DB | ❌ Never log |
| Phone number | PII | Database (encrypted at rest) | Masked: +856****5678 |
| Email | PII | Database | Masked: s***@example.com |
| Customer name | PII | Database | ✅ OK to log (for activity) |
| Payment amount | Business | Database | ✅ OK to log |
| Card number | Critical | ❌ Never stored | ❌ Never log |

### 6.3 Data Retention

| Data Type | Retention | After Expiry |
|-----------|-----------|-------------|
| Orders/Receipts | 7 years (tax compliance) | Archive to cold storage |
| Activity logs | 1 year | Delete |
| Refresh tokens | 30 days | Auto-delete on expiry |
| OTP codes | 5 minutes | Delete |
| Backup files | 30 days | Auto-delete |
| Account data (after deletion) | 30 days grace | Permanent delete |

---

## 7. OWASP Top 10 Compliance

| # | Vulnerability | Mitigation |
|---|--------------|-----------|
| A01 | **Broken Access Control** | RBAC guards on every endpoint, tenant isolation, permission checks |
| A02 | **Cryptographic Failures** | TLS 1.3, bcrypt/argon2 passwords, AES-256 at rest |
| A03 | **Injection** | Prisma ORM (parameterized), Zod validation, no raw SQL with user input |
| A04 | **Insecure Design** | Threat modeling, principle of least privilege, defense in depth |
| A05 | **Security Misconfiguration** | Helmet headers, CORS whitelist, no default credentials, env validation |
| A06 | **Vulnerable Components** | Dependabot alerts, `pnpm audit`, regular updates |
| A07 | **Auth Failures** | Rate limiting, account lockout, token rotation, secure storage |
| A08 | **Data Integrity** | Input validation, CSRF protection (web), signed requests |
| A09 | **Logging & Monitoring** | Sentry, structured logs, audit trail, alerts on anomalies |
| A10 | **SSRF** | No user-controlled URLs in server requests, allowlist external APIs |

---

## 8. Audit Logging

### 8.1 Events to Log

```
Authentication Events:
  - auth.login.success     { userId, ip, device }
  - auth.login.failed      { phone/email, ip, reason }
  - auth.logout            { userId }
  - auth.token.refresh     { userId }
  - auth.pin.success       { employeeId, storeId }
  - auth.pin.failed        { storeId, ip }
  - auth.lockout           { phone/email, ip }

Data Events:
  - product.create         { productId, name, employeeId }
  - product.update         { productId, changes, employeeId }
  - product.delete         { productId, employeeId }
  - order.create           { orderId, total, employeeId }
  - order.refund           { orderId, amount, reason, employeeId }
  - order.void             { orderId, reason, employeeId }
  - inventory.adjust       { productId, qty, reason, employeeId }
  - customer.create        { customerId, employeeId }
  - employee.create        { employeeId, role }
  - employee.permission    { employeeId, changes }
  - settings.update        { setting, oldValue, newValue }

Financial Events:
  - shift.open             { shiftId, openingAmount, employeeId }
  - shift.close            { shiftId, closingAmount, difference }
  - cash.in                { shiftId, amount, reason }
  - cash.out               { shiftId, amount, reason }
  - discount.applied       { orderId, discountType, value, employeeId }
```

### 8.2 Log Format

```json
{
  "timestamp": "2026-03-03T09:15:30.123Z",
  "level": "info",
  "action": "order.create",
  "tenantId": "tenant-uuid",
  "storeId": "store-uuid",
  "employeeId": "employee-uuid",
  "entityType": "Order",
  "entityId": "order-uuid",
  "details": {
    "orderNumber": "260303-0001",
    "total": 115500,
    "itemCount": 3,
    "paymentMethod": "cash"
  },
  "ip": "192.168.1.100",
  "userAgent": "KinsaepPOS/1.0.0 (iOS 17.0)"
}
```

### 8.3 Log Storage & Retention

- **Application logs**: Structured JSON → CloudWatch / Loki → 90 days
- **Audit logs**: Database (`activity_logs` table) → 1 year
- **Access logs**: Cloudflare → 30 days
- **Error logs**: Sentry → 90 days

---

## 9. Dependency Security

### 9.1 Automated Scanning

```yaml
# .github/workflows/security.yml
name: Security Scan
on:
  schedule:
    - cron: '0 8 * * 1'  # Every Monday 8:00 UTC
  push:
    branches: [main, develop]

jobs:
  audit:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - run: pnpm audit --audit-level moderate
      - uses: github/codeql-action/analyze@v3
```

### 9.2 Dependency Update Policy

| Priority | Timeline | Example |
|----------|---------|---------|
| **Critical** (CVE) | Within 24 hours | Remote code execution |
| **High** (CVE) | Within 1 week | Auth bypass |
| **Medium** (CVE) | Within 2 weeks | XSS vulnerability |
| **Low** (CVE) | Next release cycle | Info disclosure |
| **Routine updates** | Monthly | Minor version bumps |

---

## 10. Privacy & Compliance

### 10.1 Privacy Policy Requirements

The app must have a public privacy policy covering:
- What data is collected and why
- How data is stored and protected
- Who has access to data
- Data retention periods
- User rights (access, correction, deletion)
- Contact information for privacy inquiries
- Cookie policy (web dashboard)

URL: `https://kinsaep.com/privacy`

### 10.2 User Data Rights

| Right | Implementation |
|-------|---------------|
| **Access** | User can export all their data (JSON/CSV) |
| **Correction** | User can update profile, customer data |
| **Deletion** | User can request account deletion → 30-day grace → permanent delete |
| **Portability** | Export products, customers, orders as CSV |

### 10.3 Account Deletion Flow

```
1. User requests deletion in Settings
2. Confirmation prompt: "ທ່ານແນ່ໃຈບໍ? ຂໍ້ມູນທັງໝົດຈະຖືກລຶບ"
3. Require password/PIN confirmation
4. Mark account as "pending_deletion"
5. Send confirmation email/SMS
6. 30-day grace period (user can cancel)
7. After 30 days: DROP SCHEMA tenant_<uuid>
8. Delete user record from public.users
9. Delete tenant record from public.tenants
10. Purge files from S3/R2
11. Remove from Meilisearch index
```

---

## 11. Security Checklist

### Pre-Development
- [ ] Threat model documented
- [ ] Security requirements defined
- [ ] Dependencies reviewed for known vulnerabilities

### Per Feature
- [ ] Input validation on all user inputs (Zod)
- [ ] Authentication required on protected endpoints
- [ ] Authorization checks (roles/permissions)
- [ ] Sensitive data not logged
- [ ] Error messages don't leak internal details
- [ ] File uploads validated (type, size, content)

### Pre-Release
- [ ] `pnpm audit` shows no critical/high vulnerabilities
- [ ] All secrets stored in environment variables (not code)
- [ ] HTTPS enforced (no HTTP endpoints)
- [ ] CORS configured for production domains only
- [ ] Rate limiting enabled on all endpoints
- [ ] Security headers set (Helmet)
- [ ] JWT secret is unique and strong (>256 bits)
- [ ] Password requirements enforced
- [ ] Account lockout working
- [ ] Refresh token rotation working
- [ ] Tenant isolation verified (cross-tenant test)
- [ ] Audit logging captures all security events
- [ ] Sentry configured for error monitoring
- [ ] Backup and restore tested
- [ ] Privacy policy published

### Post-Launch (Monthly)
- [ ] Review Sentry for unusual errors
- [ ] Review audit logs for suspicious activity
- [ ] Run `pnpm audit` and update dependencies
- [ ] Review failed login attempts
- [ ] Verify backups are running and restorable
- [ ] Rotate API keys and secrets (quarterly)

---

## 12. Incident Response Plan

### 12.1 Severity Levels

| Level | Definition | Response Time | Example |
|-------|-----------|--------------|---------|
| **P1 Critical** | Data breach, system down | < 1 hour | Database exposed, auth bypass |
| **P2 High** | Security vulnerability, partial outage | < 4 hours | XSS found, API errors |
| **P3 Medium** | Potential vulnerability, degraded service | < 24 hours | Rate limit bypass |
| **P4 Low** | Minor security improvement | Next sprint | Missing security header |

### 12.2 Response Steps

```
1. DETECT    → Sentry alert / user report / audit log anomaly
2. ASSESS    → Determine severity (P1-P4)
3. CONTAIN   → Isolate affected systems (e.g., disable endpoint)
4. NOTIFY    → Alert team, affected users (if data breach)
5. FIX       → Implement fix + deploy
6. VERIFY    → Confirm fix works, run security tests
7. DOCUMENT  → Post-mortem report
8. IMPROVE   → Update security measures to prevent recurrence
```

---

> 📖 **เอกสารที่เกี่ยวข้อง:**
> - [02-ARCHITECTURE.md](./02-ARCHITECTURE.md) — Authentication flow diagrams
> - [04-API-DESIGN.md](./04-API-DESIGN.md) — Auth endpoints
> - [08-DEPLOYMENT-GUIDE.md](./08-DEPLOYMENT-GUIDE.md) — Production security checklist
