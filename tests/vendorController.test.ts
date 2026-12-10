import { describe, it, expect, beforeEach, vi } from 'vitest';
import type { Response } from 'express';
import {
  listPublicStores,
  getStoreBySlug,
  applyVendor,
  updateVendorStatus,
  issueVendorPayout,
  listVendorPayouts,
} from '../server/src/controllers/vendorController';
import { AuthenticatedRequest } from '../server/src/middleware/auth';
import { vendorStore } from '../server/src/db/vendorStore';

function mockRes() {
  const res: Partial<Response> & { statusCode: number; body?: unknown } = { statusCode: 200 };
  res.status = vi.fn((code: number) => {
    res.statusCode = code;
    return res as Response;
  });
  res.json = vi.fn((payload: unknown) => {
    res.body = payload;
    return res as Response;
  });
  return res as Response & { statusCode: number; body?: unknown };
}

describe('VendorController', () => {
  beforeEach(() => {
    vendorStore.reset();
  });

  it('handles public vendor discovery, onboarding, approval, and payouts', async () => {
    const pubRes = mockRes();
    await listPublicStores({} as AuthenticatedRequest, pubRes);
    expect((pubRes.body as { data: unknown[] }).data).toHaveLength(2);

    const storeRes = mockRes();
    await getStoreBySlug({ params: { slug: 'apex-audio-flagship' } } as unknown as AuthenticatedRequest, storeRes);
    expect((storeRes.body as { data: { storeName: string } }).data.storeName).toBe('Apex Audio Flagship');

    const user = { id: 'u-v', email: 'v@test.com', name: 'Merchant', role: 'customer' as const, addresses: [], wishlistProductIds: [], createdAt: '' };
    const appRes = mockRes();
    await applyVendor(
      { user, body: { companyName: 'Nova Goods', storeName: 'Nova Store', description: 'Modern desk gear' } } as unknown as AuthenticatedRequest,
      appRes
    );
    expect(appRes.statusCode).toBe(201);
    const vId = (appRes.body as { data: { id: string } }).data.id;

    const stRes = mockRes();
    await updateVendorStatus({ params: { id: vId }, body: { status: 'active' } } as unknown as AuthenticatedRequest, stRes);
    expect((stRes.body as { data: { store: { status: string } } }).data.store.status).toBe('active');

    const payRes = mockRes();
    await issueVendorPayout({ params: { id: vId }, body: { grossSales: 500, orderCount: 2 } } as unknown as AuthenticatedRequest, payRes);
    expect(payRes.statusCode).toBe(201);

    const listPayRes = mockRes();
    await listVendorPayouts({ params: { id: vId } } as unknown as AuthenticatedRequest, listPayRes);
    expect((listPayRes.body as { data: unknown[] }).data).toHaveLength(1);
  });
});
