import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  // Create demo tenant
  const tenant = await prisma.tenant.upsert({
    where: { slug: 'kinsaep-demo' },
    update: {},
    create: {
      name: 'ກິນແຊບ Demo',
      slug: 'kinsaep-demo',
      schemaName: 'tenant_demo_001',
      plan: 'professional',
      status: 'active',
    },
  });

  // Create demo owner
  const passwordHash = await bcrypt.hash('password123', 12);
  const owner = await prisma.user.upsert({
    where: { phone: '+8562012345678' },
    update: {},
    create: {
      tenantId: tenant.id,
      fullName: 'ສົມຈິດ ແສງສະຫວ່າງ',
      phone: '+8562012345678',
      email: 'demo@kinsaep.com',
      passwordHash,
      role: 'owner',
    },
  });

  // Create demo store
  const store = await prisma.store.create({
    data: {
      tenantId: tenant.id,
      name: 'ກິນແຊບ ສາຂາ 1',
      address: 'ຖະໜົນລ້ານຊ້າງ, ນະຄອນຫຼວງວຽງຈັນ',
      phone: '+85621234567',
      businessType: 'restaurant',
      currency: 'LAK',
      locale: 'lo',
      timezone: 'Asia/Vientiane',
    },
  });

  // Create owner employee record
  const ownerEmployee = await prisma.employee.create({
    data: {
      userId: owner.id,
      tenantId: tenant.id,
      storeId: store.id,
      fullName: owner.fullName,
      phone: owner.phone,
      role: 'owner',
      permissions: ['*'],
    },
  });

  // Create cashier employee
  const cashierPinHash = await bcrypt.hash('1234', 10);
  await prisma.employee.create({
    data: {
      tenantId: tenant.id,
      storeId: store.id,
      fullName: 'ນ້ອຍ ສີສະຫວ່າງ',
      phone: '+8562098765432',
      role: 'cashier',
      pinHash: cashierPinHash,
      permissions: ['create_sale', 'view_products', 'open_close_shift'],
    },
  });

  // Create default tax
  const tax = await prisma.tax.create({
    data: {
      storeId: store.id,
      name: 'VAT 10%',
      rate: 10,
      isDefault: true,
    },
  });

  // Create categories
  const categories = await Promise.all([
    prisma.category.create({
      data: {
        storeId: store.id,
        name: 'ເຄື່ອງດື່ມ',
        nameLo: 'ເຄື່ອງດື່ມ',
        nameTh: 'เครื่องดื่ม',
        nameEn: 'Beverages',
        color: '#3B82F6',
        icon: 'coffee',
        sortOrder: 1,
      },
    }),
    prisma.category.create({
      data: {
        storeId: store.id,
        name: 'ອາຫານ',
        nameLo: 'ອາຫານ',
        nameTh: 'อาหาร',
        nameEn: 'Food',
        color: '#EF4444',
        icon: 'utensils',
        sortOrder: 2,
      },
    }),
    prisma.category.create({
      data: {
        storeId: store.id,
        name: 'ຂອງຫວານ',
        nameLo: 'ຂອງຫວານ',
        nameTh: 'ของหวาน',
        nameEn: 'Desserts',
        color: '#F59E0B',
        icon: 'cake',
        sortOrder: 3,
      },
    }),
  ]);

  // Create products
  const products = await Promise.all([
    // Beverages
    prisma.product.create({
      data: {
        storeId: store.id,
        categoryId: categories[0].id,
        name: 'ເບຍລາວ',
        nameLo: 'ເບຍລາວ',
        nameTh: 'เบียร์ลาว',
        nameEn: 'Beerlao',
        sku: 'BEV-001',
        barcode: '8850123456789',
        price: 15000,
        costPrice: 10000,
        taxId: tax.id,
        trackInventory: true,
      },
    }),
    prisma.product.create({
      data: {
        storeId: store.id,
        categoryId: categories[0].id,
        name: 'ນ້ຳດື່ມ',
        nameLo: 'ນ້ຳດື່ມ',
        nameTh: 'น้ำดื่ม',
        nameEn: 'Water',
        sku: 'BEV-002',
        price: 5000,
        costPrice: 2000,
        trackInventory: true,
      },
    }),
    prisma.product.create({
      data: {
        storeId: store.id,
        categoryId: categories[0].id,
        name: 'ກາເຟລາວ',
        nameLo: 'ກາເຟລາວ',
        nameTh: 'กาแฟลาว',
        nameEn: 'Lao Coffee',
        sku: 'BEV-003',
        price: 20000,
        costPrice: 8000,
        trackInventory: false,
      },
    }),
    // Food
    prisma.product.create({
      data: {
        storeId: store.id,
        categoryId: categories[1].id,
        name: 'ເຝີ',
        nameLo: 'ເຝີ',
        nameTh: 'เฝอ',
        nameEn: 'Pho',
        sku: 'FOOD-001',
        price: 35000,
        costPrice: 15000,
        taxId: tax.id,
        trackInventory: false,
      },
    }),
    prisma.product.create({
      data: {
        storeId: store.id,
        categoryId: categories[1].id,
        name: 'ລາບ',
        nameLo: 'ລາບ',
        nameTh: 'ลาบ',
        nameEn: 'Larb',
        sku: 'FOOD-002',
        price: 40000,
        costPrice: 18000,
        taxId: tax.id,
        trackInventory: false,
      },
    }),
    prisma.product.create({
      data: {
        storeId: store.id,
        categoryId: categories[1].id,
        name: 'ຕຳໝາກຮຸ່ງ',
        nameLo: 'ຕຳໝາກຮຸ່ງ',
        nameTh: 'ตำมะละกอ',
        nameEn: 'Papaya Salad',
        sku: 'FOOD-003',
        price: 25000,
        costPrice: 10000,
        trackInventory: false,
      },
    }),
    prisma.product.create({
      data: {
        storeId: store.id,
        categoryId: categories[1].id,
        name: 'ເຂົ້າໜຽວ',
        nameLo: 'ເຂົ້າໜຽວ',
        nameTh: 'ข้าวเหนียว',
        nameEn: 'Sticky Rice',
        sku: 'FOOD-004',
        price: 5000,
        costPrice: 2000,
        trackInventory: true,
      },
    }),
    // Desserts
    prisma.product.create({
      data: {
        storeId: store.id,
        categoryId: categories[2].id,
        name: 'ນ້ຳຫວານ',
        nameLo: 'ນ້ຳຫວານ',
        nameTh: 'น้ำหวาน',
        nameEn: 'Sweet Drink',
        sku: 'DST-001',
        price: 15000,
        costPrice: 5000,
        trackInventory: false,
      },
    }),
  ]);

  // Create inventory for tracked products
  const trackedProducts = products.filter((p) => p.trackInventory);
  for (const product of trackedProducts) {
    await prisma.inventory.create({
      data: {
        productId: product.id,
        storeId: store.id,
        quantity: Math.floor(Math.random() * 100) + 20,
        lowStockThreshold: 10,
      },
    });
  }

  // Create a demo customer
  await prisma.customer.create({
    data: {
      tenantId: tenant.id,
      name: 'ທ້າວ ສົມພອນ',
      phone: '+8562055555555',
      group: 'regular',
      points: 150,
    },
  });

  // Create a shift
  await prisma.shift.create({
    data: {
      storeId: store.id,
      employeeId: ownerEmployee.id,
      openingAmount: 500000,
    },
  });

  console.log('✅ Seed complete!');
  console.log(`   Tenant: ${tenant.name} (${tenant.slug})`);
  console.log(`   Owner:  ${owner.fullName} (${owner.phone})`);
  console.log(`   Store:  ${store.name}`);
  console.log(`   Products: ${products.length}`);
  console.log(`   Categories: ${categories.length}`);
  console.log('');
  console.log('   Login: +8562012345678 / password123');
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
