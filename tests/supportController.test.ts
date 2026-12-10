import { describe, it, expect, beforeEach, vi } from 'vitest';
import type { Response } from 'express';
import {
  createTicket,
  listTickets,
  getTicket,
  addTicketMessage,
  updateTicketStatus,
} from '../server/src/controllers/supportController';
import { AuthenticatedRequest } from '../server/src/middleware/auth';
import { supportStore } from '../server/src/db/supportStore';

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

describe('SupportController', () => {
  beforeEach(() => {
    supportStore.reset();
  });

  it('handles ticket creation, listing, messaging, and status updates', async () => {
    const customer = { id: 'u-1', email: 'a@b.com', name: 'Alex', role: 'customer' as const, addresses: [], wishlistProductIds: [], createdAt: '' };
    const admin = { id: 'adm-1', email: 'adm@b.com', name: 'Agent', role: 'admin' as const, addresses: [], wishlistProductIds: [], createdAt: '' };

    const cRes = mockRes();
    await createTicket(
      { user: customer, body: { subject: 'Delivery delay', message: 'Where is my package?', category: 'order_status' } } as unknown as AuthenticatedRequest,
      cRes
    );
    expect(cRes.statusCode).toBe(201);
    const tktId = (cRes.body as { data: { id: string } }).data.id;

    const listRes = mockRes();
    await listTickets({ user: customer, query: {} } as unknown as AuthenticatedRequest, listRes);
    expect((listRes.body as { data: unknown[] }).data).toHaveLength(1);

    const msgRes = mockRes();
    await addTicketMessage(
      { user: admin, params: { id: tktId }, body: { message: 'Checking with carrier now.' } } as unknown as AuthenticatedRequest,
      msgRes
    );
    expect((msgRes.body as { data: { status: string } }).data.status).toBe('waiting_on_customer');

    const getRes = mockRes();
    await getTicket({ user: customer, params: { id: tktId } } as unknown as AuthenticatedRequest, getRes);
    expect((getRes.body as { data: { messages: unknown[] } }).data.messages).toHaveLength(2);

    const stRes = mockRes();
    await updateTicketStatus(
      { user: admin, params: { id: tktId }, body: { status: 'resolved' } } as unknown as AuthenticatedRequest,
      stRes
    );
    expect((stRes.body as { data: { status: string } }).data.status).toBe('resolved');
  });
});
