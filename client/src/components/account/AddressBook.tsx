import React, { useState } from 'react';
import { MapPin, Plus, Trash2 } from 'lucide-react';
import type { ShippingAddress, User } from '../../../../shared/types';
import { ValidationUtils } from '../../../../shared/utils/validation';
import { useAuth, useToast } from '../../context';
import { Badge, Button, EmptyState } from '../ui';

const EMPTY_ADDRESS = (user: User): ShippingAddress => ({
  fullName: user.name,
  email: user.email,
  phone: user.phone || '',
  street: '',
  apartment: '',
  city: '',
  state: '',
  postalCode: '',
  country: 'US',
});

export function AddressBook({ user }: { user: User }): React.ReactElement {
  const { addAddress, removeAddress } = useAuth();
  const { success, error } = useToast();

  const [showForm, setShowForm] = useState(false);
  const [draft, setDraft] = useState<ShippingAddress>(() => EMPTY_ADDRESS(user));
  const [makeDefault, setMakeDefault] = useState(true);
  const [saving, setSaving] = useState(false);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.street.trim() || !draft.city.trim() || !draft.state.trim()) {
      error('Missing address fields', 'Street, city, and state are required.');
      return;
    }
    if (!ValidationUtils.isValidPostalCode(draft.postalCode, draft.country)) {
      error('Invalid postal code', 'Please enter a valid ZIP or postal code.');
      return;
    }

    setSaving(true);
    try {
      await addAddress(draft, makeDefault);
      setDraft(EMPTY_ADDRESS(user));
      setShowForm(false);
      success('Address saved', 'Added shipping address to your address book.');
    } catch (err) {
      error('Save failed', err instanceof Error ? err.message : 'Unable to save address.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (idx: number) => {
    try {
      await removeAddress(idx);
      success('Address removed');
    } catch (err) {
      error('Delete failed', err instanceof Error ? err.message : 'Unable to delete address.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-gray-900">Saved Shipping Addresses</h2>
          <p className="text-xs text-gray-600">Manage delivery destinations for faster checkout.</p>
        </div>
        <Button size="sm" onClick={() => setShowForm((prev) => !prev)}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          {showForm ? 'Cancel' : 'Add Address'}
        </Button>
      </div>

      {showForm && (
        <form
          onSubmit={handleAdd}
          className="rounded-2xl border border-gray-200 bg-white p-6 space-y-4"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="ab-name" className="block text-xs font-semibold text-gray-700 mb-1">
                Recipient Name
              </label>
              <input
                id="ab-name"
                type="text"
                value={draft.fullName}
                onChange={(e) => setDraft((p) => ({ ...p, fullName: e.target.value }))}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="ab-phone" className="block text-xs font-semibold text-gray-700 mb-1">
                Phone
              </label>
              <input
                id="ab-phone"
                type="tel"
                value={draft.phone}
                onChange={(e) => setDraft((p) => ({ ...p, phone: e.target.value }))}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="ab-street" className="block text-xs font-semibold text-gray-700 mb-1">
                Street Address
              </label>
              <input
                id="ab-street"
                type="text"
                value={draft.street}
                onChange={(e) => setDraft((p) => ({ ...p, street: e.target.value }))}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="ab-city" className="block text-xs font-semibold text-gray-700 mb-1">
                City
              </label>
              <input
                id="ab-city"
                type="text"
                value={draft.city}
                onChange={(e) => setDraft((p) => ({ ...p, city: e.target.value }))}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="ab-state" className="block text-xs font-semibold text-gray-700 mb-1">
                State
              </label>
              <input
                id="ab-state"
                type="text"
                value={draft.state}
                onChange={(e) => setDraft((p) => ({ ...p, state: e.target.value }))}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="ab-postal" className="block text-xs font-semibold text-gray-700 mb-1">
                Postal Code
              </label>
              <input
                id="ab-postal"
                type="text"
                value={draft.postalCode}
                onChange={(e) => setDraft((p) => ({ ...p, postalCode: e.target.value }))}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="ab-country" className="block text-xs font-semibold text-gray-700 mb-1">
                Country
              </label>
              <input
                id="ab-country"
                type="text"
                value={draft.country}
                onChange={(e) => setDraft((p) => ({ ...p, country: e.target.value }))}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs font-medium text-gray-700">
            <input
              type="checkbox"
              checked={makeDefault}
              onChange={(e) => setMakeDefault(e.target.checked)}
              className="rounded border-gray-300 text-brand-600"
            />
            Set as default shipping address
          </label>

          <Button type="submit" isLoading={saving}>
            Save Address
          </Button>
        </form>
      )}

      {user.addresses.length === 0 ? (
        <EmptyState
          icon={<MapPin className="h-6 w-6" aria-hidden="true" />}
          title="No saved addresses"
          description="Save an address for one-click shipping selection during checkout."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {user.addresses.map((addr, idx) => {
            const isDefault = (user.defaultShippingAddressIndex ?? 0) === idx;
            return (
              <div
                key={`${addr.street}-${idx}`}
                className="rounded-2xl border border-gray-200 bg-white p-5 flex justify-between gap-4"
              >
                <div className="space-y-1 text-sm">
                  <div className="flex items-center gap-2">
                    <p className="font-bold text-gray-900">{addr.fullName}</p>
                    {isDefault && <Badge variant="brand">Default</Badge>}
                  </div>
                  <p className="text-gray-700">{addr.street}</p>
                  <p className="text-gray-600">
                    {addr.city}, {addr.state} {addr.postalCode} ({addr.country})
                  </p>
                  <p className="text-xs text-gray-500">{addr.phone}</p>
                </div>

                <button
                  type="button"
                  onClick={() => handleDelete(idx)}
                  className="self-start rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 hover:text-rose-600"
                  aria-label={`Delete address ${addr.street}`}
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
