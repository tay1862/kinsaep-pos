import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';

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

  async validate(payload: { sub: string; tenantId: string; role: string }) {
    // Resolve employee record to get storeId and permissions
    const employee = await this.prisma.employee.findFirst({
      where: { userId: payload.sub, tenantId: payload.tenantId, isActive: true },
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
