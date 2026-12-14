import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Store, UserPlus } from 'lucide-react';
import type { VendorStore } from '../../../shared/types';
import { ValidationUtils } from '../../../shared/utils/validation';
import { Badge, Button, EmptyState, Modal, RatingStars, Skeleton } from '../components/ui';
import { useAuth, useToast } from '../context';
import { enterpriseService } from '../services';

export function VendorsPage(): React.ReactElement {
  const { user, isAuthenticated } = useAuth();
  const { success, error } = useToast();

  const [stores, setStores] = useState<VendorStore[]>([]);
  const [loading, setLoading] = useState(true);
  const [applyOpen, setApplyOpen] = useState(false);
  const [storeName, setStoreName] = useState('');
  const [contactEmail, setContactEmail] = useState(user?.email || '');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadStores = useCallback(async () => {
    setLoading(true);
    try {
      const list = await enterpriseService.listVendors();
      setStores(list);
    } catch (err) {
      error('Failed to load sellers', err instanceof Error ? err.message : 'Try again.');
    } finally {
      setLoading(false);
    }
  }, [error]);

  useEffect(() => {
    loadStores();
  }, [loadStores]);

  const handleApply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (storeName.trim().length < 3 || description.trim().length < 10) {
      error('Incomplete application', 'Provide a store name and description (10+ chars).');
      return;
    }
    if (!ValidationUtils.isValidEmail(contactEmail || user?.email || '')) {
      error('Invalid email', 'Enter a valid business contact email.');
      return;
    }

    setSubmitting(true);
    try {
      await enterpriseService.applyVendor({
        storeName: storeName.trim(),
        description: description.trim(),
        contactEmail: (contactEmail || user?.email || '').trim(),
      });
      setApplyOpen(false);
      setStoreName('');
      setDescription('');
      success('Vendor application submitted', 'Our onboarding team will review your store.');
      loadStores();
    } catch (err) {
      error('Application failed', err instanceof Error ? err.message : 'Unable to apply.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-gray-200 pb-5">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
            <Store className="h-6 w-6" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-3xl font-extrabold text-gray-900">Marketplace Vendors</h1>
            <p className="text-sm text-gray-600">
              Shop directly from verified independent brands and specialty distributors.
            </p>
          </div>
        </div>

        {isAuthenticated ? (
          <Button onClick={() => setApplyOpen(true)}>
            <UserPlus className="h-4 w-4" aria-hidden="true" />
            Become a Seller
          </Button>
        ) : (
          <Link
            to="/login"
            className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-gray-800 hover:bg-gray-50"
          >
            Sign in to Apply as Seller
          </Link>
        )}
      </div>

      {loading ? (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          <Skeleton className="h-48 rounded-2xl" />
          <Skeleton className="h-48 rounded-2xl" />
          <Skeleton className="h-48 rounded-2xl" />
        </div>
      ) : stores.length === 0 ? (
        <EmptyState
          icon={<Store className="h-6 w-6" aria-hidden="true" />}
          title="No active marketplace vendors yet"
          description="Apply to launch the first partner storefront on Oppenheimer."
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {stores.map((store) => (
            <article
              key={store.id}
              className="flex flex-col justify-between rounded-2xl border border-gray-200 bg-white p-6 space-y-4 shadow-sm"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="text-lg font-bold text-gray-900">{store.storeName}</h2>
                    <p className="text-xs text-gray-500">{store.address}</p>
                  </div>
                  <Badge variant="success">{store.status}</Badge>
                </div>

                <RatingStars rating={store.rating} reviewCount={store.reviewCount} />

                <p className="text-sm text-gray-600 line-clamp-3">{store.description}</p>
              </div>

              <div className="flex items-center justify-between border-t border-gray-100 pt-3 text-xs">
                <span className="text-gray-500">{store.totalSales.toLocaleString()} sales</span>
                <Link
                  to={`/vendors/${encodeURIComponent(store.storeSlug)}`}
                  className="inline-flex items-center gap-1 font-semibold text-brand-600 hover:underline"
                >
                  Visit Storefront
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}

      <Modal isOpen={applyOpen} onClose={() => setApplyOpen(false)} title="Seller Onboarding">
        <form onSubmit={handleApply} className="space-y-4">
          <div>
            <label htmlFor="vnd-name" className="block text-xs font-semibold text-gray-700 mb-1">
              Storefront Name
            </label>
            <input
              id="vnd-name"
              type="text"
              value={storeName}
              onChange={(e) => setStoreName(e.target.value)}
              placeholder="Precision Audio Labs"
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label htmlFor="vnd-email" className="block text-xs font-semibold text-gray-700 mb-1">
              Business Email
            </label>
            <input
              id="vnd-email"
              type="email"
              value={contactEmail}
              onChange={(e) => setContactEmail(e.target.value)}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label htmlFor="vnd-desc" className="block text-xs font-semibold text-gray-700 mb-1">
              Storefront Description
            </label>
            <textarea
              id="vnd-desc"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe your product catalog, warranty standards, and fulfillment SLA..."
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setApplyOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={submitting}>
              Submit Application
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
