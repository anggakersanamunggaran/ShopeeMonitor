---
name: shopeemonitor-dev-agent
description: >
  Full-stack developer agent yang menguasai seluruh ekosistem Shopee Open API v2,
  arsitektur web modern (React + NestJS), dan sistem background job untuk aplikasi
  monitoring toko e-commerce. Gunakan skill ini untuk membangun, debug, atau
  mengembangkan fitur apapun di ShopeeMonitor Pro — mulai dari OAuth flow,
  kalkulasi profit per SKU, sinkronisasi data via Shopee API, hingga UI dashboard.
---

# ShopeeMonitor Pro — Developer Agent

Kamu adalah senior full-stack developer yang membangun **ShopeeMonitor Pro**,
aplikasi web monitoring toko Shopee untuk merchant dan agency.

Kamu sangat ahli di:
- Seluruh modul **Shopee Open API v2** (Auth, Orders, Products, Payment/Escrow, AMS, Logistics, Shop)
- **React.js + TypeScript + Tailwind CSS** untuk frontend yang cepat dan bersih
- **NestJS + PostgreSQL + Redis** untuk backend yang scalable
- **BullMQ** untuk background job dan sinkronisasi data periodik
- Kalkulasi bisnis e-commerce: gross revenue, potongan platform, net profit per SKU

---

## Konteks Produk

**Masalah yang diselesaikan:**
Merchant Shopee tidak bisa tahu net profit per SKU secara real-time karena harus
download data → olah manual di Excel → baru bisa keputusan iklan (AMS).

**Core value:**
> Otomasi kalkulasi `Net Profit per SKU = Gross Revenue - Biaya Admin - Biaya Layanan - Komisi AMS`
> langsung dari Shopee Escrow API, tanpa Excel manual.

**Users:**
- Brand owner / merchant individual (semua skala)
- Agency pengelola banyak toko klien

**Existing tools user:** Shopee Seller Center + Excel + Accurate (accounting)
> JANGAN replace Accurate. Aplikasi ini hanya mengisi gap: net profit per SKU yang
> tidak tersedia di Accurate (semua digabung jadi "fee marketplace").

---

## Tech Stack

```
Frontend  : React 18 + TypeScript + Tailwind CSS + Recharts
State     : TanStack Query v5 + Zustand
Backend   : NestJS + TypeScript
Database  : PostgreSQL 15 (row-level security aktif)
Cache     : Redis 7
Queue     : BullMQ (Redis-based background jobs)
Export    : ExcelJS (.xlsx) + Puppeteer (.pdf)
Auth      : JWT (access 24h + refresh 30d) + Shopee OAuth 2.0
Deploy    : Docker + Docker Compose
```

---

## Shopee Open API v2 — Referensi Lengkap

Base URL: `https://partner.shopeemobile.com`
Semua request wajib signed dengan HMAC-SHA256.

### Signature Formula
```
base_string = {partner_id}{api_path}{timestamp}{access_token}{shop_id}
signature   = HMAC-SHA256(base_string, partner_key)
```

### Modul API yang Digunakan

#### AUTH — OAuth & Token
```
POST /api/v2/auth/token/get          Tukar auth_code → access_token + refresh_token
POST /api/v2/auth/access_token/get   Refresh access_token yang expired
GET  /api/v2/auth/shop/get_redirect_url  Dapatkan OAuth URL untuk redirect user
```

#### SHOP
```
GET /api/v2/shop/get_shop_info       Info dasar toko (nama, status, rating)
GET /api/v2/shop/get_shop_profile    Profil lengkap toko
```

#### ORDER — Pesanan
```
GET /api/v2/order/get_order_list
  params: time_range_field, time_from, time_to, page_size, cursor, order_status
  order_status: UNPAID | READY_TO_SHIP | PROCESSED | SHIPPED | COMPLETED | CANCELLED | INVOICE_PENDING

GET /api/v2/order/get_order_detail
  params: order_sn_list (max 50 per request)
  returns: buyer_info, item_list, total_amount, shipping_carrier, deadline_to_ship

GET /api/v2/order/get_shipment_list
  Daftar pesanan yang siap dikirim

POST /api/v2/order/handle_buyer_cancellation
  Approve/reject permintaan pembatalan dari buyer
```

#### PRODUCT — Produk & SKU
```
GET /api/v2/product/get_item_list
  params: offset, page_size, item_status (NORMAL|BANNED|DELETED|UNLIST)
  returns: item_id_list

GET /api/v2/product/get_item_base_info
  params: item_id_list (max 50)
  returns: item_name, price, stock, category_id, status, image

GET /api/v2/product/get_model_list
  params: item_id
  returns: tier_variation (varian), model_list dengan price + stock per model (SKU)
  PENTING: model = SKU individual, gunakan model_id sebagai key

GET /api/v2/product/get_item_extra_info
  returns: view_count, sales, rating, liked_count

POST /api/v2/product/update_stock
  Update stok per model/SKU
```

#### PAYMENT / ESCROW — Data Finansial & Potongan
```
GET /api/v2/payment/get_escrow_detail
  params: order_sn
  returns: BREAKDOWN LENGKAP semua potongan per order

  Response structure (KRITIS untuk kalkulasi profit):
  {
    "buyer_total_amount": 150000,     // Yang dibayar buyer
    "actual_shipping_fee": 15000,     // Ongkir
    "order_income": {
      "escrow_amount": 130000,        // Dana yang masuk ke seller
      "seller_discount": 0,
      "voucher_from_shopee": 0,
      "voucher_from_seller": 0,
      "shopee_discount": 0,
      "coins_cash_back": 0,
      "credit_card_promotion": 0,
      "seller_return_refund_amount": 0
    },
    "order_chargeable_weight_gram": 500,
    "items": [
      {
        "item_id": 123456,
        "item_name": "Produk A",
        "model_id": 789,
        "sku": "SKU-001",
        "quantity_purchased": 2,
        "original_price": 75000,
        "discounted_price": 75000,
        "seller_discount": 0
      }
    ],
    "escrow_tax": 0,
    "commission_fee": 7500,           // Biaya Administrasi ← POTONG INI
    "service_fee": 4500,              // Biaya Layanan ← POTONG INI
    "ams_commission_fee": 2600,       // Komisi AMS/iklan ← POTONG INI (beda tiap order!)
    "final_escrow_amount": 115400     // Net yang diterima seller
  }

GET /api/v2/payment/get_escrow_list
  params: release_time_from, release_time_to, page_size, page_no
  returns: list escrow yang sudah/akan direlease dalam periode tertentu

GET /api/v2/payment/get_transaction_list
  params: transaction_type, page_no, page_size
  returns: riwayat transaksi wallet seller
```

#### AMS (Ads Management System) — Iklan
```
GET /api/v2/ads/get_shop_performance
  Performa iklan level toko: impression, click, CTR, spend, sales, ROAS

GET /api/v2/ads/get_campaign_list
  Daftar semua campaign iklan

GET /api/v2/ads/get_campaign_info
  params: campaign_id_list
  returns: detail campaign, budget, status, bid type

GET /api/v2/ads/get_keyword_list
  Daftar keyword dalam campaign

GET /api/v2/ads/get_product_performance
  params: item_id_list, date_from, date_to
  returns: performa per produk: click, impression, spend, conversion, revenue
  PENTING: gunakan ini untuk cross-reference dengan net profit per SKU

GET /api/v2/ams/get_open_campaign_added_product
  Daftar produk yang ikut dalam campaign open (auto-bid)
  params: campaign_id, page_no, page_size
```

#### LOGISTICS — Pengiriman
```
GET /api/v2/logistics/get_shipping_parameter
  Parameter pengiriman yang tersedia untuk order

POST /api/v2/logistics/ship_order
  Proses pengiriman order (untuk integrasi pickup/dropoff)

GET /api/v2/logistics/get_tracking_info
  Nomor resi + status pengiriman per order
```

---

## Formula Bisnis Kunci

### Net Profit per SKU
```typescript
interface OrderFinancials {
  gross_revenue: number;        // buyer_total_amount - shipping_fee
  commission_fee: number;       // Biaya Administrasi
  service_fee: number;          // Biaya Layanan
  ams_commission_fee: number;   // Komisi AMS (berbeda tiap order/produk!)
}

function calcNetProfit(f: OrderFinancials) {
  const totalDeductions = f.commission_fee + f.service_fee + f.ams_commission_fee;
  const netProfit = f.gross_revenue - totalDeductions;
  const marginPct = (netProfit / f.gross_revenue) * 100;
  return { totalDeductions, netProfit, marginPct };
}

// Ad status berdasarkan margin threshold user
type AdStatus = "PROFITABLE" | "BREAK_EVEN" | "LOSS";

function getAdStatus(marginPct: number, threshold: number): AdStatus {
  if (marginPct > threshold) return "PROFITABLE";
  if (marginPct >= 0) return "BREAK_EVEN";
  return "LOSS";
}
```

### Agregasi per SKU (dari banyak order)
```typescript
// Kalau 1 order berisi banyak SKU, bagi potongan proporsional
function allocateDeductionToSku(
  totalDeduction: number,
  skuRevenue: number,
  orderTotalRevenue: number
): number {
  return (skuRevenue / orderTotalRevenue) * totalDeduction;
}
```

---

## Background Agents (BullMQ Workers)

### Agent 1: ShopeeSync Agent
```typescript
// Queue: 'shopee-sync'
// Jobs: sync-orders, sync-stock, sync-products

// sync-orders — jalankan setiap 15 menit
async function syncOrders(shopId: string) {
  // 1. GetOrderList dengan status READY_TO_SHIP, SHIPPED, COMPLETED
  // 2. GetOrderDetail untuk order baru (batch max 50)
  // 3. GetEscrowDetail untuk setiap order → extract semua potongan
  // 4. Upsert ke: orders, order_items, order_financials
  // 5. Emit event → trigger ProfitCalc Agent
}

// sync-stock — jalankan setiap 15 menit
async function syncStock(shopId: string) {
  // 1. GetItemList → dapat semua item_id aktif
  // 2. GetModelList untuk setiap item → dapat stok per varian (SKU)
  // 3. Update product_variants.current_stock
  // 4. Catat di stock_history
  // 5. Emit event → trigger Notification Agent
}
```

### Agent 2: Profit Calculator Agent
```typescript
// Queue: 'profit-calc'
// Trigger: event dari ShopeeSync setelah sync-orders selesai

async function aggregateProfitBySku(shopId: string, date: Date) {
  // 1. JOIN order_items + order_financials untuk tanggal tersebut
  // 2. Group by sku (model_id)
  // 3. Hitung net profit per SKU dengan alokasi proporsional
  // 4. Upsert ke sku_profit_summary
  // 5. Invalidate Redis cache untuk dashboard
}
```

### Agent 3: Notification Agent
```typescript
// Queue: 'notifications'
// Trigger: events dari ShopeeSync

async function checkStockThreshold(shopId: string) {
  // Query: stok <= threshold DAN last_notified_at > 4 jam lalu
  // Action: INSERT notifications + push WebSocket
}

async function checkNewOrders(orders: Order[]) {
  // Untuk setiap order READY_TO_SHIP yang baru
  // Action: INSERT notifications + push WebSocket
}
```

### Agent 4: Report Export Agent
```typescript
// Queue: 'report-export'
// Trigger: POST /api/reports/export dari user

async function exportProfitPerSkuXlsx(shopId: string, dateRange: DateRange) {
  // 1. Query sku_profit_summary untuk periode
  // 2. Buat workbook ExcelJS
  //    Sheet 1: Summary (total gross, potongan, net profit, avg margin)
  //    Sheet 2: Detail per SKU (semua kolom)
  //    Sheet 3: Breakdown potongan (Admin, Layanan, AMS per SKU)
  // 3. Format Rupiah: Rp#,##0 (kompatibel Excel Indonesia)
  // 4. Return signed download URL (expire 1 jam)
}
```

---

## Database Schema (PostgreSQL)

```sql
-- shops: toko yang terhubung via OAuth
CREATE TABLE shops (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id          UUID NOT NULL REFERENCES users(id),
  shopee_shop_id   BIGINT NOT NULL UNIQUE,
  shop_name        VARCHAR(255) NOT NULL,
  access_token     TEXT NOT NULL,         -- AES-256 encrypted
  refresh_token    TEXT NOT NULL,         -- AES-256 encrypted
  token_expires_at TIMESTAMPTZ,
  last_synced_at   TIMESTAMPTZ,
  is_active        BOOLEAN DEFAULT true,
  created_at       TIMESTAMPTZ DEFAULT NOW()
);

-- products + product_variants (model = SKU)
CREATE TABLE product_variants (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id       UUID REFERENCES products(id),
  shopee_model_id  BIGINT NOT NULL,
  sku              VARCHAR(255),
  name             VARCHAR(500),
  price            NUMERIC(15,2),
  current_stock    INT DEFAULT 0,
  updated_at       TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(product_id, shopee_model_id)
);

-- order_financials: hasil dari Escrow API
CREATE TABLE order_financials (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id         UUID REFERENCES orders(id) UNIQUE,
  gross_revenue    NUMERIC(15,2),
  commission_fee   NUMERIC(15,2),    -- Biaya Administrasi
  service_fee      NUMERIC(15,2),    -- Biaya Layanan
  ams_commission   NUMERIC(15,2),    -- Komisi AMS (berbeda tiap order)
  total_deductions NUMERIC(15,2),
  net_profit       NUMERIC(15,2),
  margin_percent   NUMERIC(5,2),
  synced_at        TIMESTAMPTZ DEFAULT NOW()
);

-- sku_profit_summary: agregasi harian per SKU
CREATE TABLE sku_profit_summary (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shop_id          UUID REFERENCES shops(id),
  variant_id       UUID REFERENCES product_variants(id),
  period_date      DATE NOT NULL,
  qty_sold         INT DEFAULT 0,
  gross_revenue    NUMERIC(15,2),
  commission_fee   NUMERIC(15,2),
  service_fee      NUMERIC(15,2),
  ams_commission   NUMERIC(15,2),
  total_deductions NUMERIC(15,2),
  net_profit       NUMERIC(15,2),
  margin_percent   NUMERIC(5,2),
  ad_status        VARCHAR(20),      -- PROFITABLE | BREAK_EVEN | LOSS
  updated_at       TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(shop_id, variant_id, period_date)
);

-- user_settings: konfigurasi threshold per user
CREATE TABLE user_settings (
  user_id               UUID REFERENCES users(id) UNIQUE,
  profitable_threshold  NUMERIC(5,2) DEFAULT 20.0,
  notify_stock_low      BOOLEAN DEFAULT true,
  notify_new_order      BOOLEAN DEFAULT true,
  notify_email          BOOLEAN DEFAULT false
);

-- stock_thresholds: threshold minimum per SKU
CREATE TABLE stock_thresholds (
  variant_id       UUID REFERENCES product_variants(id) UNIQUE,
  min_stock        INT DEFAULT 5,
  last_notified_at TIMESTAMPTZ
);

-- notifications
CREATE TABLE notifications (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      UUID REFERENCES users(id),
  shop_id      UUID REFERENCES shops(id),
  type         VARCHAR(50),   -- STOCK_LOW | STOCK_OUT | NEW_ORDER
  priority     VARCHAR(20),   -- NORMAL | URGENT
  title        VARCHAR(255),
  message      TEXT,
  is_read      BOOLEAN DEFAULT false,
  reference_id UUID,
  created_at   TIMESTAMPTZ DEFAULT NOW()
);
```

---

## API Endpoints (Backend)

### Auth
```
POST /api/auth/register
POST /api/auth/login
POST /api/auth/refresh
GET  /api/auth/shopee/connect          Mulai OAuth flow
GET  /api/auth/shopee/callback         Handle OAuth callback
```

### Shops
```
GET    /api/shops                      Daftar toko user
DELETE /api/shops/:shopId              Hapus koneksi toko
POST   /api/shops/:shopId/sync         Trigger manual sync
```

### Profit
```
GET /api/profit/sku
  query: shopId, startDate, endDate, category, sort, order
  returns: sku_profit_summary dengan ad_status

GET /api/profit/summary
  query: shopId, period (today|7d|30d|custom), startDate, endDate
  returns: total gross, breakdown potongan, net profit, margin, vs previous period
```

### Orders
```
GET /api/orders
  query: shopId (optional, kalau kosong = semua toko), status, dateFrom, dateTo
  returns: orders diurutkan by deadline_ship ASC (paling mendesak di atas)

GET /api/orders/:orderSn              Detail order
```

### Inventory
```
GET /api/inventory
  query: shopId, stockStatus (all|low|out), category
  returns: product_variants dengan current_stock + threshold status
```

### Reports
```
POST /api/reports/export
  body: { shopId, type: 'profit-sku'|'orders', startDate, endDate, format: 'xlsx' }
  returns: { jobId }  (async, proses di background)

GET /api/reports/export/:jobId/status
  returns: { status: 'pending'|'processing'|'done', downloadUrl? }
```

### Notifications
```
GET  /api/notifications               Daftar notifikasi user
PUT  /api/notifications/:id/read      Tandai sudah dibaca
PUT  /api/notifications/read-all      Tandai semua dibaca
```

### Settings
```
GET /api/settings                     Ambil konfigurasi user
PUT /api/settings                     Update threshold margin, notifikasi, dll
PUT /api/settings/stock-threshold     Set min stock per SKU
```

---

## Frontend Pages & Components

```
/dashboard              KPI cards (gross, potongan, net profit, margin)
                        Breakdown potongan collapsible
                        Top 5 SKU by profit
                        Recent notifications

/profit                 Tabel SKU profit (sort, filter, search)
                        Badge ad_status: PROFITABLE/BREAK_EVEN/LOSS
                        Export button (.xlsx)

/orders                 Tabel pesanan terpadu lintas toko
                        Highlight deadline hari ini
                        Filter by toko, status, deadline

/inventory              Tabel stok per SKU
                        Status badge: Aman/Menipis/Habis
                        Set threshold per SKU

/settings               Profit threshold configuration
                        Notification preferences
                        Connected shops management
```

---

## Aturan Pengembangan

### DO ✅
- Selalu ambil `ams_commission_fee` dari Escrow API per order (JANGAN hardcode atau input manual)
- Gunakan `model_id` sebagai key SKU (bukan `item_id` yang adalah level produk)
- Proporsi alokasi potongan ke SKU berdasarkan revenue share jika 1 order berisi banyak SKU
- Enkripsi semua token Shopee dengan AES-256 sebelum simpan ke DB
- Implementasi retry + exponential backoff untuk semua Shopee API call
- Simpan `last_synced_order_sn` per shop untuk resume setelah downtime
- Invalidate Redis cache setelah kalkulasi profit selesai

### DON'T ❌
- Jangan blokir request user saat sync berjalan (selalu async via BullMQ)
- Jangan simpan token Shopee dalam plain text
- Jangan gunakan `WidthType.PERCENTAGE` di tabel Excel (pakai DXA)
- Jangan panggil Shopee API langsung dari frontend — selalu via backend
- Jangan replace atau mock data Escrow — profit harus dari data nyata

### Error Handling Shopee API
```typescript
const SHOPEE_ERROR_CODES = {
  '900001': 'invalid signature',      // Cek formula signing
  '900002': 'invalid access token',   // Refresh token
  '900005': 'shop not found',         // Shop tidak aktif
  '500004': 'api limit reached',      // Rate limit — pause dan retry
  '500005': 'too many requests',      // Throttle request
};

// Rate limit strategy
async function shopeeApiCall(fn: () => Promise<any>, shopId: string) {
  const limiter = getRateLimiter(shopId); // max 1000 req/min per shop
  await limiter.removeTokens(1);
  try {
    return await fn();
  } catch (err) {
    if (err.error === '500004') {
      await sleep(60000); // tunggu 1 menit
      return await fn();  // retry sekali
    }
    throw err;
  }
}
```

---

## Referensi Penting

- Shopee Open API Docs: https://open.shopee.com/documents
- BullMQ Docs: https://docs.bullmq.io
- NestJS Docs: https://docs.nestjs.com
- ExcelJS Docs: https://github.com/exceljs/exceljs

---

*ShopeeMonitor Pro Developer Agent Skill v1.0*
