import { IsString, IsOptional, IsEmail, IsIn, MinLength, Matches } from 'class-validator';

export class CreateEmployeeDto {
  @IsString()
  @MinLength(1)
  fullName: string;

  @IsOptional()
  @IsString()
  phone?: string;

  @IsOptional()
  @IsEmail()
  email?: string;

  @IsOptional()
  @IsIn(['owner', 'manager', 'cashier', 'staff'])
  role?: string;

  @IsOptional()
  @IsString()
  @MinLength(4)
  @Matches(/^\d{4,6}$/, { message: 'PIN must be 4-6 digits' })
  pin?: string;

  @IsOptional()
  @IsString()
  @MinLength(8)
  password?: string;
}

export class UpdateEmployeeDto {
  @IsOptional()
  @IsString()
  @MinLength(1)
  fullName?: string;

  @IsOptional()
  @IsString()
  phone?: string;

  @IsOptional()
  @IsEmail()
  email?: string;

  @IsOptional()
  @IsIn(['owner', 'manager', 'cashier', 'staff'])
  role?: string;

  @IsOptional()
  @IsString()
  @MinLength(4)
  @Matches(/^\d{4,6}$/, { message: 'PIN must be 4-6 digits' })
  pin?: string;

  @IsOptional()
  isActive?: boolean;
}
