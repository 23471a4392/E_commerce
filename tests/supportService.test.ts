import { describe, it, expect, beforeEach } from 'vitest';
import { SupportService } from '../server/src/services/supportService';
import { supportStore } from '../server/src/db/supportStore';
import { ForbiddenError, ValidationError } from '../shared/errors/AppError';

describe('SupportService', () => {
  beforeEach(() => {
    supportStore.reset();
  });

  it('creates tickets, manages threaded replies, and transitions status cleanly', () => {
    const tkt = SupportService.createTicket({
      userId: 'u-1',
      userName: 'Alex Mercer',
      userEmail: 'alex@example.com',
      subject: 'Missing cable in box',
      message: 'USB-C cable was missing from my headphones box.',
      category: 'order_status',
      priority: 'high',
    });

    expect(tkt.status).toBe('open');
    expect(tkt.messages).toHaveLength(1);
    expect(SupportService.getSlaHours('high')).toBe(8);

    const afterAgent = SupportService.addMessage({
      ticketId: tkt.id,
      senderId: 'adm-1',
      senderName: 'Support Team',
      senderRole: 'support_agent',
      message: 'We have dispatched a replacement cable today.',
    });
    expect(afterAgent.status).toBe('waiting_on_customer');
    expect(afterAgent.messages).toHaveLength(2);

    const resolved = SupportService.updateStatus(tkt.id, 'closed', 'adm-1', 'Support Team');
    expect(resolved.status).toBe('closed');

    expect(() =>
      SupportService.addMessage({
        ticketId: tkt.id,
        senderId: 'u-1',
        senderName: 'Alex',
        senderRole: 'customer',
        message: 'Thanks!',
      })
    ).toThrow(ValidationError);
  });

  it('prevents unauthorized customers from viewing other users tickets', () => {
    const tkt = SupportService.createTicket({
      userId: 'u-1', userName: 'Alex', userEmail: 'a@b.com',
      subject: 'Question', message: 'Details', category: 'product_inquiry',
    });
    expect(() => SupportService.getTicket(tkt.id, 'u-other')).toThrow(ForbiddenError);
  });
});
