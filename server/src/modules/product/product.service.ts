import { Injectable, NotFoundException } from '@nestjs/common';

import { PrismaService } from '../../prisma/prisma.service';

import { CreateProductDto, UpdateProductDto, ProductQueryDto } from './dto/product.dto';

@Injectable()
export class ProductService {
  constructor(private readonly prisma: PrismaService) {}

  async create(storeId: string, dto: CreateProductDto) {
    return this.prisma.$transaction(async (tx) => {
      const product = await tx.product.create({
        data: {
          storeId,
          name: dto.name,
          nameLo: dto.nameLo,
          nameTh: dto.nameTh,
          nameEn: dto.nameEn,
          categoryId: dto.categoryId,
          sku: dto.sku,
          barcode: dto.barcode,
          type: dto.type || 'standard',
          price: dto.price,
          costPrice: dto.costPrice,
          taxId: dto.taxId,
          taxInclusive: dto.taxInclusive ?? false,
          trackInventory: dto.trackInventory ?? true,
          soldBy: dto.soldBy || 'each',
          hasVariants: dto.hasVariants ?? false,
          variants: dto.variants
            ? {
                create: dto.variants.map((v) => ({
                  name: v.name,
                  sku: v.sku,
                  barcode: v.barcode,
                  price: v.price,
                  costPrice: v.costPrice,
                })),
              }
            : undefined,
        },
        include: {
          category: true,
          variants: true,
          tax: true,
        },
      });

      // Create inventory record if tracking (inside transaction)
      if (product.trackInventory) {
        if (product.hasVariants && product.variants.length > 0) {
          await tx.inventory.createMany({
            data: product.variants.map((v) => ({
              productId: product.id,
              variantId: v.id,
              storeId,
              quantity: 0,
            })),
          });
        } else {
          await tx.inventory.create({
            data: {
              productId: product.id,
              storeId,
              quantity: 0,
            },
          });
        }
      }

      return product;
    });
  }

  async findAll(storeId: string, query: ProductQueryDto) {
    const page = query.page || 1;
    const limit = query.limit || 20;
    const skip = (page - 1) * limit;

    const where: Record<string, unknown> = {
      storeId,
      deletedAt: null,
    };

    if (query.categoryId) where.categoryId = query.categoryId;
    if (query.isActive !== undefined) where.isActive = query.isActive;
    if (query.search) {
      where.OR = [
        { name: { contains: query.search, mode: 'insensitive' } },
        { sku: { contains: query.search, mode: 'insensitive' } },
        { barcode: { contains: query.search, mode: 'insensitive' } },
      ];
    }

    const orderBy: Record<string, string> = {};
    orderBy[query.sort || 'createdAt'] = query.order || 'desc';

    const [data, total] = await Promise.all([
      this.prisma.product.findMany({
        where,
        include: {
          category: { select: { id: true, name: true, color: true } },
          variants: true,
          inventory: true,
        },
        orderBy,
        skip,
        take: limit,
      }),
      this.prisma.product.count({ where }),
    ]);

    return {
      data,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findOne(storeId: string, id: string) {
    const product = await this.prisma.product.findFirst({
      where: { id, storeId, deletedAt: null },
      include: {
        category: true,
        variants: true,
        tax: true,
        inventory: true,
      },
    });

    if (!product) throw new NotFoundException('Product not found');
    return product;
  }

  async update(storeId: string, id: string, dto: UpdateProductDto) {
    await this.findOne(storeId, id);

    return this.prisma.product.update({
      where: { id },
      data: {
        ...dto,
      },
      include: {
        category: true,
        variants: true,
        tax: true,
      },
    });
  }

  async remove(storeId: string, id: string) {
    await this.findOne(storeId, id);

    // Soft delete
    return this.prisma.product.update({
      where: { id },
      data: { deletedAt: new Date(), isActive: false },
    });
  }
}
