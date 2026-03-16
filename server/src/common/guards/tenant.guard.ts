import { Injectable, CanActivate, ExecutionContext, ForbiddenException, SetMetadata } from '@nestjs/common';
import { Reflector } from '@nestjs/core';

export const SKIP_TENANT_KEY = 'skipTenant';
export const SkipTenant = () => SetMetadata(SKIP_TENANT_KEY, true);

/**
 * TenantGuard ensures that the authenticated user has a valid tenantId.
 * Registered globally — silently passes on unauthenticated routes.
 * Use @SkipTenant() to opt out on specific authenticated routes.
 */
@Injectable()
export class TenantGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    // Skip if route is marked with @SkipTenant()
    const skip = this.reflector.getAllAndOverride<boolean>(SKIP_TENANT_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (skip) return true;

    const request = context.switchToHttp().getRequest();
    const user = request.user;

    // No user = unauthenticated route (health, auth) — pass through
    if (!user) return true;

    if (!user.tenantId) {
      throw new ForbiddenException('Tenant context is required');
    }

    return true;
  }
}
