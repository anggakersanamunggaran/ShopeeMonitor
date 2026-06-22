export interface ProductDto {
  id: string;
  shop_id: string;
  shopee_item_id: number;
  name: string;
  category: string | null;
  status: ProductStatus;
  created_at: Date;
  variants: ProductVariantDto[];
}

export interface ProductVariantDto {
  id: string;
  product_id: string;
  shopee_model_id: number;
  sku: string | null;
  name: string | null;
  price: number;
  current_stock: number;
  updated_at: Date;
}

export enum ProductStatus {
  NORMAL = 'NORMAL',
  BANNED = 'BANNED',
  DELETED = 'DELETED',
  UNLIST = 'UNLIST',
}

export interface StockThresholdDto {
  variant_id: string;
  min_stock: number;
  last_notified_at: Date | null;
  variant: ProductVariantDto;
  product: ProductDto;
}

export interface UpdateStockThresholdDto {
  variant_id: string;
  min_stock: number;
}
