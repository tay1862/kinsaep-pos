import { Type } from 'class-transformer';
import { IsOptional, IsString, IsBoolean, IsNumber, ValidateNested } from 'class-validator';

export class ReceiptSettingsDto {
  @IsOptional() @IsString() headerText?: string;
  @IsOptional() @IsString() footerText?: string;
  @IsOptional() @IsBoolean() showLogo?: boolean;
  @IsOptional() @IsBoolean() showAddress?: boolean;
  @IsOptional() @IsBoolean() showPhone?: boolean;
  @IsOptional() @IsString() paperSize?: string; // '58mm' | '80mm'
}

export class TaxSettingsDto {
  @IsOptional() @IsBoolean() taxInclusive?: boolean;
  @IsOptional() @IsNumber() defaultTaxRate?: number;
}

export class UpdateStoreSettingsDto {
  @IsOptional() @IsString() name?: string;
  @IsOptional() @IsString() address?: string;
  @IsOptional() @IsString() phone?: string;
  @IsOptional() @IsString() currency?: string;
  @IsOptional() @IsString() locale?: string;
  @IsOptional() @IsString() timezone?: string;

  @IsOptional()
  @ValidateNested()
  @Type(() => ReceiptSettingsDto)
  receipt?: ReceiptSettingsDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => TaxSettingsDto)
  tax?: TaxSettingsDto;
}
