import React, { useState } from 'react';
import { Copy, Sparkles, X } from 'lucide-react';
import { useToast } from '../../context';

export interface PromoBannerProps {
  code?: string;
  headline?: string;
  subtext?: string;
}

export function PromoBanner({
  code = 'FLASH20',
  headline = 'Seasonal Tech & Studio Event: Save 20% on orders $50+',
  subtext = 'Up to $50 instant savings with promo code at checkout.',
}: PromoBannerProps): React.ReactElement | null {
  const [dismissed, setDismissed] = useState(false);
  const { success, info } = useToast();

  if (dismissed) return null;

  const handleCopyCode = async () => {
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(code);
      }
      success('Promo code copied', `Code ${code} is ready to paste at checkout.`);
    } catch {
      info('Promo code', `Apply code ${code} inside your cart or checkout.`);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 lg:px-8">
      <div className="relative flex flex-col gap-3 rounded-2xl border border-amber-200 bg-gradient-to-r from-amber-50 via-orange-50 to-rose-50 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3 pr-8">
          <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
            <Sparkles className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <p className="text-sm font-bold text-gray-900">{headline}</p>
            <p className="text-xs text-gray-600">{subtext}</p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleCopyCode}
            className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-xs font-bold text-amber-900 shadow-sm hover:bg-amber-50"
          >
            <span>{code}</span>
            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => setDismissed(true)}
            className="rounded-lg p-1.5 text-gray-400 hover:bg-white/70 hover:text-gray-700"
            aria-label="Dismiss promotion banner"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
