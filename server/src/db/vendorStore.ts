import { Vendor, VendorPayout } from '../../../shared/types/vendor';

const DEFAULT_VENDORS: Vendor[] = [
  {
    id: 'vnd-apex',
    userId: 'usr-vendor-1',
    companyName: 'Apex Audio Acoustics Inc.',
    taxId: 'US-94-2819201',
    businessType: 'corporation',
    store: {
      id: 'st-apex',
      vendorId: 'vnd-apex',
      storeName: 'Apex Audio Flagship',
      storeSlug: 'apex-audio-flagship',
      description: 'Studio headphones, spatial soundbars, and audiophile acoustic hardware.',
      contactEmail: 'merchant@apexaudio.com',
      contactPhone: '+1-415-555-8820',
      address: '440 Townsend St, San Francisco, CA 94107',
      rating: 4.9,
      reviewCount: 418,
      totalSales: 1420,
      totalRevenue: 412500,
      status: 'active',
      joinedAt: '2025-11-12T00:00:00.000Z',
    },
    commissionRule: {
      id: 'cr-apex',
      vendorId: 'vnd-apex',
      commissionPercentage: 10,
      flatFeePerOrder: 1.5,
    },
    bankAccountDetails: {
      bankName: 'Silicon Valley Commercial Bank',
      accountNumberLastFour: '8421',
      routingNumber: '121000358',
      accountHolderName: 'Apex Audio Acoustics Inc.',
    },
    createdAt: '2025-11-12T00:00:00.000Z',
    updatedAt: '2026-08-01T00:00:00.000Z',
  },
  {
    id: 'vnd-lumina',
    userId: 'usr-vendor-2',
    companyName: 'Lumina Ergonomics LLC',
    taxId: 'US-77-1129034',
    businessType: 'llc',
    store: {
      id: 'st-lumina',
      vendorId: 'vnd-lumina',
      storeName: 'Lumina Living & Office',
      storeSlug: 'lumina-living-office',
      description: 'Architectural lighting, ergonomic seating, and Scandinavian oak furniture.',
      contactEmail: 'hello@luminahome.com',
      contactPhone: '+1-212-555-0194',
      address: '110 Greene St, New York, NY 10012',
      rating: 4.8,
      reviewCount: 289,
      totalSales: 860,
      totalRevenue: 298400,
      status: 'active',
      joinedAt: '2026-01-10T00:00:00.000Z',
    },
    commissionRule: {
      id: 'cr-lumina',
      vendorId: 'vnd-lumina',
      commissionPercentage: 12,
      flatFeePerOrder: 2.0,
    },
    bankAccountDetails: {
      bankName: 'Chase Business',
      accountNumberLastFour: '3910',
      routingNumber: '021000021',
      accountHolderName: 'Lumina Ergonomics LLC',
    },
    createdAt: '2026-01-10T00:00:00.000Z',
    updatedAt: '2026-08-01T00:00:00.000Z',
  },
];

export class VendorStore {
  public vendors: Map<string, Vendor> = new Map();
  public payouts: VendorPayout[] = [];

  constructor() {
    this.seedDefaults();
  }

  public reset(): void {
    this.vendors.clear();
    this.payouts = [];
    this.seedDefaults();
  }

  private seedDefaults(): void {
    for (const v of DEFAULT_VENDORS) {
      this.vendors.set(v.id, v);
    }
  }

  public getAll(): Vendor[] {
    return Array.from(this.vendors.values());
  }

  public getByIdOrSlug(idOrSlug: string): Vendor | undefined {
    return this.getAll().find(
      (v) => v.id === idOrSlug || v.store.storeSlug === idOrSlug || v.userId === idOrSlug
    );
  }

  public save(vendor: Vendor): Vendor {
    this.vendors.set(vendor.id, vendor);
    return vendor;
  }

  public appendPayout(payout: VendorPayout): VendorPayout {
    this.payouts.push(payout);
    return payout;
  }

  public getPayouts(vendorId?: string): VendorPayout[] {
    const list = vendorId ? this.payouts.filter((p) => p.vendorId === vendorId) : this.payouts;
    return [...list].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }
}

export const vendorStore = new VendorStore();
