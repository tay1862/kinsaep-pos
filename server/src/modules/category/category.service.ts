import { Injectable, NotFoundException } from '@nestjs/common';

import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class CategoryService {
  constructor(private readonly prisma: PrismaService) {}

  async create(storeId: string, dto: { name: string; nameLo?: string; nameTh?: string; nameEn?: string; parentId?: string; color?: string; icon?: string; sortOrder?: number }) {
    return this.prisma.category.create({
      data: {
        storeId,
        ...dto,
      },
      include: { children: true },
    });
  }

  async findAll(storeId: string) {
    return this.prisma.category.findMany({
      where: { storeId, parentId: null },
      include: {
        children: {
          orderBy: { sortOrder: 'asc' },
        },
        _count: { select: { products: true } },
      },
      orderBy: { sortOrder: 'asc' },
    });
  }

  async findOne(storeId: string, id: string) {
    const category = await this.prisma.category.findFirst({
      where: { id, storeId },
      include: {
        children: true,
        products: { where: { isActive: true, deletedAt: null }, take: 50 },
      },
    });
    if (!category) throw new NotFoundException('Category not found');
    return category;
  }

  async update(storeId: string, id: string, dto: { name?: string; nameLo?: string; nameTh?: string; nameEn?: string; parentId?: string; color?: string; icon?: string; sortOrder?: number }) {
    await this.findOne(storeId, id);
    return this.prisma.category.update({
      where: { id },
      data: dto,
      include: { children: true },
    });
  }

  async remove(storeId: string, id: string) {
    await this.findOne(storeId, id);
    // Unlink products, then delete
    await this.prisma.product.updateMany({
      where: { categoryId: id },
      data: { categoryId: null },
    });
    return this.prisma.category.delete({ where: { id } });
  }
}
