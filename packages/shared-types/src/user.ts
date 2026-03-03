import { UserRole } from './enums';

export interface User {
  id: string;
  tenantId: string;
  fullName: string;
  phone: string;
  email?: string;
  avatarUrl?: string;
  role: UserRole;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Employee {
  id: string;
  userId?: string;
  tenantId: string;
  storeId: string;
  fullName: string;
  phone?: string;
  email?: string;
  role: UserRole;
  pinHash?: string;
  permissions: string[];
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateEmployeeRequest {
  fullName: string;
  phone?: string;
  email?: string;
  role: UserRole;
  pin: string;
  storeId: string;
  permissions?: string[];
}

export interface UpdateEmployeeRequest {
  fullName?: string;
  phone?: string;
  email?: string;
  role?: UserRole;
  permissions?: string[];
  isActive?: boolean;
}
