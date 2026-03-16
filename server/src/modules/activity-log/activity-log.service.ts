import { Injectable } from '@nestjs/common';
import { Request } from 'express';

import { PrismaService } from '../../prisma/prisma.service';

export interface LogActivityParams {
  tenantId: string;
  storeId?: string;
  employeeId?: string;
  action: string;
  entityType?: string;
  entityId?: string;
  details?: Record<string, unknown>;
  req?: Request;
}

@Injectable()
export class ActivityLogService {
  constructor(private readonly prisma: PrismaService) {}

  async log(params: LogActivityParams): Promise<void> {
    try {
      await this.prisma.activityLog.create({
        data: {
          tenantId: params.tenantId,
          storeId: params.storeId,
          employeeId: params.employeeId,
          action: params.action,
          entityType: params.entityType,
          entityId: params.entityId,
          details: params.details ? JSON.parse(JSON.stringify(params.details)) : undefined,
          ip: params.req?.ip || params.req?.headers['x-forwarded-for']?.toString(),
          userAgent: params.req?.headers['user-agent'],
        },
      });
    } catch {
      // Activity logging should never break the main flow
    }
  }

  async findAll(
    tenantId: string,
    query?: { page?: number; limit?: number; action?: string; entityType?: string },
  ) {
    const page = Math.max(1, Number(query?.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(query?.limit) || 50));
    const skip = (page - 1) * limit;

    const where: Record<string, unknown> = { tenantId };
    if (query?.action) where.action = query.action;
    if (query?.entityType) where.entityType = query.entityType;

    const [items, total] = await Promise.all([
      this.prisma.activityLog.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.activityLog.count({ where }),
    ]);

    return {
      data: items,
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }
}
