export function buildOpenApiSpec(serverUrl: string = '/api/v1') {
  return {
    openapi: '3.0.3',
    info: {
      title: 'Oppenheimer Enterprise E-Commerce API',
      version: '2.0.0',
      description:
        'Full-stack enterprise commerce REST API covering catalog discovery, cart/pricing, checkout, fulfillment, warehouse inventory, loyalty rewards, payments/refunds, support ticketing, marketplace vendors, and admin analytics.',
    },
    servers: [{ url: serverUrl, description: 'API v1 Base' }],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
    },
    paths: {
      '/auth/register': { post: { tags: ['Auth'], summary: 'Register customer account', responses: { '201': { description: 'Registered with JWT' } } } },
      '/auth/login': { post: { tags: ['Auth'], summary: 'Authenticate and receive JWT', responses: { '200': { description: 'Authenticated' } } } },
      '/auth/me': { get: { tags: ['Auth'], summary: 'Get authenticated profile', security: [{ bearerAuth: [] }], responses: { '200': { description: 'User profile' } } } },
      '/products': { get: { tags: ['Catalog'], summary: 'Query paginated catalog with BM25 search and facets', responses: { '200': { description: 'Paginated products' } } } },
      '/products/autocomplete': { get: { tags: ['Catalog'], summary: 'Autocomplete product search suggestions', responses: { '200': { description: 'Suggestions' } } } },
      '/products/{slug}': { get: { tags: ['Catalog'], summary: 'Fetch product details by slug', responses: { '200': { description: 'Product detail' } } } },
      '/categories': { get: { tags: ['Catalog'], summary: 'List categories with live product counts', responses: { '200': { description: 'Categories' } } } },
      '/brands': { get: { tags: ['Catalog'], summary: 'List brands', responses: { '200': { description: 'Brands' } } } },
      '/cart/validate-coupon': { post: { tags: ['Cart'], summary: 'Validate coupon code against subtotal', responses: { '200': { description: 'Discount breakdown' } } } },
      '/cart/quote': { post: { tags: ['Cart'], summary: 'Calculate tax, shipping, and grand total quote', responses: { '200': { description: 'Cart totals quote' } } } },
      '/orders': { post: { tags: ['Orders'], summary: 'Place order & process checkout', responses: { '201': { description: 'Order created' } } } },
      '/orders/my-orders': { get: { tags: ['Orders'], summary: 'Get customer order history', security: [{ bearerAuth: [] }], responses: { '200': { description: 'User orders' } } } },
      '/orders/{id}/receipt': { get: { tags: ['Orders'], summary: 'Get formatted order receipt', responses: { '200': { description: 'Receipt payload' } } } },
      '/reviews/{productId}': { get: { tags: ['Reviews'], summary: 'Get product reviews and rating histogram', responses: { '200': { description: 'Review summary' } } } },
      '/inventory/warehouses': { get: { tags: ['Inventory'], summary: 'List fulfillment warehouses', security: [{ bearerAuth: [] }], responses: { '200': { description: 'Warehouses' } } } },
      '/inventory/items': { get: { tags: ['Inventory'], summary: 'List warehouse inventory levels', security: [{ bearerAuth: [] }], responses: { '200': { description: 'Inventory items' } } } },
      '/loyalty/account': { get: { tags: ['Loyalty'], summary: 'Get customer loyalty tier and points', security: [{ bearerAuth: [] }], responses: { '200': { description: 'Loyalty account' } } } },
      '/loyalty/redeem': { post: { tags: ['Loyalty'], summary: 'Redeem loyalty points for voucher', security: [{ bearerAuth: [] }], responses: { '200': { description: 'Voucher issued' } } } },
      '/payments/intents': { post: { tags: ['Payments'], summary: 'Create payment intent', responses: { '201': { description: 'Intent created' } } } },
      '/payments/refunds': { post: { tags: ['Payments'], summary: 'Request order refund', security: [{ bearerAuth: [] }], responses: { '201': { description: 'Refund requested' } } } },
      '/support/tickets': { get: { tags: ['Support'], summary: 'List support tickets', security: [{ bearerAuth: [] }], responses: { '200': { description: 'Tickets' } } } },
      '/vendors': { get: { tags: ['Vendors'], summary: 'List active marketplace storefronts', responses: { '200': { description: 'Vendor stores' } } } },
      '/fulfillment/rates': { post: { tags: ['Fulfillment'], summary: 'Quote carrier shipping rates', responses: { '200': { description: 'Carrier rates' } } } },
      '/notifications': { get: { tags: ['Notifications'], summary: 'List user notifications', security: [{ bearerAuth: [] }], responses: { '200': { description: 'Notifications' } } } },
      '/admin/analytics': { get: { tags: ['Admin'], summary: 'Executive dashboard analytics & alerts', security: [{ bearerAuth: [] }], responses: { '200': { description: 'Analytics payload' } } } },
      '/admin/export/orders.csv': { get: { tags: ['Admin'], summary: 'Export orders CSV', security: [{ bearerAuth: [] }], responses: { '200': { description: 'CSV download' } } } },
    },
  };
}
