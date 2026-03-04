import {
  Controller,
  Get,
  Post,
  Patch,
  Body,
  Param,
  UseGuards,
  ParseUUIDPipe,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';

import { InventoryService, AdjustInventoryDto, UpdateThresholdDto } from './inventory.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@ApiTags('Inventory')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('inventory')
export class InventoryController {
  constructor(private readonly inventoryService: InventoryService) {}

  @Get()
  findAll(@CurrentUser('storeId') storeId: string) {
    return this.inventoryService.findAll(storeId);
  }

  @Get('low-stock')
  getLowStock(@CurrentUser('storeId') storeId: string) {
    return this.inventoryService.getLowStock(storeId);
  }

  @Get('summary')
  getSummary(@CurrentUser('storeId') storeId: string) {
    return this.inventoryService.getSummary(storeId);
  }

  @Post('adjust')
  adjust(
    @CurrentUser('storeId') storeId: string,
    @Body() dto: AdjustInventoryDto,
  ) {
    return this.inventoryService.adjust(storeId, dto);
  }

  @Patch(':id/quantity')
  setQuantity(
    @CurrentUser('storeId') storeId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body('quantity') quantity: number,
  ) {
    return this.inventoryService.setQuantity(storeId, id, quantity);
  }

  @Patch(':id/threshold')
  updateThreshold(
    @CurrentUser('storeId') storeId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateThresholdDto,
  ) {
    return this.inventoryService.updateThreshold(storeId, id, dto);
  }
}
