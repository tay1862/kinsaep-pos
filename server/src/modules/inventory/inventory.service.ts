import { Injectable, NotFoundException } from '@nestjs/common';
import { IsString, IsOptional, IsNumber, IsUUID, Min } from 'class-validator';

import { PrismaService } from '../../prisma/prisma.service';

export class AdjustInventoryDto {
  @IsUUID()
  productId: string;

  @IsOptional()
  @IsUUID()
  variantId?: string;

  @IsNumber()
  quantity: number;

  @IsOptional()
  @IsString()
  reason?: string;
}

export class UpdateThresholdDto {
  @IsNumber()
  @Min(0)
  lowStockThreshold: number;
}

export class SetQuantityDto {
  @IsNumber()
  @Min(0)
  quantity: number;
}

@Injectable()
export class InventoryService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(storeId: string) {
    return this.prisma.inventory.findMany({
      where: { storeId },
      include: {
        product: { select: { id: true, name: true, nameLo: true, sku: true, price: true, trackInventory: true } },
        variant: { select: { id: true, name: true, sku: true } },
      },
      orderBy: { product: { name: 'asc' } },
    });
  }

  async getLowStock(storeId: string) {
    const items = await this.prisma.inventory.findMany({
      where: {
        storeId,
        lowStockThreshold: { not: null },
      },
      include: {
        product: { select: { id: true, name: true, nameLo: true, sku: true, trackInventory: true } },
        variant: { select: { id: true, name: true, sku: true } },
      },
    });

    return items.filter((i) => i.lowStockThreshold !== null && i.quantity <= i.lowStockThreshold);
  }

  async adjust(storeId: string, dto: AdjustInventoryDto) {
    const inv = await this.prisma.inventory.findFirst({
      where: {
        productId: dto.productId,
        variantId: dto.variantId || null,
        storeId,
      },
    });

    if (!inv) {
      // Create inventory record if it doesn't exist
      return this.prisma.inventory.create({
        data: {
          productId: dto.productId,
          variantId: dto.variantId || null,
          storeId,
          quantity: dto.quantity,
        },
      });
    }

    return this.prisma.inventory.update({
      where: { id: inv.id },
      data: { quantity: { increment: dto.quantity } },
    });
  }

  async setQuantity(storeId: string, id: string, quantity: number) {
    const inv = await this.prisma.inventory.findFirst({ where: { id, storeId } });
    if (!inv) throw new NotFoundException('Inventory record not found');

    return this.prisma.inventory.update({
      where: { id },
      data: { quantity },
    });
  }

  async updateThreshold(storeId: string, id: string, dto: UpdateThresholdDto) {
    const inv = await this.prisma.inventory.findFirst({ where: { id, storeId } });
    if (!inv) throw new NotFoundException('Inventory record not found');

    return this.prisma.inventory.update({
      where: { id },
      data: { lowStockThreshold: dto.lowStockThreshold },
    });
  }

  async getSummary(storeId: string) {
    const [total, outOfStock, lowStockItems] = await Promise.all([
      this.prisma.inventory.count({ where: { storeId } }),
      this.prisma.inventory.count({
        where: { storeId, quantity: { lte: 0 } },
      }),
      this.getLowStock(storeId),
    ]);

    return {
      totalItems: total,
      lowStockCount: lowStockItems.length,
      outOfStockCount: outOfStock,
    };
  }
}
