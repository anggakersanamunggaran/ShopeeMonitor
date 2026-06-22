export interface NotificationDto {
  id: string;
  user_id: string;
  shop_id: string | null;
  type: NotificationType;
  priority: NotificationPriority;
  title: string;
  message: string;
  is_read: boolean;
  reference_id: string | null;
  created_at: Date;
  shop?: {
    id: string;
    shop_name: string;
  };
}

export enum NotificationType {
  STOCK_LOW = 'STOCK_LOW',
  STOCK_OUT = 'STOCK_OUT',
  NEW_ORDER = 'NEW_ORDER',
}

export enum NotificationPriority {
  NORMAL = 'NORMAL',
  URGENT = 'URGENT',
}

export interface NotificationListQuery {
  is_read?: boolean;
  type?: NotificationType;
  page?: number;
  limit?: number;
}

export interface NotificationListResponse {
  data: NotificationDto[];
  total: number;
  unread_count: number;
  page: number;
  limit: number;
}

export interface MarkNotificationReadDto {
  notification_id: string;
}
