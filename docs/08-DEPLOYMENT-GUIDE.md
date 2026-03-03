# 08 — Deployment Guide

> CI/CD pipeline, staging/production environments, App Store & Play Store submission, infrastructure provisioning

---

## 1. Environments Overview

| Environment | Purpose | URL | Deploy Trigger |
|-------------|---------|-----|---------------|
| **Local** | Development | localhost | Manual (`pnpm dev`) |
| **Staging** | QA & testing | staging-api.kinsaep.com | Push to `develop` branch |
| **Production** | Live users | api.kinsaep.com | Merge to `main` branch |

```
Developer → Push → develop branch → Auto-deploy → Staging
                                                     ↓
                                              QA Testing
                                                     ↓
                   Merge PR → main branch → Auto-deploy → Production
```

---

## 2. Infrastructure Architecture

### 2.1 Cloud Provider Options

| Provider | Pros | Cons | Cost Est. (starter) |
|----------|------|------|-------------------|
| **AWS** | Full-featured, scalable | Complex setup | ~$50-100/mo |
| **Railway** | Simple, fast deploy | Less control | ~$20-50/mo |
| **DigitalOcean** | Good balance | Less services | ~$30-60/mo |
| **Render** | Easy deploy | Slower cold start | ~$25-50/mo |

**Recommended for MVP: Railway** (simplest) or **DigitalOcean App Platform**
**Recommended for Scale: AWS**

### 2.2 Production Infrastructure (AWS)

```
┌─────────────────────────────────────────────────────────────────┐
│                         Cloudflare                              │
│         DNS + CDN + WAF + DDoS Protection                       │
│         kinsaep.com / api.kinsaep.com                           │
└───────────────────┬─────────────────────────────────────────────┘
                    │
┌───────────────────▼─────────────────────────────────────────────┐
│                    AWS Region: ap-southeast-1                    │
│                    (Singapore — ใกล้ลาว/ไทย)                     │
│                                                                  │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │  ECS Fargate (or EC2)                                     │   │
│  │  ┌──────────────┐  ┌──────────────┐                       │   │
│  │  │  API Server  │  │  API Server  │  (min 2 instances)    │   │
│  │  │  (NestJS)    │  │  (NestJS)    │  Auto-scaling         │   │
│  │  └──────┬───────┘  └──────┬───────┘                       │   │
│  │         │                 │                                │   │
│  │  ┌──────▼─────────────────▼──────┐                        │   │
│  │  │     Application Load Balancer  │                        │   │
│  │  └────────────────────────────────┘                        │   │
│  └──────────────────────────────────────────────────────────┘   │
│                                                                  │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐          │
│  │  RDS          │  │  ElastiCache │  │  S3 / R2     │          │
│  │  PostgreSQL   │  │  Redis       │  │  File Storage│          │
│  │  16 (Multi-AZ)│  │  7           │  │              │          │
│  └──────────────┘  └──────────────┘  └──────────────┘          │
│                                                                  │
│  ┌──────────────┐  ┌──────────────┐                             │
│  │  SQS/BullMQ  │  │  CloudWatch  │                             │
│  │  Job Queue   │  │  Monitoring  │                             │
│  └──────────────┘  └──────────────┘                             │
└──────────────────────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────────────────┐
│  Vercel (Web Dashboard)                                          │
│  app.kinsaep.com → Next.js                                       │
└──────────────────────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────────────────┐
│  Expo EAS (Mobile Builds)                                        │
│  iOS → App Store Connect                                         │
│  Android → Google Play Console                                    │
└──────────────────────────────────────────────────────────────────┘
```

### 2.3 Production Infrastructure (Railway — Simpler)

```
┌─────────────────────────────────────────┐
│            Railway Project               │
│                                          │
│  ┌──────────────┐  ┌──────────────┐     │
│  │  API Service  │  │  Worker      │     │
│  │  (NestJS)     │  │  (BullMQ)    │     │
│  └──────────────┘  └──────────────┘     │
│                                          │
│  ┌──────────────┐  ┌──────────────┐     │
│  │  PostgreSQL   │  │  Redis       │     │
│  └──────────────┘  └──────────────┘     │
│                                          │
│  ┌──────────────┐                        │
│  │  Meilisearch  │                        │
│  └──────────────┘                        │
└─────────────────────────────────────────┘
```

---

## 3. Backend Deployment

### 3.1 Dockerfile

```dockerfile
# server/Dockerfile

# ---- Build Stage ----
FROM node:20-alpine AS builder

WORKDIR /app

# Install pnpm
RUN corepack enable && corepack prepare pnpm@9 --activate

# Copy workspace config
COPY pnpm-workspace.yaml package.json pnpm-lock.yaml ./
COPY server/package.json server/
COPY packages/ packages/
COPY prisma/ prisma/

# Install dependencies
RUN pnpm install --frozen-lockfile

# Copy source
COPY server/ server/
COPY tsconfig.base.json ./

# Generate Prisma Client
RUN pnpm --filter server prisma generate

# Build
RUN pnpm --filter server build

# ---- Production Stage ----
FROM node:20-alpine AS production

WORKDIR /app

RUN corepack enable && corepack prepare pnpm@9 --activate

# Copy built output
COPY --from=builder /app/server/dist ./dist
COPY --from=builder /app/server/package.json ./
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/prisma ./prisma

# Environment
ENV NODE_ENV=production
ENV PORT=3001

EXPOSE 3001

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=10s \
  CMD wget --no-verbose --tries=1 --spider http://localhost:3001/health || exit 1

# Run migrations + start
CMD ["sh", "-c", "npx prisma migrate deploy && node dist/main.js"]
```

### 3.2 Docker Compose (Production)

```yaml
# docker-compose.prod.yml

version: '3.8'
services:
  api:
    build:
      context: .
      dockerfile: server/Dockerfile
    ports:
      - '3001:3001'
    environment:
      - DATABASE_URL=${DATABASE_URL}
      - REDIS_URL=${REDIS_URL}
      - JWT_SECRET=${JWT_SECRET}
      - NODE_ENV=production
    depends_on:
      postgres:
        condition: service_healthy
      redis:
        condition: service_healthy
    restart: always
    deploy:
      resources:
        limits:
          memory: 512M
          cpus: '1.0'

  worker:
    build:
      context: .
      dockerfile: server/Dockerfile
    command: ['node', 'dist/worker.js']
    environment:
      - DATABASE_URL=${DATABASE_URL}
      - REDIS_URL=${REDIS_URL}
      - NODE_ENV=production
    depends_on:
      - api
    restart: always

  postgres:
    image: postgres:16-alpine
    environment:
      POSTGRES_USER: ${DB_USER}
      POSTGRES_PASSWORD: ${DB_PASSWORD}
      POSTGRES_DB: ${DB_NAME}
    volumes:
      - postgres_data:/var/lib/postgresql/data
      - ./backups:/backups
    ports:
      - '5432:5432'
    healthcheck:
      test: ['CMD-SHELL', 'pg_isready -U ${DB_USER}']
      interval: 10s
      timeout: 5s
      retries: 5
    restart: always

  redis:
    image: redis:7-alpine
    command: redis-server --appendonly yes --requirepass ${REDIS_PASSWORD}
    volumes:
      - redis_data:/data
    ports:
      - '6379:6379'
    healthcheck:
      test: ['CMD', 'redis-cli', '-a', '${REDIS_PASSWORD}', 'ping']
      interval: 10s
      timeout: 5s
      retries: 5
    restart: always

  meilisearch:
    image: getmeili/meilisearch:v1.6
    environment:
      MEILI_MASTER_KEY: ${MEILISEARCH_MASTER_KEY}
      MEILI_ENV: production
    volumes:
      - meilisearch_data:/meili_data
    ports:
      - '7700:7700'
    restart: always

volumes:
  postgres_data:
  redis_data:
  meilisearch_data:
```

### 3.3 Railway Deployment

```bash
# 1. Install Railway CLI
npm install -g @railway/cli

# 2. Login
railway login

# 3. Create project
railway init

# 4. Add services
railway add --plugin postgresql
railway add --plugin redis

# 5. Set environment variables
railway variables set JWT_SECRET=your-production-secret
railway variables set NODE_ENV=production
# ... other variables

# 6. Deploy
railway up

# 7. Custom domain
railway domain
# Add CNAME: api.kinsaep.com → your-railway-domain
```

> 📖 Reference: [Railway Documentation](https://docs.railway.app/)

---

## 4. Web Dashboard Deployment (Vercel)

### 4.1 Vercel Configuration

```json
// apps/web/vercel.json
{
  "framework": "nextjs",
  "buildCommand": "pnpm build:web",
  "outputDirectory": "apps/web/.next",
  "installCommand": "pnpm install",
  "env": {
    "NEXT_PUBLIC_API_URL": "https://api.kinsaep.com/v1"
  }
}
```

### 4.2 Deploy Steps

```bash
# 1. Install Vercel CLI
npm install -g vercel

# 2. Login
vercel login

# 3. Deploy (first time)
vercel --cwd apps/web

# 4. Set production domain
vercel domains add app.kinsaep.com

# 5. Environment variables (production)
vercel env add NEXT_PUBLIC_API_URL production
# Value: https://api.kinsaep.com/v1

# 6. Deploy to production
vercel --prod --cwd apps/web
```

### 4.3 Automatic Deployments

Vercel auto-deploys on push to connected Git branches:
- `develop` → Preview deployment
- `main` → Production deployment

> 📖 Reference: [Vercel Documentation](https://vercel.com/docs)

---

## 5. Mobile App Deployment

### 5.1 EAS Build Configuration

```json
// apps/mobile/eas.json
{
  "cli": {
    "version": ">= 7.0.0"
  },
  "build": {
    "development": {
      "developmentClient": true,
      "distribution": "internal",
      "ios": {
        "simulator": true
      },
      "env": {
        "EXPO_PUBLIC_API_URL": "http://localhost:3001/v1"
      }
    },
    "preview": {
      "distribution": "internal",
      "ios": {
        "simulator": false
      },
      "env": {
        "EXPO_PUBLIC_API_URL": "https://staging-api.kinsaep.com/v1"
      }
    },
    "production": {
      "autoIncrement": true,
      "env": {
        "EXPO_PUBLIC_API_URL": "https://api.kinsaep.com/v1"
      }
    }
  },
  "submit": {
    "production": {
      "ios": {
        "appleId": "your@apple.id",
        "ascAppId": "1234567890",
        "appleTeamId": "XXXXXXXXXX"
      },
      "android": {
        "serviceAccountKeyPath": "./google-play-service-account.json",
        "track": "production"
      }
    }
  }
}
```

### 5.2 Expo App Configuration

```json
// apps/mobile/app.json
{
  "expo": {
    "name": "KINSAEP POS",
    "slug": "kinsaep-pos",
    "version": "1.0.0",
    "orientation": "default",
    "icon": "./assets/icon.png",
    "userInterfaceStyle": "automatic",
    "splash": {
      "image": "./assets/splash.png",
      "resizeMode": "contain",
      "backgroundColor": "#FF6B35"
    },
    "assetBundlePatterns": ["**/*"],
    "ios": {
      "supportsTablet": true,
      "bundleIdentifier": "com.kinsaep.pos",
      "buildNumber": "1",
      "infoPlist": {
        "NSCameraUsageDescription": "ໃຊ້ກ້ອງສຳລັບສະແກນບາໂຄດ",
        "NSBluetoothAlwaysUsageDescription": "ເຊື່ອມຕໍ່ກັບເຄື່ອງພິມ Bluetooth",
        "NSBluetoothPeripheralUsageDescription": "ເຊື່ອມຕໍ່ກັບເຄື່ອງພິມ Bluetooth"
      }
    },
    "android": {
      "adaptiveIcon": {
        "foregroundImage": "./assets/adaptive-icon.png",
        "backgroundColor": "#FF6B35"
      },
      "package": "com.kinsaep.pos",
      "versionCode": 1,
      "permissions": [
        "CAMERA",
        "BLUETOOTH",
        "BLUETOOTH_ADMIN",
        "BLUETOOTH_CONNECT",
        "ACCESS_FINE_LOCATION"
      ]
    },
    "plugins": [
      "expo-router",
      "expo-localization",
      [
        "expo-camera",
        { "cameraPermission": "ໃຊ້ກ້ອງສຳລັບສະແກນບາໂຄດ" }
      ]
    ],
    "extra": {
      "eas": {
        "projectId": "your-eas-project-id"
      }
    }
  }
}
```

### 5.3 Build & Submit Commands

```bash
# ── Development Build (testing on device) ──
eas build --profile development --platform ios
eas build --profile development --platform android

# ── Preview Build (internal testing / QA) ──
eas build --profile preview --platform all

# ── Production Build ──
eas build --profile production --platform ios
eas build --profile production --platform android

# ── Submit to Stores ──
eas submit --platform ios --latest
eas submit --platform android --latest

# ── OTA Update (skip build for JS-only changes) ──
eas update --branch production --message "Fix typo in Lao translation"
```

> 📖 Reference: [EAS Build Documentation](https://docs.expo.dev/build/introduction/)

---

## 6. App Store Submission (iOS)

### 6.1 Prerequisites

- [ ] Apple Developer Account ($99/year)
- [ ] App Store Connect account linked
- [ ] Bundle identifier: `com.kinsaep.pos`
- [ ] EAS configured with Apple credentials

### 6.2 Required Assets

| Asset | Size | Notes |
|-------|------|-------|
| **App Icon** | 1024x1024 px | No transparency, no rounded corners |
| **Screenshots (6.7")** | 1290x2796 px | iPhone 15 Pro Max — 3-8 per language |
| **Screenshots (6.5")** | 1284x2778 px | iPhone 14 Plus — 3-8 per language |
| **Screenshots (5.5")** | 1242x2208 px | iPhone 8 Plus — optional |
| **iPad Screenshots** | 2048x2732 px | If supporting iPad |
| **App Preview Video** | 1920x1080+ | Optional but recommended |

### 6.3 App Store Listing Content (3 languages)

```
── English ──
Name: KINSAEP POS - Point of Sale
Subtitle: Your Business, Simplified
Keywords: POS, point of sale, inventory, restaurant, retail, Lao, ลาว
Description: [see below]
Category: Business
Content Rating: 4+

── ລາວ (Lao) ──
Name: ກິນແຊບ POS - ລະບົບຂາຍ
Subtitle: ຄົບຈົບໃນມືທ່ານ
Keywords: POS, ຂາຍ, ສິນຄ້າ, ຮ້ານອາຫານ, ຮ້ານຄ້າ, ລາວ

── ไทย (Thai) ──
Name: KINSAEP POS - ระบบขายหน้าร้าน
Subtitle: ครบจบในมือคุณ
Keywords: POS, ขาย, สินค้า, ร้านอาหาร, ร้านค้า, ลาว
```

### 6.4 App Review Checklist

- [ ] Demo account credentials provided (for reviewer)
- [ ] No placeholder content
- [ ] All features functional (or explain what requires hardware)
- [ ] Privacy policy URL valid
- [ ] No IDFA usage (or declare correctly)
- [ ] Bluetooth usage justified in description
- [ ] Camera usage justified in description
- [ ] No crashes on latest iOS version
- [ ] Works on smallest supported device (iPhone SE)
- [ ] Accessibility: VoiceOver basic support
- [ ] Age rating: 4+ (no objectionable content)
- [ ] Export compliance: uses HTTPS (standard encryption)

### 6.5 Submission Steps

```
1. eas build --profile production --platform ios
2. eas submit --platform ios --latest
3. Go to App Store Connect → ແอັບ → KINSAEP POS
4. Fill in app metadata (name, description, keywords) per language
5. Upload screenshots per device size per language
6. Set pricing: Free (with in-app purchases for subscriptions)
7. Set availability: All countries or specific (Laos, Thailand)
8. Add privacy policy URL: https://kinsaep.com/privacy
9. Fill App Privacy questionnaire
10. Submit for Review
11. Wait 24-48 hours (typical review time)
12. If rejected: fix issues → re-submit
```

> 📖 Reference: [App Store Review Guidelines](https://developer.apple.com/app-store/review/guidelines/)

---

## 7. Play Store Submission (Android)

### 7.1 Prerequisites

- [ ] Google Play Developer Account ($25 one-time)
- [ ] Package name: `com.kinsaep.pos`
- [ ] Signing key (managed by EAS or self-managed)

### 7.2 Required Assets

| Asset | Size | Notes |
|-------|------|-------|
| **App Icon** | 512x512 px | 32-bit PNG, no alpha |
| **Feature Graphic** | 1024x500 px | Banner for store listing |
| **Phone Screenshots** | min 320px, max 3840px | 2-8 per language |
| **Tablet Screenshots** | 7" + 10" | If supporting tablets |
| **Promo Video** | YouTube URL | Optional |

### 7.3 Store Listing Content

Same content as App Store, adapted for Play Store format.

### 7.4 Data Safety Section

```
Data collected:
├── Personal info
│   ├── Name (required for account)
│   ├── Email (optional)
│   └── Phone number (required for login)
├── Financial info
│   └── Purchase history (for business analytics)
├── Location
│   └── Approximate location (for timezone only)
├── Photos and videos
│   └── Photos (product images uploaded by user)
└── Device info
    └── Device ID (for push notifications)

Data shared: None (all data stays within the tenant)
Data encrypted in transit: Yes (HTTPS)
Data deletable: Yes (user can request account deletion)
```

### 7.5 Release Tracks

```
1. Internal Testing (up to 100 testers)
   → Quick review, available within minutes
   → eas build --profile preview --platform android
   → Upload APK/AAB to Internal Testing track

2. Closed Testing (Alpha/Beta, invite only)
   → Share link with selected testers
   → Collect feedback via Play Console

3. Open Testing (anyone can join)
   → Public beta, listed on Play Store as "Early Access"
   → Minimum 2 weeks recommended

4. Production
   → Full public release
   → eas build --profile production --platform android
   → eas submit --platform android --latest
```

### 7.6 Submission Steps

```
1. eas build --profile production --platform android
2. eas submit --platform android --latest
   (or manually upload AAB to Play Console)
3. Go to Google Play Console → KINSAEP POS
4. Complete Store Listing (all languages)
5. Upload screenshots + feature graphic
6. Complete Content Rating questionnaire
7. Complete Data Safety section
8. Set pricing: Free
9. Set countries: All or specific
10. Add privacy policy URL
11. Create release in Production track
12. Upload AAB + add release notes
13. Submit for Review
14. Wait 1-7 days (typical review time)
```

> 📖 Reference: [Play Console Help](https://support.google.com/googleplay/android-developer/)

---

## 8. CI/CD Pipeline

### 8.1 Full Pipeline

```yaml
# .github/workflows/deploy.yml

name: Deploy
on:
  push:
    branches: [develop, main]

concurrency:
  group: deploy-${{ github.ref }}
  cancel-in-progress: true

jobs:
  # ──── Shared: Lint + Test ────
  quality:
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
      - run: pnpm test

  # ──── Deploy API to Staging ────
  deploy-api-staging:
    if: github.ref == 'refs/heads/develop'
    needs: quality
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - name: Deploy to Railway (staging)
        uses: bervProject/railway-deploy@main
        with:
          railway_token: ${{ secrets.RAILWAY_TOKEN_STAGING }}
          service: api

  # ──── Deploy API to Production ────
  deploy-api-production:
    if: github.ref == 'refs/heads/main'
    needs: quality
    runs-on: ubuntu-latest
    environment: production
    steps:
      - uses: actions/checkout@v4
      - name: Deploy to Railway (production)
        uses: bervProject/railway-deploy@main
        with:
          railway_token: ${{ secrets.RAILWAY_TOKEN_PRODUCTION }}
          service: api

  # ──── Deploy Web Dashboard ────
  deploy-web:
    needs: quality
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: amondnet/vercel-action@v25
        with:
          vercel-token: ${{ secrets.VERCEL_TOKEN }}
          vercel-org-id: ${{ secrets.VERCEL_ORG_ID }}
          vercel-project-id: ${{ secrets.VERCEL_PROJECT_ID }}
          vercel-args: ${{ github.ref == 'refs/heads/main' && '--prod' || '' }}

  # ──── Build Mobile (Production only) ────
  build-mobile:
    if: github.ref == 'refs/heads/main'
    needs: quality
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: expo/expo-github-action@v8
        with:
          eas-version: latest
          token: ${{ secrets.EXPO_TOKEN }}
      - run: pnpm install --frozen-lockfile
      - run: eas build --profile production --platform all --non-interactive
        working-directory: apps/mobile
```

### 8.2 Required Secrets (GitHub)

| Secret | Purpose |
|--------|---------|
| `RAILWAY_TOKEN_STAGING` | Railway deploy token (staging) |
| `RAILWAY_TOKEN_PRODUCTION` | Railway deploy token (production) |
| `VERCEL_TOKEN` | Vercel API token |
| `VERCEL_ORG_ID` | Vercel organization ID |
| `VERCEL_PROJECT_ID` | Vercel project ID |
| `EXPO_TOKEN` | Expo access token |
| `SENTRY_AUTH_TOKEN` | Sentry release tracking |

---

## 9. Database Management

### 9.1 Backup Strategy

```bash
# Daily automated backup (cron job or CI schedule)
pg_dump -h $DB_HOST -U $DB_USER -d $DB_NAME -Fc -f backup_$(date +%Y%m%d).dump

# Restore from backup
pg_restore -h $DB_HOST -U $DB_USER -d $DB_NAME -c backup_20260303.dump
```

### 9.2 Backup Schedule

| Type | Frequency | Retention | Storage |
|------|-----------|-----------|---------|
| **Full backup** | Daily 03:00 UTC | 30 days | S3 / R2 |
| **WAL archiving** | Continuous | 7 days | S3 |
| **Snapshot** (managed DB) | Daily | 7 days | Provider managed |

### 9.3 Migration in Production

```bash
# NEVER run `prisma migrate dev` in production!
# Always use `prisma migrate deploy`

# 1. Test migration locally
pnpm db:migrate

# 2. Test on staging
# (auto-runs on deploy via Dockerfile CMD)

# 3. Production deploy runs:
npx prisma migrate deploy
# This only applies pending migrations, never creates new ones
```

### 9.4 Database Monitoring

```bash
# Check database size
SELECT pg_size_pretty(pg_database_size('kinsaep_prod'));

# Check table sizes
SELECT schemaname, tablename,
       pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename))
FROM pg_tables
WHERE schemaname LIKE 'tenant_%'
ORDER BY pg_total_relation_size(schemaname||'.'||tablename) DESC
LIMIT 20;

# Slow query log
ALTER SYSTEM SET log_min_duration_statement = 500; -- Log queries > 500ms
SELECT pg_reload_conf();
```

---

## 10. Monitoring & Alerting

### 10.1 Sentry Setup

```typescript
// server/src/main.ts
import * as Sentry from '@sentry/node';

Sentry.init({
  dsn: process.env.SENTRY_DSN,
  environment: process.env.NODE_ENV,
  tracesSampleRate: process.env.NODE_ENV === 'production' ? 0.1 : 1.0,
});
```

```typescript
// apps/mobile/app/_layout.tsx
import * as Sentry from '@sentry/react-native';

Sentry.init({
  dsn: process.env.EXPO_PUBLIC_SENTRY_DSN,
  environment: __DEV__ ? 'development' : 'production',
});
```

### 10.2 Health Check Endpoint

```typescript
// server/src/health/health.controller.ts
@Controller('health')
export class HealthController {
  @Get()
  async check() {
    return {
      status: 'ok',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      database: await this.checkDatabase(),
      redis: await this.checkRedis(),
      version: process.env.APP_VERSION || '1.0.0',
    };
  }
}
```

### 10.3 Uptime Monitoring

ใช้ **Uptime Robot** (free tier: 50 monitors)

| Monitor | URL | Interval | Alert |
|---------|-----|----------|-------|
| API Health | api.kinsaep.com/health | 5 min | Email + SMS |
| Web Dashboard | app.kinsaep.com | 5 min | Email |
| API Response Time | api.kinsaep.com/v1/health | 5 min | If > 2s |

### 10.4 Alert Thresholds

| Metric | Warning | Critical | Action |
|--------|---------|----------|--------|
| API error rate | > 1% | > 5% | Investigate immediately |
| API p95 latency | > 500ms | > 2000ms | Optimize queries |
| CPU usage | > 70% | > 90% | Scale up |
| Memory usage | > 80% | > 95% | Investigate leaks |
| Disk usage | > 70% | > 90% | Clean up / expand |
| DB connections | > 80% pool | > 95% pool | Increase pool size |
| Mobile crash rate | > 0.5% | > 2% | Hotfix release |

---

## 11. Domain & SSL Setup

### 11.1 Domain Configuration (Cloudflare)

```
DNS Records:
├── A     kinsaep.com        → Server IP (or Cloudflare proxy)
├── CNAME api.kinsaep.com    → railway-app.com (or server)
├── CNAME app.kinsaep.com    → cname.vercel-dns.com
├── CNAME staging-api.kinsaep.com → staging-railway.com
├── MX    kinsaep.com        → mail provider
└── TXT   kinsaep.com        → SPF, DKIM, DMARC records
```

### 11.2 SSL

- **Cloudflare**: Auto SSL (Full Strict mode)
- **Railway/Vercel**: Auto SSL (Let's Encrypt)
- **Force HTTPS**: Redirect all HTTP → HTTPS

---

## 12. Rollback Procedures

### 12.1 API Rollback

```bash
# Railway: rollback to previous deployment
railway rollback

# Docker: rollback to previous image
docker pull kinsaep/api:previous-tag
docker-compose up -d api

# Database: rollback last migration (⚠️ destructive)
# Only if migration just ran and needs reverting
npx prisma migrate resolve --rolled-back <migration_name>
# Then manually undo SQL changes
```

### 12.2 Mobile App Rollback

```bash
# OTA rollback (if JS-only change)
eas update --branch production --message "Rollback to previous version"

# Binary rollback
# iOS: Use App Store Connect to "pull" current version
# Android: Use Play Console to roll back release percentage
```

### 12.3 Web Dashboard Rollback

```bash
# Vercel: instant rollback to any previous deployment
vercel rollback <deployment-url>
# Or click "Rollback" in Vercel dashboard
```

---

## 13. Production Launch Checklist

### 13.1 Pre-launch

- [ ] All Phase 1-9 milestones complete
- [ ] Production database provisioned (managed PostgreSQL)
- [ ] Production Redis provisioned
- [ ] Production file storage (S3/R2) configured
- [ ] Domain purchased and DNS configured
- [ ] SSL certificates active
- [ ] Environment variables set in production
- [ ] Sentry configured + verified
- [ ] Uptime monitoring configured
- [ ] Backup schedule configured + tested
- [ ] Rate limiting enabled
- [ ] CORS configured for production domains only
- [ ] API versioning in place (/v1/)

### 13.2 Security Pre-launch

- [ ] JWT secret is unique, long, random
- [ ] No secrets in code or git history
- [ ] SQL injection: Prisma parameterized (verified)
- [ ] XSS prevention: input sanitization
- [ ] HTTPS enforced everywhere
- [ ] Rate limiting on auth endpoints
- [ ] File upload validation (type, size)
- [ ] Admin endpoints protected
- [ ] CORS whitelist only production domains

### 13.3 Performance Pre-launch

- [ ] API response < 200ms (p95) under load
- [ ] Database indexes created
- [ ] Redis caching for hot paths
- [ ] Mobile app cold start < 2s
- [ ] Load test: 100 concurrent users
- [ ] CDN serving static assets

### 13.4 Launch Day

- [ ] Deploy final version to production
- [ ] Run smoke tests on production
- [ ] Verify payments work
- [ ] Verify printing works
- [ ] Verify offline mode works
- [ ] Monitor Sentry for errors (1 hour)
- [ ] Monitor API latency (1 hour)
- [ ] Submit to App Store + Play Store
- [ ] Announce launch

### 13.5 Post-launch (Week 1)

- [ ] Monitor error rates daily
- [ ] Respond to user feedback within 24h
- [ ] Fix critical bugs immediately
- [ ] Collect feature requests
- [ ] Plan next iteration

---

> 📖 **เอกสารที่เกี่ยวข้อง:**
> - [01-PROJECT-ROADMAP.md](./01-PROJECT-ROADMAP.md) — Phase 10 launch checklist
> - [02-ARCHITECTURE.md](./02-ARCHITECTURE.md) — Infrastructure architecture
> - [07-TESTING-STRATEGY.md](./07-TESTING-STRATEGY.md) — Pre-launch testing
> - [09-SECURITY.md](./09-SECURITY.md) — Security checklist
