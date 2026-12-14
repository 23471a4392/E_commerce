# Oppenheimer Store — Enterprise Multi-Category E-Commerce Platform

A full-stack TypeScript e-commerce platform built with a shared domain engine layer (`shared/`), a hardened Express REST API (`server/`), and a modular, code-split React 18 SPA (`client/`).

---

## Core Capabilities

### Storefront & Customer Experience
- **Merchandising & Discovery**: Hero showcase, seasonal promo banners, curated collections, multi-facet catalog sidebar (`FilterSidebar`, `ActiveFilterChips`, `CatalogFilters`), URL-synced pagination, sorting, and debounced autocomplete search.
- **Product Detail & Quick View**: Interactive image gallery, variant selector, live stock badges, verified customer reviews, helpful-vote toggles, product Q&A, and accessible `QuickViewModal`.
- **Cart, Coupons & Checkout**: Slide-over `CartDrawer` powered by `cartEngine`, promotional coupon validation (`WELCOME10`, `FLASH20`, `SUMMER50`, `VIP25`), multi-step checkout (`AddressStep`, `PaymentStep`), payment intent creation/confirmation, shipping SLA lookup, order confirmation, and live tracking.
- **Customer Account & Self-Service**: Registration/login with JWT sessions, profile & password management, address book, wishlist persistence, recently viewed items, order cancellation, refund requests, and loyalty rewards redemption.

### Marketplace, Logistics & Support Portals
- **Multi-Vendor Marketplace (`/vendors`)**: Public storefronts, vendor onboarding applications, moderation workflow, and payout ledgers (`VendorsPage`, `VendorStorePage`).
- **Loyalty & Support (`/loyalty`, `/support`)**: Tiered rewards balance/history/redemptions and customer help-center ticket threads.
- **Notifications**: User notification feed with read and mark-all-read actions.

### Admin Portal & Operations (`/admin`)
- **Executive Analytics**: Revenue, order, customer KPIs (`KpiCards`), range-filtered trend charts (`SalesCharts`), and formula-injection-safe CSV exports (`/admin/export/orders.csv`, `/admin/export/products.csv`).
- **Catalog, Inventory & Warehouses**: Product CRUD (`ProductManager`), multi-warehouse stock tracking, stock adjustments, inter-warehouse transfers, movement ledger, and purchase-order receiving (`InventoryManager`).
- **Orders, Fulfillment & Coupons**: Order status progression, carrier shipment allocation and pack slips (`OrderFulfillmentManager`), customer directory (`CustomerDirectory`), and coupon administration (`CouponManager`).

---

## Architecture Overview

```text
oppenheimer-fixed/
├── client/src/
│   ├── components/         # UI primitives, Layout, Cart, Product, Checkout, Account, Admin
│   ├── context/            # ToastContext, AuthContext, CartContext, WishlistContext, RecentlyViewedContext
│   ├── pages/              # Lazy-loaded storefront, marketplace, loyalty, support, and admin routes
│   └── services/           # apiClient + auth, product, order, and enterprise REST clients
├── server/src/
│   ├── config/             # Fail-fast environment loader (loadConfig)
│   ├── controllers/        # Domain HTTP controllers (14 modules)
│   ├── db/                 # Indexed InMemoryDatabase, enterprise stores & idempotent seeder
│   ├── docs/               # Dynamic OpenAPI 3.0 spec builder (/api/v1/docs)
│   ├── middleware/         # JWT auth, security headers, rate limiters, ETag caching, sanitization
│   ├── routes/             # Versioned Express router (/api/v1)
│   └── services/           # Business service orchestration layer
├── shared/
│   ├── constants/          # Order transitions, loyalty rules, pagination & RBAC constants
│   ├── errors/             # Typed AppError HTTP hierarchy
│   ├── types/              # Canonical TypeScript domain models
│   └── utils/              # Deterministic pricing, search, cart, inventory, fulfillment & analytics engines
├── docs/                   # Architecture, API reference, and deployment guides
├── scripts/                # Static linter (lint.mjs), CI runner (ci-verify.mjs), server postbuild
└── tests/                  # Vitest unit, middleware, controller, service & workflow tests
```

---

## Getting Started

### Prerequisites
- **Node.js 20+** and **npm**

### Install Dependencies
```bash
npm install
```

### Environment Setup
Copy `.env.example` to `.env` if overriding defaults:
```bash
cp .env.example .env
```

### Run Development Servers
```bash
# Vite React development server (http://localhost:3000, proxies /api -> :5000)
npm run dev

# Express backend watcher (http://localhost:5000)
npm run dev:server
```

### Verification & Production Build
```bash
# Static hygiene lint + client & server TypeScript typecheck
npm run lint

# Run Vitest unit & integration test suite
npm test

# Full CI gate (lint + typecheck + test)
npm run ci

# Build production server bundle (server/dist) and Vite client bundle (dist)
npm run build

# Standalone seed verification
npm run seed
```

### Container Deployment
```bash
# Multi-stage Docker build & run (or use Makefile shortcuts)
docker build -t oppenheimer-store .
docker compose up -d --build
```

---

## API & Security Highlights

- **OpenAPI Discovery**: `GET /api/v1/docs` and liveness probe `GET /api/health`
- **Weak ETag Conditional Caching**: Public catalog, category, brand, and OpenAPI routes emit `Cache-Control` + weak SHA-256 `ETag` (`304 Not Modified` on `If-None-Match`), while `/api/v1/auth/*` enforces `no-store`
- **Hardened HTTP Pipeline**: Strict CSP, `X-Frame-Options: DENY`, `Cross-Origin-Opener-Policy`, `Cross-Origin-Resource-Policy`, `X-Request-Id` correlation, prototype-pollution stripping (`sanitizeBody`), `1mb` payload caps, global `/api` limiter, and dedicated auth limiter (`30` requests / `15` min)

---

## Seeded Test Accounts & Demo Coupons

- **Customer**: `alex@example.com` / `password123`
- **Admin**: `admin@oppenheimer.com` / `password123`
- **Vendor Merchant**: `vendor@apexaudio.com` / `password123`
- **Coupons**: `WELCOME10` (10% off), `FLASH20` ($20 off orders >= $150), `SUMMER50` (15% off), `VIP25` (25% off orders >= $250, up to $100)

---

## Further Documentation

- [System Architecture Guide](./docs/ARCHITECTURE.md)
- [REST API v1 Reference](./docs/API_REFERENCE.md)
- [Deployment & Operations Runbook](./docs/DEPLOYMENT.md)
- [Project Execution Tracker](./PROJECT_EXECUTION_TRACKER.md)
