import { IsString, IsOptional, IsEmail, MinLength, Matches, IsIn } from 'class-validator';

export class RegisterDto {
  @IsString()
  @MinLength(2)
  fullName: string;

  @IsString()
  @Matches(/^\+?[1-9]\d{7,14}$/, { message: 'Invalid phone number format' })
  phone: string;

  @IsOptional()
  @IsEmail()
  email?: string;

  @IsString()
  @MinLength(8)
  password: string;

  @IsString()
  @MinLength(1)
  businessName: string;

  @IsOptional()
  @IsIn(['retail', 'restaurant', 'cafe', 'warehouse', 'other'])
  businessType?: string;

  @IsString()
  @MinLength(1)
  storeName: string;

  @IsOptional()
  @IsIn(['LAK', 'THB', 'USD'])
  currency?: string;

  @IsOptional()
  @IsIn(['lo', 'th', 'en'])
  locale?: string;
}
