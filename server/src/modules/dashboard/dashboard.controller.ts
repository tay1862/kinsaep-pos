import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';

import { DashboardService } from './dashboard.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@ApiTags('Dashboard')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('dashboard')
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get('stats')
  getStats(
    @CurrentUser('storeId') storeId: string,
    @CurrentUser('tenantId') tenantId: string,
  ) {
    return this.dashboardService.getStats(storeId, tenantId);
  }

  @Get('sales-summary')
  getSalesSummary(
    @CurrentUser('storeId') storeId: string,
    @Query('days') days?: number,
  ) {
    return this.dashboardService.getSalesSummary(storeId, days || 7);
  }
}
