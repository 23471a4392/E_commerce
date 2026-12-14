import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, Truck, RefreshCw } from 'lucide-react';
import { ValidationUtils } from '../../../../shared/utils/validation';
import { useToast } from '../../context';

export function Footer(): React.ReactElement {
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);
  const { success, error } = useToast();

  const handleNewsletterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ValidationUtils.isValidEmail(email)) {
      error('Invalid email address', 'Please enter a valid email to join the newsletter.');
      return;
    }
    setSubscribed(true);
    setEmail('');
    success('Subscribed to Oppenheimer Updates', 'Watch your inbox for seasonal drops and VIP perks.');
  };

  return (
    <footer className="border-t border-gray-200 bg-gray-900 text-gray-300">
      <div className="border-b border-gray-800 bg-gray-950/50">
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-6 px-4 py-6 sm:grid-cols-3 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <Truck className="h-5 w-5 text-brand-400 shrink-0" aria-hidden="true" />
            <div>
              <p className="text-sm font-semibold text-white">Fast Multi-Warehouse Fulfillment</p>
              <p className="text-xs text-gray-400">Free standard shipping on orders over $75</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <ShieldCheck className="h-5 w-5 text-brand-400 shrink-0" aria-hidden="true" />
            <div>
              <p className="text-sm font-semibold text-white">Encrypted Checkout & Fraud Guard</p>
              <p className="text-xs text-gray-400">Verified cards and buyer protection</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <RefreshCw className="h-5 w-5 text-brand-400 shrink-0" aria-hidden="true" />
            <div>
              <p className="text-sm font-semibold text-white">30-Day Hassle-Free Returns</p>
              <p className="text-xs text-gray-400">Instant support tickets & refund tracking</p>
            </div>
          </div>
        </div>
      </div>

      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-10 px-4 py-12 sm:grid-cols-2 lg:grid-cols-4 sm:px-6 lg:px-8">
        <div>
          <Link to="/" className="inline-flex items-center gap-2 text-lg font-bold text-white">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-600 text-sm font-extrabold text-white">
              O
            </span>
            Oppenheimer Store
          </Link>
          <p className="mt-3 text-sm leading-relaxed text-gray-400">
            Enterprise multi-category marketplace connecting curated global brands with streamlined logistics, loyalty rewards, and concierge support.
          </p>
        </div>

        <div>
          <h3 className="text-sm font-semibold uppercase tracking-wider text-white">Marketplace</h3>
          <ul className="mt-4 space-y-2.5 text-sm">
            <li><Link to="/catalog" className="hover:text-white">All Products</Link></li>
            <li><Link to="/catalog?featured=true" className="hover:text-white">Featured Picks</Link></li>
            <li><Link to="/catalog?flashDeal=true" className="hover:text-white">Flash Deals</Link></li>
            <li><Link to="/vendors" className="hover:text-white">Seller Directory</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-semibold uppercase tracking-wider text-white">Customer Care</h3>
          <ul className="mt-4 space-y-2.5 text-sm">
            <li><Link to="/account" className="hover:text-white">My Account & Orders</Link></li>
            <li><Link to="/loyalty" className="hover:text-white">Loyalty Rewards</Link></li>
            <li><Link to="/support" className="hover:text-white">Help Center & Tickets</Link></li>
            <li><Link to="/checkout" className="hover:text-white">Checkout</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-semibold uppercase tracking-wider text-white">Stay Informed</h3>
          <p className="mt-3 text-sm text-gray-400">
            Receive new arrival highlights and exclusive member coupon codes.
          </p>
          <form onSubmit={handleNewsletterSubmit} className="mt-4 flex gap-2" noValidate>
            <label htmlFor="footer-newsletter-email" className="sr-only">
              Email address
            </label>
            <input
              id="footer-newsletter-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@company.com"
              className="min-w-0 flex-1 rounded-lg border border-gray-700 bg-gray-800 px-3 py-2 text-sm text-white placeholder:text-gray-500 focus:border-brand-500"
            />
            <button
              type="submit"
              className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-500 shrink-0"
            >
              {subscribed ? 'Joined' : 'Join'}
            </button>
          </form>
        </div>
      </div>

      <div className="border-t border-gray-800 px-4 py-5 text-center text-xs text-gray-500">
        © {new Date().getFullYear()} Oppenheimer Enterprise Store. All rights reserved.
      </div>
    </footer>
  );
}
