# Phase 1 Implementation Guide

> Complete step-by-step guide to finish ShopeeMonitor Pro Phase 1 MVP

## Current Progress

### ✅ Foundation Complete (Tasks 1, 2, 5, 4, 23)

**What's Done:**
- Monorepo structure with npm workspaces
- Shared TypeScript types package (`@shopeemonitor/shared`)
- NestJS backend structure with modules
- Complete database schema (TypeORM entities)
- Docker Compose for PostgreSQL & Redis
- Environment configuration structure

**Files Created:**
- `/package.json` - Root workspace config
- `/packages/shared/` - All shared TypeScript types
- `/apps/backend/` - Complete NestJS app structure
- `/docker-compose.yml` - Database services
- `/.gitignore`, `/.prettierrc` - Code quality configs

---

## Next Steps: Complete Remaining Tasks

### Task #6: User Authentication System

**Goal:** Implement complete JWT authentication flow

**Steps:**

1. **Create User Module**

```bash
# File: apps/backend/src/users/users.module.ts
```

```typescript
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from './entities/user.entity';
import { UsersService } from './users.service';
import { UsersController } from './users.controller';

@Module({
  imports: [TypeOrmModule.forFeature([User])],
  providers: [UsersService],
  controllers: [UsersController],
  exports: [UsersService],
})
export class UsersModule {}
```

2. **Create UsersService**

```typescript
// File: apps/backend/src/users/users.service.ts
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from './entities/user.entity';
import * as bcrypt from 'bcrypt';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private usersRepository: Repository<User>,
  ) {}

  async create(email: string, password: string): Promise<User> {
    const passwordHash = await bcrypt.hash(password, 10);
    const user = this.usersRepository.create({ email, passwordHash });
    return this.usersRepository.save(user);
  }

  async findByEmail(email: string): Promise<User | null> {
    return this.usersRepository.findOne({ where: { email } });
  }

  async findById(id: string): Promise<User | null> {
    return this.usersRepository.findOne({ where: { id } });
  }

  async validatePassword(user: User, password: string): Promise<boolean> {
    return bcrypt.compare(password, user.passwordHash);
  }
}
```

3. **Create Auth Module with JWT Strategy**

```typescript
// File: apps/backend/src/auth/auth.module.ts
import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { JwtStrategy } from './strategies/jwt.strategy';
import { UsersModule } from '../users/users.module';

@Module({
  imports: [
    UsersModule,
    PassportModule,
    JwtModule.registerAsync({
      imports: [ConfigModule],
      useFactory: (configService: ConfigService) => ({
        secret: configService.get('JWT_SECRET'),
        signOptions: { expiresIn: configService.get('JWT_EXPIRES_IN', '24h') },
      }),
      inject: [ConfigService],
    }),
  ],
  providers: [AuthService, JwtStrategy],
  controllers: [AuthController],
})
export class AuthModule {}
```

4. **Create JWT Strategy**

```typescript
// File: apps/backend/src/auth/strategies/jwt.strategy.ts
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { UsersService } from '../../users/users.service';
import { JwtPayload } from '@shopeemonitor/shared';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    private configService: ConfigService,
    private usersService: UsersService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: configService.get('JWT_SECRET'),
    });
  }

  async validate(payload: JwtPayload) {
    const user = await this.usersService.findById(payload.sub);
    if (!user) {
      throw new UnauthorizedException();
    }
    return user;
  }
}
```

5. **Create Auth Service & Controller**

See PRD section for complete register/login/refresh implementation.

**Test:**
```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"Test123!@#"}'
```

---

### Task #7 & #8: Shopee OAuth & API Service

**Goal:** Connect Shopee shops and make authenticated API calls

**Key Files to Create:**

1. **Encryption Utility** - `apps/backend/src/common/utils/encryption.util.ts`
   - Use crypto-js for AES-256 encryption/decryption
   - Encrypt tokens before DB save, decrypt when making API calls

2. **Shopee API Service** - `apps/backend/src/shops/shopee-api.service.ts`
   - Signature generation (HMAC-SHA256)
   - Rate limiter (bottleneck: 1000 req/min per shop)
   - Retry logic with exponential backoff
   - Token auto-refresh on 900002 error

3. **Shops Module** - Complete OAuth flow
   - `GET /api/shops/connect` → Generate OAuth URL
   - `GET /api/shops/callback?code=xxx&shop_id=yyy` → Exchange code for tokens
   - Store encrypted tokens in DB

**Signature Formula:**
```typescript
base_string = partner_id + api_path + timestamp + access_token + shop_id
signature = HMAC-SHA256(base_string, partner_key)
```

**Test:**
```bash
# Initiate OAuth
curl http://localhost:3000/api/shops/connect

# You'll receive authorization_url → Open in browser → Authorize
# Shopee redirects back to /api/shops/callback with code
```

---

### Task #9-13: Background Workers (BullMQ)

**Goal:** Automated data sync from Shopee every 15 minutes

**Setup BullMQ:**

1. Create queue module - `apps/backend/src/queues/queues.module.ts`
2. Define queues: `shopee-sync`, `profit-calc`, `notifications`
3. Create processors:
   - `ShopeeOrdersSyncProcessor` - Fetch orders + escrow details
   - `ShopeeStockSyncProcessor` - Update product stock
   - `ProfitCalcProcessor` - Aggregate profit per SKU
   - `NotificationProcessor` - Send alerts

**ShopeeSync Order Flow:**
```
1. GetOrderList(status=READY_TO_SHIP,SHIPPED,COMPLETED)
2. For each order_sn:
   - GetOrderDetail → extract items
   - GetEscrowDetail → extract commission_fee, service_fee, ams_commission_fee
3. Upsert to: orders, order_items, order_financials
4. Emit event → Trigger ProfitCalc
```

**Cron Setup:**
```typescript
// In shops.service.ts
@Cron('*/15 * * * *') // Every 15 minutes
async syncAllActiveShops() {
  const shops = await this.findAllActive();
  for (const shop of shops) {
    await this.queue.add('sync-orders', { shopId: shop.id });
    await this.queue.add('sync-stock', { shopId: shop.id });
  }
}
```

---

### Task #14-16: API Endpoints

**Goal:** Expose profit, orders, and settings via REST API

**Profit Endpoints:**

```typescript
// File: apps/backend/src/profit/profit.controller.ts
@Controller('profit')
@UseGuards(JwtAuthGuard)
export class ProfitController {
  @Get('sku')
  async getSkuProfit(@Query() query: SkuProfitQuery, @CurrentUser() user) {
    // Query sku_profit_summary with filters
    // Support pagination, sort, date range
    // Cache with Redis (TTL: 5 min)
  }

  @Get('summary')
  async getProfitSummary(@Query() query: ProfitSummaryQuery, @CurrentUser() user) {
    // Aggregate profit for dashboard KPIs
    // Calculate comparison with previous period
    // Return breakdown: gross, deductions, net profit, margin
  }
}
```

**Orders Endpoints:**
```typescript
@Get('orders')
async listOrders(@Query() query: OrderListQuery, @CurrentUser() user) {
  // List orders from all user shops
  // Sort by deadline_ship ASC (urgent first)
  // Filter by shop, status, date range
}
```

**Settings Endpoints:**
```typescript
@Put('settings')
async updateSettings(@Body() dto: UpdateUserSettingsDto, @CurrentUser() user) {
  // Update profitable_threshold, notification prefs
  // Validation: threshold 0-100
}
```

---

### Task #3, #17-22: Frontend React Application

**Goal:** Build user-facing dashboard

**Setup React App:**

```bash
# Initialize Vite React app
npm create vite@latest apps/frontend -- --template react-ts

# Install dependencies
cd apps/frontend
npm install react-router-dom @tanstack/react-query zustand axios
npm install -D tailwindcss postcss autoprefixer
npx tailwindcss init -p
```

**Package.json for Frontend:**
```json
{
  "name": "@shopeemonitor/frontend",
  "scripts": {
    "dev": "vite",
    "build": "tsc && vite build",
    "preview": "vite preview"
  },
  "dependencies": {
    "react": "^18.2.0",
    "react-dom": "^18.2.0",
    "react-router-dom": "^6.21.1",
    "@tanstack/react-query": "^5.17.9",
    "zustand": "^4.4.7",
    "axios": "^1.6.5",
    "recharts": "^2.10.4",
    "@shopeemonitor/shared": "*"
  }
}
```

**Key Pages to Build:**

1. **Login Page** (`/login`)
   - Email/password form
   - Call `POST /api/auth/login`
   - Store JWT in localStorage
   - Redirect to /dashboard

2. **Dashboard** (`/dashboard`)
   - KPI cards: Gross Revenue, Deductions, Net Profit, Margin
   - Period selector: Today / 7d / 30d
   - Breakdown collapsible panel
   - Use TanStack Query to fetch `/api/profit/summary`

3. **Profit per SKU** (`/profit`)
   - Data table with all SKU profit columns
   - Sort by net_profit, margin_percent
   - Filter: date range, shop, category, ad_status
   - Color-coded margin and ad_status badges

4. **Orders** (`/orders`)
   - Unified order list across shops
   - Highlight orders with deadline today
   - Filter: shop, status, deadline
   - Click row → modal with order detail

5. **Settings** (`/settings`)
   - Profit threshold slider
   - Connected shops list
   - "Connect New Shop" button → OAuth flow
   - Stock threshold management

**Auth Flow:**
```typescript
// File: apps/frontend/src/hooks/useAuth.ts
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface AuthState {
  token: string | null;
  refreshToken: string | null;
  user: User | null;
  login: (tokens: AuthResponse) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      token: null,
      refreshToken: null,
      user: null,
      login: (data) => set({
        token: data.access_token,
        refreshToken: data.refresh_token,
        user: data.user
      }),
      logout: () => set({ token: null, refreshToken: null, user: null }),
    }),
    { name: 'auth' }
  )
);
```

---

### Task #24: Testing

**Goal:** Ensure critical paths work correctly

**Integration Tests:**

```typescript
// File: apps/backend/test/auth.e2e-spec.ts
describe('Auth Flow (e2e)', () => {
  it('should register, login, and refresh token', async () => {
    // Register
    const registerRes = await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({ email: 'test@example.com', password: 'Test123!@#' })
      .expect(201);

    // Login
    const loginRes = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email: 'test@example.com', password: 'Test123!@#' })
      .expect(200);

    expect(loginRes.body.data.access_token).toBeDefined();

    // Refresh
    const refreshRes = await request(app.getHttpServer())
      .post('/api/auth/refresh')
      .send({ refresh_token: loginRes.body.data.refresh_token })
      .expect(200);

    expect(refreshRes.body.data.access_token).toBeDefined();
  });
});
```

**Mock Shopee API responses for testing sync workers.**

---

## Implementation Order

**Week 1-2:**
1. ✅ Setup (Done)
2. Auth system (Task #6)
3. Shopee OAuth & API (Tasks #7-8)

**Week 3-4:**
4. Background workers (Tasks #9-13)
5. API endpoints (Tasks #14-16)

**Week 5-6:**
6. Frontend app (Tasks #3, #17-22)
7. Testing (Task #24)
8. Documentation (Task #25)

---

## Testing Locally

### 1. Start Services
```bash
docker-compose up -d
```

### 2. Run Backend
```bash
cd apps/backend
npm install
npm run dev
```

### 3. Run Frontend (once ready)
```bash
cd apps/frontend
npm install
npm run dev
```

### 4. Access App
- Frontend: http://localhost:5173
- Backend API: http://localhost:3000/api

---

## Critical Implementation Notes

### 1. Token Encryption (CRITICAL!)
```typescript
// NEVER store Shopee tokens in plain text
import * as CryptoJS from 'crypto-js';

function encrypt(text: string): string {
  return CryptoJS.AES.encrypt(text, process.env.ENCRYPTION_KEY).toString();
}

function decrypt(ciphertext: string): string {
  return CryptoJS.AES.decrypt(ciphertext, process.env.ENCRYPTION_KEY).toString(CryptoJS.enc.Utf8);
}
```

### 2. Profit Calculation (CRITICAL!)
```typescript
// MUST extract ams_commission_fee from Shopee Escrow API
// NEVER hardcode or use manual input

const escrowData = await shopeeApi.getEscrowDetail(orderSn);
const amsCommission = escrowData.ams_commission_fee; // Different per order!

const netProfit = grossRevenue
  - escrowData.commission_fee
  - escrowData.service_fee
  - amsCommission; // ← This varies per product/order
```

### 3. Rate Limiting
```typescript
import Bottleneck from 'bottleneck';

// Max 1000 requests/min per shop
const limiter = new Bottleneck({
  reservoir: 1000,
  reservoirRefreshAmount: 1000,
  reservoirRefreshInterval: 60 * 1000, // 1 minute
});

await limiter.schedule(() => shopeeApi.getOrderList(...));
```

### 4. Error Recovery
```typescript
// Store last_synced_order_sn per shop
// On error, resume from last successful sync
// Don't re-fetch already synced orders
```

---

## Troubleshooting

### Node Version Too Old
Current: v12.22.9
Required: v18+

**Fix:**
```bash
# Install nvm (Node Version Manager)
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.7/install.sh | bash

# Install Node 18
nvm install 18
nvm use 18
node --version # Should show v18.x.x
```

### TypeORM Synchronize in Production
**Never use `synchronize: true` in production!**
Create migrations instead:
```bash
npm run typeorm migration:generate -- -n InitialSchema
npm run typeorm migration:run
```

### Shopee API Signature Errors
**Common causes:**
- Timestamp out of sync (use server time)
- Incorrect string concatenation order
- Wrong partner_id or partner_key
- Missing shop_id in signature

**Debug:**
```typescript
console.log('Base String:', baseString);
console.log('Expected Signature:', signature);
console.log('API Response:', response.data);
```

---

## Resources

- **Shopee API Docs:** https://open.shopee.com/documents
- **NestJS Docs:** https://docs.nestjs.com
- **TanStack Query:** https://tanstack.com/query
- **BullMQ Guide:** https://docs.bullmq.io

---

## Completion Checklist

- [ ] Task #6: Auth system working (register, login, refresh)
- [ ] Task #7: Shopee OAuth connection successful
- [ ] Task #8: ShopeeApiService with rate limiting
- [ ] Task #9: BullMQ queues configured
- [ ] Task #10: Orders sync job running
- [ ] Task #11: Stock sync job running
- [ ] Task #12: Profit calculation working
- [ ] Task #13: Notifications triggering
- [ ] Task #14: Profit API endpoints
- [ ] Task #15: Orders API endpoints
- [ ] Task #16: Settings API endpoints
- [ ] Task #3: Frontend app initialized
- [ ] Task #17: Login/register pages
- [ ] Task #18: Dashboard with KPIs
- [ ] Task #19: Profit SKU table
- [ ] Task #20: Orders page
- [ ] Task #21: Settings page
- [ ] Task #22: Layout components
- [ ] Task #23: Environment config
- [ ] Task #24: Tests passing
- [ ] Task #25: Documentation complete

---

**Phase 1 Foundation: ✅ COMPLETE**
**Ready to build features!**

*For questions or issues, refer to SKILL.md and PRD for detailed specifications.*
