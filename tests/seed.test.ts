import { describe, it, expect } from 'vitest';
import { InMemoryDatabase } from '../server/src/db/database';
import { seedDatabase } from '../server/src/db/seed';

describe('Database Seeder', () => {
  it('populates categories, brands, products, users, coupons, and orders idempotently', async () => {
    const testDb = new InMemoryDatabase();
    await seedDatabase(testDb);

    const initialProductCount = testDb.products.size;
    expect(initialProductCount).toBeGreaterThanOrEqual(50);
    expect(testDb.getCategories()).toHaveLength(5);
    expect(testDb.getBrands()).toHaveLength(5);
    expect(testDb.getUserByEmail('alex@example.com')?.role).toBe('customer');
    expect(testDb.getUserByEmail('admin@oppenheimer.com')?.role).toBe('admin');
    expect(testDb.getUserByEmail('vendor@apexaudio.com')?.role).toBe('vendor');
    expect(testDb.getCoupon('WELCOME10')?.discountValue).toBe(10);
    expect(testDb.getOrderByNumber('OPP-892101')).toBeDefined();

    // Calling seedDatabase again without force should be a no-op
    await seedDatabase(testDb);
    expect(testDb.products.size).toBe(initialProductCount);
  });
});
