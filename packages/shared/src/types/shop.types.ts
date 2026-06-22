export interface ShopDto {
  id: string;
  shopee_shop_id: number;
  shop_name: string;
  is_active: boolean;
  last_synced_at: Date | null;
  created_at: Date;
}

export interface ConnectShopResponse {
  authorization_url: string;
  state: string;
}

export interface ShopeeOAuthCallbackQuery {
  code: string;
  shop_id: number;
  state?: string;
}

export interface ShopSyncStatus {
  shop_id: string;
  is_syncing: boolean;
  last_synced_at: Date | null;
  last_sync_error: string | null;
}

export interface ManualSyncResponse {
  job_id: string;
  message: string;
}
