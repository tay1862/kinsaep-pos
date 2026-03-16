# KINSAEP POS - Production Deployment Guide

## Recommended Topology

Production target for this repo is:
- Single VPS
- Docker Compose
- Nginx reverse proxy
- HTTPS in front of `app.*` and `api.*`
- Android APK pointing to the production API
- iOS using the web PWA

## Docker Deployment (Single VPS)

Deploy the full stack with the repo root `docker-compose.yml`.

```bash
# 1. Clone the repo
git clone https://github.com/tay1862/kinsaeo-pos.git
cd kinsaeo-pos

# 2. Prepare production environment
cp .env.production.example .env
nano .env

# 3. Build and start containers
docker compose up -d --build

# 4. Seed the database (first deploy only)
docker compose exec api npx prisma db seed
```

Required before step 3:
- Set real values for `DB_PASSWORD`
- Set strong values for `JWT_SECRET` and `JWT_REFRESH_SECRET`
- Set real public values for `CORS_ORIGINS` and `NEXT_PUBLIC_API_URL`
- Set `SEED_PASSWORD` and `SUPERADMIN_PASSWORD` before the first seed

After the stack is up:
- API: `http://<server-ip>:3007/v1`
- Web: `http://<server-ip>:3000`
- Seed owner login: `SEED_USERNAME / SEED_PASSWORD`
- Seed superadmin login: `SUPERADMIN_PHONE / SUPERADMIN_PASSWORD`

### Docker Commands
```bash
# View logs
docker compose logs -f

# Restart
docker compose restart

# Stop
docker compose down

# Rebuild after code changes
docker compose up -d --build

# Run migrations after schema changes
docker compose exec api npx prisma migrate deploy
```

---

## Pre-Deployment Checklist

### 1. Environment Variables

#### Production `.env`
```bash
DB_USER=kinsaep
DB_PASSWORD=replace-with-random-password
DB_NAME=kinsaep_prod
JWT_SECRET=replace-with-random-64-char-secret
JWT_REFRESH_SECRET=replace-with-another-random-64-char-secret
CORS_ORIGINS=https://app.example.com
NEXT_PUBLIC_API_URL=https://api.example.com/v1
EXPO_PUBLIC_API_URL=https://api.example.com/v1
SEED_PASSWORD=replace-owner-password
SUPERADMIN_PASSWORD=replace-superadmin-password
```

Use [`.env.production.example`](/Users/aphilack/Documents/KINSAEP_POS/.env.production.example) as the starting template.

---

## 🗄️ Database Setup (Production)

### Option 1: Railway (Recommended)
1. Go to https://railway.app
2. Create new project → PostgreSQL
3. Copy connection string
4. Update `DATABASE_URL` in backend .env

### Option 2: Supabase
1. Go to https://supabase.com
2. Create new project
3. Get connection string from Settings → Database
4. Update `DATABASE_URL`

### Option 3: Self-hosted
```bash
# Install PostgreSQL
sudo apt-get install postgresql postgresql-contrib

# Create database and user
sudo -u postgres psql
CREATE DATABASE kinsaep_prod;
CREATE USER kinsaep WITH ENCRYPTED PASSWORD 'your-password';
GRANT ALL PRIVILEGES ON DATABASE kinsaep_prod TO kinsaep;
```

### Run Migrations
```bash
cd server
npx prisma migrate deploy
npx prisma db seed  # Creates superadmin account
```

---

## 🚀 Backend Deployment

### Option 1: Railway (Easiest)
1. Push code to GitHub
2. Go to https://railway.app
3. New Project → Deploy from GitHub
4. Select `server` folder as root
5. Add environment variables
6. Deploy!

**Build Command**: `npm install && npx prisma generate && npm run build`  
**Start Command**: `npm run start:prod`

### Option 2: Render
1. Go to https://render.com
2. New Web Service → Connect GitHub
3. Root Directory: `server`
4. Build Command: `npm install && npx prisma generate && npm run build`
5. Start Command: `npm run start:prod`
6. Add environment variables
7. Deploy

### Option 3: VPS (Ubuntu)
```bash
# Install Docker + Compose plugin
sudo apt-get update
sudo apt-get install -y ca-certificates curl gnupg
sudo install -m 0755 -d /etc/apt/keyrings
curl -fsSL https://download.docker.com/linux/ubuntu/gpg | sudo gpg --dearmor -o /etc/apt/keyrings/docker.gpg
echo \
  "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.gpg] https://download.docker.com/linux/ubuntu \
  $(. /etc/os-release && echo \"$VERSION_CODENAME\") stable" | \
  sudo tee /etc/apt/sources.list.d/docker.list > /dev/null
sudo apt-get update
sudo apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin

# Clone and configure
git clone https://github.com/tay1862/kinsaeo-pos.git
cd kinsaeo-pos
cp .env.production.example .env
nano .env

# Start production stack
docker compose up -d --build

# First deploy only
docker compose exec api npx prisma db seed
```

### Setup Nginx Reverse Proxy
```nginx
server {
    listen 80;
    server_name api.yourdomain.com;

    location / {
        proxy_pass http://localhost:3007;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

พร้อมใช้ไฟล์ template ได้ที่ `ops/nginx/kinsaep.conf` (มี `api.kinsaep.com` + `app.kinsaep.com` แยก virtual host แล้ว)

### Setup SSL (Let's Encrypt)
```bash
sudo apt-get update
sudo apt-get install -y certbot python3-certbot-nginx

# ออก certificate ให้ทั้ง api/app domain
sudo certbot --nginx -d api.kinsaep.com -d app.kinsaep.com

# ตรวจ auto-renew
sudo certbot renew --dry-run
```

---

## 🌐 Web Deployment

### Option 1: Vercel (Recommended)
1. Push code to GitHub
2. Go to https://vercel.com
3. Import project
4. Root Directory: `apps/web`
5. Framework Preset: Next.js
6. Add environment variable: `NEXT_PUBLIC_API_URL`
7. Deploy!

### Option 2: Netlify
1. Go to https://netlify.com
2. New site from Git
3. Base directory: `apps/web`
4. Build command: `npm run build`
5. Publish directory: `.next`
6. Add environment variables
7. Deploy

---

## 📱 Mobile Deployment

### iOS (Default = PWA)
> Current release line uses **iOS PWA as default**. Native iOS build is parked until Apple Developer Team is available.

```bash
# Web deploy must include PWA assets/routes:
# - /manifest.webmanifest
# - /sw.js
# - /offline
# - /icons/*
```

iOS rollout flow:
1. Open `https://app.kinsaep.com` in Safari
2. Tap Share → **Add to Home Screen**
3. Launch app from Home Screen (standalone)
4. Login and run UAT flow (POS, Orders, Shifts, Admin, Registration)

Receipt strategy on iOS PWA:
- AirPrint via browser print
- Share/Save PDF fallback in app

### iOS Native Build & Distribution (Parked)
```bash
cd apps/mobile

# 1. Configure app.json
# Update name, slug, bundleIdentifier, version

# 2. Build for iOS (App Store/TestFlight)
npm run build:ios

# 3. Submit to App Store
eas submit --platform ios
```

วิธีแจก iOS ที่รองรับ:
- TestFlight (แนะนำสำหรับ UAT ลูกค้า)
- App Store public release
- Ad Hoc/Internal (จำกัด UDID อุปกรณ์)

### Android (Play Store)
```bash
cd apps/mobile

# 1. Configure app.json
# Update name, slug, package, versionCode

# 2. Build for Android APK (ติดตั้งตรง)
npm run build:apk

# หรือ Build Android App Bundle (ขึ้น Play Store)
npm run build:android

# 3. Submit to Play Store
eas submit --platform android
```

Android release artifact + checksum:
```bash
# From repo root
scripts/release-android-apk.sh <apk_url>
```

### Over-the-Air Updates (OTA)
```bash
# Publish update without rebuilding
eas update --branch production --message "Bug fixes"
```

---

## ✅ Testing Before Production

### 1. Run E2E Tests
```bash
cd server
npm run test:e2e
```

### 2. Manual Testing Checklist
- [ ] Login with superadmin account
- [ ] Create new product
- [ ] Create new category
- [ ] Create new customer
- [ ] Create order with payment
- [ ] Print receipt
- [ ] Open/close shift
- [ ] View reports
- [ ] Switch stores (if multi-store)
- [ ] Test on mobile app
- [ ] Test inventory adjustment
- [ ] Test employee management
- [ ] Test tax calculation

### 3. Performance Testing
```bash
# Install Apache Bench
sudo apt-get install apache2-utils

# Test API endpoint
ab -n 1000 -c 10 https://api.yourdomain.com/v1/health
```

---

## 🔒 Security Checklist

- [ ] Change all default passwords
- [ ] Use strong JWT secrets (min 32 chars)
- [ ] Enable HTTPS/SSL certificates
- [ ] Set up CORS properly
- [ ] Enable rate limiting (already configured)
- [ ] Regular database backups
- [ ] Keep dependencies updated
- [ ] Monitor error logs
- [ ] Set up firewall rules
- [ ] Use environment variables (never commit secrets)

---

## 📊 Monitoring & Logging

### Backend Logs (PM2)
```bash
pm2 logs kinsaep-api
pm2 monit
```

### Database Monitoring
- Set up automated backups (daily)
- Monitor connection pool
- Track slow queries

### Automated Backup + Restore
```bash
# Create backup manually
DATABASE_URL=postgresql://user:pass@localhost:5432/kinsaep_prod ./scripts/backup-db.sh

# Restore manually (ระวัง: overwrite ข้อมูลปลายทาง)
DATABASE_URL=postgresql://user:pass@localhost:5432/kinsaep_prod ./scripts/restore-db.sh ./backups/kinsaep_YYYYMMDD_HHMMSS.dump
```

ตัวอย่าง cron มีให้ที่ `scripts/backup-db.cron.example`:
```bash
sudo crontab -e
# วางบรรทัดจากไฟล์ example แล้วแก้ path/domain ให้ตรงเครื่องจริง
```

### Uptime Monitoring
- Use https://uptimerobot.com (free)
- Monitor API health endpoint: `/v1/health`

---

## 🔄 Update & Maintenance

### Backend Updates
```bash
git pull origin main
cd server
npm install
npx prisma migrate deploy
npm run build
pm2 restart kinsaep-api
```

### Web Updates
```bash
# Vercel auto-deploys on git push
git push origin main
```

### Mobile Updates
```bash
cd apps/mobile
# For minor updates (no native code changes)
eas update --branch production

# For major updates (native code changes)
eas build --platform all --profile production
```

---

## 📞 Support & Troubleshooting

### Common Issues

**Database Connection Failed**
- Check DATABASE_URL format
- Verify database is running
- Check firewall rules

**CORS Errors**
- Update CORS_ORIGINS in backend .env
- Restart backend server

**Mobile App Not Connecting**
- Check EXPO_PUBLIC_API_URL
- Verify API is accessible from internet
- Check SSL certificate

### Health Check
```bash
curl https://api.yourdomain.com/v1/health
# Should return: {"status":"ok","timestamp":"..."}
```

### API Documentation
- Production: https://api.yourdomain.com/docs (disable in production)
- Development: http://localhost:3007/docs

---

## 📈 Scaling Considerations

### When to Scale
- Database: >10,000 orders/day
- API: >100 req/sec sustained
- Storage: >100GB database size

### Scaling Options
1. **Database**: Upgrade to larger instance, enable read replicas
2. **API**: Add load balancer, horizontal scaling with PM2 cluster mode
3. **Storage**: Use CDN for images, separate file storage (S3/Cloudinary)

---

## 🎯 Production-Ready Features

✅ **Backend**
- Multi-tenant architecture
- Role-based access control (owner/manager/employee)
- JWT authentication with refresh tokens
- Order management with discount & tax
- Inventory tracking with low-stock alerts
- Shift management
- Customer loyalty points (1pt per ₭10,000)
- Multi-store support
- Receipt generation
- Advanced reporting & analytics
- E2E test coverage

✅ **Web Dashboard**
- Responsive design
- Dark mode support
- POS interface
- Product & category management
- Order history with filters
- Customer management with order history
- Employee management
- Inventory management
- Reports & analytics
- Tax settings
- Shift management
- Store switcher

✅ **Mobile App**
- Native iOS & Android
- POS functionality
- Order management
- Shift management
- Offline-ready architecture

---

## 📝 License & Credits

KINSAEP POS - Point of Sale System for Laos Market  
Version 2.0  
Built with NestJS, Next.js, React Native (Expo)
