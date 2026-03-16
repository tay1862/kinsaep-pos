import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  ParseUUIDPipe,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';

import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { PlanLimit, PlanLimitGuard } from '../../common/guards/plan-limit.guard';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

import { CreateProductDto, UpdateProductDto, ProductQueryDto } from './dto/product.dto';
import { ProductService } from './product.service';

@ApiTags('Products')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('products')
export class ProductController {
  constructor(private readonly productService: ProductService) {}

  @Post()
  @UseGuards(PlanLimitGuard)
  @PlanLimit({ entity: 'product' })
  create(
    @CurrentUser('storeId') storeId: string,
    @Body() dto: CreateProductDto,
  ) {
    return this.productService.create(storeId, dto);
  }

  @Get()
  findAll(
    @CurrentUser('storeId') storeId: string,
    @Query() query: ProductQueryDto,
  ) {
    return this.productService.findAll(storeId, query);
  }

  @Get(':id')
  findOne(
    @CurrentUser('storeId') storeId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.productService.findOne(storeId, id);
  }

  @Patch(':id')
  update(
    @CurrentUser('storeId') storeId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateProductDto,
  ) {
    return this.productService.update(storeId, id, dto);
  }

  @Delete(':id')
  remove(
    @CurrentUser('storeId') storeId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.productService.remove(storeId, id);
  }
}
