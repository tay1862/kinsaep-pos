import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';

import { PrismaService } from '../../prisma/prisma.service';

export interface CreateEmployeeDto {
  fullName: string;
  phone?: string;
  email?: string;
  role?: string;
  pin?: string;
}

export interface UpdateEmployeeDto {
  fullName?: string;
  phone?: string;
  email?: string;
  role?: string;
  pin?: string;
  isActive?: boolean;
}

@Injectable()
export class EmployeeService {
  constructor(private readonly prisma: PrismaService) {}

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
      const pinHash = await bcrypt.hash(dto.pin, 10);
      // Check uniqueness
      const existing = await this.prisma.employee.findFirst({
        where: { storeId, pinHash },
      });
      if (existing) throw new ConflictException('PIN already in use');
      data.pinHash = pinHash;
    }

    return this.prisma.employee.create({ data: data as any });
  }

  async update(storeId: string, id: string, dto: UpdateEmployeeDto) {
    await this.findOne(storeId, id);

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
      data.pinHash = await bcrypt.hash(dto.pin, 10);
    }

    return this.prisma.employee.update({
      where: { id },
      data: data as any,
    });
  }

  async remove(storeId: string, id: string) {
    await this.findOne(storeId, id);
    return this.prisma.employee.delete({ where: { id } });
  }
}
