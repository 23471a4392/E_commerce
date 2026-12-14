import React, { useState } from 'react';
import { CreditCard, Lock, ShieldCheck, Wallet } from 'lucide-react';
import type { PaymentDetails } from '../../../../shared/types';
import { ValidationUtils } from '../../../../shared/utils/validation';
import { Badge, Button } from '../ui';

export interface PaymentSelection {
  method: PaymentDetails['method'];
  cardNumber?: string;
  cardLastFour?: string;
  cardBrand?: string;
  cardExpiry?: string;
}

export interface PaymentStepProps {
  totalAmount: number;
  initialMethod?: PaymentDetails['method'];
  isSubmitting?: boolean;
  onBack: () => void;
  onComplete: (payment: PaymentSelection) => void | Promise<void>;
}

const PAYMENT_OPTIONS: {
  id: PaymentDetails['method'];
  label: string;
  description: string;
}[] = [
  { id: 'credit_card', label: 'Credit / Debit Card', description: 'Instant Luhn-verified processing' },
  { id: 'stripe_mock', label: 'Express Token Pay', description: 'One-click encrypted payment intent' },
  { id: 'paypal', label: 'PayPal Express', description: 'Pay via PayPal wallet balance' },
  { id: 'cash_on_delivery', label: 'Cash on Delivery', description: 'Pay courier upon arrival' },
];

export function PaymentStep({
  totalAmount,
  initialMethod = 'credit_card',
  isSubmitting = false,
  onBack,
  onComplete,
}: PaymentStepProps): React.ReactElement {
  const [method, setMethod] = useState<PaymentDetails['method']>(initialMethod);
  const [cardHolder, setCardHolder] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [expiry, setExpiry] = useState('');
  const [cvv, setCvv] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  const digits = cardNumber.replace(/\D/g, '');
  const detectedBrand = digits.length >= 4 ? ValidationUtils.detectCardBrand(digits) : 'unknown';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (method !== 'credit_card') {
      onComplete({ method });
      return;
    }

    const nextErrors: Record<string, string> = {};
    if (cardHolder.trim().length < 2) {
      nextErrors.cardHolder = 'Cardholder name is required.';
    }
    if (!ValidationUtils.isValidLuhnCreditCard(cardNumber)) {
      nextErrors.cardNumber = 'Enter a valid credit/debit card number.';
    }
    if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(expiry.trim())) {
      nextErrors.expiry = 'Use MM/YY format (e.g. 09/28).';
    }
    if (!/^\d{3,4}$/.test(cvv.trim())) {
      nextErrors.cvv = 'Enter a 3 or 4 digit security code.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    onComplete({
      method,
      cardNumber: digits,
      cardLastFour: digits.slice(-4),
      cardBrand: detectedBrand === 'unknown' ? 'Card' : detectedBrand.toUpperCase(),
      cardExpiry: expiry.trim(),
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6" noValidate>
      <div className="space-y-3" role="radiogroup" aria-label="Payment method">
        {PAYMENT_OPTIONS.map((opt) => {
          const selected = method === opt.id;
          return (
            <label
              key={opt.id}
              className={`flex cursor-pointer items-center justify-between rounded-xl border p-4 transition-all ${
                selected
                  ? 'border-brand-600 bg-brand-50 ring-1 ring-brand-600'
                  : 'border-gray-200 bg-white hover:border-gray-300'
              }`}
            >
              <div className="flex items-center gap-3">
                <input
                  type="radio"
                  name="paymentMethod"
                  checked={selected}
                  onChange={() => {
                    setMethod(opt.id);
                    setErrors({});
                  }}
                  className="text-brand-600 focus:ring-brand-500"
                />
                <div>
                  <p className="text-sm font-semibold text-gray-900">{opt.label}</p>
                  <p className="text-xs text-gray-500">{opt.description}</p>
                </div>
              </div>
              {opt.id === 'credit_card' ? (
                <CreditCard className="h-5 w-5 text-brand-600" aria-hidden="true" />
              ) : (
                <Wallet className="h-5 w-5 text-gray-400" aria-hidden="true" />
              )}
            </label>
          );
        })}
      </div>

      {method === 'credit_card' && (
        <div className="rounded-2xl border border-gray-200 bg-gray-50 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-700">
              <Lock className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
              256-bit TLS Encrypted Card Details
            </span>
            {detectedBrand !== 'unknown' && (
              <Badge variant="brand">{detectedBrand.toUpperCase()}</Badge>
            )}
          </div>

          <div>
            <label htmlFor="pay-holder" className="block text-xs font-semibold text-gray-700 mb-1">
              Name on Card
            </label>
            <input
              id="pay-holder"
              type="text"
              value={cardHolder}
              onChange={(e) => setCardHolder(e.target.value)}
              placeholder="Jane Doe"
              aria-invalid={Boolean(errors.cardHolder)}
              className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
            />
            {errors.cardHolder && (
              <p role="alert" className="mt-1 text-xs text-rose-600">{errors.cardHolder}</p>
            )}
          </div>

          <div>
            <label htmlFor="pay-number" className="block text-xs font-semibold text-gray-700 mb-1">
              Card Number
            </label>
            <input
              id="pay-number"
              type="text"
              inputMode="numeric"
              value={cardNumber}
              onChange={(e) => setCardNumber(e.target.value)}
              placeholder="4111 1111 1111 1111"
              aria-invalid={Boolean(errors.cardNumber)}
              className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-mono"
            />
            {errors.cardNumber && (
              <p role="alert" className="mt-1 text-xs text-rose-600">{errors.cardNumber}</p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="pay-expiry" className="block text-xs font-semibold text-gray-700 mb-1">
                Expiration (MM/YY)
              </label>
              <input
                id="pay-expiry"
                type="text"
                value={expiry}
                onChange={(e) => setExpiry(e.target.value)}
                placeholder="12/28"
                aria-invalid={Boolean(errors.expiry)}
                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
              />
              {errors.expiry && (
                <p role="alert" className="mt-1 text-xs text-rose-600">{errors.expiry}</p>
              )}
            </div>

            <div>
              <label htmlFor="pay-cvv" className="block text-xs font-semibold text-gray-700 mb-1">
                Security Code (CVV)
              </label>
              <input
                id="pay-cvv"
                type="password"
                inputMode="numeric"
                maxLength={4}
                value={cvv}
                onChange={(e) => setCvv(e.target.value)}
                placeholder="123"
                aria-invalid={Boolean(errors.cvv)}
                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
              />
              {errors.cvv && (
                <p role="alert" className="mt-1 text-xs text-rose-600">{errors.cvv}</p>
              )}
            </div>
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
        <Button type="button" variant="outline" onClick={onBack} disabled={isSubmitting}>
          Back to Shipping
        </Button>

        <Button type="submit" size="lg" isLoading={isSubmitting}>
          <ShieldCheck className="h-4 w-4" aria-hidden="true" />
          Place Order (${totalAmount.toFixed(2)})
        </Button>
      </div>
    </form>
  );
}
