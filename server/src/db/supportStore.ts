import { SupportTicket } from '../../../shared/types/support';

export class SupportStore {
  public tickets: Map<string, SupportTicket> = new Map();

  public reset(): void {
    this.tickets.clear();
  }

  public saveTicket(ticket: SupportTicket): SupportTicket {
    this.tickets.set(ticket.id, ticket);
    return ticket;
  }

  public getTicketById(id: string): SupportTicket | undefined {
    return this.tickets.get(id);
  }

  public getTicketByNumber(ticketNumber: string): SupportTicket | undefined {
    return Array.from(this.tickets.values()).find((t) => t.ticketNumber === ticketNumber);
  }

  public getTicketsByUser(userId: string): SupportTicket[] {
    return Array.from(this.tickets.values())
      .filter((t) => t.userId === userId)
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
  }

  public getAllTickets(): SupportTicket[] {
    return Array.from(this.tickets.values()).sort(
      (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    );
  }
}

export const supportStore = new SupportStore();
