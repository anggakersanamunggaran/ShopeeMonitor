# API Endpoints Reference

All endpoints are prefixed with `/api` and protected routes require Bearer token in Authorization header.

## Authentication (`/api/auth`)

### Public Endpoints
- `POST /auth/register` - Register new user
  - Body: `{ email, password }`
  - Returns: `{ accessToken, refreshToken, expiresIn, user }`

- `POST /auth/login` - Login user
  - Body: `{ email, password }`
  - Returns: `{ accessToken, refreshToken, expiresIn, user }`

- `POST /auth/refresh` - Refresh access token
  - Body: `{ refreshToken }`
  - Returns: `{ accessToken, refreshToken, expiresIn, user }`

### Protected Endpoints
- `GET /auth/me` - Get current user profile
  - Returns: `{ id, email }`

## Shops (`/api/shops`) - All Protected

- `GET /shops` - List user's connected shops
  - Returns: Array of shops with status, lastSyncedAt

- `GET /shops/connect` - Initiate Shopee OAuth flow
  - Redirects to Shopee authorization page

- `GET /shops/callback` - OAuth callback (internal use)
  - Query: `code, shop_id, state`
  - Redirects to frontend `/settings?success=shop_connected`

- `POST /shops/:id/deactivate` - Deactivate shop

- `DELETE /shops/:id` - Delete shop

- `POST /shops/:id/sync` - Manually trigger sync (queued for next scheduled run)

## Products (`/api/products`) - All Protected

- `GET /products` - List products with pagination
  - Query: `page?, limit?, shopId?, search?, status?`
  - Returns: `{ data: Product[], meta: { total, page, limit, totalPages } }`

- `GET /products/:id` - Get single product with variants

- `GET /products/alerts/low-stock` - Get low stock products
  - Query: `threshold?` (default: 10)
  - Returns: Array of ProductVariants

## Orders (`/api/orders`) - All Protected

- `GET /orders` - List orders with pagination
  - Query: `page?, limit?, shopId?, status?, startDate?, endDate?, search?`
  - Returns: `{ data: Order[], meta: { total, page, limit, totalPages } }`

- `GET /orders/:id` - Get single order with items and financials

- `GET /orders/alerts/requiring-attention` - Get orders with deadline in next 24h
  - Returns: Array of Orders (READY_TO_SHIP status)

- `GET /orders/statistics/summary` - Get order statistics
  - Query: `shopId?`
  - Returns: `{ totalOrders, totalRevenue, totalProfit, averageOrderValue, profitMargin }`

## Profit (`/api/profit`) - All Protected

- `GET /profit/summary` - Get overall profit summary
  - Query: `shopId?, days?` (default: 30)
  - Returns: `{ totalQtySold, totalGrossRevenue, totalNetProfit, avgMarginPercent, adStatusBreakdown }`

- `GET /profit/by-sku` - List profit by SKU with pagination
  - Query: `page?, limit?, shopId?, startDate?, endDate?, adStatus?`
  - Returns: `{ data: SkuProfitSummary[], meta }`

- `GET /profit/top-performers` - Get top performing SKUs
  - Query: `limit?` (default: 10), `shopId?`
  - Returns: Array of top SKUs by net profit

- `GET /profit/worst-performers` - Get worst performing SKUs
  - Query: `limit?` (default: 10), `shopId?`
  - Returns: Array of worst SKUs by net profit

## Response Format

### Success Response
```json
{
  "data": [...],
  "meta": {
    "total": 100,
    "page": 1,
    "limit": 20,
    "totalPages": 5
  }
}
```

### Error Response
```json
{
  "statusCode": 400,
  "message": "Error message",
  "error": "Bad Request"
}
```

## Common Query Parameters
- `page` - Page number (default: 1)
- `limit` - Items per page (default: 20, max: 100)
- `shopId` - Filter by shop UUID
- `startDate` - ISO date string (YYYY-MM-DD)
- `endDate` - ISO date string (YYYY-MM-DD)
- `search` - Search term for text fields
