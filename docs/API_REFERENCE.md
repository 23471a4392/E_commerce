# API Reference (`/api/v1`)

All REST endpoints are mounted under `/api/v1` (except `GET /api/health` and the HTML status root `GET /`). Interactive JSON documentation in OpenAPI 3.0 format is served dynamically from `GET /api/v1/docs`.

---

## 1. Conventions & Cross-Cutting Behaviour

### Authentication
Protected routes expect a Bearer JWT in the `Authorization` header:

```http
Authorization: Bearer <token>
```

- **Public**: Accessible without a token.
- **Optional Auth**: Reads customer context when a valid JWT is present; also permits guest requests.
- **Bearer JWT**: Requires any valid authenticated user (`authenticateJWT`).
- **Admin Only**: Requires `authenticateJWT` + `requireAdmin` (`role === 'admin'`).

### Request Correlation & Rate Limiting
- **Correlation**: Every response echoes `X-Request-Id` (reusing an incoming `X-Request-Id` header or generating a UUID v4).
- **Rate Limiting**: Outside `NODE_ENV=test`, `/api` applies the global limiter (`RATE_LIMIT_MAX_REQUESTS`, default `120` requests per `RATE_LIMIT_WINDOW_MS`, default `60000` ms) and `/api/v1/auth/login` + `/api/v1/auth/register` apply a stricter limiter (`30` requests per 15 minutes). Exceeding the limit returns `429 RATE_LIMIT_EXCEEDED` with `Retry-After`, `X-RateLimit-Limit`, `X-RateLimit-Remaining`, and `X-RateLimit-Reset` headers.

### HTTP Caching & ETag Support
- Public read endpoints use `cacheHeadersAndEtag(maxAgeSeconds)` to attach `Cache-Control: public, max-age=<N>, stale-while-revalidate=<2N>` and a weak SHA-256 `ETag`. Sending `If-None-Match` with a matching tag returns `304 Not Modified`.
- All `/api/v1/auth/*` routes set `Cache-Control: no-store, no-cache, must-revalidate, private` and `Pragma: no-cache`.

### Error Envelope
Structured errors (including validation, authorization, not-found, and malformed JSON payloads) return:

```json
{
  "success": false,
  "message": "Human-readable error summary",
  "error": {
    "code": "ERROR_CODE",
    "message": "Human-readable error summary",
    "details": {}
  },
  "requestId": "..."
}
```

### Input Sanitization & Body Limits
- JSON and URL-encoded bodies are limited to `1mb`.
- `sanitizeBody` recursively removes `__proto__`, `constructor`, and `prototype` keys and trims top-level/nested string values.
- `validateCatalogQuery` validates integer bounds for `page` (`>= 1`) and `limit` (`1..100`), non-negative numbers for `minPrice` / `maxPrice` (`minPrice <= maxPrice`), and `rating` (`0..5`).

---

## 2. Health & Discovery

| Method | Path | Guard | Caching | Purpose |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | — | Liveness check + in-memory entity counts (`products`, `categories`, `orders`) |
| `GET` | `/api/v1/docs` | Public | 300s + ETag | Full OpenAPI specification JSON |

---

## 3. Authentication & Account (`/api/v1/auth/*`)

All auth routes enforce `noStoreHeaders`.

| Method | Path | Guard | Required Body Fields | Purpose |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/auth/register` | Public | `name`, `email`, `password` | Register customer account and issue JWT |
| `POST` | `/auth/login` | Public | `email`, `password` | Authenticate user and issue JWT |
| `GET` | `/auth/me` | Bearer JWT | — | Fetch authenticated user profile |
| `PUT` | `/auth/profile` | Bearer JWT | — | Update profile details |
| `POST` | `/auth/addresses` | Bearer JWT | — | Save shipping address to account |
| `DELETE` | `/auth/addresses/:index` | Bearer JWT | — | Remove saved address by index |
| `POST` | `/auth/wishlist` | Bearer JWT | — | Toggle product ID in wishlist |
| `POST` | `/auth/change-password` | Bearer JWT | `currentPassword`, `newPassword` | Rotate account password |

---

## 4. Catalog, Categories & Brands

| Method | Path | Guard | Caching | Purpose |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/products` | Public | 30s + ETag | Paginated search & multi-facet product listing (`validateCatalogQuery`) |
| `GET` | `/products/featured` | Public | 60s + ETag | Featured storefront highlights |
| `GET` | `/products/trending` | Public | 60s + ETag | Trending catalog items |
| `GET` | `/products/autocomplete` | Public | 30s + ETag | Search suggestions as user types |
| `GET` | `/products/:id/related` | Public | 60s + ETag | Related recommendations for product |
| `GET` | `/products/:slug` | Public | 30s + ETag | Full product record by slug |
| `POST` | `/products` | Admin Only | — | Create new catalog SKU |
| `PUT` | `/products/:id` | Admin Only | — | Update product attributes or stock |
| `DELETE` | `/products/:id` | Admin Only | — | Delete product SKU |
| `GET` | `/categories` | Public | 120s + ETag | List storefront categories |
| `GET` | `/categories/:id` | Public | 120s + ETag | Fetch category details |
| `POST` | `/categories` | Admin Only | — | Create product category |
| `GET` | `/brands` | Public | 120s + ETag | List catalog brands |
| `POST` | `/brands` | Admin Only | — | Register new catalog brand |

---

## 5. Cart, Orders & Reviews

| Method | Path | Guard | Purpose |
| :--- | :--- | :--- | :--- |
| `POST` | `/cart/validate-coupon` | Public | Validate coupon code and compute discount amount |
| `POST` | `/cart/quote` | Public | Calculate authoritative cart totals, shipping, tax, and coupon discount |
| `POST` | `/orders` | Optional Auth | Place order, validate stock atomically, and persist checkout |
| `GET` | `/orders/my-orders` | Bearer JWT | List orders belonging to the signed-in user |
| `GET` | `/orders/:id` | Public | Fetch order summary by ID |
| `GET` | `/orders/:id/receipt` | Public | Generate itemized order receipt |
| `POST` | `/orders/:id/cancel` | Bearer JWT | Cancel an eligible customer order |
| `GET` | `/reviews/:productId` | Public | List customer reviews and Q&A metadata for a product |
| `POST` | `/reviews` | Bearer JWT | Submit a new product review |
| `POST` | `/reviews/:id/helpful` | Public | Increment helpful vote count on a review |
| `POST` | `/reviews/:id/reply` | Admin Only | Post merchant/admin response to a review |
| `DELETE` | `/reviews/:id` | Admin Only | Moderate/delete review |

---

## 6. Enterprise Modules

### Payments & Refunds (`/api/v1/payments/*`)
- `POST /payments/intents` (Optional Auth): Create payment intent before checkout completion.
- `POST /payments/intents/:id/confirm` (Optional Auth): Confirm and authorize payment intent.
- `GET /payments/intents/:id` (Optional Auth): Check payment intent state.
- `POST /payments/refunds` (Bearer JWT): Request refund for an order.
- `GET /payments/refunds` (Bearer JWT): List refund requests (user-scoped or admin view).
- `PUT /payments/refunds/:id/process` (Admin Only): Approve or reject pending refund.

### Warehouse & Inventory (`/api/v1/inventory/*`)
All endpoints require Admin JWT:
- `GET /inventory/warehouses`, `GET /inventory/items`, `GET /inventory/low-stock`, `GET /inventory/movements`
- `POST /inventory/items/:id/adjust`: Adjust stock delta with reason code
- `POST /inventory/transfer`: Transfer inventory units between warehouses
- `GET /inventory/purchase-orders`, `POST /inventory/purchase-orders`, `POST /inventory/purchase-orders/:id/receive`

### Fulfillment & Logistics (`/api/v1/fulfillment/*`)
- `POST /fulfillment/rates` (Public): Quote shipping carrier options.
- `GET /fulfillment/shipments` (Admin Only): List shipments across fulfillment stages.
- `POST /fulfillment/orders/:id/allocate` (Admin Only): Allocate carrier & warehouse fulfillment.
- `PUT /fulfillment/orders/:id/advance` (Admin Only): Advance shipment tracking status.
- `GET /fulfillment/orders/:id/pack-slip` (Admin Only): Retrieve packing slip document.
- `GET /fulfillment/orders/:id/sla` (Public): Inspect delivery SLA estimate.

### Marketplace Vendors (`/api/v1/vendors/*`)
- `GET /vendors`, `GET /vendors/:slug` (Public): Browse approved storefronts.
- `POST /vendors/apply` (Bearer JWT): Submit seller application.
- `GET /vendors/:id/payouts` (Bearer JWT): View vendor payout ledger.
- `GET /vendors/admin/all`, `PUT /vendors/:id/status`, `POST /vendors/:id/payout` (Admin Only).

### Loyalty, Support & Notifications
- **Loyalty (`/loyalty/*`)**: `GET /loyalty/rewards` (Public), `GET /loyalty/account`, `GET /loyalty/history`, `POST /loyalty/redeem` (Bearer JWT).
- **Support (`/support/*`)**: `POST /support/tickets`, `GET /support/tickets`, `GET /support/tickets/:id`, `POST /support/tickets/:id/messages` (Bearer JWT), `PUT /support/tickets/:id/status` (Admin Only).
- **Notifications (`/notifications/*`)**: `GET /notifications`, `POST /notifications/:id/read`, `POST /notifications/read-all` (Bearer JWT).

### Admin Analytics, Exports & Coupons (`/api/v1/admin/*`)
All routes require Admin JWT:
- `GET /admin/analytics`, `GET /admin/analytics/range`
- `GET /admin/export/orders.csv`, `GET /admin/export/products.csv`
- `GET /admin/orders`, `PUT /admin/orders/:id/status`, `GET /admin/customers`, `GET /admin/low-stock`
- `GET /admin/coupons`, `POST /admin/coupons`, `DELETE /admin/coupons/:code`
