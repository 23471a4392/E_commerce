import { Router } from 'express';
import * as authController from '../controllers/authController';
import * as productController from '../controllers/productController';
import * as categoryController from '../controllers/categoryController';
import * as cartController from '../controllers/cartController';
import * as orderController from '../controllers/orderController';
import * as reviewController from '../controllers/reviewController';
import * as adminController from '../controllers/adminController';
import * as inventoryController from '../controllers/inventoryController';
import * as loyaltyController from '../controllers/loyaltyController';
import * as paymentController from '../controllers/paymentController';
import * as supportController from '../controllers/supportController';
import * as vendorController from '../controllers/vendorController';
import * as fulfillmentController from '../controllers/fulfillmentController';
import * as notificationController from '../controllers/notificationController';
import { authenticateJWT, optionalAuth, requireAdmin } from '../middleware/auth';
import { cacheHeadersAndEtag, noStoreHeaders } from '../middleware/cache';
import { asyncHandler } from '../middleware/errorHandler';
import { requireBodyFields, validateCatalogQuery } from '../middleware/validate';
import { buildOpenApiSpec } from '../docs/openapi';

const router = Router();

// --- API SPECIFICATION ---
router.get('/docs', cacheHeadersAndEtag(300), (_req, res) => {
  res.json({ success: true, data: buildOpenApiSpec('/api/v1') });
});

// --- AUTH ROUTES ---
router.use('/auth', noStoreHeaders);
router.post('/auth/register', requireBodyFields(['name', 'email', 'password']), asyncHandler(authController.register));
router.post('/auth/login', requireBodyFields(['email', 'password']), asyncHandler(authController.login));
router.get('/auth/me', authenticateJWT, asyncHandler(authController.getMe));
router.put('/auth/profile', authenticateJWT, asyncHandler(authController.updateProfile));
router.post('/auth/addresses', authenticateJWT, asyncHandler(authController.addAddress));
router.delete('/auth/addresses/:index', authenticateJWT, asyncHandler(authController.removeAddress));
router.post('/auth/wishlist', authenticateJWT, asyncHandler(authController.toggleWishlist));
router.post('/auth/change-password', authenticateJWT, requireBodyFields(['currentPassword', 'newPassword']), asyncHandler(authController.changePassword));

// --- PRODUCT CATALOG ROUTES ---
router.get('/products', cacheHeadersAndEtag(30), validateCatalogQuery, asyncHandler(productController.getProducts));
router.get('/products/featured', cacheHeadersAndEtag(60), asyncHandler(productController.getFeaturedProducts));
router.get('/products/trending', cacheHeadersAndEtag(60), asyncHandler(productController.getTrendingProducts));
router.get('/products/autocomplete', cacheHeadersAndEtag(30), asyncHandler(productController.getAutocomplete));
router.get('/products/:id/related', cacheHeadersAndEtag(60), asyncHandler(productController.getRelatedProducts));
router.get('/products/:slug', cacheHeadersAndEtag(30), asyncHandler(productController.getProductBySlug));
router.post('/products', authenticateJWT, requireAdmin, asyncHandler(productController.createProduct));
router.put('/products/:id', authenticateJWT, requireAdmin, asyncHandler(productController.updateProduct));
router.delete('/products/:id', authenticateJWT, requireAdmin, asyncHandler(productController.deleteProduct));

// --- CATEGORIES & BRANDS ---
router.get('/categories', cacheHeadersAndEtag(120), asyncHandler(categoryController.getCategories));
router.get('/categories/:id', cacheHeadersAndEtag(120), asyncHandler(categoryController.getCategoryById));
router.post('/categories', authenticateJWT, requireAdmin, asyncHandler(categoryController.createCategory));
router.get('/brands', cacheHeadersAndEtag(120), asyncHandler(categoryController.getBrands));
router.post('/brands', authenticateJWT, requireAdmin, asyncHandler(categoryController.createBrand));

// --- CART & COUPONS ---
router.post('/cart/validate-coupon', asyncHandler(cartController.validateCoupon));
router.post('/cart/quote', asyncHandler(cartController.getCartQuote));

// --- ORDERS ---
router.post('/orders', optionalAuth, asyncHandler(orderController.createOrder));
router.get('/orders/my-orders', authenticateJWT, asyncHandler(orderController.getMyOrders));
router.get('/orders/:id/receipt', asyncHandler(orderController.getOrderReceipt));
router.get('/orders/:id', asyncHandler(orderController.getOrderById));
router.post('/orders/:id/cancel', authenticateJWT, asyncHandler(orderController.cancelOrder));

// --- REVIEWS ---
router.get('/reviews/:productId', asyncHandler(reviewController.getProductReviews));
router.post('/reviews', authenticateJWT, asyncHandler(reviewController.createReview));
router.post('/reviews/:id/helpful', asyncHandler(reviewController.markReviewHelpful));
router.post('/reviews/:id/reply', authenticateJWT, requireAdmin, asyncHandler(reviewController.replyToReview));
router.delete('/reviews/:id', authenticateJWT, requireAdmin, asyncHandler(reviewController.deleteReview));

// --- ADMIN ---
router.get('/admin/analytics', authenticateJWT, requireAdmin, asyncHandler(adminController.getDashboardAnalytics));
router.get('/admin/analytics/range', authenticateJWT, requireAdmin, asyncHandler(adminController.getAnalyticsRangeAdmin));
router.get('/admin/export/orders.csv', authenticateJWT, requireAdmin, asyncHandler(adminController.exportOrdersCsvAdmin));
router.get('/admin/export/products.csv', authenticateJWT, requireAdmin, asyncHandler(adminController.exportProductsCsvAdmin));
router.get('/admin/orders', authenticateJWT, requireAdmin, asyncHandler(adminController.getAllOrdersAdmin));
router.put('/admin/orders/:id/status', authenticateJWT, requireAdmin, asyncHandler(adminController.updateOrderStatusAdmin));
router.get('/admin/customers', authenticateJWT, requireAdmin, asyncHandler(adminController.getAllCustomersAdmin));
router.get('/admin/low-stock', authenticateJWT, requireAdmin, asyncHandler(adminController.getLowStockAlertsAdmin));
router.get('/admin/coupons', authenticateJWT, requireAdmin, asyncHandler(cartController.listCoupons));
router.post('/admin/coupons', authenticateJWT, requireAdmin, asyncHandler(cartController.createCoupon));
router.delete('/admin/coupons/:code', authenticateJWT, requireAdmin, asyncHandler(cartController.deleteCoupon));

// --- INVENTORY & WAREHOUSE ---
router.get('/inventory/warehouses', authenticateJWT, requireAdmin, asyncHandler(inventoryController.getWarehouses));
router.get('/inventory/items', authenticateJWT, requireAdmin, asyncHandler(inventoryController.getInventory));
router.get('/inventory/low-stock', authenticateJWT, requireAdmin, asyncHandler(inventoryController.getLowStock));
router.post('/inventory/items/:id/adjust', authenticateJWT, requireAdmin, asyncHandler(inventoryController.adjustInventory));
router.post('/inventory/transfer', authenticateJWT, requireAdmin, asyncHandler(inventoryController.transferInventory));
router.get('/inventory/movements', authenticateJWT, requireAdmin, asyncHandler(inventoryController.getMovements));
router.get('/inventory/purchase-orders', authenticateJWT, requireAdmin, asyncHandler(inventoryController.listPurchaseOrders));
router.post('/inventory/purchase-orders', authenticateJWT, requireAdmin, asyncHandler(inventoryController.createPurchaseOrder));
router.post('/inventory/purchase-orders/:id/receive', authenticateJWT, requireAdmin, asyncHandler(inventoryController.receivePurchaseOrder));

// --- LOYALTY REWARDS ---
router.get('/loyalty/account', authenticateJWT, asyncHandler(loyaltyController.getLoyaltyAccount));
router.get('/loyalty/history', authenticateJWT, asyncHandler(loyaltyController.getLoyaltyHistory));
router.get('/loyalty/rewards', asyncHandler(loyaltyController.getRewardOptions));
router.post('/loyalty/redeem', authenticateJWT, asyncHandler(loyaltyController.redeemReward));

// --- PAYMENTS & REFUNDS ---
router.post('/payments/intents', optionalAuth, asyncHandler(paymentController.createPaymentIntent));
router.post('/payments/intents/:id/confirm', optionalAuth, asyncHandler(paymentController.confirmPaymentIntent));
router.get('/payments/intents/:id', optionalAuth, asyncHandler(paymentController.getPaymentIntent));
router.post('/payments/refunds', authenticateJWT, asyncHandler(paymentController.requestRefund));
router.get('/payments/refunds', authenticateJWT, asyncHandler(paymentController.listRefunds));
router.put('/payments/refunds/:id/process', authenticateJWT, requireAdmin, asyncHandler(paymentController.processRefund));

// --- SUPPORT HELP CENTER ---
router.post('/support/tickets', authenticateJWT, asyncHandler(supportController.createTicket));
router.get('/support/tickets', authenticateJWT, asyncHandler(supportController.listTickets));
router.get('/support/tickets/:id', authenticateJWT, asyncHandler(supportController.getTicket));
router.post('/support/tickets/:id/messages', authenticateJWT, asyncHandler(supportController.addTicketMessage));
router.put('/support/tickets/:id/status', authenticateJWT, requireAdmin, asyncHandler(supportController.updateTicketStatus));

// --- MARKETPLACE VENDORS ---
router.get('/vendors', asyncHandler(vendorController.listPublicStores));
router.get('/vendors/admin/all', authenticateJWT, requireAdmin, asyncHandler(vendorController.listAllVendorsAdmin));
router.get('/vendors/:slug', asyncHandler(vendorController.getStoreBySlug));
router.post('/vendors/apply', authenticateJWT, asyncHandler(vendorController.applyVendor));
router.put('/vendors/:id/status', authenticateJWT, requireAdmin, asyncHandler(vendorController.updateVendorStatus));
router.post('/vendors/:id/payout', authenticateJWT, requireAdmin, asyncHandler(vendorController.issueVendorPayout));
router.get('/vendors/:id/payouts', authenticateJWT, asyncHandler(vendorController.listVendorPayouts));

// --- FULFILLMENT & LOGISTICS ---
router.post('/fulfillment/rates', asyncHandler(fulfillmentController.quoteShippingRates));
router.get('/fulfillment/shipments', authenticateJWT, requireAdmin, asyncHandler(fulfillmentController.listShipments));
router.post('/fulfillment/orders/:id/allocate', authenticateJWT, requireAdmin, asyncHandler(fulfillmentController.allocateOrderShipment));
router.put('/fulfillment/orders/:id/advance', authenticateJWT, requireAdmin, asyncHandler(fulfillmentController.advanceOrderShipment));
router.get('/fulfillment/orders/:id/pack-slip', authenticateJWT, requireAdmin, asyncHandler(fulfillmentController.getOrderPackSlip));
router.get('/fulfillment/orders/:id/sla', authenticateJWT, asyncHandler(fulfillmentController.getOrderDeliverySla));

// --- NOTIFICATIONS ---
router.get('/notifications', authenticateJWT, asyncHandler(notificationController.listNotifications));
router.post('/notifications/:id/read', authenticateJWT, asyncHandler(notificationController.markNotificationRead));
router.post('/notifications/read-all', authenticateJWT, asyncHandler(notificationController.markAllNotificationsRead));

export default router;
