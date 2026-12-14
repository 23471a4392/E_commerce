import React from 'react';
import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';
import { EmptyState } from '../components/ui';

export function NotFoundPage(): React.ReactElement {
  return (
    <div className="mx-auto max-w-2xl px-4 py-16">
      <EmptyState
        icon={<Compass className="h-6 w-6 text-brand-600" aria-hidden="true" />}
        title="404 — Page Not Found"
        description="The storefront page or product route you requested does not exist or has been moved."
        action={
          <div className="flex flex-wrap justify-center gap-3">
            <Link
              to="/"
              className="rounded-lg bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"
            >
              Back to Home
            </Link>
            <Link
              to="/catalog"
              className="rounded-lg border border-gray-300 bg-white px-5 py-2.5 text-sm font-semibold text-gray-800 hover:bg-gray-50"
            >
              Browse Catalog
            </Link>
          </div>
        }
      />
    </div>
  );
}
