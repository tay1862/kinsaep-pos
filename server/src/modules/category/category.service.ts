import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';

import { PrismaService } from '../../prisma/prisma.service';

import { CreateCategoryDto, UpdateCategoryDto } from './dto/category.dto';

@Injectable()
export class CategoryService {
  constructor(private readonly prisma: PrismaService) {}

  async create(storeId: string, dto: CreateCategoryDto) {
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

  async update(storeId: string, id: string, dto: UpdateCategoryDto) {
    // Prevent self-referencing parent
    if ((dto as any).parentId === id) {
      throw new BadRequestException('Category cannot be its own parent');
    }
    await this.findOne(storeId, id);
    return this.prisma.category.update({
      where: { id },
      data: dto,
      include: { children: true },
    });
  }

  async remove(storeId: string, id: string) {
    await this.findOne(storeId, id);
    // Reparent children, unlink products, then delete — all in a transaction
    return this.prisma.$transaction(async (tx) => {
      await tx.category.updateMany({
        where: { parentId: id },
        data: { parentId: null },
      });
      await tx.product.updateMany({
        where: { categoryId: id },
        data: { categoryId: null },
      });
      return tx.category.delete({ where: { id } });
    });
  }
}
