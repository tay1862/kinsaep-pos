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

  @Get('top-products')
  getTopProducts(
    @CurrentUser('storeId') storeId: string,
    @Query('days') days?: number,
    @Query('limit') limit?: number,
  ) {
    return this.dashboardService.getTopProducts(storeId, days || 30, limit || 10);
  }

  @Get('payment-methods')
  getPaymentMethodStats(
    @CurrentUser('storeId') storeId: string,
    @Query('days') days?: number,
  ) {
    return this.dashboardService.getPaymentMethodStats(storeId, days || 30);
  }

  @Get('hourly-sales')
  getHourlySales(
    @CurrentUser('storeId') storeId: string,
    @Query('date') date?: string,
  ) {
    return this.dashboardService.getHourlySales(storeId, date);
  }
}
