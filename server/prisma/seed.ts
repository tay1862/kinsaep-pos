import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding production database...');

  // Create tenant
  const tenant = await prisma.tenant.upsert({
    where: { slug: 'kinsaep' },
    update: {},
    create: {
      name: 'KINSAEP',
      slug: 'kinsaep',
      schemaName: 'tenant_001',
      plan: 'professional',
      status: 'active',
    },
  });

  // Create superadmin owner
  const passwordHash = await bcrypt.hash('Te1862005', 12);
  const owner = await prisma.user.upsert({
    where: { phone: 'aphiluck' },
    update: { passwordHash },
    create: {
      tenantId: tenant.id,
      fullName: 'Aphiluck',
      phone: 'aphiluck',
      email: 'admin@kinsaep.com',
      passwordHash,
      role: 'owner',
    },
  });

  // Create default store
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

  // Create owner employee record
  await prisma.employee.upsert({
    where: { id: 'owner-employee' },
    update: {},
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

  console.log('✅ Production seed complete!');
  console.log(`   Tenant: ${tenant.name}`);
  console.log(`   Owner:  ${owner.fullName}`);
  console.log(`   Store:  ${store.name}`);
  console.log('');
  console.log('   Login: aphiluck / Te1862005');
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
