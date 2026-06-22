export interface SkuProfitSummaryDto {
  id: string;
  shop_id: string;
  variant_id: string;
  period_date: Date;
  qty_sold: number;
  gross_revenue: number;
  commission_fee: number;
  service_fee: number;
  ams_commission: number;
  total_deductions: number;
  net_profit: number;
  margin_percent: number;
  ad_status: AdStatus;
  updated_at: Date;
  variant: {
    id: string;
    sku: string | null;
    name: string | null;
    price: number;
  };
  product: {
    id: string;
    name: string;
    category: string | null;
  };
  shop: {
    id: string;
    shop_name: string;
  };
}

export enum AdStatus {
  PROFITABLE = 'PROFITABLE',
  BREAK_EVEN = 'BREAK_EVEN',
  LOSS = 'LOSS',
}

export interface SkuProfitQuery {
  shop_id?: string;
  start_date?: string;
  end_date?: string;
  category?: string;
  search?: string;
  sort_by?: 'net_profit' | 'margin_percent' | 'gross_revenue' | 'qty_sold';
  sort_order?: 'ASC' | 'DESC';
  ad_status?: AdStatus;
  page?: number;
  limit?: number;
}

export interface SkuProfitListResponse {
  data: SkuProfitSummaryDto[];
  total: number;
  page: number;
  limit: number;
  total_pages: number;
}

export interface ProfitSummaryQuery {
  shop_id?: string;
  period?: 'today' | '7d' | '30d' | 'custom';
  start_date?: string;
  end_date?: string;
}

export interface ProfitSummaryDto {
  gross_revenue: number;
  commission_fee: number;
  service_fee: number;
  ams_commission: number;
  total_deductions: number;
  net_profit: number;
  margin_percent: number;
  qty_sold: number;
  // Comparison with previous period
  comparison?: {
    gross_revenue_change: number;
    net_profit_change: number;
    margin_change: number;
  };
  // Breakdown by deduction type
  deductions_breakdown: {
    commission_fee: number;
    service_fee: number;
    ams_commission: number;
  };
}
