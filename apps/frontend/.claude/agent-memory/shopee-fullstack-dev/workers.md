# Background Workers (BullMQ)

## Architecture
- **Queue**: BullMQ with Redis backend
- **Processors**: Separate processor classes for each job type
- **Scheduler**: NestJS @Cron decorators for automated scheduling
- **Retry**: Exponential backoff with 3 attempts

## Job Queues

### 1. Product Sync Queue (`product-sync`)
- **Processor**: `/workers/processors/product-sync.processor.ts`
- **Schedule**: Daily at 2 AM (Asia/Jakarta timezone)
- **Job Data**: `{ shopId: string }`
- **Process**:
  1. Refresh shop token if needed
  2. Fetch product list (paginated, 50 per page)
  3. Fetch detailed info for each batch
  4. Upsert Product and ProductVariant entities
  5. Update shop.lastSyncedAt

### 2. Order Sync Queue (`order-sync`)
- **Processor**: `/workers/processors/order-sync.processor.ts`
- **Schedule**: Every 5 minutes
- **Job Data**: `{ shopId: string }`
- **Process**:
  1. Refresh shop token if needed
  2. Fetch orders from last sync or last 30 days
  3. Get detailed order info (items, financials)
  4. Upsert Order, OrderItem, OrderFinancial entities
  5. Link OrderItem to ProductVariant if available
  6. Update shop.lastSyncedAt

## Shopee API Endpoints Used

### Products
- `/api/v2/product/get_item_list` - List products (paginated)
- `/api/v2/product/get_item_base_info` - Get product details with variants

### Orders
- `/api/v2/order/get_order_list` - List orders (cursor-based pagination)
- `/api/v2/order/get_order_detail` - Get order details with items and financials

## WorkersService (`/workers/workers.service.ts`)

### Methods
- `queueProductSync(shopId)` - Add product sync job to queue
- `queueOrderSync(shopId)` - Add order sync job to queue
- `triggerManualSync(shopId)` - Queue both product and order sync
- `scheduledProductSync()` - Cron: daily at 2 AM
- `scheduledOrderSync()` - Cron: every 5 minutes

### Lifecycle
- `onModuleInit()` - Queues initial sync for all active shops on startup

## Job Configuration
```typescript
{
  attempts: 3,
  backoff: {
    type: 'exponential',
    delay: 5000, // 5 seconds
  },
  removeOnComplete: 100, // Keep last 100
  removeOnFail: 500, // Keep last 500
}
```

## Data Transformations

### Product Price
```typescript
price = shopee_price / 100000 // Shopee returns price in cents * 1000
```

### Order Financials (Estimated)
- Commission Fee: 3% of gross revenue (estimate)
- Service Fee: 1% of gross revenue (estimate)
- Net Profit = Gross Revenue - Total Deductions
- Margin % = (Net Profit / Gross Revenue) * 100

Note: In production, use `/api/v2/payment/get_escrow_detail` for accurate fees

## Status Synced
- **Products**: `NORMAL` status only (active products)
- **Orders**: `READY_TO_SHIP`, `PROCESSED`, `SHIPPED`, `COMPLETED`

## Module Setup
- WorkersModule imports: ScheduleModule, TypeOrmModule, BullModule, ShopsModule
- Registered in AppModule after ShopsModule
