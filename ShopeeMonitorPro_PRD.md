# ShopeeMonitor Pro — Product Requirements Document
> Version: 1.2 | Status: Ready for Development | Updated: Februari 2026
> Platform: Web Application (Browser)

---

## 📋 Table of Contents
1. [Project Overview](#1-project-overview)
2. [User Persona (Data Nyata)](#2-user-persona-data-nyata)
3. [User Stories & Acceptance Criteria](#3-user-stories--acceptance-criteria)
4. [Feature Requirements](#4-feature-requirements)
5. [Technical Architecture](#5-technical-architecture)
6. [API Integration — Shopee Open API](#6-api-integration--shopee-open-api)
7. [Agents & Skills Definition](#7-agents--skills-definition)
8. [Data Models](#8-data-models)
9. [Non-Functional Requirements](#9-non-functional-requirements)
10. [Development Roadmap](#10-development-roadmap)

---

## 1. Project Overview

### Problem Statement

Berdasarkan riset langsung dengan pengguna (merchant aktif Shopee), ditemukan 3 masalah utama:

| # | Masalah | Dampak |
|---|---------|--------|
| 1 | **Profit per SKU tidak bisa diketahui langsung** — harus download data, olah manual di Excel, baru tahu profit real setelah semua potongan | Keputusan scale up / takedown iklan (AMS) jadi lambat dan rawan salah |
| 2 | **Potongan Shopee tidak terinci di sistem accounting (Accurate)** — semua digabung jadi 1 baris "fee marketplace" | Tidak bisa analisis profitabilitas per produk |
| 3 | **Tidak ada satu tempat untuk monitor pesanan lintas toko** — harus login satu per satu untuk tahu pesanan mana yang perlu diprioritaskan | Operasional lambat, potensi pesanan terlambat diproses |

### Solution

Aplikasi web yang menjadi **jembatan antara data Shopee dan keputusan bisnis**, khususnya:
- Kalkulasi **net profit per SKU otomatis** (tanpa Excel manual) sebagai dasar keputusan iklan
- **Dashboard pesanan terpadu** lintas toko untuk prioritisasi pengiriman
- **Breakdown potongan Shopee** yang rinci (Biaya Admin, Biaya Layanan, Komisi AMS) — melengkapi data di Accurate yang masih global

### Scope & Boundary

> ⚠️ Aplikasi ini **TIDAK menggantikan Accurate**. Fokusnya mengisi gap data yang tidak tersedia di Accurate, yaitu net profit per SKU dengan breakdown potongan lengkap.

---

## 2. User Persona (Data Nyata)

### Persona — Abang, Brand Owner & Advertiser Aktif

```
Sumber data : Wawancara langsung (Februari 2026)
Peran       : Pemilik toko Shopee, mengelola iklan AMS sendiri
Tools saat ini : Shopee Seller Center + Microsoft Excel + Accurate
```

#### Rutinitas Harian
1. **Cek status pesanan** → identifikasi pengiriman mana yang perlu diprioritaskan
2. **Cek performa iklan (AMS)** → evaluasi iklan mana yang perlu di-scale up atau di-takedown

#### Alur Kerja Saat Ini (Yang Menyakitkan)
```
Buka Shopee Seller Center
        ↓
Download data penjualan + data iklan
        ↓
Buka Excel, susun tabel manual
        ↓
Buat rumus dengan key SKU
        ↓
Hitung profit per SKU (gross - semua potongan)
        ↓
Baru bisa keputusan: scale up iklan? atau takedown?

Estimasi waktu: 1–2 jam per sesi analisis
```

#### Pain Points (Prioritas)
| Prioritas | Pain Point | Konteks |
|-----------|-----------|---------|
| P0 | Tidak tahu **net profit per SKU** secara real-time | Semua potongan harus dihitung manual di Excel |
| P0 | **Biaya Komisi AMS berbeda tiap produk** — tidak ada yang merangkum otomatis | Tergantung setting iklan per SKU |
| P1 | Harus login satu per satu untuk **cek pesanan lintas toko** | Mau tahu pesanan mana yang prioritas |
| P1 | **Stok tiba-tiba habis** tanpa notifikasi | Pernah terjadi, produk jadi tidak terjual padahal ready |
| P2 | Data penjualan di Accurate hanya global (1 baris "fee marketplace") | Tidak bisa drill-down per SKU di Accurate |

#### Goals
- **Primary:** Lihat net profit per SKU real-time → keputusan iklan AMS lebih cepat & akurat
- **Secondary:** Monitor semua pesanan lintas toko dari satu tempat
- **Tertiary:** Dapat notifikasi stok kritis sebelum terlambat

#### Quote Langsung dari User
> *"Analisa performa iklan itu paling bikin pusing karena perlu diolah lagi secara real profit-nya, jadi banyak data yang diolah, perlu di-download dulu ke Excel terus dibuat rumus dengan key SKU produk untuk cek profit per SKU-nya. Hasilnya jadi penentuan iklan ini mau di-scale up atau di-takedown."*

---

## 3. User Stories & Acceptance Criteria

---

### EPIC 1: Net Profit per SKU (Core Feature)

#### US-001 — Lihat Net Profit per SKU Tanpa Excel
```
Sebagai merchant yang aktif pasang iklan AMS,
Saya ingin melihat net profit per SKU secara otomatis di dashboard,
Supaya saya tidak perlu download data dan hitung manual di Excel setiap hari.
```

**Acceptance Criteria:**
- [ ] Halaman "Profit per SKU" menampilkan tabel dengan kolom:
  - Nama Produk / SKU
  - Qty Terjual
  - Gross Revenue (Rp)
  - Biaya Administrasi (Rp)
  - Biaya Layanan (Rp)
  - Biaya Komisi AMS (Rp) — diambil per order dari escrow
  - Total Potongan (Rp)
  - Net Profit (Rp) — highlighted
  - Margin (%) — highlighted
- [ ] Formula kalkulasi:
  ```
  Net Profit = Gross Revenue
             - Biaya Administrasi
             - Biaya Layanan
             - Biaya Komisi AMS

  Margin (%) = (Net Profit / Gross Revenue) x 100
  ```
- [ ] Biaya Komisi AMS ditarik otomatis dari data escrow Shopee per order (bukan input manual), karena nilainya berbeda tiap produk
- [ ] Tabel bisa diurutkan (sort) berdasarkan kolom Net Profit atau Margin
- [ ] Filter berdasarkan: rentang tanggal, kategori produk, nama SKU
- [ ] Warna margin: hijau jika margin > threshold, merah jika di bawah threshold
- [ ] Threshold margin bisa diatur sendiri oleh pengguna di Settings

#### US-002 — Keputusan Iklan Berdasarkan Profit
```
Sebagai merchant yang kelola iklan AMS,
Saya ingin tahu langsung SKU mana yang iklannya profitable vs rugi,
Supaya saya bisa langsung putuskan scale up atau takedown tanpa analisis manual.
```

**Acceptance Criteria:**
- [ ] Kolom tambahan di tabel SKU: **Status Iklan** (Profitable / Break Even / Rugi)
- [ ] Status dihitung dari: jika Margin > X% → Profitable, jika 0–X% → Break Even, jika < 0% → Rugi
- [ ] Nilai X% (threshold) bisa dikonfigurasi per pengguna di Settings
- [ ] Filter cepat: tampilkan hanya SKU "Rugi" atau hanya "Profitable"
- [ ] Bisa ekspor tabel ke .xlsx untuk arsip atau cross-check dengan Accurate

#### US-003 — Dashboard Ringkasan Profit Harian
```
Sebagai merchant,
Saya ingin lihat ringkasan profit bersih hari ini di dashboard utama,
Supaya saya langsung tahu kondisi keuangan toko tanpa perlu masuk ke halaman detail.
```

**Acceptance Criteria:**
- [ ] Kartu KPI di dashboard menampilkan:
  - Gross Revenue hari ini (Rp)
  - Total Potongan Shopee (Rp)
  - Net Profit hari ini (Rp) — ukuran font lebih besar
  - Margin hari ini (%) — dengan indikator warna
- [ ] Perbandingan vs hari kemarin (naik/turun berapa %)
- [ ] Breakdown potongan bisa di-expand:
  ```
  Total Potongan: Rp309.464
  ├── Biaya Administrasi : Rp160.000
  ├── Biaya Layanan      : Rp96.000
  └── Biaya Komisi AMS   : Rp52.214  (per produk berbeda)
  ```
- [ ] Tampilan periode bisa switch: Hari Ini / 7 Hari / 30 Hari

---

### EPIC 2: Monitor Pesanan & Prioritisasi Pengiriman

#### US-004 — Dashboard Pesanan Terpadu Lintas Toko
```
Sebagai merchant yang kelola lebih dari 1 toko Shopee,
Saya ingin melihat semua pesanan masuk dari semua toko dalam satu tampilan,
Supaya saya tahu mana yang perlu diprioritaskan tanpa harus login satu per satu.
```

**Acceptance Criteria:**
- [ ] Halaman "Pesanan" menampilkan semua order dari semua toko yang terhubung
- [ ] Setiap baris order menampilkan: Nama Toko, No. Order, Produk, Qty, Status, Deadline Kirim
- [ ] Filter berdasarkan: Toko, Status Order, Deadline Kirim (hari ini / besok / semua)
- [ ] Sort berdasarkan deadline kirim (paling mendesak di atas)
- [ ] Badge jumlah pesanan per toko terlihat di navigasi
- [ ] Status pesanan: Perlu Diproses / Siap Kirim / Dalam Pengiriman / Selesai
- [ ] Highlight otomatis pesanan yang deadline-nya hari ini

#### US-005 — Notifikasi Pesanan Masuk
```
Sebagai merchant,
Saya ingin mendapat notifikasi ketika ada pesanan baru masuk,
Supaya saya tidak telat memproses pesanan.
```

**Acceptance Criteria:**
- [ ] Notifikasi in-app muncul ketika ada order baru (status: READY_TO_SHIP)
- [ ] Badge counter di ikon notifikasi bertambah
- [ ] Klik notifikasi langsung menuju detail order tersebut

---

### EPIC 3: Manajemen Stok

#### US-006 — Notifikasi Stok Kritis
```
Sebagai merchant,
Saya ingin dapat notifikasi ketika stok produk menipis atau habis,
Supaya saya bisa restock sebelum produk tidak bisa dijual padahal barang ready.
```

**Acceptance Criteria:**
- [ ] Pengguna bisa set threshold minimum stok per SKU
- [ ] Notifikasi in-app ketika stok <= threshold
- [ ] Notifikasi in-app URGENT ketika stok = 0
- [ ] Halaman Inventory menampilkan status stok visual:
  - Aman: stok > threshold
  - Menipis: stok <= threshold
  - Habis: stok = 0
- [ ] Stok sinkron dari Shopee setiap 15 menit
- [ ] Tampilkan "Terakhir diperbarui: X menit lalu"

---

### EPIC 4: Laporan untuk Rekonsiliasi dengan Accurate

#### US-007 — Ekspor Laporan Net Profit per SKU
```
Sebagai merchant yang pakai Accurate untuk accounting,
Saya ingin bisa ekspor laporan net profit per SKU dengan breakdown potongan lengkap,
Supaya data ini bisa jadi pelengkap rekonsiliasi di Accurate yang masih global.
```

**Acceptance Criteria:**
- [ ] Tombol ekspor .xlsx di halaman Profit per SKU
- [ ] File Excel berisi kolom: Tanggal, Nama SKU, Gross Revenue, Biaya Admin, Biaya Layanan, Komisi AMS, Net Profit, Margin %
- [ ] Bisa filter periode sebelum ekspor
- [ ] Format angka menggunakan format Rupiah (Rp) yang kompatibel dengan Excel Indonesia

---

## 4. Feature Requirements

### Priority Matrix

| Fitur | Priority | Alasan (dari data user) |
|-------|----------|------------------------|
| Net profit per SKU otomatis | P0 | Pain point terbesar — gantikan Excel manual |
| Breakdown potongan Shopee (Admin, Layanan, AMS) | P0 | Komisi AMS beda tiap produk, harus dari escrow |
| Status iklan per SKU (Profitable / Break Even / Rugi) | P0 | Tujuan utama: keputusan scale up / takedown iklan |
| Dashboard pesanan terpadu lintas toko | P0 | Prioritisasi pengiriman adalah rutinitas harian |
| Koneksi Shopee OAuth multi-toko | P0 | Prerequisite semua fitur |
| Threshold margin + konfigurasi per user | P1 | Tiap merchant beda target margin |
| Notifikasi stok kritis (in-app) | P1 | Pernah terjadi, penting tapi masih bisa handle |
| Ekspor .xlsx net profit per SKU | P1 | Cross-check & rekonsiliasi dengan Accurate |
| Kartu KPI profit harian di dashboard | P1 | Summary cepat sebelum analisis lebih dalam |
| Filter & sort tabel SKU | P1 | Perlu untuk fokus ke SKU bermasalah |
| Perbandingan profit antar periode | P2 | Evaluasi tren, bukan kebutuhan harian |
| Notifikasi email | P2 | Nice to have, in-app sudah cukup untuk awal |
| Laporan branded untuk klien | P2 | Untuk kebutuhan agency, fase berikutnya |
| Integrasi langsung ke Accurate | Out of Scope v1 | Risiko kompleksitas tinggi, tidak diminta |

---

## 5. Technical Architecture

### Tech Stack

```
Frontend   : React.js + TypeScript + Tailwind CSS
Charts     : Recharts
State      : TanStack Query (React Query) + Zustand
Backend    : Node.js + NestJS (TypeScript)
Database   : PostgreSQL
Cache      : Redis
Queue      : BullMQ (Redis-based)
Export     : ExcelJS (.xlsx) + Puppeteer (.pdf)
Auth       : JWT + Refresh Token + Shopee OAuth 2.0
Deploy     : Docker + Docker Compose
```

### System Architecture

```
┌─────────────────────────────────────────────────────────┐
│                    Frontend (React)                     │
│  [Dashboard]  [Profit/SKU]  [Pesanan]  [Inventory]     │
│  [Laporan]    [Settings]                                │
└────────────────────────┬────────────────────────────────┘
                         │ HTTPS REST API
┌────────────────────────▼────────────────────────────────┐
│                   Backend (NestJS)                      │
│                                                         │
│  [Auth Module]  [Orders Module]  [Profit Module]        │
│  [Stock Module] [Notification Module] [Report Module]   │
│                                                         │
│  ┌─────────────────────────────────────────────────┐   │
│  │           Shopee API Service Layer              │   │
│  │     Rate Limiter | Retry | Response Cache       │   │
│  └─────────────────────────────────────────────────┘   │
└────────────┬──────────────────────┬─────────────────────┘
             │                      │
   ┌──────────▼──────┐    ┌─────────▼──────────┐
   │   PostgreSQL    │    │   Redis             │
   │   (Main DB)     │    │   (Cache + Queue)   │
   └─────────────────┘    └────────────────────┘
             │
   ┌──────────▼──────────────────────────────────┐
   │           BullMQ Workers                    │
   │  ShopeeSync | ProfitCalc | Notification     │
   │  ReportExport                               │
   └──────────────────────┬──────────────────────┘
                          │
   ┌──────────────────────▼──────────────────────┐
   │             Shopee Open API                 │
   └─────────────────────────────────────────────┘
```

---

## 6. API Integration — Shopee Open API

### Required Endpoints

| Endpoint | Data yang Diambil | Polling |
|----------|-------------------|---------|
| `GET /api/v2/order/get_order_list` | Daftar order baru | Setiap 15 menit |
| `GET /api/v2/order/get_order_detail` | Detail item + harga per order | On-demand |
| `GET /api/v2/payment/get_escrow_detail` | Breakdown potongan per order (KRITIS) | Setiap 1 jam |
| `GET /api/v2/payment/get_escrow_list` | Daftar escrow per periode | On-demand |
| `GET /api/v2/product/get_item_list` | Daftar produk & SKU aktif | Setiap 30 menit |
| `GET /api/v2/product/get_model_list` | Stok per varian/SKU | Setiap 15 menit |
| `GET /api/v2/product/get_item_base_info` | Detail produk (nama, harga, status) | Setiap 1 jam |
| `GET /api/v2/shop/get_shop_info` | Info dasar toko | Setiap 24 jam |

### Struktur Potongan dari Escrow API

Berdasarkan tampilan nyata di Shopee Seller Center user:

```
Biaya Lainnya: -Rp309.464
├── Biaya Administrasi : -Rp160.000   → field: commission_fee
├── Biaya Layanan      : -Rp96.000    → field: service_fee
└── Biaya Komisi AMS   : -Rp52.214   → field: ams_commission_fee
                                         CATATAN: berbeda tiap produk/order
                                         Wajib diambil dari escrow, bukan input manual

Total Penghasilan: Rp1.290.536
```

```typescript
// Interface potongan dari Shopee Escrow API
interface ShopeeEscrowDeductions {
  commission_fee: number;       // Biaya Administrasi Shopee
  service_fee: number;          // Biaya Layanan Shopee
  ams_commission_fee: number;   // Biaya Komisi AMS — berbeda per produk/order
}

// Formula Net Profit (sesuai kebutuhan user)
function calculateNetProfit(order: Order): ProfitResult {
  const grossRevenue = order.total_amount;

  const totalDeductions =
    order.escrow.commission_fee +
    order.escrow.service_fee +
    order.escrow.ams_commission_fee;

  const netProfit = grossRevenue - totalDeductions;
  const marginPercent = (netProfit / grossRevenue) * 100;

  return {
    gross_revenue: grossRevenue,
    commission_fee: order.escrow.commission_fee,
    service_fee: order.escrow.service_fee,
    ams_commission_fee: order.escrow.ams_commission_fee,
    total_deductions: totalDeductions,
    net_profit: netProfit,
    margin_percent: marginPercent,
    ad_status: getAdStatus(marginPercent),
  };
}

type AdStatus = "PROFITABLE" | "BREAK_EVEN" | "LOSS";

function getAdStatus(margin: number, settings: UserSettings): AdStatus {
  if (margin > settings.profitable_threshold) return "PROFITABLE";
  if (margin > 0) return "BREAK_EVEN";
  return "LOSS";
}
```

### OAuth Multi-Toko Flow

```
1. User klik "Tambah Toko"
2. Redirect ke Shopee OAuth dengan client_id + redirect_uri
3. User login & authorize di halaman Shopee
4. Shopee callback dengan authorization_code
5. Backend tukar code → access_token + refresh_token
6. Simpan token terenkripsi (AES-256) per shop_id di DB
7. Auto-refresh token sebelum expired (14 hari)
8. Ulangi untuk setiap toko yang ingin ditambahkan
```

---

## 7. Agents & Skills Definition

> Gunakan bagian ini sebagai panduan implementasi di Claude Code.
> Setiap agent adalah background worker (BullMQ job) yang berjalan independen.

---

### AGENT 1: ShopeeSync Agent

**Tujuan:** Sinkronisasi data dari Shopee API secara periodik

```yaml
name: shopee-sync-agent
type: BullMQ Worker
queues: [sync-orders, sync-stock, sync-products]

job_sync_orders:
  trigger: cron "*/15 * * * *"
  steps:
    1. Ambil order baru via GetOrderList (READY_TO_SHIP, SHIPPED, COMPLETED)
    2. Untuk tiap order: fetch GetOrderDetail → extract items + harga
    3. Fetch GetEscrowDetail → extract commission_fee, service_fee, ams_commission_fee
    4. Upsert ke tabel: orders, order_items, order_financials
    5. Emit event "order.synced" → trigger ProfitCalc + Notification Agent

job_sync_stock:
  trigger: cron "*/15 * * * *"
  steps:
    1. Fetch GetModelList untuk semua produk aktif
    2. Update tabel product_variants dengan stok terbaru
    3. Catat perubahan di stock_history
    4. Emit event "stock.updated" → trigger Notification Agent

job_sync_products:
  trigger: cron "0 * * * *"
  steps:
    1. Fetch GetItemList + GetItemBaseInfo
    2. Upsert produk baru / update produk existing
    3. Tandai produk yang sudah tidak aktif

error_handling:
  retry: 3x dengan exponential backoff (2s, 10s, 60s)
  on_max_retry: log ke error_logs + alert admin
  rate_limit: pause queue, resume setelah window reset
  resume: simpan last_synced_order_id per shop
```

---

### AGENT 2: Profit Calculator Agent

**Tujuan:** Agregasi net profit per SKU dari data order yang sudah tersinkron

```yaml
name: profit-calculator-agent
type: BullMQ Worker
trigger: event "order.synced" dari ShopeeSync Agent

skill_aggregate_profit_by_sku:
  input: { shop_id, date_range }
  steps:
    1. Query order_items JOIN order_financials untuk shop + periode
    2. Group by sku_id
    3. Hitung per SKU:
       - total_gross_revenue = SUM(item_price * qty)
       - total_commission_fee = SUM(commission_fee proportional ke item)
       - total_service_fee = SUM(service_fee proportional ke item)
       - total_ams_fee = SUM(ams_commission_fee dari escrow per order)
       - net_profit = gross - semua potongan
       - margin_percent = (net_profit / gross) * 100
       - ad_status = PROFITABLE | BREAK_EVEN | LOSS
    4. Upsert ke tabel sku_profit_summary
    5. Invalidate Redis cache untuk halaman profit

skill_daily_summary:
  input: { shop_id, date }
  steps:
    1. Agregasi semua SKU untuk 1 hari
    2. Hitung total: gross, tiap komponen potongan, net profit, margin
    3. Simpan ke tabel daily_profit_summary
    4. Hitung % perubahan vs hari sebelumnya
```

---

### AGENT 3: Notification Agent

**Tujuan:** Kirim notifikasi proaktif berdasarkan kondisi toko

```yaml
name: notification-agent
type: BullMQ Worker (event-driven)

skill_check_stock_threshold:
  trigger: event "stock.updated"
  logic: |
    SELECT pv.*, st.min_stock
    FROM product_variants pv
    JOIN stock_thresholds st ON pv.id = st.variant_id
    WHERE pv.current_stock <= st.min_stock
      AND (st.last_notified_at IS NULL
           OR st.last_notified_at < NOW() - INTERVAL '4 hours')
  action:
    - INSERT INTO notifications (type: STOCK_LOW)
    - Push ke WebSocket user yang online
    - Update last_notified_at

skill_check_out_of_stock:
  trigger: event "stock.updated"
  logic: WHERE current_stock = 0 AND product_status = 'ACTIVE'
  action:
    - INSERT INTO notifications (type: STOCK_OUT, priority: URGENT)
    - Push ke WebSocket

skill_check_new_orders:
  trigger: event "order.synced"
  logic: Untuk setiap order baru dengan status READY_TO_SHIP
  action:
    - INSERT INTO notifications (type: NEW_ORDER)
    - Push ke WebSocket

channels:
  in_app: selalu aktif — simpan di DB + push WebSocket
  email: opsional — digest per 1 jam, diatur di user Settings
```

---

### AGENT 4: Report Export Agent

**Tujuan:** Generate file .xlsx secara async (tidak block UI)

```yaml
name: report-export-agent
type: BullMQ Worker (on-demand)
trigger: POST /api/reports/export

skill_export_profit_per_sku_xlsx:
  input:
    shop_id: string
    date_range: { start: Date, end: Date }
  steps:
    1. Query sku_profit_summary untuk shop + periode
    2. Buat workbook Excel dengan ExcelJS
    3. Sheet 1 - Summary: Total Gross, Total Potongan (per komponen), Net Profit, Avg Margin
    4. Sheet 2 - Detail per SKU: semua kolom
    5. Sheet 3 - Potongan Detail: breakdown Admin, Layanan, AMS per SKU
    6. Format angka: format IDR (Rp#,##0) kompatibel Excel Indonesia
    7. Return signed download URL (expires 1 jam)
```

---

## 8. Data Models

```sql
-- Users
CREATE TABLE users (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email         VARCHAR(255) UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  created_at    TIMESTAMPTZ DEFAULT NOW()
);

-- Toko yang terhubung
CREATE TABLE shops (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id          UUID NOT NULL REFERENCES users(id),
  shopee_shop_id   BIGINT NOT NULL UNIQUE,
  shop_name        VARCHAR(255) NOT NULL,
  access_token     TEXT NOT NULL,         -- Encrypted AES-256
  refresh_token    TEXT NOT NULL,         -- Encrypted AES-256
  token_expires_at TIMESTAMPTZ,
  last_synced_at   TIMESTAMPTZ,
  is_active        BOOLEAN DEFAULT true,
  created_at       TIMESTAMPTZ DEFAULT NOW()
);

-- Produk
CREATE TABLE products (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shop_id         UUID REFERENCES shops(id),
  shopee_item_id  BIGINT NOT NULL,
  name            VARCHAR(500),
  category        VARCHAR(255),
  status          VARCHAR(50),
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(shop_id, shopee_item_id)
);

-- Varian / SKU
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

-- Orders
CREATE TABLE orders (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shop_id          UUID REFERENCES shops(id),
  shopee_order_sn  VARCHAR(100) NOT NULL UNIQUE,
  status           VARCHAR(50),
  total_amount     NUMERIC(15,2),
  order_date       TIMESTAMPTZ,
  deadline_ship    TIMESTAMPTZ,
  created_at       TIMESTAMPTZ DEFAULT NOW()
);

-- Finansial per order — dari Escrow API
CREATE TABLE order_financials (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id         UUID REFERENCES orders(id) UNIQUE,
  gross_revenue    NUMERIC(15,2),
  commission_fee   NUMERIC(15,2),    -- Biaya Administrasi
  service_fee      NUMERIC(15,2),    -- Biaya Layanan
  ams_commission   NUMERIC(15,2),    -- Biaya Komisi AMS (berbeda tiap order)
  total_deductions NUMERIC(15,2),
  net_profit       NUMERIC(15,2),
  margin_percent   NUMERIC(5,2),
  synced_at        TIMESTAMPTZ DEFAULT NOW()
);

-- Agregasi profit per SKU per hari (hasil kalkulasi Agent 2)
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
  ad_status        VARCHAR(20),      -- PROFITABLE, BREAK_EVEN, LOSS
  updated_at       TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(shop_id, variant_id, period_date)
);

-- Konfigurasi threshold per user
CREATE TABLE user_settings (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id               UUID REFERENCES users(id) UNIQUE,
  profitable_threshold  NUMERIC(5,2) DEFAULT 20.0,  -- % margin = profitable
  notify_stock_low      BOOLEAN DEFAULT true,
  notify_new_order      BOOLEAN DEFAULT true,
  notify_email          BOOLEAN DEFAULT false,
  updated_at            TIMESTAMPTZ DEFAULT NOW()
);

-- Threshold stok minimum per SKU
CREATE TABLE stock_thresholds (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  variant_id       UUID REFERENCES product_variants(id) UNIQUE,
  min_stock        INT DEFAULT 5,
  last_notified_at TIMESTAMPTZ
);

-- Notifikasi
CREATE TABLE notifications (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      UUID REFERENCES users(id),
  shop_id      UUID REFERENCES shops(id),
  type         VARCHAR(50),   -- STOCK_LOW, STOCK_OUT, NEW_ORDER
  priority     VARCHAR(20),   -- NORMAL, URGENT
  title        VARCHAR(255),
  message      TEXT,
  is_read      BOOLEAN DEFAULT false,
  reference_id UUID,
  created_at   TIMESTAMPTZ DEFAULT NOW()
);
```

---

## 9. Non-Functional Requirements

### Performance
| Metrik | Target |
|--------|--------|
| Dashboard load time | < 2 detik |
| API response time | < 500ms (p95) |
| Sinkronisasi stok | Setiap 15 menit |
| Sinkronisasi order | Setiap 15 menit |
| Kalkulasi profit per SKU | Otomatis setelah sync selesai |

### Security
- Semua komunikasi HTTPS / TLS 1.3
- Token Shopee disimpan terenkripsi AES-256 di database
- JWT access token expiry: 24 jam | Refresh token: 30 hari
- Row-level security di PostgreSQL (isolasi data antar user/toko)
- Tidak ada plain-text credential di codebase (gunakan .env)

### Browser Support
| Browser | Versi Minimum |
|---------|--------------|
| Chrome  | 90+ |
| Firefox | 88+ |
| Edge    | 90+ |
| Safari  | 14+ |

---

## 10. Development Roadmap

### Fase 1 — MVP (Bulan 1–2)
> Fokus: core pain point — profit per SKU & monitor pesanan

- [ ] Setup project: React + NestJS + PostgreSQL + Redis + Docker
- [ ] Auth: register, login, JWT
- [ ] Koneksi toko Shopee via OAuth (multi-toko)
- [ ] ShopeeSync Agent: sync orders + escrow + stok
- [ ] Profit Calculator Agent: agregasi net profit per SKU
- [ ] Halaman Profit per SKU (tabel + sort + filter + status iklan)
- [ ] Dashboard: kartu KPI profit harian + breakdown potongan
- [ ] Halaman Pesanan: terpadu lintas toko + prioritisasi deadline

### Fase 2 — Core Complete (Bulan 3)
- [ ] Notification Agent: stok kritis + pesanan baru
- [ ] Halaman Inventory dengan status visual stok
- [ ] Konfigurasi threshold margin & stok di Settings
- [ ] Ekspor .xlsx profit per SKU (Report Export Agent)
- [ ] Perbandingan profit antar 2 periode

### Fase 3 — Enhancement (Bulan 4–5)
- [ ] Notifikasi email (digest)
- [ ] Grafik tren profit & penjualan (Recharts)
- [ ] Prediksi stok habis berdasarkan rata-rata penjualan
- [ ] Multi-user / role management (untuk kebutuhan agency)
- [ ] Laporan branded per klien (agency feature)

---

## Appendix

### Keputusan Produk

| Keputusan | Alasan |
|-----------|--------|
| Tidak integrasi langsung dengan Accurate | User tidak meminta, kompleksitas tinggi, ekspor .xlsx sudah cukup untuk rekonsiliasi |
| Komisi AMS diambil dari escrow (bukan input manual) | Nilainya beda tiap produk/order, harus dari data nyata Shopee |
| Profit per SKU sebagai core feature | Ini yang paling menyita waktu user setiap hari (1–2 jam analisis manual) |
| Status iklan dengan threshold yang bisa dikonfigurasi | Tiap merchant punya target margin berbeda |
| Prioritisasi pesanan berdasarkan deadline | Rutinitas harian user nomor 1 |

### Glosarium

| Istilah | Definisi |
|---------|----------|
| **Net Profit per SKU** | Penghasilan bersih per produk setelah dikurangi Biaya Admin, Biaya Layanan, dan Komisi AMS |
| **AMS** | Ads Management System — sistem iklan berbayar Shopee |
| **Komisi AMS** | Biaya yang dipotong Shopee atas penggunaan iklan AMS, nilainya berbeda tiap produk |
| **Escrow** | Dana pesanan yang ditahan Shopee, berisi breakdown lengkap semua potongan |
| **Margin (%)** | Net Profit dibagi Gross Revenue dikali 100 |
| **Profitable** | SKU dengan margin di atas threshold yang diatur pengguna |
| **Break Even** | SKU dengan margin antara 0% dan threshold |
| **Loss** | SKU dengan margin negatif (merugi) |
| **Accurate** | Software accounting yang sudah digunakan user, tidak akan digantikan oleh aplikasi ini |
| **Scale Up** | Keputusan untuk menambah budget iklan karena SKU terbukti profitable |
| **Takedown** | Keputusan untuk mematikan iklan karena SKU merugi atau break even |

---

*ShopeeMonitor Pro PRD v1.2 — Berdasarkan riset pengguna langsung, Februari 2026*
