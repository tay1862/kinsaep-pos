import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ThrottlerModule } from '@nestjs/throttler';

import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './modules/auth/auth.module';
import { ProductModule } from './modules/product/product.module';
import { CategoryModule } from './modules/category/category.module';
import { OrderModule } from './modules/order/order.module';
import { HealthModule } from './modules/health/health.module';
import { DashboardModule } from './modules/dashboard/dashboard.module';
import { CustomerModule } from './modules/customer/customer.module';
import { TaxModule } from './modules/tax/tax.module';
import { ShiftModule } from './modules/shift/shift.module';
import { EmployeeModule } from './modules/employee/employee.module';
import { InventoryModule } from './modules/inventory/inventory.module';
import { StoreModule } from './modules/store/store.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ThrottlerModule.forRoot([
      { name: 'short', ttl: 60000, limit: 100 },
      { name: 'auth', ttl: 60000, limit: 10 },
    ]),
    PrismaModule,
    AuthModule,
    ProductModule,
    CategoryModule,
    OrderModule,
    HealthModule,
    DashboardModule,
    CustomerModule,
    TaxModule,
    ShiftModule,
    EmployeeModule,
    InventoryModule,
    StoreModule,
  ],
})
export class AppModule {}
