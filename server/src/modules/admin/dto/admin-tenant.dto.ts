import { Type } from 'class-transformer';
import { IsEmail, IsIn, IsInt, IsOptional, IsString, IsUUID, Max, Min, MinLength } from 'class-validator';

export const TENANT_PLAN_VALUES = ['free', 'starter', 'pro', 'enterprise', 'professional'] as const;
export const TENANT_STATUS_VALUES = ['active', 'suspended', 'pending_approval', 'rejected', 'deleted'] as const;

export class TenantListQueryDto {
  @IsOptional()
  @IsInt()
  @Min(1)
  @Type(() => Number)
  page?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(100)
  @Type(() => Number)
  limit?: number;

  @IsOptional()
  @IsIn(TENANT_STATUS_VALUES)
  status?: string;

  @IsOptional()
  @IsString()
  search?: string;
}

export class CreateTenantDto {
  @IsString()
  businessName: string;

  @IsString()
  ownerName: string;

  @IsString()
  phone: string;

  @IsOptional()
  @IsEmail()
  email?: string;

  @IsString()
  @MinLength(8)
  password: string;

  @IsString()
  storeName: string;

  @IsOptional()
  @IsIn(TENANT_PLAN_VALUES)
  plan?: string;
}

export class UpdateTenantDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsIn(['active', 'suspended'])
  status?: string;
}

export class UpdateTenantPlanDto {
  @IsIn(TENANT_PLAN_VALUES)
  plan: string;
}

export class ActivityLogsQueryDto {
  @IsOptional()
  @IsInt()
  @Min(1)
  @Type(() => Number)
  page?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(100)
  @Type(() => Number)
  limit?: number;

  @IsOptional()
  @IsUUID()
  tenantId?: string;
}
