# ShopeeMonitor Pro - Setup Guide

## Phase 1 Backend Implementation Complete

This guide will help you set up and run the ShopeeMonitor Pro backend with all Phase 1 features:
- Authentication System (JWT)
- Shopee OAuth 2.0 Integration
- Background Workers (BullMQ)
- API Endpoints (Products, Orders, Profit)

---

## Prerequisites

- Node.js 18+ and pnpm
- PostgreSQL 14+
- Redis 6+
- Shopee Open API credentials (Partner ID, Partner Key)

---

## 1. Install Dependencies

```bash
# From project root
pnpm install

# Or install backend only
cd apps/backend
pnpm install
```

**Note**: If you encounter any missing dependencies, install them:
```bash
cd apps/backend
pnpm add @nestjs/schedule
```

---

## 2. Database Setup

### Create PostgreSQL Database

```bash
# Connect to PostgreSQL
psql -U postgres

# Create database
CREATE DATABASE shopeemonitor;

# Exit psql
\q
```

### Run Migrations

```bash
cd apps/backend

# Generate migration (if needed)
pnpm typeorm migration:generate -n InitialSchema

# Run migrations
pnpm typeorm migration:run
```

---

## 3. Environment Configuration

Create `.env` file in `apps/backend/`:

```bash
cp .env.example .env
```

Edit `.env` with your configuration:

```env
# Application
NODE_ENV=development
PORT=3000
FRONTEND_URL=http://localhost:5173

# Database
DB_HOST=localhost
DB_PORT=5432
DB_USERNAME=postgres
DB_PASSWORD=your_db_password
DB_NAME=shopeemonitor

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=

# JWT (Generate strong secrets)
JWT_SECRET=your-super-secret-jwt-key-minimum-32-chars
JWT_REFRESH_SECRET=your-super-secret-refresh-key-minimum-32-chars
JWT_EXPIRES_IN=24h
JWT_REFRESH_EXPIRES_IN=30d

# Shopee API (Get from Shopee Partner Portal)
SHOPEE_PARTNER_ID=your-partner-id
SHOPEE_PARTNER_KEY=your-partner-key
SHOPEE_REDIRECT_URI=http://localhost:3000/api/shops/callback
SHOPEE_API_BASE_URL=https://partner.shopeemobile.com

# Encryption (Must be exactly 32 characters)
ENCRYPTION_KEY=your-32-character-encryption-key
```

### Generate Secure Keys

```bash
# Generate JWT secrets (Node.js)
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"

# Generate encryption key (must be 32 chars)
node -e "console.log(require('crypto').randomBytes(16).toString('hex'))"
```

---

## 4. Shopee API Setup

### Get Shopee Partner Credentials

1. Register at [Shopee Open Platform](https://open.shopee.com/)
2. Create a new app
3. Get your Partner ID and Partner Key
4. Set redirect URI: `http://localhost:3000/api/shops/callback`
5. Enable required permissions:
   - Authorization
   - Product
   - Order
   - Shop
   - Finance (optional, for accurate fee calculations)

### Update .env

```env
SHOPEE_PARTNER_ID=123456
SHOPEE_PARTNER_KEY=your-partner-key-from-shopee
```

---

## 5. Start Services

### Start Redis (if not running)

```bash
# macOS (Homebrew)
brew services start redis

# Linux (systemd)
sudo systemctl start redis

# Docker
docker run -d -p 6379:6379 redis:7-alpine
```

### Start PostgreSQL (if not running)

```bash
# macOS (Homebrew)
brew services start postgresql@14

# Linux (systemd)
sudo systemctl start postgresql

# Docker
docker run -d -p 5432:5432 -e POSTGRES_PASSWORD=postgres postgres:14
```

### Start Backend

```bash
cd apps/backend

# Development mode (with hot reload)
pnpm dev

# Production build
pnpm build
pnpm start:prod
```

Backend will start on: `http://localhost:3000`

---

## 6. Verify Installation

### Check API Health

```bash
# Test backend is running
curl http://localhost:3000/api/auth/me
# Should return 401 Unauthorized (expected, no token)
```

### Test Registration

```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"password123"}'

# Should return:
# {
#   "accessToken": "...",
#   "refreshToken": "...",
#   "expiresIn": "24h",
#   "user": { "id": "...", "email": "test@example.com" }
# }
```

### Test Login

```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"password123"}'
```

### Test Protected Route

```bash
# Save the accessToken from register/login
export TOKEN="your-access-token"

curl http://localhost:3000/api/auth/me \
  -H "Authorization: Bearer $TOKEN"

# Should return: { "id": "...", "email": "test@example.com" }
```

---

## 7. Connect Shopee Shop (OAuth Flow)

### Via Browser (Recommended)

1. Login to frontend at `http://localhost:5173` (once frontend is running)
2. Go to Settings page
3. Click "Connect Shop"
4. Authorize on Shopee
5. You'll be redirected back with shop connected

### Via API (Testing)

```bash
# 1. Get authorization URL
curl http://localhost:3000/api/shops/connect \
  -H "Authorization: Bearer $TOKEN"

# 2. Open the redirect URL in browser
# 3. Authorize shop on Shopee
# 4. After callback, shop will be connected
```

---

## 8. Background Workers

Workers start automatically when backend starts.

### Check BullMQ Dashboard (Optional)

Install Bull Board for monitoring:

```bash
cd apps/backend
pnpm add @bull-board/api @bull-board/nestjs
```

### Verify Workers

Check logs for:
```
[WorkersService] Workers service initialized
[WorkersService] Queued initial sync for X shops
[ProductSyncProcessor] Processing product sync for shop: ...
[OrderSyncProcessor] Processing order sync for shop: ...
```

### Schedule

- **Product Sync**: Daily at 2 AM (Asia/Jakarta timezone)
- **Order Sync**: Every 5 minutes
- **On Startup**: All active shops synced immediately

---

## 9. API Testing

### Products

```bash
# List products
curl http://localhost:3000/api/products?page=1&limit=20 \
  -H "Authorization: Bearer $TOKEN"

# Low stock alerts
curl http://localhost:3000/api/products/alerts/low-stock?threshold=10 \
  -H "Authorization: Bearer $TOKEN"
```

### Orders

```bash
# List orders
curl http://localhost:3000/api/orders?page=1&limit=20 \
  -H "Authorization: Bearer $TOKEN"

# Order statistics
curl http://localhost:3000/api/orders/statistics/summary \
  -H "Authorization: Bearer $TOKEN"

# Orders requiring attention (deadline soon)
curl http://localhost:3000/api/orders/alerts/requiring-attention \
  -H "Authorization: Bearer $TOKEN"
```

### Profit

```bash
# Overall profit summary
curl http://localhost:3000/api/profit/summary?days=30 \
  -H "Authorization: Bearer $TOKEN"

# Profit by SKU
curl http://localhost:3000/api/profit/by-sku?page=1&limit=20 \
  -H "Authorization: Bearer $TOKEN"

# Top performers
curl http://localhost:3000/api/profit/top-performers?limit=10 \
  -H "Authorization: Bearer $TOKEN"

# Worst performers
curl http://localhost:3000/api/profit/worst-performers?limit=10 \
  -H "Authorization: Bearer $TOKEN"
```

---

## 10. Troubleshooting

### Database Connection Error

```bash
# Check PostgreSQL is running
psql -U postgres -c "SELECT version();"

# Test connection
psql -U postgres -d shopeemonitor -c "SELECT COUNT(*) FROM users;"
```

### Redis Connection Error

```bash
# Check Redis is running
redis-cli ping
# Should return: PONG

# Check Redis connection
redis-cli
> SET test "hello"
> GET test
> exit
```

### Shopee API Error

- Verify Partner ID and Partner Key are correct
- Check redirect URI matches exactly in Shopee dashboard
- Ensure required permissions are enabled
- Check Shopee API status: https://open.shopee.com/

### BullMQ Jobs Not Running

```bash
# Check Redis connection
redis-cli
> KEYS *

# Should see keys like:
# bull:product-sync:*
# bull:order-sync:*
```

### Token Encryption Error

```bash
# ENCRYPTION_KEY must be exactly 32 characters
node -e "console.log(require('crypto').randomBytes(16).toString('hex').length)"
# Should output: 32
```

---

## 11. Development Tips

### Watch Logs

```bash
cd apps/backend
pnpm dev

# You'll see:
# [NestApplication] Nest application successfully started
# [WorkersService] Workers service initialized
# [ProductSyncProcessor] Processing product sync...
```

### Database Schema Changes

```bash
# Generate migration
pnpm typeorm migration:generate -n MigrationName

# Run migration
pnpm typeorm migration:run

# Revert migration
pnpm typeorm migration:revert
```

### Clear BullMQ Queues

```bash
redis-cli
> FLUSHDB
> exit
```

### Reset Database

```bash
psql -U postgres
> DROP DATABASE shopeemonitor;
> CREATE DATABASE shopeemonitor;
> \q

# Run migrations again
cd apps/backend
pnpm typeorm migration:run
```

---

## 12. Next Steps

Phase 1 Backend is complete. Ready for:

1. Frontend integration with backend APIs
2. Dashboard UI with real-time data
3. Product listing and management pages
4. Order tracking and fulfillment pages
5. Profit analysis and reporting pages

---

## API Documentation

Full API reference: See `/apps/backend/README.md` or `/.claude/agent-memory/shopee-fullstack-dev/api-endpoints.md`

**Base URL**: `http://localhost:3000/api`

**Authentication**: Bearer token in Authorization header

**Response Format**:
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

---

## Support

For issues or questions:
- Check logs: `pnpm dev` in backend
- Review memory files: `/.claude/agent-memory/shopee-fullstack-dev/`
- Verify environment variables are set correctly
- Ensure PostgreSQL and Redis are running

---

**Status**: Phase 1 Backend Complete ✅
**Next**: Phase 2 Frontend Integration
