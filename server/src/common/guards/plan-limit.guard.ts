import { Injectable, CanActivate, ExecutionContext, ForbiddenException, SetMetadata } from '@nestjs/common';
import { Reflector } from '@nestjs/core';

import { PrismaService } from '../../prisma/prisma.service';

export const PLAN_LIMIT_KEY = 'planLimit';

export interface PlanLimitConfig {
  entity: 'store' | 'product' | 'employee';
}

export const PlanLimit = (config: PlanLimitConfig) => SetMetadata(PLAN_LIMIT_KEY, config);

// Plan limits per tier
const PLAN_LIMITS: Record<string, Record<string, number>> = {
  free: { store: 1, product: 50, employee: 3 },
  starter: { store: 2, product: 500, employee: 10 },
  pro: { store: 5, product: 5000, employee: 50 },
  enterprise: { store: 999, product: 99999, employee: 9999 },
};

@Injectable()
export class PlanLimitGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const config = this.reflector.getAllAndOverride<PlanLimitConfig>(PLAN_LIMIT_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!config) return true;

    const request = context.switchToHttp().getRequest();
    const user = request.user;
    if (!user?.tenantId) return true;

    const tenant = await this.prisma.tenant.findUnique({
      where: { id: user.tenantId },
      select: { plan: true },
    });

    const tenantPlan = tenant?.plan || 'free';
    const plan = tenantPlan === 'professional' ? 'pro' : tenantPlan;
    const limits = PLAN_LIMITS[plan] || PLAN_LIMITS.free;
    const maxAllowed = limits[config.entity] || 0;

    let currentCount = 0;
    switch (config.entity) {
      case 'store':
        currentCount = await this.prisma.store.count({ where: { tenantId: user.tenantId, isActive: true } });
        break;
      case 'product':
        currentCount = await this.prisma.product.count({ where: { storeId: user.storeId, deletedAt: null } });
        break;
      case 'employee':
        currentCount = await this.prisma.employee.count({ where: { storeId: user.storeId, isActive: true } });
        break;
    }

    if (currentCount >= maxAllowed) {
      throw new ForbiddenException(
        `Plan limit reached: ${plan} plan allows max ${maxAllowed} ${config.entity}(s). ` +
        `Please upgrade your plan.`,
      );
    }

    return true;
  }
}
