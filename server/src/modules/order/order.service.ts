import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { format } from 'date-fns';

import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class OrderService {
  constructor(private readonly prisma: PrismaService) {}

  async create(
    storeId: string,
    employeeId: string,
    dto: {
      customerId?: string;
      diningOption?: string;
      items: Array<{
        productId: string;
        variantId?: string;
        quantity: number;
        unitPrice: number;
        note?: string;
        modifiers?: Array<{ modifierId: string; name: string; price: number }>;
      }>;
      discountType?: string;
      discountValue?: number;
      tipAmount?: number;
      note?: string;
      payments?: Array<{
        method: string;
        amount: number;
        receivedAmount?: number;
        reference?: string;
      }>;
    },
  ) {
    const orderNumber = await this.generateOrderNumber(storeId);

    // Calculate totals
    let subtotal = 0;
    const orderItems = dto.items.map((item) => {
      const modifierTotal = (item.modifiers || []).reduce((sum, m) => sum + m.price, 0);
      const itemTotal = (item.unitPrice + modifierTotal) * item.quantity;
      subtotal += itemTotal;

      return {
        productId: item.productId,
        variantId: item.variantId,
        productName: '', // Will be filled from DB
        variantName: null as string | null,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        total: itemTotal,
        note: item.note,
      };
    });

    // Calculate discount
    let discountAmount = 0;
    if (dto.discountType && dto.discountValue) {
      discountAmount =
        dto.discountType === 'percentage'
          ? subtotal * (dto.discountValue / 100)
          : dto.discountValue;
    }

    const total = subtotal - discountAmount + (dto.tipAmount || 0);

    // Resolve product names
    const productIds = dto.items.map((i) => i.productId);
    const products = await this.prisma.product.findMany({
      where: { id: { in: productIds } },
      select: { id: true, name: true },
    });
    const productMap = new Map(products.map((p) => [p.id, p.name]));

    for (const item of orderItems) {
      item.productName = productMap.get(item.productId) || 'Unknown';
    }

    // Determine status
    const status = dto.payments && dto.payments.length > 0 ? 'completed' : 'open';

    const order = await this.prisma.order.create({
      data: {
        orderNumber,
        storeId,
        employeeId,
        customerId: dto.customerId,
        diningOption: dto.diningOption,
        status,
        subtotal,
        discountType: dto.discountType,
        discountValue: dto.discountValue || 0,
        discountAmount,
        tipAmount: dto.tipAmount || 0,
        total,
        note: dto.note,
        items: {
          create: orderItems,
        },
        payments: dto.payments
          ? {
              create: dto.payments.map((p) => ({
                method: p.method,
                amount: p.amount,
                receivedAmount: p.receivedAmount,
                changeAmount: p.receivedAmount ? p.receivedAmount - p.amount : undefined,
                reference: p.reference,
              })),
            }
          : undefined,
      },
      include: {
        items: true,
        payments: true,
        customer: true,
      },
    });

    // Deduct inventory for completed orders
    if (status === 'completed') {
      await this.deductInventory(storeId, dto.items);
    }

    return order;
  }

  async findAll(
    storeId: string,
    query: {
      page?: number;
      limit?: number;
      status?: string;
      dateFrom?: string;
      dateTo?: string;
      search?: string;
    },
  ) {
    const page = query.page || 1;
    const limit = query.limit || 20;
    const skip = (page - 1) * limit;

    const where: Record<string, unknown> = { storeId };
    if (query.status) where.status = query.status;
    if (query.dateFrom || query.dateTo) {
      where.createdAt = {};
      if (query.dateFrom) (where.createdAt as Record<string, unknown>).gte = new Date(query.dateFrom);
      if (query.dateTo) (where.createdAt as Record<string, unknown>).lte = new Date(query.dateTo);
    }
    if (query.search) {
      where.orderNumber = { contains: query.search, mode: 'insensitive' };
    }

    const [data, total] = await Promise.all([
      this.prisma.order.findMany({
        where,
        include: {
          items: true,
          payments: true,
          customer: { select: { id: true, name: true } },
          employee: { select: { id: true, fullName: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.order.count({ where }),
    ]);

    return {
      data,
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }

  async findOne(storeId: string, id: string) {
    const order = await this.prisma.order.findFirst({
      where: { id, storeId },
      include: {
        items: true,
        payments: true,
        customer: true,
        employee: { select: { id: true, fullName: true } },
      },
    });
    if (!order) throw new NotFoundException('Order not found');
    return order;
  }

  async refund(storeId: string, id: string, reason: string) {
    const order = await this.findOne(storeId, id);
    if (order.status !== 'completed') {
      throw new BadRequestException('Only completed orders can be refunded');
    }

    return this.prisma.order.update({
      where: { id },
      data: { status: 'refunded', note: `Refund: ${reason}` },
      include: { items: true, payments: true },
    });
  }

  private async generateOrderNumber(storeId: string): Promise<string> {
    const today = format(new Date(), 'yyMMdd');
    const count = await this.prisma.order.count({
      where: {
        storeId,
        orderNumber: { startsWith: today },
      },
    });
    return `${today}-${String(count + 1).padStart(4, '0')}`;
  }

  private async deductInventory(
    storeId: string,
    items: Array<{ productId: string; variantId?: string; quantity: number }>,
  ) {
    for (const item of items) {
      const where = {
        productId_variantId_storeId: {
          productId: item.productId,
          variantId: item.variantId || '',
          storeId,
        },
      };

      try {
        await this.prisma.inventory.update({
          where,
          data: { quantity: { decrement: item.quantity } },
        });
      } catch {
        // Inventory record may not exist — skip
      }
    }
  }
}
