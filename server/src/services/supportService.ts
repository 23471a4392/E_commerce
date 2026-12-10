import { v4 as uuidv4 } from 'uuid';
import { supportStore } from '../db/supportStore';
import {
  SupportTicket,
  SupportTicketMessage,
  TicketPriority,
  TicketStatus,
} from '../../../shared/types/support';
import { TICKET_PRIORITY_SLA_HOURS } from '../../../shared/constants';
import { ForbiddenError, NotFoundError, ValidationError } from '../../../shared/errors/AppError';

export class SupportService {
  public static createTicket(params: {
    userId: string;
    userName: string;
    userEmail: string;
    subject: string;
    message: string;
    category: SupportTicket['category'];
    priority?: TicketPriority;
    orderId?: string;
  }): SupportTicket {
    if (!params.subject?.trim() || !params.message?.trim()) {
      throw new ValidationError('Ticket subject and initial message are required.');
    }

    const now = new Date().toISOString();
    const id = `tkt-${uuidv4().slice(0, 8)}`;
    const ticketNumber = `TKT-${Math.floor(100000 + Math.random() * 900000)}`;

    const initialMsg: SupportTicketMessage = {
      id: `msg-${uuidv4().slice(0, 8)}`,
      ticketId: id,
      senderId: params.userId,
      senderName: params.userName,
      senderRole: 'customer',
      message: params.message.trim(),
      createdAt: now,
    };

    const ticket: SupportTicket = {
      id,
      ticketNumber,
      userId: params.userId,
      userName: params.userName,
      userEmail: params.userEmail,
      orderId: params.orderId,
      subject: params.subject.trim(),
      category: params.category || 'product_inquiry',
      priority: params.priority || 'medium',
      status: 'open',
      messages: [initialMsg],
      createdAt: now,
      updatedAt: now,
    };

    return supportStore.saveTicket(ticket);
  }

  public static getTicket(idOrNumber: string, requesterId: string, isStaff: boolean = false): SupportTicket {
    const ticket = supportStore.getTicketById(idOrNumber) || supportStore.getTicketByNumber(idOrNumber);
    if (!ticket) throw new NotFoundError('SupportTicket', idOrNumber);
    if (!isStaff && ticket.userId !== requesterId) {
      throw new ForbiddenError('Access denied to this support ticket.');
    }
    return ticket;
  }

  public static addMessage(params: {
    ticketId: string;
    senderId: string;
    senderName: string;
    senderRole: SupportTicketMessage['senderRole'];
    message: string;
  }): SupportTicket {
    if (!params.message?.trim()) {
      throw new ValidationError('Message content cannot be empty.');
    }

    const isStaff = params.senderRole === 'admin' || params.senderRole === 'support_agent';
    const ticket = this.getTicket(params.ticketId, params.senderId, isStaff);
    if (ticket.status === 'closed') {
      throw new ValidationError('Cannot reply to a closed ticket.');
    }

    const now = new Date().toISOString();
    ticket.messages.push({
      id: `msg-${uuidv4().slice(0, 8)}`,
      ticketId: ticket.id,
      senderId: params.senderId,
      senderName: params.senderName,
      senderRole: params.senderRole,
      message: params.message.trim(),
      createdAt: now,
    });

    ticket.status = isStaff ? 'waiting_on_customer' : 'in_progress';
    ticket.updatedAt = now;
    return supportStore.saveTicket(ticket);
  }

  public static updateStatus(ticketId: string, status: TicketStatus, assignedAgentId?: string, assignedAgentName?: string): SupportTicket {
    const ticket = supportStore.getTicketById(ticketId);
    if (!ticket) throw new NotFoundError('SupportTicket', ticketId);

    ticket.status = status;
    if (assignedAgentId) ticket.assignedAgentId = assignedAgentId;
    if (assignedAgentName) ticket.assignedAgentName = assignedAgentName;
    ticket.updatedAt = new Date().toISOString();
    return supportStore.saveTicket(ticket);
  }

  public static getSlaHours(priority: TicketPriority): number {
    return TICKET_PRIORITY_SLA_HOURS[priority] ?? 24;
  }

  public static listUserTickets(userId: string): SupportTicket[] {
    return supportStore.getTicketsByUser(userId);
  }

  public static listAllTickets(status?: TicketStatus): SupportTicket[] {
    const all = supportStore.getAllTickets();
    return status ? all.filter((t) => t.status === status) : all;
  }
}
