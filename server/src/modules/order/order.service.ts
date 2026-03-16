import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { format } from 'date-fns';

import { PrismaService } from '../../prisma/prisma.service';
import { ActivityLogService } from '../activity-log/activity-log.service';

import { CreateOrderDto } from './dto/order.dto';

@Injectable()
export class OrderService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly activityLog: ActivityLogService,
  ) {}

  async create(storeId: string, employeeId: string, dto: CreateOrderDto) {
    const MAX_RETRIES = 5;
    let lastError: unknown;

    for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
      try {
        return await this.createOrder(storeId, employeeId, dto);
      } catch (e: any) {
        lastError = e;
        const isUniqueViolation = e?.code === 'P2002';
        if (isUniqueViolation && attempt < MAX_RETRIES - 1) continue;
        throw e;
      }
    }

    throw lastError;
  }

  private async createOrder(storeId: string, employeeId: string, dto: CreateOrderDto) {
    const orderNumber = await this.generateOrderNumber(storeId);
    let resolvedShiftId: string | undefined = dto.shiftId;

    // Load store tax configuration
    const taxes = await this.prisma.tax.findMany({
      where: { storeId, isActive: true, isDefault: true },
    });
    const taxRate = taxes.reduce((sum, t) => sum + t.rate, 0);

    // Resolve product names & prices from DB — scoped to storeId for security
    const productIds = dto.items.map((i) => i.productId);
    const products = await this.prisma.product.findMany({
      where: { id: { in: productIds }, storeId },
      select: { id: true, name: true, price: true },
    });
    const productMap = new Map(products.map((p) => [p.id, p]));

    // Validate all products belong to this store
    for (const item of dto.items) {
      if (!productMap.has(item.productId)) {
        throw new BadRequestException(`Product ${item.productId} not found in this store`);
      }
    }

    // Validate customerId belongs to the tenant if provided
    if (dto.customerId) {
      const employee = await this.prisma.employee.findFirst({
        where: { id: employeeId, storeId },
        select: { tenantId: true },
      });
      if (employee) {
        const customer = await this.prisma.customer.findFirst({
          where: { id: dto.customerId, tenantId: employee.tenantId },
        });
        if (!customer) throw new BadRequestException('Customer not found');
      }
    }

    // Validate shiftId belongs to this store if provided, otherwise auto-attach active shift
    if (resolvedShiftId) {
      const shift = await this.prisma.shift.findFirst({
        where: { id: resolvedShiftId, storeId, employeeId, closedAt: null },
      });
      if (!shift) throw new BadRequestException('Shift not found in this store');
    } else {
      const activeShift = await this.prisma.shift.findFirst({
        where: { storeId, employeeId, closedAt: null },
        select: { id: true },
      });
      resolvedShiftId = activeShift?.id;
    }

    // Calculate item totals — tax is computed at order level only (not per-item)
    let subtotal = 0;
    const orderItems = dto.items.map((item) => {
      const product = productMap.get(item.productId);
      const unitPrice = item.unitPrice || Number(product?.price) || 0;
      const modifierTotal = (item.modifiers || []).reduce((sum, m) => sum + m.price, 0);
      const lineGross = (unitPrice + modifierTotal) * item.quantity;

      let itemDiscountAmount = 0;
      if (item.discountType && item.discountValue) {
        itemDiscountAmount =
          item.discountType === 'percentage'
            ? lineGross * (item.discountValue / 100)
            : item.discountValue;
      }

      const lineAfterDiscount = lineGross - itemDiscountAmount;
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
        taxAmount: 0,
        total: Math.round(lineAfterDiscount),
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

    // Single tax calculation at order level (on discounted subtotal)
    const taxAmount = taxRate > 0 ? Math.round(afterDiscount * (taxRate / 100)) : 0;

    const total = Math.round(afterDiscount + taxAmount + (dto.tipAmount || 0));

    // Determine status
    const status = dto.payments && dto.payments.length > 0 ? 'completed' : 'open';
    if (status === 'completed' && !resolvedShiftId) {
      throw new BadRequestException('Active shift is required before checkout');
    }

    // Resolve tenantId for activity log
    const emp = await this.prisma.employee.findFirst({
      where: { id: employeeId },
      select: { tenantId: true },
    });
    const tenantId = emp?.tenantId || storeId;

    // Use transaction for order + inventory + loyalty atomicity
    const order = await this.prisma.$transaction(async (tx) => {
      const created = await tx.order.create({
        data: {
          orderNumber,
          storeId,
          employeeId,
          customerId: dto.customerId,
          shiftId: resolvedShiftId,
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
        for (const item of dto.items) {
          const inventory = await tx.inventory.findFirst({
            where: { productId: item.productId, variantId: item.variantId || null, storeId },
          });
          if (inventory) {
            await tx.inventory.update({
              where: { id: inventory.id },
              data: { quantity: { decrement: item.quantity } },
            });
          }
        }

        // Award loyalty points: 1 point per 10,000 LAK
        if (dto.customerId) {
          const pointsEarned = Math.floor(total / 10000);
          await tx.customer.update({
            where: { id: dto.customerId },
            data: {
              points: pointsEarned > 0 ? { increment: pointsEarned } : undefined,
              totalSpent: { increment: total },
              visitCount: { increment: 1 },
            },
          });
        }
      }

      return created;
    });

    this.activityLog.log({
      tenantId,
      storeId,
      employeeId,
      action: 'order.create',
      entityType: 'Order',
      entityId: order.id,
      details: { orderNumber: order.orderNumber, total, status },
    });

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
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(query.limit) || 20));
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
    if (!reason || typeof reason !== 'string') {
      throw new BadRequestException('Refund reason is required');
    }

    const order = await this.findOne(storeId, id);
    if (order.status !== 'completed') {
      throw new BadRequestException('Only completed orders can be refunded');
    }

    const emp = await this.prisma.employee.findFirst({
      where: { storeId },
      select: { tenantId: true },
    });
    const tenantId = emp?.tenantId || storeId;

    const updated = await this.prisma.$transaction(async (tx) => {
      const result = await tx.order.update({
        where: { id },
        data: { status: 'refunded', note: `Refund: ${reason}` },
        include: { items: true, payments: true },
      });

      // Restore inventory
      for (const item of order.items) {
        const inventory = await tx.inventory.findFirst({
          where: { productId: item.productId, variantId: item.variantId || null, storeId },
        });
        if (inventory) {
          await tx.inventory.update({
            where: { id: inventory.id },
            data: { quantity: { increment: item.quantity } },
          });
        }
      }

      // Reverse customer loyalty points
      if (order.customerId) {
        const total = Number(order.total);
        const pointsEarned = Math.floor(total / 10000);
        await tx.customer.update({
          where: { id: order.customerId },
          data: {
            points: pointsEarned > 0 ? { decrement: pointsEarned } : undefined,
            totalSpent: { decrement: total },
            visitCount: { decrement: 1 },
          },
        });
      }

      return result;
    });

    this.activityLog.log({
      tenantId,
      storeId,
      action: 'order.refund',
      entityType: 'Order',
      entityId: id,
      details: { reason },
    });

    return updated;
  }

  async voidOrder(storeId: string, id: string, reason: string) {
    if (!reason || typeof reason !== 'string') {
      throw new BadRequestException('Void reason is required');
    }

    const order = await this.findOne(storeId, id);
    if (order.status === 'refunded' || order.status === 'voided') {
      throw new BadRequestException('Order is already refunded or voided');
    }

    const emp = await this.prisma.employee.findFirst({
      where: { storeId },
      select: { tenantId: true },
    });
    const tenantId = emp?.tenantId || storeId;

    const updated = await this.prisma.$transaction(async (tx) => {
      const result = await tx.order.update({
        where: { id },
        data: { status: 'voided', note: `Void: ${reason}` },
        include: { items: true, payments: true },
      });

      // Restore inventory if order was completed
      if (order.status === 'completed') {
        for (const item of order.items) {
          const inventory = await tx.inventory.findFirst({
            where: { productId: item.productId, variantId: item.variantId || null, storeId },
          });
          if (inventory) {
            await tx.inventory.update({
              where: { id: inventory.id },
              data: { quantity: { increment: item.quantity } },
            });
          }
        }

        // Reverse customer loyalty points
        if (order.customerId) {
          const total = Number(order.total);
          const pointsEarned = Math.floor(total / 10000);
          await tx.customer.update({
            where: { id: order.customerId },
            data: {
              points: pointsEarned > 0 ? { decrement: pointsEarned } : undefined,
              totalSpent: { decrement: total },
              visitCount: { decrement: 1 },
            },
          });
        }
      }

      return result;
    });

    this.activityLog.log({
      tenantId,
      storeId,
      action: 'order.void',
      entityType: 'Order',
      entityId: id,
      details: { reason },
    });

    return updated;
  }

  private async generateOrderNumber(storeId: string): Promise<string> {
    const today = format(new Date(), 'yyMMdd');
    const prefix = `${today}-`;

    const lastOrder = await this.prisma.order.findFirst({
      where: {
        storeId,
        orderNumber: { startsWith: prefix },
      },
      orderBy: { orderNumber: 'desc' },
      select: { orderNumber: true },
    });

    let seq = 1;
    if (lastOrder) {
      const lastSeq = parseInt(lastOrder.orderNumber.split('-')[1] ?? '0', 10);
      seq = (isNaN(lastSeq) ? 0 : lastSeq) + 1;
    }

    return `${today}-${String(seq).padStart(4, '0')}`;
  }

  private async deductInventory(
    storeId: string,
    items: Array<{ productId: string; variantId?: string; quantity: number }>,
  ) {
    for (const item of items) {
      try {
        const inventory = await this.prisma.inventory.findFirst({
          where: {
            productId: item.productId,
            variantId: item.variantId || null,
            storeId,
          },
        });
        if (inventory) {
          await this.prisma.inventory.update({
            where: { id: inventory.id },
            data: { quantity: { decrement: item.quantity } },
          });
        }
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
        const inventory = await this.prisma.inventory.findFirst({
          where: {
            productId: item.productId,
            variantId: item.variantId || null,
            storeId,
          },
        });
        if (inventory) {
          await this.prisma.inventory.update({
            where: { id: inventory.id },
            data: { quantity: { increment: item.quantity } },
          });
        }
      } catch {
        // Inventory record may not exist — skip
      }
    }
  }
}
