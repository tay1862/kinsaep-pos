import { Currency, Locale, UserRole } from './enums';

export interface LoginRequest {
  phone?: string;
  email?: string;
  password: string;
}

export interface RegisterRequest {
  fullName: string;
  phone: string;
  email?: string;
  password: string;
  businessName: string;
  businessType: string;
  storeName: string;
  currency: Currency;
  locale: Locale;
}

export interface OtpSendRequest {
  phone: string;
  purpose: 'login' | 'register' | 'reset_password';
}

export interface OtpVerifyRequest {
  phone: string;
  code: string;
  purpose: 'login' | 'register' | 'reset_password';
}

export interface PinVerifyRequest {
  pin: string;
  storeId: string;
}

export interface RefreshTokenRequest {
  refreshToken: string;
}

export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface AuthUser {
  id: string;
  fullName: string;
  phone: string;
  email?: string;
  role: UserRole;
}

export interface LoginResponse {
  user: AuthUser;
  tenant: { id: string; name: string; slug: string };
  stores: Array<{ id: string; name: string; type: string }>;
  accessToken: string;
  refreshToken: string;
}

export interface RegisterResponse {
  user: AuthUser;
  tenant: { id: string; name: string; slug: string };
  store: { id: string; name: string };
  accessToken: string;
  refreshToken: string;
}
