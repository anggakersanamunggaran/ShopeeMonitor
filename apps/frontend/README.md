# ShopeeMonitor Pro - Frontend

React 18 + Vite + TypeScript + Tailwind CSS frontend application.

## 🚀 Quick Start

### 1. Install Dependencies

```bash
cd /home/angga/work/shopeemonitor/apps/frontend
npm install
```

### 2. Run Development Server

```bash
npm run dev
```

The app will be available at: **http://localhost:5173**

## 📄 Pages Created

- ✅ **Login Page** (`/login`) - Email/password authentication form
- ✅ **Register Page** (`/register`) - User registration form
- ✅ **Dashboard** (`/dashboard`) - KPI cards, recent orders, top products
- ✅ **Products** (`/products`) - Product list with stock status
- ✅ **Orders** (`/orders`) - Order list with status tracking
- ✅ **Profit** (`/profit`) - Profit analysis by SKU
- ✅ **Settings** (`/settings`) - Shopee connection, sync, notifications

## 🎨 Features

- Modern UI with Tailwind CSS
- Responsive layout with sidebar navigation
- Form validation
- Mock data for demonstration
- React Router for navigation

## 📦 Tech Stack

- **React 18** - UI library
- **TypeScript** - Type safety
- **Vite** - Build tool
- **React Router** - Routing
- **Tailwind CSS** - Styling
- **shadcn/ui** - Component library
- **Lucide React** - Icons
- **Dark Mode** - Default theme

## 🔗 API Integration (TODO)

Currently using mock data. To connect to backend:
1. Backend API should run on `http://localhost:3000`
2. Vite proxy configured for `/api` routes
3. Implement API client in `src/services/api.ts`

## 📸 Screenshots

Visit http://localhost:5173 to see:
- Beautiful login page with gradient background
- Professional dashboard with stats cards
- Clean table layouts for products, orders, profit
- Modern settings page with toggle switches
