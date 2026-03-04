import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  UseGuards,
  ParseUUIDPipe,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';

import { ShiftService, OpenShiftDto, CloseShiftDto } from './shift.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@ApiTags('Shifts')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('shifts')
export class ShiftController {
  constructor(private readonly shiftService: ShiftService) {}

  @Get('active')
  getActiveShift(
    @CurrentUser('storeId') storeId: string,
    @CurrentUser('userId') employeeId: string,
  ) {
    return this.shiftService.getActiveShift(storeId, employeeId);
  }

  @Post('open')
  @HttpCode(HttpStatus.CREATED)
  open(
    @CurrentUser('storeId') storeId: string,
    @CurrentUser('userId') employeeId: string,
    @Body() dto: OpenShiftDto,
  ) {
    return this.shiftService.open(storeId, employeeId, dto);
  }

  @Post('close')
  @HttpCode(HttpStatus.OK)
  close(
    @CurrentUser('storeId') storeId: string,
    @CurrentUser('userId') employeeId: string,
    @Body() dto: CloseShiftDto,
  ) {
    return this.shiftService.close(storeId, employeeId, dto);
  }

  @Get()
  findAll(
    @CurrentUser('storeId') storeId: string,
    @Query() query: { page?: number; limit?: number; employeeId?: string },
  ) {
    return this.shiftService.findAll(storeId, query);
  }

  @Get(':id')
  findOne(
    @CurrentUser('storeId') storeId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.shiftService.findOne(storeId, id);
  }
}
