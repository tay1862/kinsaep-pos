import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';

import { PrismaService } from '../../prisma/prisma.service';

export interface OpenShiftDto {
  openingAmount: number;
  note?: string;
}

export interface CloseShiftDto {
  closingAmount: number;
  note?: string;
}

@Injectable()
export class ShiftService {
  constructor(private readonly prisma: PrismaService) {}

  async getActiveShift(storeId: string, employeeId: string) {
    return this.prisma.shift.findFirst({
      where: { storeId, employeeId, closedAt: null },
      include: {
        employee: { select: { id: true, fullName: true } },
        orders: {
          select: { id: true, total: true, status: true },
          where: { status: { in: ['completed', 'refunded'] } },
        },
      },
    });
  }

  async open(storeId: string, employeeId: string, dto: OpenShiftDto) {
    // Check if there's already an open shift
    const existing = await this.prisma.shift.findFirst({
      where: { storeId, employeeId, closedAt: null },
    });
    if (existing) {
      throw new BadRequestException('You already have an open shift. Close it first.');
    }

    return this.prisma.shift.create({
      data: {
        storeId,
        employeeId,
        openingAmount: dto.openingAmount,
        note: dto.note,
      },
      include: {
        employee: { select: { id: true, fullName: true } },
      },
    });
  }

  async close(storeId: string, employeeId: string, dto: CloseShiftDto) {
    const shift = await this.prisma.shift.findFirst({
      where: { storeId, employeeId, closedAt: null },
      include: {
        orders: {
          select: { total: true, status: true },
          where: { status: 'completed' },
        },
      },
    });
    if (!shift) {
      throw new NotFoundException('No open shift found');
    }

    // Calculate expected amount = opening + completed orders total
    const ordersTotal = shift.orders.reduce((sum, o) => sum + o.total, 0);
    const expectedAmount = shift.openingAmount + ordersTotal;
    const difference = dto.closingAmount - expectedAmount;

    return this.prisma.shift.update({
      where: { id: shift.id },
      data: {
        closingAmount: dto.closingAmount,
        expectedAmount,
        difference,
        note: dto.note,
        closedAt: new Date(),
      },
      include: {
        employee: { select: { id: true, fullName: true } },
        orders: {
          select: { id: true, total: true, status: true, orderNumber: true },
          where: { status: { in: ['completed', 'refunded'] } },
        },
      },
    });
  }

  async findAll(
    storeId: string,
    query: { page?: number; limit?: number; employeeId?: string },
  ) {
    const page = query.page || 1;
    const limit = query.limit || 20;
    const skip = (page - 1) * limit;

    const where: Record<string, unknown> = { storeId };
    if (query.employeeId) where.employeeId = query.employeeId;

    const [data, total] = await Promise.all([
      this.prisma.shift.findMany({
        where,
        include: {
          employee: { select: { id: true, fullName: true } },
          _count: { select: { orders: true } },
        },
        orderBy: { openedAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.shift.count({ where }),
    ]);

    return {
      data,
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }

  async findOne(storeId: string, id: string) {
    const shift = await this.prisma.shift.findFirst({
      where: { id, storeId },
      include: {
        employee: { select: { id: true, fullName: true } },
        orders: {
          select: {
            id: true,
            orderNumber: true,
            total: true,
            status: true,
            createdAt: true,
          },
          orderBy: { createdAt: 'desc' },
        },
      },
    });
    if (!shift) throw new NotFoundException('Shift not found');
    return shift;
  }
}
