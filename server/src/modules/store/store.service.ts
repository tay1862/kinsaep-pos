import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';

import { PrismaService } from '../../prisma/prisma.service';
import { AuthService } from '../auth/auth.service';

import { UpdateStoreSettingsDto } from './dto/store-settings.dto';

@Injectable()
export class StoreService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly authService: AuthService,
  ) {}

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

  async switchStore(userId: string, tenantId: string, currentRole: string, storeId: string) {
    if (currentRole === 'superadmin') {
      throw new ForbiddenException('Superadmin does not use store context');
    }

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

    const tokens = await this.authService.issueTokenPair({
      userId,
      tenantId,
      role: employee.role || currentRole,
      storeId: store.id,
    });

    return {
      store: { id: store.id, name: store.name },
      employeeId: employee.id,
      storeId: store.id,
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
    };
  }

  async getSettings(storeId: string, tenantId: string) {
    const store = await this.prisma.store.findFirst({
      where: { id: storeId, tenantId },
    });
    if (!store) throw new NotFoundException('Store not found');

    return {
      name: store.name,
      address: store.address,
      phone: store.phone,
      businessType: store.businessType,
      currency: store.currency,
      locale: store.locale,
      timezone: store.timezone,
      settings: store.settings || {},
    };
  }

  async updateSettings(storeId: string, tenantId: string, dto: UpdateStoreSettingsDto) {
    const store = await this.prisma.store.findFirst({
      where: { id: storeId, tenantId },
    });
    if (!store) throw new NotFoundException('Store not found');

    const { receipt, tax, ...basicFields } = dto;

    const currentSettings = (store.settings as Record<string, unknown>) || {};
    const newSettings = { ...currentSettings };
    if (receipt) newSettings.receipt = receipt;
    if (tax) newSettings.tax = tax;

    const data: Record<string, unknown> = {};
    if (basicFields.name !== undefined) data.name = basicFields.name;
    if (basicFields.address !== undefined) data.address = basicFields.address;
    if (basicFields.phone !== undefined) data.phone = basicFields.phone;
    if (basicFields.currency !== undefined) data.currency = basicFields.currency;
    if (basicFields.locale !== undefined) data.locale = basicFields.locale;
    if (basicFields.timezone !== undefined) data.timezone = basicFields.timezone;
    data.settings = JSON.parse(JSON.stringify(newSettings));

    return this.prisma.store.update({
      where: { id: storeId },
      data,
      select: {
        id: true, name: true, address: true, phone: true,
        businessType: true, currency: true, locale: true,
        timezone: true, settings: true,
      },
    });
  }
}
