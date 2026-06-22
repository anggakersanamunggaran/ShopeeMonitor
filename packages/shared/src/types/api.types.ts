export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: ApiError;
  message?: string;
}

export interface ApiError {
  code: string;
  message: string;
  details?: any;
}

export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  total_pages: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: PaginationMeta;
}

// Shopee API Types
export interface ShopeeApiError {
  error: string;
  message: string;
  request_id: string;
}

export interface ShopeeOrderListResponse {
  order_list: Array<{
    order_sn: string;
  }>;
  more: boolean;
  next_cursor: string;
}

export interface ShopeeOrderDetailResponse {
  order_list: Array<{
    order_sn: string;
    order_status: string;
    create_time: number;
    update_time: number;
    ship_by_date: number;
    buyer_username: string;
    total_amount: number;
    item_list: Array<{
      item_id: number;
      item_name: string;
      item_sku: string;
      model_id: number;
      model_name: string;
      model_sku: string;
      model_quantity_purchased: number;
      model_original_price: number;
      model_discounted_price: number;
    }>;
  }>;
}

export interface ShopeeEscrowDetailResponse {
  order_income: {
    escrow_amount: number;
    buyer_total_amount: number;
  };
  order_sn: string;
  buyer_user_name: string;
  commission_fee: number;
  service_fee: number;
  ams_commission_fee: number;
  items: Array<{
    item_id: number;
    item_name: string;
    model_id: number;
    sku: string;
    quantity_purchased: number;
    original_price: number;
    discounted_price: number;
  }>;
}

export interface ShopeeProductListResponse {
  item: Array<{
    item_id: number;
    item_status: string;
  }>;
  total_count: number;
  has_next_page: boolean;
  next_offset: number;
}

export interface ShopeeModelListResponse {
  tier_variation: Array<{
    name: string;
    option_list: Array<{
      option: string;
    }>;
  }>;
  model: Array<{
    model_id: number;
    model_sku: string;
    tier_index: number[];
    normal_stock: number;
    original_price: number;
  }>;
}

export interface ShopeeItemBaseInfoResponse {
  item_list: Array<{
    item_id: number;
    item_name: string;
    item_sku: string;
    item_status: string;
    category_id: number;
    price_info: Array<{
      original_price: number;
      current_price: number;
    }>;
  }>;
}

export interface ShopeeShopInfoResponse {
  shop_id: number;
  shop_name: string;
  country: string;
  shop_status: string;
}
