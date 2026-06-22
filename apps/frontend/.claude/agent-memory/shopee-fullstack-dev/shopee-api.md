# Shopee API Integration Patterns

## Services
- **EncryptionService**: `/common/services/encryption.service.ts` - AES-256 encryption/decryption for tokens
- **ShopeeApiService**: `/common/services/shopee-api.service.ts` - API client with signature generation, rate limiting

## OAuth 2.0 Flow

### 1. Connect Shop (Initiate OAuth)
```
GET /api/shops/connect (protected)
→ Redirects to Shopee authorization URL
```

### 2. OAuth Callback
```
GET /api/shops/callback?code=xxx&shop_id=xxx&state=xxx
→ Exchange code for access_token + refresh_token
→ Get shop info from Shopee
→ Create/update shop in database with encrypted tokens
→ Redirect to frontend /settings?success=shop_connected
```

### 3. Token Refresh
- Automatic: ShopsService.refreshTokenIfNeeded() checks token expiry (5min buffer)
- Called before any API call to ensure valid token
- On refresh failure: shop.isActive = false

## Shopee API Signature Generation

### Partner-level (no shop context)
```
HMAC-SHA256(partner_key, partner_id + path + timestamp)
```

### Shop-level (with access token)
```
HMAC-SHA256(partner_key, partner_id + path + timestamp + access_token + shop_id)
```

## Rate Limiting
- Bottleneck limiter: 500 req/min, max 10 concurrent
- Shopee allows 1000 req/min per partner (being conservative)
- Min 120ms between requests

## API Call Methods

### callPartnerApi(path, params)
- For partner-level endpoints (token refresh, etc.)
- Auto-generates signature with partner_id + timestamp

### callShopApi(path, accessToken, shopId, params, method, body)
- For shop-level endpoints (products, orders, etc.)
- Auto-generates signature with access_token + shop_id

## Key Endpoints Used
- `/api/v2/shop/auth_partner` - OAuth authorization
- `/api/v2/auth/token/get` - Exchange code for tokens
- `/api/v2/auth/access_token/get` - Refresh tokens
- `/api/v2/shop/get_shop_info` - Get shop details

## Token Storage
- Stored encrypted in database (AES-256)
- ENCRYPTION_KEY must be 32 characters
- Decrypted on-the-fly when making API calls
- Never sent to frontend

## Shop Management Endpoints
- ✅ GET /api/shops - List user's shops
- ✅ GET /api/shops/connect - Initiate OAuth
- ✅ GET /api/shops/callback - OAuth callback
- ✅ POST /api/shops/:id/deactivate - Deactivate shop
- ✅ DELETE /api/shops/:id - Delete shop
- ✅ POST /api/shops/:id/sync - Manual sync trigger (TODO: implement workers)
