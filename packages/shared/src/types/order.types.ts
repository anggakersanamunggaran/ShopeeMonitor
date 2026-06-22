export interface OrderDto {
  id: string;
  shop_id: string;
  shopee_order_sn: string;
  status: OrderStatus;
  total_amount: number;
  order_date: Date;
  deadline_ship: Date | null;
  created_at: Date;
  shop: {
    id: string;
    shop_name: string;
  };
  items: OrderItemDto[];
  financials: OrderFinancialDto | null;
}

export interface OrderItemDto {
  id: string;
  order_id: string;
  variant_id: string;
  shopee_item_id: number;
  shopee_model_id: number;
  item_name: string;
  sku: string | null;
  quantity: number;
  item_price: number;
  discounted_price: number;
}

export interface OrderFinancialDto {
  id: string;
  order_id: string;
  gross_revenue: number;
  commission_fee: number;
  service_fee: number;
  ams_commission: number;
  total_deductions: number;
  net_profit: number;
  margin_percent: number;
  synced_at: Date;
}

export enum OrderStatus {
  UNPAID = 'UNPAID',
  READY_TO_SHIP = 'READY_TO_SHIP',
  PROCESSED = 'PROCESSED',
  SHIPPED = 'SHIPPED',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED',
  INVOICE_PENDING = 'INVOICE_PENDING',
}

export interface OrderListQuery {
  shop_id?: string;
  status?: OrderStatus;
  date_from?: string;
  date_to?: string;
  page?: number;
  limit?: number;
}

export interface OrderListResponse {
  data: OrderDto[];
  total: number;
  page: number;
  limit: number;
  total_pages: number;
}
