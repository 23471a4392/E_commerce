# System Architecture Guide

Oppenheimer Store (`nifty-oppenheimer-ecommerce`) is an enterprise multi-category e-commerce platform structured around a strict **Shared Core + Express REST API + React 18 SPA** architecture.

---

## 1. High-Level Topology

```text
+-------------------------------------------------------------------+
|                     React 18 SPA (client/src)                     |
|  AppProviders -> MainLayout -> Lazy Pages -> Domain Services      |
|  (Toast, Auth, Cart, Wishlist, RecentlyViewed Contexts)           |
+---------------------------------+---------------------------------+
                                  | HTTP/JSON (/api/v1/*)
                                  v
+-------------------------------------------------------------------+
|                   Express 4 API (server/src/app.ts)               |
|  Security Headers -> Request ID -> CORS -> 1MB Body Parser ->     |
|  Prototype Sanitizer -> Rate Limiter -> Route Handlers ->         |
|  Cache/ETag -> Controllers -> Domain Services -> InMemory Stores  |
+---------------------------------+---------------------------------+
                                  | Shared Contracts & Engines
                                  v
+-------------------------------------------------------------------+
|                    Shared Domain Core (shared/)                   |
|  types/* · constants/* · errors/* · utils/*                       |
|  (cartEngine, pricingEngine, searchEngine, inventoryEngine,       |
|   fulfillmentEngine, analyticsEngine, validation, formatting)     |
+-------------------------------------------------------------------+
```

---

## 2. Layer Responsibilities

### 2.1 `shared/` — Deterministic Domain Core
- **`shared/types/`**: Canonical TypeScript models (`product`, `cart`, `order`, `user`, `analytics`, `inventory`, `loyalty`, `payment`, `support`, `vendor`).
- **`shared/constants/`**: Allowed order status transition maps, loyalty tier thresholds/multipliers, pagination limits, and role definitions.
- **`shared/errors/AppError.ts`**: Typed HTTP error hierarchy (`AppError`, `ValidationError`, `UnauthorizedError`, `ForbiddenError`, `NotFoundError`, `ConflictError`).
- **`shared/utils/`**: Framework-agnostic business engines shared between backend services, frontend contexts, and Vitest test suites (`cartEngine`, `pricingEngine`, `searchEngine`, `inventoryEngine`, `fulfillmentEngine`, `analyticsEngine`, `validation`, `formatting`, `logger`).

### 2.2 `server/src/` — Modular REST Backend
- **Configuration (`config/index.ts`)**: Typed environment parsing with fail-fast checks.
- **Data Access Layer (`db/`)**:
  - `database.ts`: Indexed `InMemoryDatabase` (`products`, `categories`, `brands`, `users`, `orders`, `reviews`, `coupons`, slug/email lookup maps, stock-safe order persistence, and live analytics aggregation).
  - `inventoryStore.ts`, `loyaltyStore.ts`, `supportStore.ts`, `vendorStore.ts`: Specialized enterprise domain stores.
  - `seed.ts`: Idempotent database seeder hydrating massive product, order, review, warehouse, vendor, and loyalty datasets.
- **Middleware (`middleware/`)**:
  - `security.ts`: CSP, `X-Frame-Options: DENY`, `Cross-Origin-Opener-Policy`, `Cross-Origin-Resource-Policy`, request correlation (`X-Request-Id`), IP rate limiter with expired-bucket pruning, and strict auth rate limiting (`30 req / 15 min`).
  - `validate.ts`: Deep `__proto__` / `constructor` stripping (`stripPrototypePollution`), required body field enforcement, and catalog query parameter bounds checking.
  - `auth.ts`: JWT verification (`authenticateJWT`, `optionalAuth`) and role guards (`requireRoles`, `requireAdmin`).
  - `cache.ts`: Weak SHA-256 `ETag` conditional `304 Not Modified` caching for public catalog/docs routes and `no-store` headers on auth routes.
  - `errorHandler.ts`: Async wrapper, 404 fallback, and structured JSON error serialization.
- **Services & Controllers (`services/`, `controllers/`)**: Clean separation between HTTP request parsing/responses and stateful business orchestration.

### 2.3 `client/src/` — Code-Split React 18 Storefront & Portals
- **Service Layer (`services/`)**: `apiClient.ts` wraps `fetch` with JWT Bearer headers, query serialization, AbortController timeouts, and error envelope decoding. Domain clients (`authService`, `productService`, `orderService`, `enterpriseService`) map cleanly to `/api/v1/*`.
- **Context Providers (`context/`)**: `ToastProvider`, `AuthProvider`, `CartProvider`, `WishlistProvider`, and `RecentlyViewedProvider` combined under `AppProviders`.
- **UI & Layout (`components/`)**: Design-system primitives (`Button`, `Badge`, `Modal`, `Drawer`, `Pagination`, `RatingStars`, `Skeleton`, `EmptyState`, `ErrorBoundary`), responsive `Navbar` + debounced `SearchBar`, `CartDrawer`, `CatalogFilters` + `FilterSidebar`, `ProductGallery` + `VariantSelector` + `ProductReviews` + `ProductQA`, checkout wizard (`AddressStep`, `PaymentStep`), account modules, and Admin telemetry widgets (`KpiCards`, `SalesCharts`, `ProductManager`, `OrderFulfillmentManager`, `InventoryManager`, `CustomerDirectory`, `CouponManager`, `Dashboard`).
- **Bundle Splitting (`vite.config.ts`)**: `React.lazy` page chunks paired with Rollup `manualChunks` (`react-vendor`, `ui-icons`) to isolate vendor code from dynamic route bundles.

---

## 3. Request & Security Flows

1. **Public Catalog Read**: Client `productService` -> `GET /api/v1/products` -> `cacheHeadersAndEtag(30)` -> `validateCatalogQuery` -> `ProductService` -> `ETag` comparison -> `304` or `200 JSON`.
2. **Checkout & Accrual**: `CheckoutPage` -> `createPaymentIntent` + `confirmPaymentIntent` -> `POST /api/v1/orders` -> `OrderService.createOrder` decrements stock atomically, validates coupons, persists order, and triggers loyalty points accrual.
3. **Admin Operations**: Authenticated `admin` JWT -> `requireAdmin` -> `AdminController` / `InventoryController` / `FulfillmentController` -> CSV exports escape spreadsheet formula prefixes (`=`, `+`, `-`, `@`).
