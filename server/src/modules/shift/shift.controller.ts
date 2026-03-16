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

import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

import { OpenShiftDto, CloseShiftDto } from './dto/shift.dto';
import { ShiftService } from './shift.service';

@ApiTags('Shifts')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('shifts')
export class ShiftController {
  constructor(private readonly shiftService: ShiftService) {}

  @Get('active')
  getActiveShift(
    @CurrentUser('storeId') storeId: string,
    @CurrentUser('employeeId') employeeId: string,
  ) {
    return this.shiftService.getActiveShift(storeId, employeeId);
  }

  @Post('open')
  @HttpCode(HttpStatus.CREATED)
  open(
    @CurrentUser('storeId') storeId: string,
    @CurrentUser('employeeId') employeeId: string,
    @Body() dto: OpenShiftDto,
  ) {
    return this.shiftService.open(storeId, employeeId, dto);
  }

  @Post('close')
  @HttpCode(HttpStatus.OK)
  close(
    @CurrentUser('storeId') storeId: string,
    @CurrentUser('employeeId') employeeId: string,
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
