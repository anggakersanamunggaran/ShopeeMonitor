# Authentication System Patterns

## File Structure
```
auth/
├── dto/
│   ├── register.dto.ts       # Email + password validation
│   ├── login.dto.ts          # Email + password validation
│   └── auth-response.dto.ts  # Access token, refresh token, user info
├── guards/
│   └── jwt-auth.guard.ts     # Protect routes with @UseGuards(JwtAuthGuard)
├── strategies/
│   └── jwt.strategy.ts       # Passport JWT strategy
├── interfaces/
│   └── jwt-payload.interface.ts  # JWT payload type
├── auth.controller.ts        # POST /api/auth/register, login, refresh, GET /api/auth/me
├── auth.service.ts           # Business logic
└── auth.module.ts            # Module configuration
```

## Key Implementation Details

### Password Hashing
- Using bcrypt with 10 rounds in UsersService.create()
- Password validation with bcrypt.compare() in UsersService.validatePassword()

### JWT Configuration
- Access token: JWT_SECRET, JWT_EXPIRES_IN (default: 24h)
- Refresh token: JWT_REFRESH_SECRET, JWT_REFRESH_EXPIRES_IN (default: 30d)
- Payload: { sub: userId, email }

### Protected Routes
```typescript
@UseGuards(JwtAuthGuard)
@Get('endpoint')
async protectedEndpoint(@Request() req) {
  // req.user contains { id, email }
}
```

### Auth Flow
1. Register: POST /api/auth/register → returns tokens + user
2. Login: POST /api/auth/login → returns tokens + user
3. Refresh: POST /api/auth/refresh (body: { refreshToken }) → returns new tokens
4. Get profile: GET /api/auth/me (requires Bearer token)

### Current User Decorator
- Location: `/home/angga/work/shopeemonitor/apps/backend/src/common/decorators/current-user.decorator.ts`
- Already exists, can be used with @CurrentUser() decorator

## Endpoints Implemented
- ✅ POST /api/auth/register
- ✅ POST /api/auth/login
- ✅ POST /api/auth/refresh
- ✅ GET /api/auth/me (protected)
