import { Injectable } from '@nestjs/common';

import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class DashboardService {
  constructor(private readonly prisma: PrismaService) {}

  async getStats(storeId: string, tenantId: string) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const [
      todayOrders,
      todayRevenue,
      totalProducts,
      totalCategories,
      totalCustomers,
      recentOrders,
    ] = await Promise.all([
      this.prisma.order.count({
        where: { storeId, createdAt: { gte: today } },
      }),
      this.prisma.order.aggregate({
        where: { storeId, createdAt: { gte: today }, status: 'COMPLETED' },
        _sum: { total: true },
      }),
      this.prisma.product.count({
        where: { storeId, isActive: true },
      }),
      this.prisma.category.count({
        where: { storeId },
      }),
      this.prisma.customer.count({
        where: { tenantId },
      }),
      this.prisma.order.findMany({
        where: { storeId },
        orderBy: { createdAt: 'desc' },
        take: 10,
        include: {
          items: { include: { product: { select: { name: true } } } },
          employee: { select: { fullName: true } },
        },
      }),
    ]);

    return {
      todayOrders,
      todayRevenue: todayRevenue._sum?.total || 0,
      totalProducts,
      totalCategories,
      totalCustomers,
      recentOrders,
    };
  }

  async getSalesSummary(storeId: string, days = 7) {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);
    startDate.setHours(0, 0, 0, 0);

    const orders = await this.prisma.order.findMany({
      where: {
        storeId,
        status: 'completed',
        createdAt: { gte: startDate },
      },
      select: {
        total: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'asc' },
    });

    const dailyMap = new Map<string, { revenue: number; count: number }>();
    for (let i = 0; i <= days; i++) {
      const d = new Date(startDate);
      d.setDate(d.getDate() + i);
      const key = d.toISOString().split('T')[0];
      dailyMap.set(key, { revenue: 0, count: 0 });
    }

    for (const order of orders) {
      const key = order.createdAt.toISOString().split('T')[0];
      const entry = dailyMap.get(key);
      if (entry) {
        entry.revenue += Number(order.total);
        entry.count += 1;
      }
    }

    return Array.from(dailyMap.entries()).map(([date, data]) => ({
      date,
      revenue: data.revenue,
      orders: data.count,
    }));
  }

  async getTopProducts(storeId: string, days = 30, limit = 10) {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);
    startDate.setHours(0, 0, 0, 0);

    const items = await this.prisma.orderItem.findMany({
      where: {
        order: { storeId, status: 'completed', createdAt: { gte: startDate } },
      },
      select: {
        productId: true,
        productName: true,
        quantity: true,
        total: true,
      },
    });

    const productMap = new Map<string, { name: string; totalQty: number; totalRevenue: number }>();
    for (const item of items) {
      const key = item.productId;
      const existing = productMap.get(key);
      if (existing) {
        existing.totalQty += item.quantity;
        existing.totalRevenue += Number(item.total);
      } else {
        productMap.set(key, {
          name: item.productName,
          totalQty: item.quantity,
          totalRevenue: Number(item.total),
        });
      }
    }

    return Array.from(productMap.entries())
      .map(([productId, data]) => ({ productId, ...data }))
      .sort((a, b) => b.totalRevenue - a.totalRevenue)
      .slice(0, limit);
  }

  async getPaymentMethodStats(storeId: string, days = 30) {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);
    startDate.setHours(0, 0, 0, 0);

    const payments = await this.prisma.payment.findMany({
      where: {
        order: { storeId, status: 'completed', createdAt: { gte: startDate } },
      },
      select: { method: true, amount: true },
    });

    const methodMap = new Map<string, { count: number; total: number }>();
    for (const p of payments) {
      const existing = methodMap.get(p.method);
      if (existing) {
        existing.count += 1;
        existing.total += Number(p.amount);
      } else {
        methodMap.set(p.method, { count: 1, total: Number(p.amount) });
      }
    }

    return Array.from(methodMap.entries()).map(([method, data]) => ({
      method,
      count: data.count,
      total: data.total,
    }));
  }

  async getHourlySales(storeId: string, date?: string) {
    const targetDate = date ? new Date(date) : new Date();
    const start = new Date(targetDate);
    start.setHours(0, 0, 0, 0);
    const end = new Date(targetDate);
    end.setHours(23, 59, 59, 999);

    const orders = await this.prisma.order.findMany({
      where: {
        storeId,
        status: 'completed',
        createdAt: { gte: start, lte: end },
      },
      select: { total: true, createdAt: true },
    });

    const hourlyMap: { hour: number; revenue: number; orders: number }[] = [];
    for (let h = 0; h < 24; h++) {
      hourlyMap.push({ hour: h, revenue: 0, orders: 0 });
    }

    for (const o of orders) {
      const h = o.createdAt.getHours();
      hourlyMap[h].revenue += Number(o.total);
      hourlyMap[h].orders += 1;
    }

    return hourlyMap;
  }
}
