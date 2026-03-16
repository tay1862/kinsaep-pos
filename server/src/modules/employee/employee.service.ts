import { Injectable, NotFoundException, ConflictException, BadRequestException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';

import { PrismaService } from '../../prisma/prisma.service';
import { ActivityLogService } from '../activity-log/activity-log.service';

import { CreateEmployeeDto, UpdateEmployeeDto } from './dto/employee.dto';

@Injectable()
export class EmployeeService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly activityLog: ActivityLogService,
  ) {}

  async findAll(storeId: string) {
    return this.prisma.employee.findMany({
      where: { storeId },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        fullName: true,
        phone: true,
        email: true,
        role: true,
        isActive: true,
        createdAt: true,
        _count: { select: { orders: true, shifts: true } },
      },
    });
  }

  async findOne(storeId: string, id: string) {
    const emp = await this.prisma.employee.findFirst({
      where: { id, storeId },
      include: {
        _count: { select: { orders: true, shifts: true } },
      },
    });
    if (!emp) throw new NotFoundException('Employee not found');
    return emp;
  }

  async create(storeId: string, tenantId: string, dto: CreateEmployeeDto) {
    if (dto.password && !dto.phone) {
      throw new BadRequestException('Phone is required when creating login credentials');
    }

    const data: Record<string, unknown> = {
      storeId,
      tenantId,
      fullName: dto.fullName,
      phone: dto.phone,
      email: dto.email,
      role: dto.role || 'cashier',
      permissions: dto.role === 'owner' ? ['*'] : [],
    };

    if (dto.pin) {
      // Check PIN uniqueness by comparing against all existing PINs in the store
      const employees = await this.prisma.employee.findMany({
        where: { storeId, pinHash: { not: null } },
        select: { id: true, pinHash: true },
      });
      for (const emp of employees) {
        if (emp.pinHash && await bcrypt.compare(dto.pin, emp.pinHash)) {
          throw new ConflictException('PIN already in use');
        }
      }
      data.pinHash = await bcrypt.hash(dto.pin, 10);
    }

    let loginUserId: string | null = null;
    if (dto.password) {
      const existingPhone = await this.prisma.user.findUnique({
        where: { phone: dto.phone as string },
      });
      if (existingPhone) {
        throw new ConflictException('Phone number already registered');
      }

      if (dto.email) {
        const existingEmail = await this.prisma.user.findUnique({
          where: { email: dto.email },
        });
        if (existingEmail) {
          throw new ConflictException('Email already registered');
        }
      }

      const passwordHash = await bcrypt.hash(dto.password, 12);
      const user = await this.prisma.user.create({
        data: {
          tenantId,
          fullName: dto.fullName,
          phone: dto.phone as string,
          email: dto.email,
          passwordHash,
          role: dto.role || 'cashier',
          isActive: true,
        },
      });
      loginUserId = user.id;
      data.userId = user.id;
    }

    const employee = await this.prisma.employee.create({ data: data as any });

    this.activityLog.log({
      tenantId,
      storeId,
      action: 'employee.create',
      entityType: 'Employee',
      entityId: employee.id,
      details: { fullName: dto.fullName, role: dto.role || 'cashier', hasLogin: !!loginUserId },
    });

    return employee;
  }

  async update(storeId: string, id: string, dto: UpdateEmployeeDto) {
    const existingEmployee = await this.findOne(storeId, id);

    const data: Record<string, unknown> = {};
    if (dto.fullName !== undefined) data.fullName = dto.fullName;
    if (dto.phone !== undefined) data.phone = dto.phone;
    if (dto.email !== undefined) data.email = dto.email;
    if (dto.role !== undefined) {
      data.role = dto.role;
      data.permissions = dto.role === 'owner' ? ['*'] : [];
    }
    if (dto.isActive !== undefined) data.isActive = dto.isActive;

    if (dto.pin) {
      // Check PIN uniqueness on update
      const employees = await this.prisma.employee.findMany({
        where: { storeId, pinHash: { not: null }, id: { not: id } },
        select: { id: true, pinHash: true },
      });
      for (const emp of employees) {
        if (emp.pinHash && await bcrypt.compare(dto.pin, emp.pinHash)) {
          throw new ConflictException('PIN already in use');
        }
      }
      data.pinHash = await bcrypt.hash(dto.pin, 10);
    }

    const employee = await this.prisma.employee.update({
      where: { id },
      data: data as any,
    });

    if (existingEmployee.userId) {
      const userData: Record<string, unknown> = {};
      if (dto.fullName !== undefined) userData.fullName = dto.fullName;
      if (dto.phone !== undefined) userData.phone = dto.phone;
      if (dto.email !== undefined) userData.email = dto.email;
      if (dto.role !== undefined) userData.role = dto.role;
      if (dto.isActive !== undefined) userData.isActive = dto.isActive;

      if (Object.keys(userData).length > 0) {
        await this.prisma.user.update({
          where: { id: existingEmployee.userId },
          data: userData as any,
        });
      }
    }

    this.activityLog.log({
      tenantId: employee.tenantId,
      storeId,
      action: 'employee.update',
      entityType: 'Employee',
      entityId: id,
    });

    return employee;
  }

  async remove(storeId: string, id: string) {
    const employee = await this.findOne(storeId, id);
    await this.prisma.employee.delete({ where: { id } });

    this.activityLog.log({
      tenantId: employee.tenantId,
      storeId,
      action: 'employee.delete',
      entityType: 'Employee',
      entityId: id,
      details: { fullName: employee.fullName },
    });

    return employee;
  }
}
