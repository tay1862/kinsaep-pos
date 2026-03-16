import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';

import { PrismaService } from '../../prisma/prisma.service';
import { ActivityLogService } from '../activity-log/activity-log.service';

import { OpenShiftDto, CloseShiftDto } from './dto/shift.dto';

@Injectable()
export class ShiftService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly activityLog: ActivityLogService,
  ) {}

  async getActiveShift(storeId: string, employeeId: string) {
    const shift = await this.prisma.shift.findFirst({
      where: { storeId, employeeId, closedAt: null },
      include: {
        employee: { select: { id: true, fullName: true } },
        orders: {
          select: { id: true, total: true, status: true },
          where: { status: 'completed' },
        },
      },
    });

    if (!shift) return null;

    const completedSalesTotal = shift.orders.reduce((sum, order) => sum + Number(order.total), 0);
    return {
      ...shift,
      completedOrders: shift.orders.length,
      completedSalesTotal,
    };
  }

  async open(storeId: string, employeeId: string, dto: OpenShiftDto) {
    // Check if there's already an open shift
    const existing = await this.prisma.shift.findFirst({
      where: { storeId, employeeId, closedAt: null },
    });
    if (existing) {
      throw new BadRequestException('You already have an open shift. Close it first.');
    }

    const shift = await this.prisma.shift.create({
      data: {
        storeId,
        employeeId,
        openingAmount: dto.openingAmount,
        note: dto.note,
      },
      include: {
        employee: { select: { id: true, fullName: true, tenantId: true } },
      },
    });

    this.activityLog.log({
      tenantId: shift.employee?.tenantId || storeId,
      storeId,
      employeeId,
      action: 'shift.open',
      entityType: 'Shift',
      entityId: shift.id,
      details: { openingAmount: dto.openingAmount },
    });

    return shift;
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
    const ordersTotal = shift.orders.reduce((sum, o) => sum + Number(o.total), 0);
    const expectedAmount = Number(shift.openingAmount) + ordersTotal;
    const difference = dto.closingAmount - expectedAmount;

    const updated = await this.prisma.shift.update({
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

    const emp = await this.prisma.employee.findFirst({
      where: { id: employeeId },
      select: { tenantId: true },
    });

    this.activityLog.log({
      tenantId: emp?.tenantId || storeId,
      storeId,
      employeeId,
      action: 'shift.close',
      entityType: 'Shift',
      entityId: shift.id,
      details: { closingAmount: dto.closingAmount, expectedAmount, difference },
    });

    return updated;
  }

  async findAll(
    storeId: string,
    query: { page?: number; limit?: number; employeeId?: string },
  ) {
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(query.limit) || 20));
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

    const shiftIds = data.map((shift) => shift.id);
    const salesByShift = shiftIds.length
      ? await this.prisma.order.groupBy({
        by: ['shiftId'],
        where: {
          shiftId: { in: shiftIds },
          status: 'completed',
        },
        _sum: { total: true },
        _count: { _all: true },
      })
      : [];

    const salesMap = new Map(
      salesByShift.map((row) => [
        row.shiftId,
        {
          completedSalesTotal: Number(row._sum.total || 0),
          completedOrders: row._count._all,
        },
      ]),
    );

    const enrichedData = data.map((shift) => {
      const summary = salesMap.get(shift.id);
      return {
        ...shift,
        completedSalesTotal: summary?.completedSalesTotal || 0,
        completedOrders: summary?.completedOrders || 0,
      };
    });

    return {
      data: enrichedData,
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

    const completedOrders = shift.orders.filter((order) => order.status === 'completed');
    const completedSalesTotal = completedOrders.reduce((sum, order) => sum + Number(order.total), 0);

    return {
      ...shift,
      completedOrders: completedOrders.length,
      completedSalesTotal,
    };
  }
}
