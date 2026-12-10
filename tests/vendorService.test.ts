import { describe, it, expect, beforeEach } from 'vitest';
import { VendorService } from '../server/src/services/vendorService';
import { vendorStore } from '../server/src/db/vendorStore';
import { ValidationError } from '../shared/errors/AppError';

describe('VendorService', () => {
  beforeEach(() => {
    vendorStore.reset();
  });

  it('lists active stores, onboards new vendor, approves, and calculates net payouts', () => {
    expect(VendorService.getPublicStores()).toHaveLength(2);
    expect(VendorService.getStoreBySlug('apex-audio-flagship').storeName).toBe('Apex Audio Flagship');

    const pending = VendorService.applyForVendorAccount({
      userId: 'usr-new-v',
      companyName: 'Hyperion Labs',
      storeName: 'Hyperion Gear',
      description: 'Smart gym systems',
      contactEmail: 'ops@hyperion.fit',
      contactPhone: '555-0190',
      address: 'Denver, CO',
      taxId: 'US-84-112233',
    });
    expect(pending.store.status).toBe('pending');
    expect(() => VendorService.issuePayout(pending.id, 1000, 10)).toThrow(ValidationError);

    const active = VendorService.updateVendorStatus(pending.id, 'active');
    expect(active.store.status).toBe('active');

    // 12% of $1000 ($120) + 10 * $1.50 ($15) = $135 fee -> $865 net
    const payout = VendorService.issuePayout(pending.id, 1000, 10);
    expect(payout.amount).toBe(865);
    expect(VendorService.getPayouts(pending.id)).toHaveLength(1);
  });
});
