# KINSAEP POS - Production Deployment Guide

---

## 🐳 Docker Deployment (Recommended — Easiest!)

Deploy the entire stack with **one command**:

```bash
# 1. Clone the repo
git clone https://github.com/tay1862/kinsaep-pos.git
cd kinsaep-pos

# 2. Copy and edit environment variables
cp .env.docker .env
nano .env   # Change JWT_SECRET, DB_PASSWORD, etc.

# 3. Start everything
docker compose up -d --build

# 4. Seed the database (first time only)
docker compose exec api npx prisma db seed
```

**That's it!** The system is now running:
- **API**: http://localhost:3007/v1
- **Web**: http://localhost:3000
- **Login**: `aphiluck` / `Te1862005`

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

## 📋 Pre-Deployment Checklist

### 1. Environment Variables

#### Backend (.env)
```bash
# Database
DATABASE_URL="postgresql://user:password@host:5432/kinsaep_prod"

# JWT
JWT_SECRET="your-super-secret-jwt-key-min-32-chars"
JWT_REFRESH_SECRET="your-super-secret-refresh-key-min-32-chars"
JWT_EXPIRES_IN="15m"
JWT_REFRESH_EXPIRES_IN="7d"

# Server
PORT=3007
NODE_ENV=production
CORS_ORIGINS="https://yourdomain.com"
```

#### Web (.env.local)
```bash
NEXT_PUBLIC_API_URL=https://api.yourdomain.com/v1
```

#### Mobile (.env)
```bash
EXPO_PUBLIC_API_URL=https://api.yourdomain.com/v1
```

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
# Install Node.js 20
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs

# Install PM2
sudo npm install -g pm2

# Clone and setup
git clone <your-repo>
cd KINSAEP_POS/server
npm install
npx prisma generate
npx prisma migrate deploy
npm run build

# Start with PM2
PORT=3007 pm2 start dist/main.js --name kinsaep-api
pm2 save
pm2 startup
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

### iOS (App Store)
```bash
cd apps/mobile

# 1. Configure app.json
# Update name, slug, bundleIdentifier, version

# 2. Build for iOS
eas build --platform ios --profile production

# 3. Submit to App Store
eas submit --platform ios
```

### Android (Play Store)
```bash
cd apps/mobile

# 1. Configure app.json
# Update name, slug, package, versionCode

# 2. Build for Android
eas build --platform android --profile production

# 3. Submit to Play Store
eas submit --platform android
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
