import { ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthGuard } from '@nestjs/passport';
import { firstValueFrom, isObservable } from 'rxjs';

import { SKIP_TENANT_KEY } from '../../../common/guards/tenant.guard';

@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  constructor(private readonly reflector: Reflector) {
    super();
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const guardResult = super.canActivate(context);
    const authenticated = isObservable(guardResult)
      ? await firstValueFrom(guardResult)
      : await Promise.resolve(guardResult);
    if (!authenticated) return false;

    const skipTenant = this.reflector.getAllAndOverride<boolean>(SKIP_TENANT_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (skipTenant) return true;

    const request = context.switchToHttp().getRequest();
    const user = request.user as { tenantId?: string | null; storeId?: string | null } | undefined;
    if (!user?.tenantId) {
      throw new ForbiddenException('Tenant context is required');
    }
    if (!user?.storeId) {
      throw new ForbiddenException('Store context is required');
    }

    return true;
  }
}
