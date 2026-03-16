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
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';

import { SuperAdminGuard } from '../../common/guards/superadmin.guard';
import { SkipTenant } from '../../common/guards/tenant.guard';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

import { AdminService } from './admin.service';
import {
  ActivityLogsQueryDto,
  CreateTenantDto,
  TenantListQueryDto,
  UpdateTenantDto,
  UpdateTenantPlanDto,
} from './dto/admin-tenant.dto';

@ApiTags('Admin')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, SuperAdminGuard)
@SkipTenant()
@Controller('admin')
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get('stats')
  getStats() {
    return this.adminService.getSystemStats();
  }

  @Get('tenants')
  findAllTenants(@Query() query: TenantListQueryDto) {
    return this.adminService.findAllTenants(query);
  }

  @Get('tenants/:id')
  findTenant(@Param('id', ParseUUIDPipe) id: string) {
    return this.adminService.findTenantById(id);
  }

  @Post('tenants')
  createTenant(@Body() dto: CreateTenantDto) {
    return this.adminService.createTenant(dto);
  }

  @Patch('tenants/:id')
  updateTenant(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateTenantDto,
  ) {
    return this.adminService.updateTenant(id, dto);
  }

  @Patch('tenants/:id/plan')
  updateTenantPlan(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateTenantPlanDto,
  ) {
    return this.adminService.updateTenantPlan(id, dto.plan);
  }

  @Delete('tenants/:id')
  @HttpCode(HttpStatus.OK)
  deleteTenant(@Param('id', ParseUUIDPipe) id: string) {
    return this.adminService.deleteTenant(id);
  }

  @Post('tenants/:id/approve')
  @HttpCode(HttpStatus.OK)
  approveTenant(@Param('id', ParseUUIDPipe) id: string) {
    return this.adminService.approveTenant(id);
  }

  @Post('tenants/:id/reject')
  @HttpCode(HttpStatus.OK)
  rejectTenant(@Param('id', ParseUUIDPipe) id: string) {
    return this.adminService.rejectTenant(id);
  }

  @Get('activity-logs')
  getActivityLogs(@Query() query: ActivityLogsQueryDto) {
    return this.adminService.getActivityLogs(query);
  }
}
