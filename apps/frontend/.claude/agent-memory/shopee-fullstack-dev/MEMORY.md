# ShopeeMonitor Pro - Agent Memory

## Project Structure
- **Monorepo**: pnpm workspaces with apps/backend (NestJS) and apps/frontend (React + Vite)
- **Backend**: `/home/angga/work/shopeemonitor/apps/backend/src/`
- **Frontend**: `/home/angga/work/shopeemonitor/apps/frontend/`
- **Database**: PostgreSQL with TypeORM entities
- **Queue**: BullMQ with Redis for background jobs
- **Auth**: JWT with bcrypt password hashing

## Phase 1 Backend - COMPLETED
1. ✅ Authentication System (register, login, JWT middleware)
2. ✅ Shopee OAuth 2.0 Integration (connect shops, token refresh)
3. ✅ Background Workers (product-sync daily, order-sync every 5min)
4. ✅ API Endpoints (products, orders, profit with pagination)

## Key Modules Implemented
- **AuthModule**: JWT auth, register/login, password hashing (bcrypt)
- **ShopsModule**: OAuth flow, shop CRUD, token encryption (AES-256)
- **WorkersModule**: BullMQ processors for product/order sync, cron scheduling
- **ProductsModule**: List products, low stock alerts
- **OrdersModule**: List orders, order statistics, deadline alerts
- **ProfitModule**: SKU profit summaries, top/worst performers
- **CommonModule**: EncryptionService, ShopeeApiService (global)

## Database Entities
- **User**: email (unique), passwordHash, shops[]
- **Shop**: shopeeShopId (unique), accessToken (encrypted), refreshToken (encrypted), tokenExpiresAt, isActive
- **Product**: shopeeItemId, name, status, variants[]
- **ProductVariant**: shopeeModelId, sku, price, currentStock
- **Order**: shopeeOrderSn (unique), status, totalAmount, orderDate, deadlineShip, items[], financials
- **OrderItem**: shopeeItemId, shopeeModelId, quantity, itemPrice, discountedPrice, variantId
- **OrderFinancial**: grossRevenue, commissionFee, serviceFee, amsCommission, totalDeductions, netProfit, marginPercent
- **SkuProfitSummary**: periodDate, qtySold, grossRevenue, netProfit, marginPercent, adStatus

## Environment Setup
```bash
# Required in .env
JWT_SECRET, JWT_REFRESH_SECRET, ENCRYPTION_KEY (32 chars)
SHOPEE_PARTNER_ID, SHOPEE_PARTNER_KEY, SHOPEE_REDIRECT_URI
DB_*, REDIS_*, FRONTEND_URL
```

## Conventions
- snake_case for DB columns, camelCase for TS properties
- UUID primary keys, timestamptz for dates
- All API responses: { data, meta: { total, page, limit, totalPages } }
- Protected routes use @UseGuards(JwtAuthGuard)
- Module structure: controller, service, module, dto/, entities/

## Detailed Documentation
- [Authentication](./authentication.md) - JWT flow, guards, endpoints
- [Shopee API](./shopee-api.md) - OAuth, signature generation, rate limiting
- [Workers](./workers.md) - BullMQ sync jobs, scheduling, processors
- [API Endpoints](./api-endpoints.md) - Complete endpoint reference

## Next Phase
Phase 2: Connect frontend to backend (auth, dashboard, pages)
