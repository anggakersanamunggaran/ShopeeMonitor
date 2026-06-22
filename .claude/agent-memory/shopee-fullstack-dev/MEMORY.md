# ShopeeMonitor Pro - Agent Memory

## Project Status
- **Current Phase**: Phase 1 - MVP Implementation (Started: 2026-02-12)
- **Foundation Status**: ✅ COMPLETE (2026-02-12)
- **Progress**: 6 of 25 tasks completed (24% - foundation work)
- **Goal**: Build core profit per SKU calculation + order monitoring system
- **Next Session**: Begin Task #6 (User Authentication System)
- **Remaining**: Authentication, Shopee OAuth, background workers, API endpoints, frontend (19 tasks)

## Project Overview
ShopeeMonitor Pro is a web app for Shopee merchants to:
1. Auto-calculate **net profit per SKU** from Shopee escrow data (replacing manual Excel work)
2. Monitor orders across multiple shops in one dashboard
3. Get notifications for stock alerts and new orders

## Key Technical Decisions
- **Stack**: React 18 + NestJS + PostgreSQL + Redis + BullMQ
- **Auth**: JWT (24h access + 30d refresh) + Shopee OAuth 2.0
- **Background Jobs**: BullMQ workers for sync, profit calc, notifications, reports
- **Token Security**: AES-256 encryption for all Shopee access/refresh tokens

## Critical Business Logic
### Net Profit Formula (from Escrow API)
```
Net Profit = Gross Revenue
           - commission_fee (Biaya Administrasi)
           - service_fee (Biaya Layanan)
           - ams_commission_fee (Komisi AMS - varies per order!)
```
**IMPORTANT**: `ams_commission_fee` MUST come from escrow API per order, NOT manual input or hardcoded.

### SKU Identification
- Use `model_id` as SKU key (NOT `item_id` which is product-level)
- When 1 order has multiple SKUs, allocate deductions proportionally by revenue share

## Phase 1 Deliverables (PRD Section 10)
- [ ] Project setup: monorepo with React + NestJS + Docker
- [ ] User auth: register, login, JWT refresh
- [ ] Shopee OAuth multi-shop connection
- [ ] ShopeeSync Agent: sync orders + escrow + stock (every 15 min)
- [ ] ProfitCalc Agent: aggregate net profit per SKU
- [ ] Profit per SKU page: table with filters, sort, ad status badges
- [ ] Dashboard: KPI cards (gross, deductions breakdown, net profit, margin)
- [ ] Orders page: unified view across shops, deadline prioritization

## Shopee API Endpoints (Phase 1)
- `GET /api/v2/auth/token/get` - Exchange auth_code for tokens
- `GET /api/v2/auth/access_token/get` - Refresh expired tokens
- `GET /api/v2/order/get_order_list` - Fetch new orders
- `GET /api/v2/order/get_order_detail` - Order items + prices
- `GET /api/v2/payment/get_escrow_detail` - **CRITICAL**: breakdown of all deductions
- `GET /api/v2/product/get_model_list` - Stock per SKU variant
- `GET /api/v2/shop/get_shop_info` - Basic shop info

## Database Tables (Core)
- `users` - App users
- `shops` - Connected Shopee stores (encrypted tokens)
- `products` + `product_variants` - Products & SKUs (model_id)
- `orders` + `order_financials` - Orders & escrow breakdown
- `sku_profit_summary` - Daily aggregated profit per SKU
- `user_settings` - Profit threshold config
- `notifications` - Alerts for stock/orders

## Security Rules
- ✅ Encrypt all Shopee tokens with AES-256 before DB storage
- ✅ Implement retry + exponential backoff for Shopee API calls
- ✅ Rate limit: max 1000 req/min per shop
- ❌ NEVER store tokens in plain text
- ❌ NEVER call Shopee API directly from frontend

## Development Notes
- All background work MUST be async via BullMQ (never block user requests)
- Invalidate Redis cache after profit calculations complete
- Store `last_synced_order_sn` per shop for resume after downtime
- Handle Shopee API errors: 900002 = refresh token, 500004 = rate limit (pause 60s)

## File Locations
- PRD: `/home/angga/work/shopeemonitor/ShopeeMonitorPro_PRD.md`
- Skill Doc: `/home/angga/work/shopeemonitor/SKILL.md`
- Implementation Guide: `/home/angga/work/shopeemonitor/PHASE1_IMPLEMENTATION_GUIDE.md`
- README: `/home/angga/work/shopeemonitor/README.md`
- Memory: `/home/angga/work/shopeemonitor/.claude/agent-memory/shopee-fullstack-dev/`

## Foundation Completed (2026-02-12)
✅ Monorepo structure with npm workspaces
✅ Shared types package (@shopeemonitor/shared) - all TypeScript interfaces
✅ NestJS backend structure with module directories
✅ Complete database schema (11 TypeORM entities)
✅ Docker Compose (PostgreSQL 15 + Redis 7)
✅ Environment configuration (.env.example)
✅ Code quality configs (prettier, gitignore)

## What's Ready to Use
- `/packages/shared/src/types/` - All shared TypeScript types for auth, shop, product, order, profit, notification, settings
- `/apps/backend/src/*/entities/` - All database entities (User, Shop, Product, ProductVariant, Order, OrderItem, OrderFinancial, SkuProfitSummary, UserSettings, StockThreshold, Notification)
- `/docker-compose.yml` - Start with: `docker-compose up -d postgres redis`
- Module directories created: auth, users, shops, orders, products, profit, notifications, settings

## Implementation Priority (Next Steps)
1. Auth system (JWT + bcrypt) - Task #6
2. Shopee OAuth + API service (encryption, signature, rate limit) - Tasks #7-8
3. BullMQ workers (sync orders/stock, calc profit, notifications) - Tasks #9-13
4. API endpoints (profit, orders, settings) - Tasks #14-16
5. React frontend (Vite + TailwindCSS + TanStack Query) - Tasks #3, #17-22
6. Testing - Task #24

## Known Issues
- Current Node version: v12.22.9 (needs upgrade to v18+)
- Solution: Install nvm, then `nvm install 18 && nvm use 18`
