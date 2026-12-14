import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, LifeBuoy, MessageSquare, Plus, Send } from 'lucide-react';
import type { SupportTicket, TicketPriority } from '../../../shared/types';
import { Badge, Button, EmptyState, Skeleton } from '../components/ui';
import { useAuth, useToast } from '../context';
import { enterpriseService } from '../services';

const FAQ_ITEMS = [
  {
    q: 'How long does shipping take and when is it free?',
    a: 'Orders over $75 qualify for free standard shipping (3–5 business days). Express 2-day and Priority Overnight shipping are also available at checkout.',
  },
  {
    q: 'What is the return and refund policy?',
    a: 'Items in original condition may be returned within 30 days of delivery. You can request a refund directly inside Account -> Orders.',
  },
  {
    q: 'How are loyalty points earned and redeemed?',
    a: 'Signed-in customers earn 1x to 2x points per dollar based on tier status and can redeem rewards on the Loyalty portal.',
  },
];

export function SupportPage(): React.ReactElement {
  const { isAuthenticated } = useAuth();
  const { success, error } = useToast();

  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [selectedTicket, setSelectedTicket] = useState<SupportTicket | null>(null);
  const [loading, setLoading] = useState(false);

  const [subject, setSubject] = useState('');
  const [category, setCategory] = useState<SupportTicket['category']>('order_status');
  const [priority, setPriority] = useState<TicketPriority>('medium');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [replyText, setReplyText] = useState('');
  const [sendingReply, setSendingReply] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const loadTickets = useCallback(async () => {
    if (!isAuthenticated) return;
    setLoading(true);
    try {
      const list = await enterpriseService.listSupportTickets();
      setTickets(list);
      if (list.length > 0 && !selectedTicket) {
        setSelectedTicket(list[0]);
      }
    } catch (err) {
      error('Unable to load tickets', err instanceof Error ? err.message : 'Try again.');
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, error, selectedTicket]);

  useEffect(() => {
    loadTickets();
  }, [loadTickets]);

  const handleCreateTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (subject.trim().length < 4 || message.trim().length < 8) {
      error('Incomplete ticket', 'Provide a subject and clear issue description.');
      return;
    }

    setSubmitting(true);
    try {
      const created = await enterpriseService.createSupportTicket({
        subject: subject.trim(),
        category,
        priority,
        message: message.trim(),
      });
      setTickets((prev) => [created, ...prev]);
      setSelectedTicket(created);
      setSubject('');
      setMessage('');
      success('Support ticket opened', `Ticket #${created.ticketNumber} created.`);
    } catch (err) {
      error('Creation failed', err instanceof Error ? err.message : 'Unable to open ticket.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTicket || !replyText.trim()) return;

    setSendingReply(true);
    try {
      const updated = await enterpriseService.addTicketMessage(
        selectedTicket.id,
        replyText.trim()
      );
      setTickets((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
      setSelectedTicket(updated);
      setReplyText('');
      success('Reply posted');
    } catch (err) {
      error('Reply failed', err instanceof Error ? err.message : 'Try again.');
    } finally {
      setSendingReply(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-10">
      <div className="flex items-center gap-3 border-b border-gray-200 pb-5">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
          <LifeBuoy className="h-6 w-6" aria-hidden="true" />
        </div>
        <div>
          <h1 className="text-3xl font-extrabold text-gray-900">Help Center &amp; Support</h1>
          <p className="text-sm text-gray-600">
            Browse quick answers or open a priority SLA ticket with our concierge desk.
          </p>
        </div>
      </div>

      <section aria-labelledby="support-faq-heading" className="rounded-2xl border border-gray-200 bg-white p-6 space-y-3">
        <h2 id="support-faq-heading" className="text-lg font-bold text-gray-900 mb-3">
          Frequently Asked Questions
        </h2>
        {FAQ_ITEMS.map((item, idx) => {
          const isOpen = openFaq === idx;
          return (
            <div key={item.q} className="rounded-xl border border-gray-200">
              <button
                type="button"
                onClick={() => setOpenFaq(isOpen ? null : idx)}
                aria-expanded={isOpen}
                className="flex w-full items-center justify-between px-4 py-3 text-left text-sm font-semibold text-gray-900"
              >
                <span>{item.q}</span>
                <ChevronDown
                  className={`h-4 w-4 text-gray-500 transition-transform ${
                    isOpen ? 'rotate-180' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>
              {isOpen && (
                <p className="border-t border-gray-100 px-4 py-3 text-sm text-gray-600">
                  {item.a}
                </p>
              )}
            </div>
          );
        })}
      </section>

      {!isAuthenticated ? (
        <EmptyState
          icon={<MessageSquare className="h-6 w-6" aria-hidden="true" />}
          title="Sign in to manage support tickets"
          description="View real-time agent replies, attach order references, and track resolution SLAs."
          action={
            <Link
              to="/login"
              className="rounded-lg bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"
            >
              Sign In for Support Desk
            </Link>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <form
            onSubmit={handleCreateTicket}
            className="lg:col-span-5 rounded-2xl border border-gray-200 bg-white p-6 space-y-4 h-fit"
          >
            <div className="flex items-center gap-2">
              <Plus className="h-4 w-4 text-brand-600" aria-hidden="true" />
              <h2 className="text-lg font-bold text-gray-900">Open Support Ticket</h2>
            </div>

            <div>
              <label htmlFor="sup-subject" className="block text-xs font-semibold text-gray-700 mb-1">
                Subject
              </label>
              <input
                id="sup-subject"
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Delivery delay or item question"
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="sup-cat" className="block text-xs font-semibold text-gray-700 mb-1">
                  Category
                </label>
                <select
                  id="sup-cat"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as SupportTicket['category'])}
                  className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
                >
                  <option value="order_status">Order Status</option>
                  <option value="refund_return">Refund / Return</option>
                  <option value="product_inquiry">Product Inquiry</option>
                  <option value="billing">Billing</option>
                  <option value="technical">Technical</option>
                </select>
              </div>
              <div>
                <label htmlFor="sup-prio" className="block text-xs font-semibold text-gray-700 mb-1">
                  Priority
                </label>
                <select
                  id="sup-prio"
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as TicketPriority)}
                  className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="urgent">Urgent</option>
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="sup-msg" className="block text-xs font-semibold text-gray-700 mb-1">
                Details
              </label>
              <textarea
                id="sup-msg"
                rows={4}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Describe how our team can help..."
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
              />
            </div>

            <Button type="submit" fullWidth isLoading={submitting}>
              Submit Ticket
            </Button>
          </form>

          <div className="lg:col-span-7 space-y-5">
            {loading ? (
              <Skeleton className="h-56 w-full rounded-2xl" />
            ) : tickets.length === 0 ? (
              <EmptyState
                title="No support tickets yet"
                description="Use the form on the left if you need assistance with an order or product."
              />
            ) : (
              <>
                <div className="flex flex-wrap gap-2">
                  {tickets.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setSelectedTicket(t)}
                      className={`rounded-xl border px-3.5 py-2 text-left text-xs transition-colors ${
                        selectedTicket?.id === t.id
                          ? 'border-brand-600 bg-brand-50 text-brand-950'
                          : 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50'
                      }`}
                    >
                      <p className="font-bold">{t.ticketNumber}</p>
                      <p className="truncate max-w-[160px]">{t.subject}</p>
                    </button>
                  ))}
                </div>

                {selectedTicket && (
                  <div className="rounded-2xl border border-gray-200 bg-white p-6 space-y-5">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 pb-3">
                      <div>
                        <h3 className="text-base font-bold text-gray-900">
                          {selectedTicket.subject}
                        </h3>
                        <p className="text-xs text-gray-500">
                          {selectedTicket.ticketNumber} · {selectedTicket.category.replace(/_/g, ' ')}
                        </p>
                      </div>
                      <div className="flex gap-2">
                        <Badge variant="neutral">{selectedTicket.priority}</Badge>
                        <Badge variant="brand">{selectedTicket.status}</Badge>
                      </div>
                    </div>

                    <div className="space-y-3 max-h-72 overflow-y-auto pr-1 scrollbar-thin">
                      {selectedTicket.messages.map((m) => (
                        <div
                          key={m.id}
                          className={`rounded-xl p-3 text-sm ${
                            m.senderRole === 'customer'
                              ? 'bg-gray-100 text-gray-900'
                              : 'border border-brand-100 bg-brand-50 text-brand-950'
                          }`}
                        >
                          <div className="flex items-center justify-between text-xs text-gray-500 mb-1">
                            <span className="font-semibold text-gray-700">{m.senderName}</span>
                            <span>{new Date(m.createdAt).toLocaleString()}</span>
                          </div>
                          <p>{m.message}</p>
                        </div>
                      ))}
                    </div>

                    <form onSubmit={handleSendReply} className="flex gap-2 pt-2">
                      <label htmlFor="sup-reply" className="sr-only">
                        Reply to ticket
                      </label>
                      <input
                        id="sup-reply"
                        type="text"
                        value={replyText}
                        onChange={(e) => setReplyText(e.target.value)}
                        placeholder="Write a reply..."
                        className="flex-1 rounded-lg border border-gray-300 px-3 py-2 text-sm"
                      />
                      <Button type="submit" isLoading={sendingReply}>
                        <Send className="h-4 w-4" aria-hidden="true" />
                        Send
                      </Button>
                    </form>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
