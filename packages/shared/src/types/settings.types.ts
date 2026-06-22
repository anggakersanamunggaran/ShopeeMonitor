export interface UserSettingsDto {
  user_id: string;
  profitable_threshold: number;
  notify_stock_low: boolean;
  notify_new_order: boolean;
  notify_email: boolean;
  updated_at: Date;
}

export interface UpdateUserSettingsDto {
  profitable_threshold?: number;
  notify_stock_low?: boolean;
  notify_new_order?: boolean;
  notify_email?: boolean;
}

export interface StockThresholdListQuery {
  shop_id?: string;
  page?: number;
  limit?: number;
}

export interface StockThresholdListResponse {
  data: Array<{
    variant_id: string;
    min_stock: number;
    last_notified_at: Date | null;
    product_name: string;
    variant_name: string | null;
    sku: string | null;
    current_stock: number;
    shop_name: string;
  }>;
  total: number;
  page: number;
  limit: number;
}
