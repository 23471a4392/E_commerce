import React, { useMemo, useState } from 'react';
import { HelpCircle, MessageSquarePlus, Search } from 'lucide-react';
import type { ProductQuestion } from '../../../../shared/types';
import { useAuth, useToast } from '../../context';
import { Badge, Button } from '../ui';

export interface ProductQAProps {
  productTitle: string;
  initialQuestions?: ProductQuestion[];
}

export function ProductQA({
  productTitle,
  initialQuestions = [],
}: ProductQAProps): React.ReactElement {
  const { user } = useAuth();
  const { success, error } = useToast();

  const [questions, setQuestions] = useState<ProductQuestion[]>(() =>
    initialQuestions.length > 0
      ? initialQuestions
      : [
          {
            id: 'qa-default-1',
            productId: 'default',
            userId: 'usr-community',
            userName: 'Marcus T.',
            question: `Does ${productTitle} include standard manufacturer warranty coverage?`,
            createdAt: '2026-01-12T12:00:00.000Z',
            answers: [
              {
                id: 'ans-1',
                userId: 'admin',
                userName: 'Oppenheimer Concierge',
                userRole: 'admin',
                answer:
                  'Yes — all items shipped from Oppenheimer fulfillment hubs include full 1-year warranty and 30-day return protection.',
                createdAt: '2026-01-12T14:30:00.000Z',
              },
            ],
          },
        ]
  );
  const [filterText, setFilterText] = useState('');
  const [newQuestion, setNewQuestion] = useState('');

  const visibleQuestions = useMemo(() => {
    const q = filterText.trim().toLowerCase();
    if (!q) return questions;
    return questions.filter(
      (item) =>
        item.question.toLowerCase().includes(q) ||
        item.answers.some((a) => a.answer.toLowerCase().includes(q))
    );
  }, [questions, filterText]);

  const handleAsk = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newQuestion.trim();
    if (trimmed.length < 6) {
      error('Question too short', 'Please write at least 6 characters for your question.');
      return;
    }

    const created: ProductQuestion = {
      id: `qa-${Date.now().toString(36)}`,
      productId: 'pdp',
      userId: user?.id || 'guest',
      userName: user?.name || 'Verified Shopper',
      question: trimmed,
      createdAt: new Date().toISOString(),
      answers: [],
    };
    setQuestions((prev) => [created, ...prev]);
    setNewQuestion('');
    success('Question posted', 'Merchants and verified buyers will be notified.');
  };

  return (
    <section
      aria-labelledby="pdp-qa-heading"
      className="rounded-2xl border border-gray-200 bg-white p-6 space-y-6"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 id="pdp-qa-heading" className="text-xl font-bold text-gray-900">
            Questions &amp; Answers
          </h2>
          <p className="text-sm text-gray-600">
            Search verified merchant and buyer answers for {productTitle}.
          </p>
        </div>

        <div className="relative w-full sm:w-64">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={filterText}
            onChange={(e) => setFilterText(e.target.value)}
            placeholder="Filter Q&A..."
            aria-label="Filter product questions"
            className="w-full rounded-lg border border-gray-300 bg-gray-50 py-1.5 pl-9 pr-3 text-sm"
          />
        </div>
      </div>

      <form onSubmit={handleAsk} className="flex flex-col gap-2 sm:flex-row">
        <label htmlFor="pdp-ask-question" className="sr-only">
          Ask a question
        </label>
        <input
          id="pdp-ask-question"
          type="text"
          value={newQuestion}
          onChange={(e) => setNewQuestion(e.target.value)}
          placeholder="Ask about compatibility, dimensions, or shipping..."
          className="flex-1 rounded-lg border border-gray-300 px-3 py-2 text-sm"
        />
        <Button type="submit" variant="outline">
          <MessageSquarePlus className="h-4 w-4" aria-hidden="true" />
          Ask Question
        </Button>
      </form>

      <div className="divide-y divide-gray-100">
        {visibleQuestions.map((item) => (
          <div key={item.id} className="py-4 space-y-2">
            <div className="flex items-start gap-2.5">
              <HelpCircle className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" aria-hidden="true" />
              <div>
                <p className="text-sm font-semibold text-gray-900">{item.question}</p>
                <p className="text-xs text-gray-500">
                  Asked by {item.userName} · {new Date(item.createdAt).toLocaleDateString()}
                </p>
              </div>
            </div>
            {item.answers.length > 0 ? (
              <div className="ml-6.5 space-y-2 border-l-2 border-brand-100 pl-4">
                {item.answers.map((ans) => (
                  <div key={ans.id} className="text-sm text-gray-700">
                    <p>{ans.answer}</p>
                    <div className="mt-1 flex items-center gap-2 text-xs text-gray-500">
                      <span>{ans.userName}</span>
                      {ans.userRole !== 'customer' && (
                        <Badge variant="brand">
                          {ans.userRole === 'admin' ? 'Official Support' : 'Seller'}
                        </Badge>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="ml-6.5 text-xs italic text-gray-500">Awaiting seller response.</p>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
