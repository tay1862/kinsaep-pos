import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';

import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class StoreService {
  constructor(private readonly prisma: PrismaService) {}

  async findAllByTenant(tenantId: string) {
    return this.prisma.store.findMany({
      where: { tenantId, isActive: true },
      select: {
        id: true,
        name: true,
        address: true,
        phone: true,
        businessType: true,
        currency: true,
        _count: { select: { employees: true, products: true } },
      },
      orderBy: { name: 'asc' },
    });
  }

  async switchStore(userId: string, tenantId: string, storeId: string) {
    // Verify that store belongs to tenant
    const store = await this.prisma.store.findFirst({
      where: { id: storeId, tenantId, isActive: true },
    });
    if (!store) throw new NotFoundException('Store not found');

    // Check if employee exists for this store, or create one
    let employee = await this.prisma.employee.findFirst({
      where: { userId, storeId, tenantId },
    });

    if (!employee) {
      // Check if user has an employee record in any store of this tenant
      const existingEmployee = await this.prisma.employee.findFirst({
        where: { userId, tenantId },
      });

      if (!existingEmployee) {
        throw new ForbiddenException('No employee record found');
      }

      // Create employee in new store with same role
      employee = await this.prisma.employee.create({
        data: {
          userId,
          tenantId,
          storeId,
          fullName: existingEmployee.fullName,
          phone: existingEmployee.phone,
          email: existingEmployee.email,
          role: existingEmployee.role,
          permissions: existingEmployee.permissions,
        },
      });
    }

    return {
      store: { id: store.id, name: store.name },
      employeeId: employee.id,
      storeId: store.id,
    };
  }
}
