# Changelog

All notable engineering milestones and releases for **Oppenheimer Store (`nifty-oppenheimer-ecommerce`)** are documented in this file.

## [2.0.0] - 2026-12-14

### Added
- **Shared Domain Core (`shared/`)**:
  - Added typed HTTP error hierarchy (`shared/errors/AppError.ts`), domain constants & order state machine (`shared/constants/index.ts`), structured JSON logger (`shared/utils/logger.ts`), and strengthened deterministic engines (`cartEngine`, `pricingEngine`, `searchEngine`, `inventoryEngine`, `fulfillmentEngine`, `analyticsEngine`, `validation`, `formatting`).
- **Backend REST API (`server/src/`)**:
  - Reconstructed modular Express 4 API across 14 domain controllers (`auth`, `product`, `category`, `cart`, `order`, `review`, `admin`, `inventory`, `loyalty`, `payment`, `support`, `vendor`, `fulfillment`, `notification`) and service layer (`services/`).
  - Implemented `InMemoryDatabase`, idempotent seeder (`seed.ts`), and specialized enterprise stores (`inventoryStore`, `loyaltyStore`, `supportStore`, `vendorStore`).
  - Added OpenAPI 3.0 specification generator (`GET /api/v1/docs`) and weak SHA-256 `ETag` / `Cache-Control` middleware (`cache.ts`) plus `no-store` auth headers.
  - Added security hardening middleware (`security.ts`, `validate.ts`, `auth.ts`, `errorHandler.ts`): CSP, `X-Frame-Options: DENY`, `Cross-Origin-Opener-Policy`, `Cross-Origin-Resource-Policy`, `X-Request-Id` correlation, prototype-pollution stripping (`sanitizeBody`), `1mb` payload limit, and auth rate limiting (`30 req / 15 min`).
- **Frontend SPA (`client/src/`)**:
  - Built modular React 18 SPA with `Toast`, `Auth`, `Cart`, `Wishlist`, and `RecentlyViewed` contexts, `apiClient` and domain REST services, reusable UI primitives, responsive layout & debounced autocomplete `SearchBar`, slide-over `CartDrawer`, catalog filtering/gallery/Q&A/quick-view, multi-step checkout, customer account portal, marketplace vendor pages, loyalty rewards, support desk, and full Admin Portal (`Dashboard`, `KpiCards`, `SalesCharts`, `ProductManager`, `OrderFulfillmentManager`, `InventoryManager`, `CustomerDirectory`, `CouponManager`).
  - Configured route-level code splitting (`React.lazy`) and Rollup `manualChunks` (`react-vendor`, `ui-icons`).
- **DevOps, CI & Documentation**:
  - Added `scripts/lint.mjs`, `scripts/ci-verify.mjs`, `scripts/postbuild-server.mjs`, multi-stage `Dockerfile`, `.dockerignore`, `docker-compose.yml`, and `Makefile`.
  - Added `docs/ARCHITECTURE.md`, `docs/API_REFERENCE.md`, and `docs/DEPLOYMENT.md`, and updated `README.md`.
- **Automated Test Suite (`tests/`)**:
  - Expanded suite from 3 test files (16 tests) to 50 test files (135 tests) covering domain utilities, middleware, services, controllers, API routes, React SSR renders, and end-to-end workflows.
