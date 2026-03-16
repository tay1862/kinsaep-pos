import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');
  const isProduction = process.env.NODE_ENV === 'production';

  const assertSeedSecret = (value: string | undefined, name: string) => {
    if (!isProduction) return;
    const secret = (value || '').trim();
    if (secret.length < 12 || secret === 'changeme123') {
      throw new Error(`${name} must be set to a non-default value in production`);
    }
  };

  // ── 1. Tenant ──
  const tenant = await prisma.tenant.upsert({
    where: { slug: 'kinsaep' },
    update: {},
    create: {
      name: 'KINSAEP',
      slug: 'kinsaep',
      schemaName: 'tenant_001',
      plan: 'pro',
      status: 'active',
    },
  });
  console.log(`  ✓ Tenant: ${tenant.name} (${tenant.id})`);

  // ── 2. Owner User ──
  const seedUsername = process.env.SEED_USERNAME || 'aphiluck';
  const seedPassword = process.env.SEED_PASSWORD;
  assertSeedSecret(seedPassword, 'SEED_PASSWORD');
  if (!seedPassword) {
    console.warn('  ⚠ SEED_PASSWORD not set — using fallback. Set it in .env for production!');
  }
  const password = seedPassword || 'changeme123';
  const seedEmail = process.env.SEED_EMAIL || 'admin@kinsaep.com';
  const passwordHash = await bcrypt.hash(password, 12);

  const owner = await prisma.user.upsert({
    where: { phone: seedUsername },
    update: { passwordHash },
    create: {
      tenantId: tenant.id,
      fullName: 'Aphiluck',
      phone: seedUsername,
      email: seedEmail,
      passwordHash,
      role: 'owner',
    },
  });
  console.log(`  ✓ Owner:  ${owner.fullName} (${seedUsername})`);

  // ── 2.1 Superadmin User ──
  const superadminPhone = process.env.SUPERADMIN_PHONE || 'superadmin';
  const superadminEmail = process.env.SUPERADMIN_EMAIL || 'superadmin@kinsaep.com';
  const superadminName = process.env.SUPERADMIN_NAME || 'System Super Admin';
  const superadminPassword = process.env.SUPERADMIN_PASSWORD || seedPassword || 'changeme123';
  assertSeedSecret(process.env.SUPERADMIN_PASSWORD || superadminPassword, 'SUPERADMIN_PASSWORD');
  if (!process.env.SUPERADMIN_PASSWORD) {
    console.warn('  ⚠ SUPERADMIN_PASSWORD not set — using fallback. Set it in .env for production!');
  }
  const superadminPasswordHash = await bcrypt.hash(superadminPassword, 12);

  const superadmin = await prisma.user.upsert({
    where: { phone: superadminPhone },
    update: {
      passwordHash: superadminPasswordHash,
      role: 'superadmin',
      isActive: true,
    },
    create: {
      tenantId: tenant.id,
      fullName: superadminName,
      phone: superadminPhone,
      email: superadminEmail,
      passwordHash: superadminPasswordHash,
      role: 'superadmin',
      isActive: true,
    },
  });
  console.log(`  ✓ Superadmin: ${superadmin.fullName} (${superadminPhone})`);

  // ── 3. Default Store ──
  const store = await prisma.store.upsert({
    where: { id: 'default-store' },
    update: {},
    create: {
      id: 'default-store',
      tenantId: tenant.id,
      name: 'KINSAEP Store',
      businessType: 'retail',
      currency: 'LAK',
      locale: 'lo',
      timezone: 'Asia/Vientiane',
    },
  });
  console.log(`  ✓ Store:  ${store.name}`);

  // ── 4. Owner Employee Record ──
  await prisma.employee.upsert({
    where: { id: 'owner-employee' },
    update: { userId: owner.id, fullName: owner.fullName },
    create: {
      id: 'owner-employee',
      userId: owner.id,
      tenantId: tenant.id,
      storeId: store.id,
      fullName: owner.fullName,
      phone: owner.phone,
      role: 'owner',
      permissions: ['*'],
    },
  });
  console.log('  ✓ Owner employee linked');

  // ── 5. Default Tax Rate ──
  const existingTax = await prisma.tax.findFirst({ where: { storeId: store.id, isDefault: true } });
  if (!existingTax) {
    await prisma.tax.create({
      data: {
        storeId: store.id,
        name: 'VAT 10%',
        rate: 10,
        isDefault: true,
      },
    });
    console.log('  ✓ Default tax: VAT 10%');
  }

  // ── 6. Default Category ──
  const existingCategory = await prisma.category.findFirst({ where: { storeId: store.id } });
  if (!existingCategory) {
    await prisma.category.create({
      data: {
        storeId: store.id,
        name: 'ທົ່ວໄປ',
        nameEn: 'General',
        nameTh: 'ทั่วไป',
        color: '#6366f1',
        sortOrder: 0,
      },
    });
    console.log('  ✓ Default category: General');
  }

  console.log('\n✅ Seed complete!');
  console.log(`   Login: ${seedUsername} / ****`);
  console.log(`   Superadmin: ${superadminPhone} / ****`);
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
