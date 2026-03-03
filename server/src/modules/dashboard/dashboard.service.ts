import { Injectable } from '@nestjs/common';

import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class DashboardService {
  constructor(private readonly prisma: PrismaService) {}

  async getStats(storeId: string) {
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
        _sum: { totalAmount: true },
      }),
      this.prisma.product.count({
        where: { storeId, isActive: true },
      }),
      this.prisma.category.count({
        where: { storeId },
      }),
      this.prisma.customer.count({
        where: { storeId },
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
      todayRevenue: todayRevenue._sum.totalAmount || 0,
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
        status: 'COMPLETED',
        createdAt: { gte: startDate },
      },
      select: {
        totalAmount: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'asc' },
    });

    const dailyMap = new Map<string, { revenue: number; count: number }>();
    for (let i = 0; i < days; i++) {
      const d = new Date(startDate);
      d.setDate(d.getDate() + i);
      const key = d.toISOString().split('T')[0];
      dailyMap.set(key, { revenue: 0, count: 0 });
    }

    for (const order of orders) {
      const key = order.createdAt.toISOString().split('T')[0];
      const entry = dailyMap.get(key);
      if (entry) {
        entry.revenue += Number(order.totalAmount);
        entry.count += 1;
      }
    }

    return Array.from(dailyMap.entries()).map(([date, data]) => ({
      date,
      revenue: data.revenue,
      orders: data.count,
    }));
  }
}
