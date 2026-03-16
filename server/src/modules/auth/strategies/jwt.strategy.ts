import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';

import { PrismaService } from '../../../prisma/prisma.service';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    config: ConfigService,
    private readonly prisma: PrismaService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: config.get('JWT_SECRET', 'dev-secret-change-me'),
    });
  }

  async validate(payload: { sub: string; tenantId: string; storeId?: string | null; role: string }) {
    // Superadmin bypasses employee lookup — operates across all tenants
    if (payload.role === 'superadmin') {
      return {
        userId: payload.sub,
        employeeId: null,
        tenantId: null,
        storeId: null,
        role: 'superadmin',
        permissions: ['*'],
      };
    }

    if (!payload.storeId) {
      throw new UnauthorizedException('Store context is missing in token');
    }

    // Resolve employee record for the exact store in token payload
    const employee = await this.prisma.employee.findFirst({
      where: {
        userId: payload.sub,
        tenantId: payload.tenantId,
        storeId: payload.storeId,
        isActive: true,
      },
      select: { id: true, storeId: true, role: true, permissions: true },
    });

    if (!employee) {
      throw new UnauthorizedException('Employee record not found');
    }

    return {
      userId: payload.sub,
      employeeId: employee.id,
      tenantId: payload.tenantId,
      storeId: employee.storeId,
      role: employee.role,
      permissions: employee.permissions,
    };
  }
}
