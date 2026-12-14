import React, { useState } from 'react';
import { MapPin, Truck } from 'lucide-react';
import type { ShippingAddress } from '../../../../shared/types';
import { ValidationUtils } from '../../../../shared/utils/validation';
import type { ShippingMethodType } from '../../context';
import { Button } from '../ui';

export interface AddressStepProps {
  initialAddress: ShippingAddress;
  savedAddresses?: ShippingAddress[];
  shippingMethod: ShippingMethodType;
  onShippingMethodChange: (method: ShippingMethodType) => void;
  onNext: (address: ShippingAddress) => void;
}

const SHIPPING_OPTIONS: {
  id: ShippingMethodType;
  label: string;
  eta: string;
  priceNote: string;
}[] = [
  { id: 'standard', label: 'Standard Ground', eta: '3–5 business days', priceNote: 'Free over $75' },
  { id: 'express', label: 'Express 2-Day', eta: '2 business days', priceNote: '$12.99' },
  { id: 'overnight', label: 'Priority Overnight', eta: 'Next business day', priceNote: '$24.99' },
];

export function AddressStep({
  initialAddress,
  savedAddresses = [],
  shippingMethod,
  onShippingMethodChange,
  onNext,
}: AddressStepProps): React.ReactElement {
  const [form, setForm] = useState<ShippingAddress>(initialAddress);
  const [errors, setErrors] = useState<Partial<Record<keyof ShippingAddress, string>>>({});

  const updateField = <K extends keyof ShippingAddress>(field: K, value: ShippingAddress[K]) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const copy = { ...prev };
      delete copy[field];
      return copy;
    });
  };

  const validateAndContinue = (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: Partial<Record<keyof ShippingAddress, string>> = {};

    if (!form.fullName.trim() || form.fullName.trim().length < 2) {
      nextErrors.fullName = 'Full name is required.';
    }
    if (!ValidationUtils.isValidEmail(form.email)) {
      nextErrors.email = 'Enter a valid email address for order receipts.';
    }
    if (!ValidationUtils.isValidPhone(form.phone)) {
      nextErrors.phone = 'Enter a valid phone number (at least 7 digits).';
    }
    if (!form.street.trim() || form.street.trim().length < 4) {
      nextErrors.street = 'Street address is required.';
    }
    if (!form.city.trim()) {
      nextErrors.city = 'City is required.';
    }
    if (!form.state.trim()) {
      nextErrors.state = 'State / province is required.';
    }
    if (!ValidationUtils.isValidPostalCode(form.postalCode, form.country || 'US')) {
      nextErrors.postalCode = 'Enter a valid postal / ZIP code.';
    }
    if (!form.country.trim()) {
      nextErrors.country = 'Country is required.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    onNext({
      ...form,
      fullName: form.fullName.trim(),
      email: form.email.trim(),
      phone: form.phone.trim(),
      street: form.street.trim(),
      apartment: form.apartment?.trim() || undefined,
      city: form.city.trim(),
      state: form.state.trim(),
      postalCode: form.postalCode.trim(),
      country: form.country.trim(),
    });
  };

  return (
    <form onSubmit={validateAndContinue} className="space-y-6" noValidate>
      {savedAddresses.length > 0 && (
        <div className="rounded-xl border border-gray-200 bg-gray-50 p-4 space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-gray-600">
            <MapPin className="h-3.5 w-3.5 text-brand-600" aria-hidden="true" />
            Saved Addresses
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {savedAddresses.map((addr, idx) => (
              <button
                key={`${addr.street}-${idx}`}
                type="button"
                onClick={() => {
                  setForm(addr);
                  setErrors({});
                }}
                className="rounded-lg border border-gray-200 bg-white p-3 text-left text-xs hover:border-brand-500 transition-colors"
              >
                <p className="font-semibold text-gray-900">{addr.fullName}</p>
                <p className="text-gray-600">{addr.street}</p>
                <p className="text-gray-500">
                  {addr.city}, {addr.state} {addr.postalCode}
                </p>
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label htmlFor="ship-fullName" className="block text-xs font-semibold text-gray-700 mb-1">
            Full Name
          </label>
          <input
            id="ship-fullName"
            type="text"
            value={form.fullName}
            onChange={(e) => updateField('fullName', e.target.value)}
            aria-invalid={Boolean(errors.fullName)}
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
          />
          {errors.fullName && (
            <p role="alert" className="mt-1 text-xs text-rose-600">{errors.fullName}</p>
          )}
        </div>

        <div>
          <label htmlFor="ship-email" className="block text-xs font-semibold text-gray-700 mb-1">
            Email Address
          </label>
          <input
            id="ship-email"
            type="email"
            value={form.email}
            onChange={(e) => updateField('email', e.target.value)}
            aria-invalid={Boolean(errors.email)}
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
          />
          {errors.email && (
            <p role="alert" className="mt-1 text-xs text-rose-600">{errors.email}</p>
          )}
        </div>

        <div>
          <label htmlFor="ship-phone" className="block text-xs font-semibold text-gray-700 mb-1">
            Phone Number
          </label>
          <input
            id="ship-phone"
            type="tel"
            value={form.phone}
            onChange={(e) => updateField('phone', e.target.value)}
            aria-invalid={Boolean(errors.phone)}
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
          />
          {errors.phone && (
            <p role="alert" className="mt-1 text-xs text-rose-600">{errors.phone}</p>
          )}
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="ship-street" className="block text-xs font-semibold text-gray-700 mb-1">
            Street Address
          </label>
          <input
            id="ship-street"
            type="text"
            value={form.street}
            onChange={(e) => updateField('street', e.target.value)}
            aria-invalid={Boolean(errors.street)}
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
          />
          {errors.street && (
            <p role="alert" className="mt-1 text-xs text-rose-600">{errors.street}</p>
          )}
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="ship-apt" className="block text-xs font-semibold text-gray-700 mb-1">
            Apartment, Suite, Unit (Optional)
          </label>
          <input
            id="ship-apt"
            type="text"
            value={form.apartment || ''}
            onChange={(e) => updateField('apartment', e.target.value)}
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label htmlFor="ship-city" className="block text-xs font-semibold text-gray-700 mb-1">
            City
          </label>
          <input
            id="ship-city"
            type="text"
            value={form.city}
            onChange={(e) => updateField('city', e.target.value)}
            aria-invalid={Boolean(errors.city)}
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
          />
          {errors.city && (
            <p role="alert" className="mt-1 text-xs text-rose-600">{errors.city}</p>
          )}
        </div>

        <div>
          <label htmlFor="ship-state" className="block text-xs font-semibold text-gray-700 mb-1">
            State / Province
          </label>
          <input
            id="ship-state"
            type="text"
            value={form.state}
            onChange={(e) => updateField('state', e.target.value)}
            aria-invalid={Boolean(errors.state)}
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
          />
          {errors.state && (
            <p role="alert" className="mt-1 text-xs text-rose-600">{errors.state}</p>
          )}
        </div>

        <div>
          <label htmlFor="ship-postal" className="block text-xs font-semibold text-gray-700 mb-1">
            Postal / ZIP Code
          </label>
          <input
            id="ship-postal"
            type="text"
            value={form.postalCode}
            onChange={(e) => updateField('postalCode', e.target.value)}
            aria-invalid={Boolean(errors.postalCode)}
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
          />
          {errors.postalCode && (
            <p role="alert" className="mt-1 text-xs text-rose-600">{errors.postalCode}</p>
          )}
        </div>

        <div>
          <label htmlFor="ship-country" className="block text-xs font-semibold text-gray-700 mb-1">
            Country
          </label>
          <select
            id="ship-country"
            value={form.country}
            onChange={(e) => updateField('country', e.target.value)}
            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
          >
            <option value="US">United States (US)</option>
            <option value="CA">Canada (CA)</option>
            <option value="UK">United Kingdom (UK)</option>
            <option value="IN">India (IN)</option>
            <option value="DE">Germany (DE)</option>
          </select>
        </div>
      </div>

      <fieldset className="space-y-3">
        <legend className="flex items-center gap-2 text-sm font-bold text-gray-900">
          <Truck className="h-4 w-4 text-brand-600" aria-hidden="true" />
          Shipping Method
        </legend>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {SHIPPING_OPTIONS.map((opt) => {
            const selected = shippingMethod === opt.id;
            return (
              <label
                key={opt.id}
                className={`cursor-pointer rounded-xl border p-3.5 text-sm transition-all ${
                  selected
                    ? 'border-brand-600 bg-brand-50 ring-1 ring-brand-600'
                    : 'border-gray-200 bg-white hover:border-gray-300'
                }`}
              >
                <input
                  type="radio"
                  name="shippingMethod"
                  checked={selected}
                  onChange={() => onShippingMethodChange(opt.id)}
                  className="sr-only"
                />
                <div className="flex items-center justify-between font-semibold text-gray-900">
                  <span>{opt.label}</span>
                  <span className="text-brand-700">{opt.priceNote}</span>
                </div>
                <p className="mt-1 text-xs text-gray-500">{opt.eta}</p>
              </label>
            );
          })}
        </div>
      </fieldset>

      <div className="flex justify-end">
        <Button type="submit" size="lg">
          Continue to Payment
        </Button>
      </div>
    </form>
  );
}
