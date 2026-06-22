# ShopeeMonitor Pro

> E-commerce monitoring system for Shopee merchants with automated net profit calculation per SKU

## Overview

ShopeeMonitor Pro helps Shopee merchants:
- **Auto-calculate net profit per SKU** from Shopee escrow data (no more manual Excel work)
- **Monitor orders across multiple shops** in one unified dashboard
- **Get notifications** for stock alerts and new orders
- **Make informed advertising decisions** based on real profit margins

## Problem Statement

Merchants waste 1-2 hours daily downloading data from Shopee and manually calculating profit per SKU in Excel to decide which products to scale up or take down from ads. The AMS commission fee varies per product/order and cannot be easily tracked.

## Solution

An automated system that:
1. Syncs data from Shopee API every 15 minutes
2. Extracts detailed deductions from Escrow API (Admin Fee, Service Fee, AMS Commission)
3. Calculates net profit per SKU automatically
4. Provides unified order dashboard across multiple shops
5. Sends proactive stock alerts

## Tech Stack

### Frontend
- **React 18** with TypeScript
- **Tailwind CSS** for styling
- **TanStack Query** (React Query) for server state
- **Zustand** for client state
- **Recharts** for data visualization
- **Vite** as build tool

### Backend
- **NestJS** with TypeScript
- **PostgreSQL 15** as main database
- **Redis 7** for caching and job queues
- **BullMQ** for background job processing
- **TypeORM** for database ORM
- **JWT** for authentication
- **Passport** for auth strategies

### Infrastructure
- **Docker** & **Docker Compose** for local development
- **Shopee Open API v2** integration

## Prerequisites

- Node.js 18+ (current version: v12.22.9 - **needs upgrade**)
- npm 8+
- Docker & Docker Compose
- Shopee Partner credentials (Partner ID & Partner Key)

## Installation

### 1. Clone and Install Dependencies

```bash
# Install root dependencies
npm install

# Install workspace dependencies
npm install --workspaces
```

### 2. Setup Environment Variables

```bash
# Backend
cp apps/backend/.env.example apps/backend/.env
# Edit apps/backend/.env with your credentials
```

### 3. Start Database Services

```bash
# Start PostgreSQL and Redis
docker-compose up -d postgres redis

# Verify services are running
docker-compose ps
```

### 4. Run Development Servers

```bash
# Terminal 1: Backend
npm run dev:backend

# Terminal 2: Frontend (once frontend is set up)
npm run dev:frontend
```

## Project Structure

```
shopeemonitor/
├── apps/
│   ├── backend/           # NestJS API server
│   │   ├── src/
│   │   │   ├── auth/      # Authentication module
│   │   │   ├── users/     # User management
│   │   │   ├── shops/     # Shop connection & OAuth
│   │   │   ├── orders/    # Order sync & management
│   │   │   ├── products/  # Product & SKU management
│   │   │   ├── profit/    # Profit calculation
│   │   │   ├── settings/  # User settings
│   │   │   ├── notifications/ # Notification system
│   │   │   └── common/    # Shared utilities
│   │   └── package.json
│   └── frontend/          # React SPA (to be created)
│       └── package.json
├── packages/
│   └── shared/            # Shared TypeScript types
│       └── src/types/
├── docker-compose.yml     # Local development services
├── package.json           # Root package (npm workspaces)
└── README.md
```

## Database Schema

### Core Tables

- **users** - App users (merchants)
- **shops** - Connected Shopee stores (encrypted tokens)
- **products** - Products from Shopee
- **product_variants** - SKU variants with stock tracking
- **orders** - Order records
- **order_items** - Items per order
- **order_financials** - Financial breakdown from Escrow API
- **sku_profit_summary** - Aggregated daily profit per SKU
- **user_settings** - User preferences & thresholds
- **stock_thresholds** - Min stock alerts per SKU
- **notifications** - User notifications

## Phase 1 Implementation Status

### ✅ Completed
1. Monorepo setup with npm workspaces
2. Shared types package with all TypeScript interfaces
3. Backend NestJS application structure
4. Database schema with TypeORM entities
5. Docker Compose configuration for PostgreSQL & Redis
6. Environment configuration structure

### 🚧 In Progress
7. User authentication system (JWT + Passport)
8. Shopee OAuth 2.0 multi-shop connection
9. ShopeeApiService with rate limiting & retry logic
10. BullMQ job queue infrastructure
11. ShopeeSync Agent (orders + stock sync)
12. ProfitCalc Agent (SKU profit aggregation)
13. Notification Agent
14. API endpoints (Profit, Orders, Settings)
15. Frontend React application
16. Frontend pages (Dashboard, Profit, Orders, Settings)
17. Testing suite

## Key Features

### Net Profit Calculation Formula

```typescript
Net Profit = Gross Revenue
           - Commission Fee (Biaya Administrasi)
           - Service Fee (Biaya Layanan)
           - AMS Commission Fee (Biaya Komisi AMS)

Margin % = (Net Profit / Gross Revenue) × 100

Ad Status:
  - PROFITABLE: margin > user-defined threshold
  - BREAK_EVEN: 0% <= margin <= threshold
  - LOSS: margin < 0%
```

### Background Jobs (BullMQ)

1. **ShopeeSync Agent** - Runs every 15 minutes
   - Sync new orders from Shopee API
   - Fetch escrow details for financial breakdown
   - Update product stock levels

2. **ProfitCalc Agent** - Triggered after order sync
   - Aggregate profit per SKU per day
   - Allocate deductions proportionally for multi-SKU orders
   - Calculate ad status based on user threshold

3. **Notification Agent** - Event-driven
   - Stock low/out alerts
   - New order notifications

## API Endpoints

### Auth
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - Login with JWT
- `POST /api/auth/refresh` - Refresh access token

### Shops
- `GET /api/shops` - List connected shops
- `GET /api/shops/connect` - Initiate Shopee OAuth
- `GET /api/shops/callback` - OAuth callback handler
- `DELETE /api/shops/:id` - Disconnect shop
- `POST /api/shops/:id/sync` - Manual sync trigger

### Profit
- `GET /api/profit/sku` - List SKU profit summary (paginated, filterable)
- `GET /api/profit/summary` - Dashboard KPI summary

### Orders
- `GET /api/orders` - List orders (multi-shop, filterable)
- `GET /api/orders/:orderSn` - Order detail

### Settings
- `GET /api/settings` - Get user settings
- `PUT /api/settings` - Update settings
- `PUT /api/settings/stock-threshold` - Set min stock per SKU

## Security

- JWT access tokens (24h expiry) + refresh tokens (30d expiry)
- Shopee access/refresh tokens encrypted with AES-256 before DB storage
- Row-level security in PostgreSQL (data isolation per user)
- CORS enabled for frontend origin only
- All credentials stored in environment variables (never in code)

## Development Guidelines

### Critical Rules

✅ **DO:**
- Always extract `ams_commission_fee` from Shopee Escrow API (never hardcode)
- Use `model_id` as SKU identifier (not `item_id`)
- Allocate deductions proportionally when order has multiple SKUs
- Encrypt all Shopee tokens with AES-256 before DB storage
- Implement retry + exponential backoff for Shopee API calls
- Run all background work async via BullMQ (never block user requests)

❌ **DON'T:**
- Store tokens in plain text
- Call Shopee API directly from frontend
- Block user requests while sync is running
- Hardcode or manually input AMS commission values

### Shopee API Error Handling

```typescript
'900002': 'invalid access token' → Auto-refresh token and retry
'500004': 'api limit reached' → Pause 60s then retry
'500005': 'too many requests' → Throttle with rate limiter
```

## Next Steps

1. **Complete Authentication Module** (Task #6)
   - JWT strategy implementation
   - Password hashing with bcrypt
   - Refresh token rotation

2. **Build Shopee Integration** (Tasks #7, #8)
   - OAuth 2.0 flow
   - API signature generation (HMAC-SHA256)
   - Rate limiting with bottleneck
   - Token encryption/decryption utilities

3. **Implement Background Workers** (Tasks #9-13)
   - BullMQ queue setup
   - ShopeeSync Agent (orders + stock)
   - ProfitCalc Agent
   - Notification Agent

4. **Build API Endpoints** (Tasks #14-16)
   - Profit endpoints with caching
   - Orders endpoints with filtering
   - Settings management

5. **Create Frontend Application** (Tasks #3, #17-22)
   - React app setup with Vite
   - Auth pages
   - Dashboard with KPI cards
   - Profit per SKU table
   - Orders page
   - Settings page

6. **Testing & Documentation** (Tasks #24-25)
   - Integration tests
   - API documentation
   - Development guide

## Resources

- [Shopee Open API v2 Docs](https://open.shopee.com/documents)
- [NestJS Documentation](https://docs.nestjs.com)
- [BullMQ Documentation](https://docs.bullmq.io)
- [TanStack Query Docs](https://tanstack.com/query)

## License

Proprietary - ShopeeMonitor Pro

---

**Phase 1 Status:** Foundation Complete - Ready for Feature Implementation

*For detailed implementation guide, see [SKILL.md](/home/angga/work/shopeemonitor/SKILL.md) and [PRD](/home/angga/work/shopeemonitor/ShopeeMonitorPro_PRD.md)*
