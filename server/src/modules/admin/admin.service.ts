import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { v4 as uuidv4 } from 'uuid';

import { PrismaService } from '../../prisma/prisma.service';

import {
  ActivityLogsQueryDto,
  CreateTenantDto,
  TenantListQueryDto,
  UpdateTenantDto,
} from './dto/admin-tenant.dto';

@Injectable()
export class AdminService {
  private readonly BCRYPT_ROUNDS = 12;

  constructor(private readonly prisma: PrismaService) {}

  private normalizePlan(plan?: string): 'free' | 'starter' | 'pro' | 'enterprise' {
    const value = (plan || 'free').toLowerCase();
    if (value === 'professional') return 'pro';
    if (value === 'starter' || value === 'pro' || value === 'enterprise') {
      return value;
    }
    return 'free';
  }

  async getSystemStats() {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const [
      totalTenants,
      activeTenants,
      suspendedTenants,
      pendingTenants,
      totalStores,
      todayOrders,
      todayRevenue,
      totalUsers,
    ] = await Promise.all([
      this.prisma.tenant.count(),
      this.prisma.tenant.count({ where: { status: 'active' } }),
      this.prisma.tenant.count({ where: { status: 'suspended' } }),
      this.prisma.tenant.count({ where: { status: 'pending_approval' } }),
      this.prisma.store.count(),
      this.prisma.order.count({ where: { createdAt: { gte: today } } }),
      this.prisma.order.aggregate({
        where: { createdAt: { gte: today }, status: 'completed' },
        _sum: { total: true },
      }),
      this.prisma.user.count(),
    ]);

    let dbStatus: 'up' | 'down' = 'up';
    try {
      await this.prisma.$queryRaw`SELECT 1`;
    } catch {
      dbStatus = 'down';
    }

    const tenants = await this.prisma.tenant.findMany({
      select: { id: true, name: true },
    });
    const tenantStats = await Promise.all(
      tenants.map(async (tenant) => {
        const stores = await this.prisma.store.findMany({
          where: { tenantId: tenant.id },
          select: { id: true },
        });
        const storeIds = stores.map((store) => store.id);
        if (!storeIds.length) {
          return { tenantId: tenant.id, name: tenant.name, orders: 0, revenue: 0 };
        }

        const [orders, revenue] = await Promise.all([
          this.prisma.order.count({ where: { storeId: { in: storeIds } } }),
          this.prisma.order.aggregate({
            where: { storeId: { in: storeIds }, status: 'completed' },
            _sum: { total: true },
          }),
        ]);

        return {
          tenantId: tenant.id,
          name: tenant.name,
          orders,
          revenue: Number(revenue._sum?.total || 0),
        };
      }),
    );

    const topTenantsByOrders = [...tenantStats]
      .sort((a, b) => b.orders - a.orders)
      .slice(0, 5);
    const topTenantsByRevenue = [...tenantStats]
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 5);

    return {
      totalTenants,
      activeTenants,
      suspendedTenants,
      pendingTenants,
      totalStores,
      todayOrders,
      todayRevenue: todayRevenue._sum?.total || 0,
      totalUsers,
      topTenantsByOrders,
      topTenantsByRevenue,
      health: {
        db: dbStatus,
        uptimeSeconds: process.uptime(),
        memory: {
          rss: process.memoryUsage().rss,
          heapUsed: process.memoryUsage().heapUsed,
          heapTotal: process.memoryUsage().heapTotal,
        },
      },
    };
  }

  async findAllTenants(query: TenantListQueryDto) {
    const page = query.page || 1;
    const limit = query.limit || 20;
    const skip = (page - 1) * limit;

    const where: Record<string, unknown> = {};
    if (query.status) where.status = query.status;
    if (query.search) {
      where.OR = [
        { name: { contains: query.search, mode: 'insensitive' } },
        { slug: { contains: query.search, mode: 'insensitive' } },
      ];
    }

    const [data, total] = await Promise.all([
      this.prisma.tenant.findMany({
        where,
        include: {
          _count: { select: { stores: true, users: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.tenant.count({ where }),
    ]);

    return {
      data: data.map((tenant) => ({ ...tenant, plan: this.normalizePlan(tenant.plan) })),
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }

  async findTenantById(id: string) {
    const tenant = await this.prisma.tenant.findUnique({
      where: { id },
      include: {
        stores: { select: { id: true, name: true, businessType: true, isActive: true, createdAt: true } },
        users: { select: { id: true, fullName: true, phone: true, email: true, role: true, isActive: true, createdAt: true } },
      },
    });
    if (!tenant) throw new NotFoundException('Tenant not found');

    const orderCount = await this.prisma.order.count({
      where: { store: { tenantId: id } },
    });
    const totalRevenue = await this.prisma.order.aggregate({
      where: { store: { tenantId: id }, status: 'completed' },
      _sum: { total: true },
    });

    return {
      ...tenant,
      plan: this.normalizePlan(tenant.plan),
      orderCount,
      totalRevenue: totalRevenue._sum?.total || 0,
    };
  }

  async createTenant(dto: CreateTenantDto) {
    const existingPhone = await this.prisma.user.findUnique({ where: { phone: dto.phone } });
    if (existingPhone) throw new ConflictException('Phone number already registered');

    if (dto.email) {
      const existingEmail = await this.prisma.user.findUnique({ where: { email: dto.email } });
      if (existingEmail) throw new ConflictException('Email already registered');
    }

    const passwordHash = await bcrypt.hash(dto.password, this.BCRYPT_ROUNDS);
    const slug = dto.businessName
      .toLowerCase()
      .replace(/[^\w\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .trim() + '-' + Math.random().toString(36).substring(2, 6);
    const schemaName = `tenant_${uuidv4().replace(/-/g, '')}`;

    return this.prisma.$transaction(async (tx) => {
      const tenant = await tx.tenant.create({
        data: {
          name: dto.businessName,
          slug,
          schemaName,
          plan: this.normalizePlan(dto.plan),
          status: 'active',
        },
      });

      const user = await tx.user.create({
        data: {
          tenantId: tenant.id,
          fullName: dto.ownerName,
          phone: dto.phone,
          email: dto.email,
          passwordHash,
          role: 'owner',
        },
      });

      const store = await tx.store.create({
        data: { tenantId: tenant.id, name: dto.storeName, currency: 'LAK', locale: 'lo' },
      });

      await tx.employee.create({
        data: {
          userId: user.id,
          tenantId: tenant.id,
          storeId: store.id,
          fullName: user.fullName,
          phone: user.phone,
          role: 'owner',
          permissions: ['*'],
        },
      });

      return { tenant, user: { id: user.id, fullName: user.fullName, phone: user.phone }, store };
    });
  }

  async updateTenant(id: string, dto: UpdateTenantDto) {
    const tenant = await this.prisma.tenant.findUnique({ where: { id } });
    if (!tenant) throw new NotFoundException('Tenant not found');

    return this.prisma.tenant.update({ where: { id }, data: dto });
  }

  async updateTenantPlan(id: string, plan: string) {
    const tenant = await this.prisma.tenant.findUnique({ where: { id } });
    if (!tenant) throw new NotFoundException('Tenant not found');

    return this.prisma.tenant.update({
      where: { id },
      data: { plan: this.normalizePlan(plan) },
    });
  }

  async deleteTenant(id: string) {
    const tenant = await this.prisma.tenant.findUnique({ where: { id } });
    if (!tenant) throw new NotFoundException('Tenant not found');

    return this.prisma.tenant.update({
      where: { id },
      data: { status: 'deleted' },
    });
  }

  async approveTenant(id: string) {
    const tenant = await this.prisma.tenant.findUnique({ where: { id } });
    if (!tenant) throw new NotFoundException('Tenant not found');
    if (tenant.status !== 'pending_approval') {
      throw new ConflictException('Tenant is not pending approval');
    }

    return this.prisma.tenant.update({
      where: { id },
      data: { status: 'active' },
    });
  }

  async rejectTenant(id: string) {
    const tenant = await this.prisma.tenant.findUnique({ where: { id } });
    if (!tenant) throw new NotFoundException('Tenant not found');
    if (tenant.status !== 'pending_approval') {
      throw new ConflictException('Tenant is not pending approval');
    }

    return this.prisma.tenant.update({
      where: { id },
      data: { status: 'rejected' },
    });
  }

  async getActivityLogs(query: ActivityLogsQueryDto) {
    const page = query.page || 1;
    const limit = query.limit || 50;
    const skip = (page - 1) * limit;

    const where: Record<string, unknown> = {};
    if (query.tenantId) where.tenantId = query.tenantId;

    const [data, total] = await Promise.all([
      this.prisma.activityLog.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.activityLog.count({ where }),
    ]);

    return {
      data,
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }
}
