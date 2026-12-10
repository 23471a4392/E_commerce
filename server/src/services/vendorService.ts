import { v4 as uuidv4 } from 'uuid';
import { vendorStore } from '../db/vendorStore';
import { Vendor, VendorPayout, VendorStatus, VendorStore as VendorStoreProfile } from '../../../shared/types/vendor';
import { FormattingUtils } from '../../../shared/utils/formatting';
import { NotFoundError, ValidationError } from '../../../shared/errors/AppError';

export class VendorService {
  public static getPublicStores(): VendorStoreProfile[] {
    return vendorStore
      .getAll()
      .filter((v) => v.store.status === 'active')
      .map((v) => v.store);
  }

  public static getStoreBySlug(slug: string): VendorStoreProfile {
    const vendor = vendorStore.getByIdOrSlug(slug);
    if (!vendor) throw new NotFoundError('Vendor store', slug);
    return vendor.store;
  }

  public static getAllVendors(): Vendor[] {
    return vendorStore.getAll();
  }

  public static applyForVendorAccount(params: {
    userId: string;
    companyName: string;
    storeName: string;
    description: string;
    contactEmail: string;
    contactPhone: string;
    address: string;
    taxId: string;
    businessType?: Vendor['businessType'];
  }): Vendor {
    if (!params.companyName?.trim() || !params.storeName?.trim()) {
      throw new ValidationError('Company name and store name are required.');
    }

    const id = `vnd-${uuidv4().slice(0, 8)}`;
    const now = new Date().toISOString();
    const storeSlug = FormattingUtils.slugify(params.storeName);

    const vendor: Vendor = {
      id,
      userId: params.userId,
      companyName: params.companyName.trim(),
      taxId: params.taxId || 'PENDING',
      businessType: params.businessType || 'llc',
      store: {
        id: `st-${uuidv4().slice(0, 8)}`,
        vendorId: id,
        storeName: params.storeName.trim(),
        storeSlug,
        description: params.description?.trim() || '',
        contactEmail: params.contactEmail,
        contactPhone: params.contactPhone || '',
        address: params.address || '',
        rating: 5.0,
        reviewCount: 0,
        totalSales: 0,
        totalRevenue: 0,
        status: 'pending',
        joinedAt: now,
      },
      commissionRule: {
        id: `cr-${uuidv4().slice(0, 6)}`,
        vendorId: id,
        commissionPercentage: 12,
        flatFeePerOrder: 1.5,
      },
      bankAccountDetails: {
        bankName: 'Pending Verification',
        accountNumberLastFour: '0000',
        routingNumber: '000000000',
        accountHolderName: params.companyName.trim(),
      },
      createdAt: now,
      updatedAt: now,
    };

    return vendorStore.save(vendor);
  }

  public static updateVendorStatus(vendorId: string, status: VendorStatus): Vendor {
    const vendor = vendorStore.getByIdOrSlug(vendorId);
    if (!vendor) throw new NotFoundError('Vendor', vendorId);
    vendor.store.status = status;
    vendor.updatedAt = new Date().toISOString();
    return vendorStore.save(vendor);
  }

  public static calculateNetPayout(grossSales: number, orderCount: number, vendorId: string): {
    grossSales: number;
    commissionFee: number;
    netPayout: number;
  } {
    const vendor = vendorStore.getByIdOrSlug(vendorId);
    if (!vendor) throw new NotFoundError('Vendor', vendorId);

    const pctFee = (grossSales * vendor.commissionRule.commissionPercentage) / 100;
    const flatFees = (vendor.commissionRule.flatFeePerOrder ?? 0) * orderCount;
    const commissionFee = parseFloat((pctFee + flatFees).toFixed(2));
    const netPayout = Math.max(0, parseFloat((grossSales - commissionFee).toFixed(2)));
    return { grossSales, commissionFee, netPayout };
  }

  public static issuePayout(vendorId: string, grossSales: number, orderCount: number): VendorPayout {
    const vendor = vendorStore.getByIdOrSlug(vendorId);
    if (!vendor) throw new NotFoundError('Vendor', vendorId);
    if (vendor.store.status !== 'active') {
      throw new ValidationError('Only active vendors can receive payouts.');
    }

    const { netPayout } = this.calculateNetPayout(grossSales, orderCount, vendor.id);
    const now = new Date().toISOString();
    const payout: VendorPayout = {
      id: `pay-${uuidv4().slice(0, 8)}`,
      vendorId: vendor.id,
      amount: netPayout,
      currency: 'USD',
      status: 'completed',
      paymentMethod: 'stripe_connect',
      transactionReference: `tr_${uuidv4().slice(0, 10)}`,
      periodStart: new Date(Date.now() - 86400000 * 30).toISOString(),
      periodEnd: now,
      createdAt: now,
      processedAt: now,
    };

    return vendorStore.appendPayout(payout);
  }

  public static getPayouts(vendorId?: string): VendorPayout[] {
    return vendorStore.getPayouts(vendorId);
  }
}
