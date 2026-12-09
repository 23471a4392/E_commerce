import bcrypt from 'bcryptjs';
import { db, InMemoryDatabase } from './database';
import { MASSIVE_PRODUCTS_DATA } from './seeds/productsSeedData.js';
import { MASSIVE_ORDERS_DATA } from './seeds/ordersSeedData.js';
import { MASSIVE_REVIEWS_DATA } from './seeds/reviewsSeedData.js';
import type { Category, Brand, Product } from '../../../shared/types/product';
import type { DiscountCoupon } from '../../../shared/types/cart';
import type { User } from '../../../shared/types/user';
import type { Order } from '../../../shared/types/order';
import { createLogger } from '../../../shared/utils/logger';

const log = createLogger('db:seed');

const CATEGORIES: Category[] = [
  {
    id: 'cat-electronics',
    name: 'Consumer Electronics',
    slug: 'electronics',
    description: 'Cutting-edge smartphones, laptops, audio gear, and wearables.',
    imageUrl: 'https://images.unsplash.com/photo-1498049860654-af1a5c566876?w=600&auto=format&fit=crop&q=80',
    isFeatured: true,
    sortOrder: 1,
  },
  {
    id: 'cat-fashion',
    name: 'Fashion & Apparel',
    slug: 'fashion',
    description: 'Modern luxury clothing, footwear, outerwear, and streetwear.',
    imageUrl: 'https://images.unsplash.com/photo-1445205170230-053b83016050?w=600&auto=format&fit=crop&q=80',
    isFeatured: true,
    sortOrder: 2,
  },
  {
    id: 'cat-home',
    name: 'Home & Living',
    slug: 'home-living',
    description: 'Ergonomic furniture, ambient lighting, and smart home appliances.',
    imageUrl: 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=600&auto=format&fit=crop&q=80',
    isFeatured: true,
    sortOrder: 3,
  },
  {
    id: 'cat-sports',
    name: 'Sports & Fitness',
    slug: 'sports-fitness',
    description: 'High-performance activewear, gym gear, and outdoor equipment.',
    imageUrl: 'https://images.unsplash.com/photo-1517838277536-f5f99be501cd?w=600&auto=format&fit=crop&q=80',
    isFeatured: true,
    sortOrder: 4,
  },
  {
    id: 'cat-books',
    name: 'Books & Stationery',
    slug: 'books',
    description: 'Bestselling novels, technical journals, and executive stationery.',
    imageUrl: 'https://images.unsplash.com/photo-1512820790803-83ca734da794?w=600&auto=format&fit=crop&q=80',
    isFeatured: true,
    sortOrder: 5,
  },
];

const BRANDS: Brand[] = [
  { id: 'b-apex', name: 'Apex Audio', slug: 'apex-audio', description: 'Studio acoustics and wireless audio engineering.', isFeatured: true },
  { id: 'b-quantum', name: 'Quantum Tech', slug: 'quantum-tech', description: 'High-performance computing and smart wearables.', isFeatured: true },
  { id: 'b-lumina', name: 'Lumina Home', slug: 'lumina-home', description: 'Modern ergonomic furniture and home design.', isFeatured: true },
  { id: 'b-vanguard', name: 'Vanguard Fashion', slug: 'vanguard-fashion', description: 'Tailored outerwear and contemporary essentials.', isFeatured: true },
  { id: 'b-hyperion', name: 'Hyperion Fitness', slug: 'hyperion-fitness', description: 'Commercial-grade fitness and cardio systems.', isFeatured: true },
];

const FLAGSHIP_PRODUCTS: Product[] = [
  {
    id: 'prod-1',
    title: 'Quantum SoundPro ANC Wireless Headphones',
    slug: 'quantum-soundpro-anc-headphones',
    subtitle: 'Studio Active Noise Cancellation',
    description: 'Experience studio-grade active noise cancellation with 45-hour battery life, spatial audio processing, and plush memory foam ear cushions.',
    basePrice: 299.99,
    compareAtPrice: 349.99,
    discountPercentage: 14,
    categoryId: 'cat-electronics',
    categoryName: 'Consumer Electronics',
    categorySlug: 'electronics',
    brandId: 'b-apex',
    brandName: 'Apex Audio',
    brandSlug: 'apex-audio',
    rating: 4.8,
    reviewCount: 142,
    inStock: true,
    stockQuantity: 45,
    isFeatured: true,
    isTrending: true,
    tags: ['audio', 'wireless', 'anc', 'headphones'],
    thumbnail: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800&auto=format&fit=crop&q=80',
    images: [
      'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1484704849700-f032a568e944?w=800&auto=format&fit=crop&q=80',
    ],
    variants: [
      { id: 'v1-1', sku: 'QP-ANC-BLK', name: 'Space Black', price: 299.99, stock: 25, attributes: { Color: 'Space Black' } },
      { id: 'v1-2', sku: 'QP-ANC-SIL', name: 'Starlight Silver', price: 299.99, stock: 20, attributes: { Color: 'Starlight Silver' } },
    ],
    attributes: [{ name: 'Color', values: ['Space Black', 'Starlight Silver'] }],
    createdAt: '2026-01-15T10:00:00.000Z',
    updatedAt: '2026-08-01T10:00:00.000Z',
  },
  {
    id: 'prod-2',
    title: 'Apex UltraBook Pro 16" M3 Laptop',
    slug: 'apex-ultrabook-pro-16-laptop',
    subtitle: '120Hz XDR Workstation',
    description: 'Ultra-thin magnesium alloy chassis featuring a 120Hz Liquid Retina XDR display, 32GB Unified Memory, and 1TB NVMe SSD.',
    basePrice: 1899.99,
    compareAtPrice: 2099.99,
    discountPercentage: 10,
    categoryId: 'cat-electronics',
    categoryName: 'Consumer Electronics',
    categorySlug: 'electronics',
    brandId: 'b-quantum',
    brandName: 'Quantum Tech',
    brandSlug: 'quantum-tech',
    rating: 4.9,
    reviewCount: 89,
    inStock: true,
    stockQuantity: 18,
    isFeatured: true,
    tags: ['laptop', 'ultrabook', 'pro', 'm3'],
    thumbnail: 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=800&auto=format&fit=crop&q=80',
    images: ['https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=800&auto=format&fit=crop&q=80'],
    variants: [
      { id: 'v2-1', sku: 'AP-16-512', name: '512GB SSD / 16GB RAM', price: 1699.99, stock: 10, attributes: { Storage: '512GB', RAM: '16GB' } },
      { id: 'v2-2', sku: 'AP-16-1TB', name: '1TB SSD / 32GB RAM', price: 1899.99, stock: 8, attributes: { Storage: '1TB', RAM: '32GB' } },
    ],
    attributes: [
      { name: 'Storage', values: ['512GB', '1TB'] },
      { name: 'RAM', values: ['16GB', '32GB'] },
    ],
    createdAt: '2026-01-20T10:00:00.000Z',
    updatedAt: '2026-08-01T10:00:00.000Z',
  },
  {
    id: 'prod-3',
    title: 'Vanguard Italian Leather Trench Coat',
    slug: 'vanguard-italian-leather-trench-coat',
    subtitle: 'Full-Grain Tailored Outerwear',
    description: 'Handcrafted full-grain Italian leather trench coat with water-resistant coating, silk lining, and tailored double-breasted closure.',
    basePrice: 649.0,
    compareAtPrice: 799.0,
    discountPercentage: 19,
    categoryId: 'cat-fashion',
    categoryName: 'Fashion & Apparel',
    categorySlug: 'fashion',
    brandId: 'b-vanguard',
    brandName: 'Vanguard Fashion',
    brandSlug: 'vanguard-fashion',
    rating: 4.7,
    reviewCount: 56,
    inStock: true,
    stockQuantity: 12,
    isFeatured: true,
    isFlashDeal: true,
    tags: ['leather', 'jacket', 'coat', 'fashion', 'luxury'],
    thumbnail: 'https://images.unsplash.com/photo-1551028719-00167b16eac5?w=800&auto=format&fit=crop&q=80',
    images: ['https://images.unsplash.com/photo-1551028719-00167b16eac5?w=800&auto=format&fit=crop&q=80'],
    variants: [
      { id: 'v3-1', sku: 'VG-COAT-M', name: 'Medium / Onyx Black', price: 649.0, stock: 6, attributes: { Size: 'M', Color: 'Onyx Black' } },
      { id: 'v3-2', sku: 'VG-COAT-L', name: 'Large / Onyx Black', price: 649.0, stock: 6, attributes: { Size: 'L', Color: 'Onyx Black' } },
    ],
    attributes: [
      { name: 'Size', values: ['S', 'M', 'L', 'XL'] },
      { name: 'Color', values: ['Onyx Black', 'Chestnut Brown'] },
    ],
    createdAt: '2026-02-01T10:00:00.000Z',
    updatedAt: '2026-08-01T10:00:00.000Z',
  },
  {
    id: 'prod-4',
    title: 'Lumina Ergonomic Mesh Executive Chair',
    slug: 'lumina-ergonomic-mesh-chair',
    subtitle: '4D Lumbar Support Seating',
    description: '4D adjustable armrests, dynamic lumbar feedback mechanism, breathable Korean mesh backrest, and heavy-duty aluminum base.',
    basePrice: 429.5,
    compareAtPrice: 499.0,
    discountPercentage: 14,
    categoryId: 'cat-home',
    categoryName: 'Home & Living',
    categorySlug: 'home-living',
    brandId: 'b-lumina',
    brandName: 'Lumina Home',
    brandSlug: 'lumina-home',
    rating: 4.8,
    reviewCount: 112,
    inStock: true,
    stockQuantity: 30,
    isTrending: true,
    tags: ['chair', 'furniture', 'ergonomic', 'office'],
    thumbnail: 'https://images.unsplash.com/photo-1580481072645-022f9a6d83d0?w=800&auto=format&fit=crop&q=80',
    images: ['https://images.unsplash.com/photo-1580481072645-022f9a6d83d0?w=800&auto=format&fit=crop&q=80'],
    variants: [
      { id: 'v4-1', sku: 'LM-CH-BLK', name: 'Matte Black', price: 429.5, stock: 20, attributes: { Color: 'Matte Black' } },
      { id: 'v4-2', sku: 'LM-CH-GRY', name: 'Graphite Grey', price: 429.5, stock: 10, attributes: { Color: 'Graphite Grey' } },
    ],
    attributes: [{ name: 'Color', values: ['Matte Black', 'Graphite Grey'] }],
    createdAt: '2026-02-10T10:00:00.000Z',
    updatedAt: '2026-08-01T10:00:00.000Z',
  },
  {
    id: 'prod-5',
    title: 'Hyperion Smart OLED Treadmill',
    slug: 'hyperion-smart-oled-treadmill',
    subtitle: 'Commercial 3.5 HP Cardio Deck',
    description: 'Commercial-grade 3.5 HP motor, automatic 15% incline adjustment, integrated 22-inch HD touch display, and joint-cushioning flex deck.',
    basePrice: 1299.0,
    compareAtPrice: 1499.0,
    discountPercentage: 13,
    categoryId: 'cat-sports',
    categoryName: 'Sports & Fitness',
    categorySlug: 'sports-fitness',
    brandId: 'b-hyperion',
    brandName: 'Hyperion Fitness',
    brandSlug: 'hyperion-fitness',
    rating: 4.9,
    reviewCount: 43,
    inStock: true,
    stockQuantity: 8,
    tags: ['treadmill', 'fitness', 'gym', 'cardio'],
    thumbnail: 'https://images.unsplash.com/photo-1576678927484-cc909957088c?w=800&auto=format&fit=crop&q=80',
    images: ['https://images.unsplash.com/photo-1576678927484-cc909957088c?w=800&auto=format&fit=crop&q=80'],
    variants: [
      { id: 'v5-1', sku: 'HY-TR-PRO', name: 'Standard Edition', price: 1299.0, stock: 8, attributes: { Model: 'Pro' } },
    ],
    attributes: [{ name: 'Model', values: ['Pro'] }],
    createdAt: '2026-02-14T10:00:00.000Z',
    updatedAt: '2026-08-01T10:00:00.000Z',
  },
  {
    id: 'prod-6',
    title: 'Quantum Smartwatch Horizon Ultra 2',
    slug: 'quantum-smartwatch-horizon-ultra-2',
    subtitle: 'Titanium GPS Multisport Watch',
    description: 'Titanium case, Sapphire glass crystal, dual-frequency GPS tracking, 100m water resistance rating, ECG & blood oxygen monitor.',
    basePrice: 399.0,
    compareAtPrice: 449.0,
    discountPercentage: 11,
    categoryId: 'cat-electronics',
    categoryName: 'Consumer Electronics',
    categorySlug: 'electronics',
    brandId: 'b-quantum',
    brandName: 'Quantum Tech',
    brandSlug: 'quantum-tech',
    rating: 4.6,
    reviewCount: 78,
    inStock: true,
    stockQuantity: 24,
    isFeatured: true,
    isFlashDeal: true,
    tags: ['watch', 'smartwatch', 'titanium', 'fitness'],
    thumbnail: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800&auto=format&fit=crop&q=80',
    images: ['https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800&auto=format&fit=crop&q=80'],
    variants: [
      { id: 'v6-1', sku: 'SW-TIT-49', name: '49mm Titanium / Alpine Loop', price: 399.0, stock: 24, attributes: { Size: '49mm' } },
    ],
    attributes: [{ name: 'Size', values: ['49mm'] }],
    createdAt: '2026-03-01T10:00:00.000Z',
    updatedAt: '2026-08-01T10:00:00.000Z',
  },
];

const COUPONS: DiscountCoupon[] = [
  { code: 'WELCOME10', description: '10% OFF on your first purchase', discountType: 'percentage', discountValue: 10, expiresAt: '2028-12-31' },
  { code: 'FLASH20', description: '$20 Flat Discount on orders over $150', discountType: 'fixed', discountValue: 20, minOrderAmount: 150, expiresAt: '2028-12-31' },
  { code: 'SUMMER50', description: 'Special 15% Summer Season Promo', discountType: 'percentage', discountValue: 15, expiresAt: '2028-12-31' },
  { code: 'VIP25', description: '25% OFF on orders over $250 (up to $100)', discountType: 'percentage', discountValue: 25, minOrderAmount: 250, maxDiscountAmount: 100, expiresAt: '2028-12-31' },
];

export async function seedDatabase(targetDb: InMemoryDatabase = db, force: boolean = false): Promise<void> {
  if (!force && targetDb.products.size > 0) {
    return;
  }
  if (force) {
    targetDb.reset();
  }

  CATEGORIES.forEach((c) => targetDb.createCategory(c));
  BRANDS.forEach((b) => targetDb.createBrand(b));

  for (const product of MASSIVE_PRODUCTS_DATA) {
    targetDb.createProduct(product);
  }
  for (const product of FLAGSHIP_PRODUCTS) {
    targetDb.createProduct(product);
  }

  for (const review of MASSIVE_REVIEWS_DATA) {
    targetDb.addReview(review);
  }

  const saltRounds = process.env.NODE_ENV === 'test' ? 4 : 10;
  const hashedPassword = await bcrypt.hash('password123', saltRounds);

  const users: User[] = [
    {
      id: 'usr-customer-1',
      email: 'alex@example.com',
      name: 'Alex Mercer',
      role: 'customer',
      avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80',
      phone: '+1 (555) 234-5678',
      addresses: [
        {
          fullName: 'Alex Mercer',
          email: 'alex@example.com',
          phone: '+1 (555) 234-5678',
          street: '742 Evergreen Terrace',
          city: 'San Francisco',
          state: 'CA',
          postalCode: '94107',
          country: 'US',
        },
      ],
      defaultShippingAddressIndex: 0,
      wishlistProductIds: ['prod-1', 'prod-3'],
      createdAt: '2026-01-01T00:00:00.000Z',
    },
    {
      id: 'usr-admin-1',
      email: 'admin@oppenheimer.com',
      name: 'Sarah Connor (Admin)',
      role: 'admin',
      avatarUrl: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=200&auto=format&fit=crop&q=80',
      phone: '+1 (555) 999-0000',
      addresses: [],
      wishlistProductIds: [],
      createdAt: '2026-01-01T00:00:00.000Z',
    },
    {
      id: 'usr-vendor-1',
      email: 'vendor@apexaudio.com',
      name: 'Apex Audio Merchant',
      role: 'vendor',
      phone: '+1 (555) 777-1212',
      addresses: [],
      wishlistProductIds: [],
      createdAt: '2026-01-01T00:00:00.000Z',
    },
  ];

  users.forEach((u) => targetDb.createUser(u, hashedPassword));
  COUPONS.forEach((c) => targetDb.createCoupon(c));

  for (const order of MASSIVE_ORDERS_DATA) {
    targetDb.createOrder(order, false);
  }

  const sampleOrder: Order = {
    id: 'ord-1001',
    orderNumber: 'OPP-892101',
    userId: 'usr-customer-1',
    customerName: 'Alex Mercer',
    customerEmail: 'alex@example.com',
    items: [
      {
        id: 'oi-1',
        productId: 'prod-1',
        productTitle: 'Quantum SoundPro ANC Wireless Headphones',
        productImage: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800&auto=format&fit=crop&q=80',
        variantName: 'Space Black',
        unitPrice: 299.99,
        quantity: 1,
        totalPrice: 299.99,
      },
    ],
    shippingAddress: users[0].addresses[0],
    shippingMethod: 'Express Air Courier',
    paymentDetails: {
      method: 'credit_card',
      cardLastFour: '4242',
      cardBrand: 'Visa',
      transactionId: 'txn_982149120',
      status: 'paid',
      paidAt: '2026-08-20T12:00:00.000Z',
    },
    subtotal: 299.99,
    discountAmount: 30.0,
    couponCode: 'WELCOME10',
    shippingFee: 0,
    taxAmount: 21.6,
    totalAmount: 291.59,
    status: 'shipped',
    trackingNumber: 'TRK-99120482',
    carrier: 'FedEx Express',
    createdAt: '2026-08-20T12:00:00.000Z',
    updatedAt: '2026-08-22T12:00:00.000Z',
  };

  targetDb.createOrder(sampleOrder, false);
  targetDb.addReview({
    id: 'rev-1',
    productId: 'prod-1',
    userId: 'usr-customer-1',
    userName: 'Alex Mercer',
    rating: 5,
    title: 'Mind-blowing Noise Cancellation!',
    comment: 'Battery easily lasts the entire week without needing a charge.',
    createdAt: '2026-08-25T10:00:00.000Z',
    isVerifiedPurchase: true,
    helpfulCount: 14,
  });

  log.info('Database seed complete', {
    products: targetDb.products.size,
    categories: targetDb.categories.size,
    brands: targetDb.brands.size,
    orders: targetDb.orders.size,
    users: targetDb.users.size,
  });
}

if (typeof process !== 'undefined' && (process.argv[1]?.endsWith('seed.ts') || process.argv[1]?.endsWith('seed.js'))) {
  seedDatabase().catch((err) => {
    log.error('Seed script failed', { error: err instanceof Error ? err.message : String(err) });
    process.exit(1);
  });
}
