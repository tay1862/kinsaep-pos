import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { format } from 'date-fns';

import { PrismaService } from '../../prisma/prisma.service';

export interface CreateOrderItemDto {
  productId: string;
  variantId?: string;
  quantity: number;
  unitPrice: number;
  note?: string;
  discountType?: string;
  discountValue?: number;
  modifiers?: Array<{ modifierId: string; name: string; price: number }>;
}

export interface CreatePaymentDto {
  method: string; // cash, bank_transfer, qr, card
  amount: number;
  receivedAmount?: number;
  reference?: string;
}

export interface CreateOrderDto {
  customerId?: string;
  shiftId?: string;
  diningOption?: string;
  items: CreateOrderItemDto[];
  discountType?: string;
  discountValue?: number;
  tipAmount?: number;
  note?: string;
  payments?: CreatePaymentDto[];
}

@Injectable()
export class OrderService {
  constructor(private readonly prisma: PrismaService) {}

  async create(storeId: string, employeeId: string, dto: CreateOrderDto) {
    const orderNumber = await this.generateOrderNumber(storeId);

    // Load store tax configuration
    const taxes = await this.prisma.tax.findMany({
      where: { storeId, isActive: true, isDefault: true },
    });
    const taxRate = taxes.reduce((sum, t) => sum + t.rate, 0);

    // Resolve product names & prices from DB
    const productIds = dto.items.map((i) => i.productId);
    const products = await this.prisma.product.findMany({
      where: { id: { in: productIds } },
      select: { id: true, name: true, price: true },
    });
    const productMap = new Map(products.map((p) => [p.id, p]));

    // Calculate item totals
    let subtotal = 0;
    const orderItems = dto.items.map((item) => {
      const product = productMap.get(item.productId);
      const unitPrice = item.unitPrice || product?.price || 0;
      const modifierTotal = (item.modifiers || []).reduce((sum, m) => sum + m.price, 0);
      const lineGross = (unitPrice + modifierTotal) * item.quantity;

      // Item-level discount
      let itemDiscountAmount = 0;
      if (item.discountType && item.discountValue) {
        itemDiscountAmount =
          item.discountType === 'percentage'
            ? lineGross * (item.discountValue / 100)
            : item.discountValue;
      }

      const lineAfterDiscount = lineGross - itemDiscountAmount;

      // Item-level tax
      const itemTaxAmount = taxRate > 0 ? lineAfterDiscount * (taxRate / 100) : 0;

      const itemTotal = lineAfterDiscount + itemTaxAmount;
      subtotal += lineAfterDiscount;

      return {
        productId: item.productId,
        variantId: item.variantId,
        productName: product?.name || 'Unknown',
        variantName: null as string | null,
        quantity: item.quantity,
        unitPrice,
        discountType: item.discountType,
        discountValue: item.discountValue || 0,
        discountAmount: itemDiscountAmount,
        taxAmount: Math.round(itemTaxAmount),
        total: Math.round(itemTotal),
        note: item.note,
      };
    });

    // Order-level discount
    let discountAmount = 0;
    if (dto.discountType && dto.discountValue) {
      discountAmount =
        dto.discountType === 'percentage'
          ? subtotal * (dto.discountValue / 100)
          : dto.discountValue;
    }
    discountAmount = Math.round(discountAmount);

    const afterDiscount = subtotal - discountAmount;

    // Order-level tax (on the discounted subtotal)
    const taxAmount = taxRate > 0 ? Math.round(afterDiscount * (taxRate / 100)) : 0;

    const total = Math.round(afterDiscount + taxAmount + (dto.tipAmount || 0));

    // Determine status
    const status = dto.payments && dto.payments.length > 0 ? 'completed' : 'open';

    const order = await this.prisma.order.create({
      data: {
        orderNumber,
        storeId,
        employeeId,
        customerId: dto.customerId,
        shiftId: dto.shiftId,
        diningOption: dto.diningOption,
        status,
        subtotal: Math.round(subtotal),
        discountType: dto.discountType,
        discountValue: dto.discountValue || 0,
        discountAmount,
        taxAmount,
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
                amount: Math.round(p.amount),
                receivedAmount: p.receivedAmount ? Math.round(p.receivedAmount) : undefined,
                changeAmount: p.receivedAmount
                  ? Math.round(p.receivedAmount - p.amount)
                  : undefined,
                reference: p.reference,
              })),
            }
          : undefined,
      },
      include: {
        items: { include: { product: { select: { id: true, name: true } } } },
        payments: true,
        customer: true,
        employee: { select: { id: true, fullName: true } },
      },
    });

    // Deduct inventory for completed orders
    if (status === 'completed') {
      await this.deductInventory(storeId, dto.items);

      // Award loyalty points: 1 point per 10,000 LAK
      if (dto.customerId) {
        const pointsEarned = Math.floor(total / 10000);
        if (pointsEarned > 0) {
          await this.prisma.customer.update({
            where: { id: dto.customerId },
            data: {
              points: { increment: pointsEarned },
              totalSpent: { increment: total },
              visitCount: { increment: 1 },
            },
          });
        } else {
          await this.prisma.customer.update({
            where: { id: dto.customerId },
            data: {
              totalSpent: { increment: total },
              visitCount: { increment: 1 },
            },
          });
        }
      }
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

  async getReceipt(storeId: string, id: string) {
    const order = await this.prisma.order.findFirst({
      where: { id, storeId },
      include: {
        items: { include: { product: { select: { id: true, name: true, nameLo: true } } } },
        payments: true,
        customer: { select: { id: true, name: true, phone: true } },
        employee: { select: { id: true, fullName: true } },
        store: { select: { id: true, name: true, address: true, phone: true, currency: true } },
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

    const updated = await this.prisma.order.update({
      where: { id },
      data: { status: 'refunded', note: `Refund: ${reason}` },
      include: { items: true, payments: true },
    });

    // Restore inventory
    await this.restoreInventory(
      storeId,
      order.items.map((i) => ({
        productId: i.productId,
        variantId: i.variantId || undefined,
        quantity: i.quantity,
      })),
    );

    return updated;
  }

  async voidOrder(storeId: string, id: string, reason: string) {
    const order = await this.findOne(storeId, id);
    if (order.status === 'refunded' || order.status === 'voided') {
      throw new BadRequestException('Order is already refunded or voided');
    }

    const updated = await this.prisma.order.update({
      where: { id },
      data: { status: 'voided', note: `Void: ${reason}` },
      include: { items: true, payments: true },
    });

    // Restore inventory if order was completed
    if (order.status === 'completed') {
      await this.restoreInventory(
        storeId,
        order.items.map((i) => ({
          productId: i.productId,
          variantId: i.variantId || undefined,
          quantity: i.quantity,
        })),
      );
    }

    return updated;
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
      try {
        await this.prisma.inventory.update({
          where: {
            productId_variantId_storeId: {
              productId: item.productId,
              variantId: item.variantId || '',
              storeId,
            },
          },
          data: { quantity: { decrement: item.quantity } },
        });
      } catch {
        // Inventory record may not exist — skip
      }
    }
  }

  private async restoreInventory(
    storeId: string,
    items: Array<{ productId: string; variantId?: string; quantity: number }>,
  ) {
    for (const item of items) {
      try {
        await this.prisma.inventory.update({
          where: {
            productId_variantId_storeId: {
              productId: item.productId,
              variantId: item.variantId || '',
              storeId,
            },
          },
          data: { quantity: { increment: item.quantity } },
        });
      } catch {
        // Inventory record may not exist — skip
      }
    }
  }
}
