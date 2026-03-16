import { Injectable } from '@nestjs/common';

import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class ExportService {
  constructor(private readonly prisma: PrismaService) {}

  private sanitizeCsvValue(value: unknown): string {
    const str = String(value).replace(/"/g, '""');
    // Prevent CSV formula injection
    if (/^[=+\-@\t\r]/.test(str)) {
      return `"'\t${str}"`;
    }
    return `"${str}"`;
  }

  async exportOrdersCsv(storeId: string, dateFrom?: string, dateTo?: string): Promise<string> {
    const where: Record<string, unknown> = { storeId };
    if (dateFrom || dateTo) {
      where.createdAt = {};
      if (dateFrom) (where.createdAt as Record<string, unknown>).gte = new Date(dateFrom);
      if (dateTo) (where.createdAt as Record<string, unknown>).lte = new Date(dateTo);
    }

    const orders = await this.prisma.order.findMany({
      where,
      include: {
        items: { include: { product: { select: { name: true } } } },
        payments: true,
        employee: { select: { fullName: true } },
        customer: { select: { name: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 10000,
    });

    const header = 'Order Number,Date,Status,Employee,Customer,Subtotal,Discount,Tax,Tip,Total,Payment Method\n';
    const rows = orders.map((o) => {
      const date = o.createdAt.toISOString().slice(0, 19).replace('T', ' ');
      const paymentMethods = o.payments.map((p) => p.method).join('+');
      return [
        o.orderNumber,
        date,
        o.status,
        o.employee?.fullName || '',
        o.customer?.name || '',
        o.subtotal,
        o.discountAmount,
        o.taxAmount,
        o.tipAmount,
        o.total,
        paymentMethods,
      ]
        .map((v) => this.sanitizeCsvValue(v))
        .join(',');
    });

    return header + rows.join('\n');
  }

  async exportProductsCsv(storeId: string): Promise<string> {
    const products = await this.prisma.product.findMany({
      where: { storeId, deletedAt: null },
      include: {
        category: { select: { name: true } },
        variants: { select: { name: true, sku: true, price: true } },
      },
      orderBy: { name: 'asc' },
    });

    const header = 'Name,SKU,Category,Price,Cost Price,Track Inventory,Active\n';
    const rows = products.map((p) => {
      return [
        p.name,
        p.sku || '',
        p.category?.name || '',
        p.price,
        p.costPrice || '',
        p.trackInventory ? 'Yes' : 'No',
        p.isActive ? 'Yes' : 'No',
      ]
        .map((v) => this.sanitizeCsvValue(v))
        .join(',');
    });

    return header + rows.join('\n');
  }
}
