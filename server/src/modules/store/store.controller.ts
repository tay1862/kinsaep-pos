import { Controller, Get, Post, Patch, Body, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';

import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { RolesGuard } from '../../common/guards/roles.guard';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

import { UpdateStoreSettingsDto } from './dto/store-settings.dto';
import { StoreService } from './store.service';

@ApiTags('Stores')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('stores')
export class StoreController {
  constructor(private readonly storeService: StoreService) {}

  @Get()
  findAll(@CurrentUser('tenantId') tenantId: string) {
    return this.storeService.findAllByTenant(tenantId);
  }

  @Post('switch')
  switchStore(
    @CurrentUser('userId') userId: string,
    @CurrentUser('tenantId') tenantId: string,
    @CurrentUser('role') role: string,
    @Body('storeId') storeId: string,
  ) {
    return this.storeService.switchStore(userId, tenantId, role, storeId);
  }

  @Get('settings')
  getSettings(
    @CurrentUser('storeId') storeId: string,
    @CurrentUser('tenantId') tenantId: string,
  ) {
    return this.storeService.getSettings(storeId, tenantId);
  }

  @Patch('settings')
  @UseGuards(RolesGuard)
  @Roles('owner', 'manager')
  updateSettings(
    @CurrentUser('storeId') storeId: string,
    @CurrentUser('tenantId') tenantId: string,
    @Body() dto: UpdateStoreSettingsDto,
  ) {
    return this.storeService.updateSettings(storeId, tenantId, dto);
  }
}
