// ── API Response Types ──
export interface ApiResponse<T> {
  success: boolean;
  data: T;
}

export interface ApiListResponse<T> {
  success: boolean;
  data: T[];
  meta: PaginationMeta;
}

export interface ApiErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
    details?: Array<{ field: string; message: string }>;
  };
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface PaginationQuery {
  page?: number;
  limit?: number;
  sort?: string;
  order?: 'asc' | 'desc';
}

// ── JWT Payload ──
export interface JwtPayload {
  sub: string;
  tenantId: string;
  storeId: string;
  role: string;
  permissions: string[];
  iat: number;
  exp: number;
  jti: string;
}

// ── Store ──
export interface Store {
  id: string;
  tenantId: string;
  name: string;
  address?: string;
  phone?: string;
  businessType: string;
  currency: string;
  locale: string;
  timezone: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

// ── Tenant ──
export interface Tenant {
  id: string;
  name: string;
  slug: string;
  schemaName: string;
  plan: string;
  status: string;
  createdAt: string;
  updatedAt: string;
}
