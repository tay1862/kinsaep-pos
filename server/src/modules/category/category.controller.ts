import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  UseGuards,
  ParseUUIDPipe,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';

import { CategoryService } from './category.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@ApiTags('Categories')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('categories')
export class CategoryController {
  constructor(private readonly categoryService: CategoryService) {}

  @Post()
  create(
    @CurrentUser('storeId') storeId: string,
    @Body() dto: { name: string; nameLo?: string; nameTh?: string; nameEn?: string; parentId?: string; color?: string; icon?: string; sortOrder?: number },
  ) {
    return this.categoryService.create(storeId, dto);
  }

  @Get()
  findAll(@CurrentUser('storeId') storeId: string) {
    return this.categoryService.findAll(storeId);
  }

  @Get(':id')
  findOne(
    @CurrentUser('storeId') storeId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.categoryService.findOne(storeId, id);
  }

  @Patch(':id')
  update(
    @CurrentUser('storeId') storeId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: { name?: string; nameLo?: string; nameTh?: string; nameEn?: string; parentId?: string; color?: string; icon?: string; sortOrder?: number },
  ) {
    return this.categoryService.update(storeId, id, dto);
  }

  @Delete(':id')
  remove(
    @CurrentUser('storeId') storeId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.categoryService.remove(storeId, id);
  }
}
