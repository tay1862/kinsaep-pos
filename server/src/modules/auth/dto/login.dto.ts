import { IsString, IsEmail, MinLength, ValidateIf } from 'class-validator';

export class LoginDto {
  @ValidateIf((o) => !o.email)
  @IsString({ message: 'phone or email is required' })
  phone?: string;

  @ValidateIf((o) => !o.phone)
  @IsEmail({}, { message: 'Must be a valid email' })
  email?: string;

  @IsString()
  @MinLength(8)
  password: string;
}

export class RefreshTokenDto {
  @IsString()
  refreshToken: string;
}

export class ChangePasswordDto {
  @IsString()
  @MinLength(8)
  currentPassword: string;

  @IsString()
  @MinLength(8)
  newPassword: string;
}

export class ForgotPasswordDto {
  @ValidateIf((o) => !o.email)
  @IsString({ message: 'phone or email is required' })
  phone?: string;

  @ValidateIf((o) => !o.phone)
  @IsEmail({}, { message: 'Must be a valid email' })
  email?: string;
}

export class ResetPasswordDto {
  @IsString()
  token: string;

  @IsString()
  @MinLength(8)
  newPassword: string;
}
