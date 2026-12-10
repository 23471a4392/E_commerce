import { Response } from 'express';
import { SupportService } from '../services/supportService';
import { AuthenticatedRequest } from '../middleware/auth';
import { UnauthorizedError } from '../../../shared/errors/AppError';
import { TicketStatus } from '../../../shared/types/support';

export async function createTicket(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.user) throw new UnauthorizedError('Authentication required.');
  const { subject, message, category, priority, orderId } = req.body || {};
  const ticket = SupportService.createTicket({
    userId: req.user.id,
    userName: req.user.name,
    userEmail: req.user.email,
    subject,
    message,
    category,
    priority,
    orderId,
  });
  res.status(201).json({ success: true, data: ticket });
}

export async function listTickets(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.user) throw new UnauthorizedError('Authentication required.');
  const status = typeof req.query.status === 'string' ? (req.query.status as TicketStatus) : undefined;
  const data =
    req.user.role === 'admin'
      ? SupportService.listAllTickets(status)
      : SupportService.listUserTickets(req.user.id);
  res.json({ success: true, data });
}

export async function getTicket(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.user) throw new UnauthorizedError('Authentication required.');
  const ticket = SupportService.getTicket(
    String(req.params.id),
    req.user.id,
    req.user.role === 'admin'
  );
  res.json({ success: true, data: ticket });
}

export async function addTicketMessage(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.user) throw new UnauthorizedError('Authentication required.');
  const { message } = req.body || {};
  const updated = SupportService.addMessage({
    ticketId: String(req.params.id),
    senderId: req.user.id,
    senderName: req.user.name,
    senderRole: req.user.role === 'admin' ? 'support_agent' : req.user.role,
    message,
  });
  res.json({ success: true, data: updated });
}

export async function updateTicketStatus(req: AuthenticatedRequest, res: Response): Promise<void> {
  const { status } = req.body || {};
  const updated = SupportService.updateStatus(
    String(req.params.id),
    status,
    req.user?.id,
    req.user?.name
  );
  res.json({ success: true, data: updated });
}
