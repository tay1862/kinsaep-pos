import * as crypto from 'crypto';

import {
  Injectable,
  UnauthorizedException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { v4 as uuidv4 } from 'uuid';

import { PrismaService } from '../../prisma/prisma.service';
import { ActivityLogService } from '../activity-log/activity-log.service';

import { ForgotPasswordDto, LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';

interface TokenContext {
  userId: string;
  tenantId: string;
  role: string;
  storeId: string | null;
}

@Injectable()
export class AuthService {
  private readonly BCRYPT_ROUNDS = 12;

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
    private readonly activityLog: ActivityLogService,
  ) {}

  async register(dto: RegisterDto) {
    // Check if phone already exists
    const existingUser = await this.prisma.user.findUnique({
      where: { phone: dto.phone },
    });
    if (existingUser) {
      throw new ConflictException('Phone number already registered');
    }

    // Check email uniqueness
    if (dto.email) {
      const existingEmail = await this.prisma.user.findUnique({
        where: { email: dto.email },
      });
      if (existingEmail) {
        throw new ConflictException('Email already registered');
      }
    }

    // Hash password
    const passwordHash = await bcrypt.hash(dto.password, this.BCRYPT_ROUNDS);

    // Create tenant + user + store in a transaction
    const slug = this.generateSlug(dto.businessName);
    const schemaName = `tenant_${uuidv4().replace(/-/g, '')}`;

    const result = await this.prisma.$transaction(async (tx) => {
      // Create tenant with pending approval for self-registration
      const tenant = await tx.tenant.create({
        data: {
          name: dto.businessName,
          slug,
          schemaName,
          plan: 'free',
          status: 'pending_approval',
        },
      });

      // Create user
      const user = await tx.user.create({
        data: {
          tenantId: tenant.id,
          fullName: dto.fullName,
          phone: dto.phone,
          email: dto.email,
          passwordHash,
          role: 'owner',
        },
      });

      // Create default store
      const store = await tx.store.create({
        data: {
          tenantId: tenant.id,
          name: dto.storeName,
          businessType: dto.businessType || 'retail',
          currency: dto.currency || 'LAK',
          locale: dto.locale || 'lo',
        },
      });

      // Create employee record for owner
      await tx.employee.create({
        data: {
          userId: user.id,
          tenantId: tenant.id,
          storeId: store.id,
          fullName: user.fullName,
          phone: user.phone,
          role: 'owner',
          permissions: ['*'],
        },
      });

      return { tenant, user, store };
    });

    this.activityLog.log({
      tenantId: result.tenant.id,
      storeId: result.store.id,
      action: 'auth.register',
      entityType: 'User',
      entityId: result.user.id,
    });

    // Return pending status — no tokens until approved
    return {
      status: 'pending_approval',
      message: 'ການລົງທະບຽນສຳເລັດ ກະລຸນາລໍຖ້າການອະນຸມັດ',
      user: {
        id: result.user.id,
        fullName: result.user.fullName,
        phone: result.user.phone,
        role: result.user.role,
      },
      tenant: {
        id: result.tenant.id,
        name: result.tenant.name,
        slug: result.tenant.slug,
      },
    };
  }

  async login(dto: LoginDto) {
    // Find user by phone or email
    const user = await this.prisma.user.findFirst({
      where: dto.phone ? { phone: dto.phone } : { email: dto.email },
      include: {
        tenant: true,
      },
    });

    if (!user || !user.isActive) {
      throw new UnauthorizedException('Invalid credentials');
    }

    if (user.tenant.status === 'pending_approval') {
      throw new UnauthorizedException('ບັນຊີຂອງທ່ານກຳລັງລໍຖ້າການອະນຸມັດ');
    }
    if (user.tenant.status !== 'active') {
      throw new UnauthorizedException('Account is suspended');
    }

    // Verify password
    const isPasswordValid = await bcrypt.compare(dto.password, user.passwordHash);
    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const isSuperAdmin = user.role === 'superadmin';
    let stores: Array<{ id: string; name: string; businessType: string }> = [];
    let selectedStoreId: string | null = null;
    let role = user.role;

    if (isSuperAdmin) {
      stores = await this.prisma.store.findMany({
        where: { tenantId: user.tenantId, isActive: true },
        select: { id: true, name: true, businessType: true },
        orderBy: { createdAt: 'asc' },
      });
      role = 'superadmin';
    } else {
      const assignments = await this.prisma.employee.findMany({
        where: {
          userId: user.id,
          tenantId: user.tenantId,
          isActive: true,
          store: { isActive: true },
        },
        select: {
          storeId: true,
          role: true,
          store: {
            select: { id: true, name: true, businessType: true },
          },
        },
        orderBy: { createdAt: 'asc' },
      });

      if (!assignments.length) {
        throw new UnauthorizedException('No active store access for this account');
      }

      const seenStoreIds = new Set<string>();
      stores = assignments
        .filter((assignment) => {
          if (seenStoreIds.has(assignment.storeId)) return false;
          seenStoreIds.add(assignment.storeId);
          return true;
        })
        .map((assignment) => assignment.store);

      selectedStoreId = stores[0]?.id || null;
      if (!selectedStoreId) {
        throw new UnauthorizedException('No active store available for this account');
      }

      role = assignments.find((assignment) => assignment.storeId === selectedStoreId)?.role || user.role;
    }

    // Generate tokens
    const tokens = await this.issueTokenPair({
      userId: user.id,
      tenantId: user.tenantId,
      role,
      storeId: selectedStoreId,
    });

    this.activityLog.log({
      tenantId: user.tenantId,
      storeId: selectedStoreId || undefined,
      action: 'auth.login',
      entityType: 'User',
      entityId: user.id,
    });

    return {
      user: {
        id: user.id,
        fullName: user.fullName,
        phone: user.phone,
        role: user.role,
      },
      tenant: {
        id: user.tenant.id,
        name: user.tenant.name,
        slug: user.tenant.slug,
      },
      stores,
      selectedStoreId,
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
    };
  }

  async refreshTokens(refreshToken: string) {
    // Find the token
    const tokenHash = this.hashToken(refreshToken);
    const storedToken = await this.prisma.refreshToken.findFirst({
      where: {
        tokenHash,
        expiresAt: { gt: new Date() },
      },
      include: { user: { include: { tenant: true } } },
    });

    if (!storedToken) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    // Delete old token (rotation)
    await this.prisma.refreshToken.delete({
      where: { id: storedToken.id },
    });

    if (storedToken.user.tenant.status !== 'active') {
      throw new UnauthorizedException('Account is suspended');
    }

    const isSuperAdmin = storedToken.user.role === 'superadmin';
    let nextStoreId = isSuperAdmin ? null : storedToken.storeId;
    if (!nextStoreId && !isSuperAdmin) {
      const fallbackStore = await this.prisma.store.findFirst({
        where: { tenantId: storedToken.user.tenantId, isActive: true },
        select: { id: true },
        orderBy: { createdAt: 'asc' },
      });
      if (!fallbackStore) {
        throw new UnauthorizedException('No active store available for this account');
      }
      nextStoreId = fallbackStore.id;
    }

    const role = isSuperAdmin
      ? 'superadmin'
      : await this.resolveRoleForStore(
        storedToken.user.id,
        storedToken.user.tenantId,
        nextStoreId,
        storedToken.user.role,
      );

    // Generate new token pair
    const tokens = await this.issueTokenPair({
      userId: storedToken.user.id,
      tenantId: storedToken.user.tenantId,
      role,
      storeId: nextStoreId,
    });

    return {
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      storeId: nextStoreId,
    };
  }

  async logout(refreshToken: string) {
    const tokenHash = this.hashToken(refreshToken);
    await this.prisma.refreshToken.deleteMany({
      where: { tokenHash },
    });
  }

  async changePassword(userId: string, currentPassword: string, newPassword: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new UnauthorizedException();

    const isValid = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!isValid) throw new BadRequestException('Current password is incorrect');

    const newHash = await bcrypt.hash(newPassword, this.BCRYPT_ROUNDS);
    await this.prisma.user.update({
      where: { id: userId },
      data: { passwordHash: newHash },
    });

    // Revoke all refresh tokens
    await this.prisma.refreshToken.deleteMany({ where: { userId } });
  }

  async requestPasswordReset(dto: ForgotPasswordDto) {
    const genericResponse = {
      message: 'If the account exists, password reset instructions have been generated',
    };

    const user = await this.prisma.user.findFirst({
      where: dto.phone ? { phone: dto.phone } : { email: dto.email },
      include: { tenant: true },
    });

    // Prevent user enumeration
    if (!user || !user.isActive || user.tenant.status !== 'active') {
      return genericResponse;
    }

    const rawToken = uuidv4() + uuidv4();
    const tokenHash = this.hashToken(rawToken);
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

    await this.prisma.$transaction(async (tx) => {
      await tx.passwordResetToken.deleteMany({
        where: { userId: user.id, usedAt: null },
      });

      await tx.passwordResetToken.create({
        data: {
          userId: user.id,
          tokenHash,
          expiresAt,
        },
      });
    });

    this.activityLog.log({
      tenantId: user.tenantId,
      action: 'auth.forgot_password',
      entityType: 'User',
      entityId: user.id,
    });

    if (this.config.get('NODE_ENV') !== 'production') {
      return {
        ...genericResponse,
        resetToken: rawToken,
        expiresAt: expiresAt.toISOString(),
      };
    }

    return genericResponse;
  }

  async resetPassword(token: string, newPassword: string) {
    const tokenHash = this.hashToken(token);
    const resetToken = await this.prisma.passwordResetToken.findFirst({
      where: {
        tokenHash,
        usedAt: null,
        expiresAt: { gt: new Date() },
      },
      include: {
        user: true,
      },
    });

    if (!resetToken) {
      throw new BadRequestException('Reset token is invalid or expired');
    }

    const newHash = await bcrypt.hash(newPassword, this.BCRYPT_ROUNDS);

    await this.prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: resetToken.userId },
        data: { passwordHash: newHash },
      });

      await tx.passwordResetToken.update({
        where: { id: resetToken.id },
        data: { usedAt: new Date() },
      });

      await tx.passwordResetToken.deleteMany({
        where: {
          userId: resetToken.userId,
          id: { not: resetToken.id },
        },
      });

      await tx.refreshToken.deleteMany({
        where: { userId: resetToken.userId },
      });
    });

    this.activityLog.log({
      tenantId: resetToken.user.tenantId,
      action: 'auth.reset_password',
      entityType: 'User',
      entityId: resetToken.userId,
    });

    return { message: 'Password reset successfully' };
  }

  async verifyPin(storeId: string, pin: string) {
    if (!storeId) {
      throw new BadRequestException('Store context is required for PIN verification');
    }

    const employees = await this.prisma.employee.findMany({
      where: { storeId, isActive: true, pinHash: { not: null } },
      select: { id: true, fullName: true, role: true, pinHash: true, userId: true, tenantId: true, permissions: true },
    });

    for (const emp of employees) {
      if (emp.pinHash && await bcrypt.compare(pin, emp.pinHash)) {
        // userId is required for JWT — employees without userId cannot use PIN login
        if (!emp.userId) {
          throw new UnauthorizedException('Employee account not linked to a user');
        }

        const tokens = await this.generateTokens(
          emp.userId,
          emp.tenantId,
          emp.role,
          storeId,
        );

        // Save refresh token so PIN-authenticated sessions can refresh
        await this.saveRefreshToken(emp.userId, storeId, tokens.refreshToken);

        this.activityLog.log({
          tenantId: emp.tenantId,
          storeId,
          employeeId: emp.id,
          action: 'auth.pin_login',
          entityType: 'Employee',
          entityId: emp.id,
        });

        return {
          employee: {
            id: emp.id,
            fullName: emp.fullName,
            role: emp.role,
          },
          accessToken: tokens.accessToken,
          refreshToken: tokens.refreshToken,
          storeId,
        };
      }
    }

    throw new UnauthorizedException('Invalid PIN');
  }

  // ── Private Helpers ──

  async issueTokenPair(context: TokenContext) {
    const tokens = await this.generateTokens(
      context.userId,
      context.tenantId,
      context.role,
      context.storeId,
    );
    await this.saveRefreshToken(context.userId, context.storeId, tokens.refreshToken);
    return tokens;
  }

  private async resolveRoleForStore(
    userId: string,
    tenantId: string,
    storeId: string | null,
    fallbackRole: string,
  ): Promise<string> {
    if (!storeId) {
      return fallbackRole;
    }

    const employee = await this.prisma.employee.findFirst({
      where: { userId, tenantId, storeId, isActive: true },
      select: { role: true },
    });

    if (!employee) {
      throw new UnauthorizedException('No employee access for selected store');
    }

    return employee.role;
  }

  private async generateTokens(
    userId: string,
    tenantId: string,
    role: string,
    storeId: string | null,
  ) {
    const jti = uuidv4();
    const accessToken = this.jwtService.sign({
      sub: userId,
      tenantId,
      storeId,
      role,
      jti,
    });

    const refreshToken = uuidv4() + uuidv4();

    return { accessToken, refreshToken };
  }

  private async saveRefreshToken(userId: string, storeId: string | null, token: string) {
    const tokenHash = this.hashToken(token);
    const expiresIn = this.config.get('JWT_REFRESH_EXPIRES_IN', '30d');
    const days = parseInt(expiresIn) || 30;
    const expiresAt = new Date(Date.now() + days * 24 * 60 * 60 * 1000);

    await this.prisma.refreshToken.create({
      data: {
        userId,
        storeId,
        tokenHash,
        expiresAt,
      },
    });
  }

  private hashToken(token: string): string {
    return crypto.createHash('sha256').update(token).digest('hex');
  }

  private generateSlug(name: string): string {
    return (
      name
        .toLowerCase()
        .replace(/[^\w\s-]/g, '')
        .replace(/\s+/g, '-')
        .replace(/-+/g, '-')
        .trim() +
      '-' +
      Math.random().toString(36).substring(2, 6)
    );
  }
}
