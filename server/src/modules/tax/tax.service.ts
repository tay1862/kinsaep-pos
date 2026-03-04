import { Injectable, NotFoundException } from '@nestjs/common';

import { PrismaService } from '../../prisma/prisma.service';

export interface CreateTaxDto {
  name: string;
  rate: number;
  isDefault?: boolean;
}

export interface UpdateTaxDto {
  name?: string;
  rate?: number;
  isDefault?: boolean;
  isActive?: boolean;
}

@Injectable()
export class TaxService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(storeId: string) {
    return this.prisma.tax.findMany({
      where: { storeId },
      orderBy: { createdAt: 'asc' },
    });
  }

  async create(storeId: string, dto: CreateTaxDto) {
    return this.prisma.tax.create({
      data: {
        storeId,
        name: dto.name,
        rate: dto.rate,
        isDefault: dto.isDefault ?? false,
      },
    });
  }

  async update(storeId: string, id: string, dto: UpdateTaxDto) {
    const tax = await this.prisma.tax.findFirst({ where: { id, storeId } });
    if (!tax) throw new NotFoundException('Tax not found');

    return this.prisma.tax.update({
      where: { id },
      data: dto,
    });
  }

  async remove(storeId: string, id: string) {
    const tax = await this.prisma.tax.findFirst({ where: { id, storeId } });
    if (!tax) throw new NotFoundException('Tax not found');

    return this.prisma.tax.delete({ where: { id } });
  }
}
