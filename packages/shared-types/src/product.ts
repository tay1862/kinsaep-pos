import { DiscountType, ProductType, SoldBy } from './enums';

export interface Product {
  id: string;
  name: string;
  nameLo?: string;
  nameTh?: string;
  nameEn?: string;
  categoryId?: string;
  category?: Category;
  sku?: string;
  barcode?: string;
  type: ProductType;
  price: number;
  costPrice?: number;
  taxId?: string;
  taxInclusive: boolean;
  trackInventory: boolean;
  soldBy: SoldBy;
  hasVariants: boolean;
  imageUrl?: string;
  isActive: boolean;
  variants?: ProductVariant[];
  modifierGroups?: ModifierGroup[];
  createdAt: string;
  updatedAt: string;
}

export interface ProductVariant {
  id: string;
  productId: string;
  name: string;
  sku?: string;
  barcode?: string;
  price: number;
  costPrice?: number;
  isActive: boolean;
}

export interface Category {
  id: string;
  name: string;
  nameLo?: string;
  nameTh?: string;
  nameEn?: string;
  parentId?: string;
  color?: string;
  icon?: string;
  sortOrder: number;
  children?: Category[];
}

export interface ModifierGroup {
  id: string;
  name: string;
  nameLo?: string;
  nameTh?: string;
  nameEn?: string;
  minSelections: number;
  maxSelections: number;
  isRequired: boolean;
  modifiers: Modifier[];
}

export interface Modifier {
  id: string;
  name: string;
  nameLo?: string;
  nameTh?: string;
  nameEn?: string;
  price: number;
  isActive: boolean;
}

export interface CreateProductRequest {
  name: string;
  nameLo?: string;
  nameTh?: string;
  nameEn?: string;
  categoryId?: string;
  sku?: string;
  barcode?: string;
  type?: ProductType;
  price: number;
  costPrice?: number;
  taxId?: string;
  taxInclusive?: boolean;
  trackInventory?: boolean;
  soldBy?: SoldBy;
  hasVariants?: boolean;
  modifierGroupIds?: string[];
  variants?: Omit<ProductVariant, 'id' | 'productId'>[];
}

export interface UpdateProductRequest {
  name?: string;
  nameLo?: string;
  nameTh?: string;
  nameEn?: string;
  categoryId?: string;
  sku?: string;
  barcode?: string;
  price?: number;
  costPrice?: number;
  taxId?: string;
  taxInclusive?: boolean;
  trackInventory?: boolean;
  isActive?: boolean;
}

export interface ProductQuery {
  page?: number;
  limit?: number;
  search?: string;
  categoryId?: string;
  isActive?: boolean;
  type?: ProductType;
  sort?: string;
  order?: 'asc' | 'desc';
  storeId?: string;
}

export interface _DiscountType {
  _brand: DiscountType;
}
