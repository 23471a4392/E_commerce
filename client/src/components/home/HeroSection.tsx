import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ShieldCheck, Sparkles, Truck, Zap } from 'lucide-react';
import type { Category } from '../../../../shared/types';

export interface HeroSectionProps {
  categories?: Category[];
}

export function HeroSection({ categories = [] }: HeroSectionProps): React.ReactElement {
  const quickCategories = categories.slice(0, 4);

  return (
    <section className="relative overflow-hidden bg-gradient-to-br from-brand-950 via-brand-900 to-slate-900 text-white">
      <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:py-20 lg:px-8">
        <div className="lg:col-span-7 space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-brand-400/30 bg-brand-800/60 px-3.5 py-1 text-xs font-semibold text-brand-100">
            <Sparkles className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
            <span>Curated Enterprise Marketplace · 2x Loyalty Points This Week</span>
          </div>

          <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl lg:text-6xl leading-tight">
            Precision Gear &amp; Modern Essentials Built to Last
          </h1>

          <p className="max-w-2xl text-base text-brand-100/90 sm:text-lg leading-relaxed">
            Discover vetted electronics, studio hardware, apparel, and artisan home goods with real-time multi-warehouse inventory and express nationwide dispatch.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Link
              to="/catalog"
              className="inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3 text-sm font-bold text-brand-950 shadow-lg hover:bg-brand-50 transition-colors"
            >
              Explore Full Catalog
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              to="/catalog?flashDeal=true"
              className="inline-flex items-center gap-2 rounded-xl border border-brand-300/40 bg-brand-800/40 px-5 py-3 text-sm font-semibold text-white hover:bg-brand-800/70 transition-colors"
            >
              <Zap className="h-4 w-4 text-amber-300" aria-hidden="true" />
              Flash Deals
            </Link>
          </div>

          {quickCategories.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 pt-2">
              <span className="text-xs font-medium uppercase tracking-wider text-brand-200">
                Browse:
              </span>
              {quickCategories.map((cat) => (
                <Link
                  key={cat.id}
                  to={`/catalog?category=${encodeURIComponent(cat.slug)}`}
                  className="rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-medium text-white hover:bg-white/20"
                >
                  {cat.name}
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-5">
          <div className="grid grid-cols-2 gap-4 rounded-2xl border border-white/10 bg-white/5 p-5 backdrop-blur">
            <div className="rounded-xl bg-white/10 p-4">
              <Truck className="h-6 w-6 text-brand-300" aria-hidden="true" />
              <p className="mt-3 text-xl font-bold">3 Hubs</p>
              <p className="mt-1 text-xs text-brand-100/80">
                East, Central &amp; West DC routing for 1-2 day delivery
              </p>
            </div>
            <div className="rounded-xl bg-white/10 p-4">
              <ShieldCheck className="h-6 w-6 text-emerald-300" aria-hidden="true" />
              <p className="mt-3 text-xl font-bold">Verified</p>
              <p className="mt-1 text-xs text-brand-100/80">
                Every merchant and SKU vetted for warranty coverage
              </p>
            </div>
            <div className="col-span-2 rounded-xl border border-brand-400/20 bg-brand-900/70 p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-brand-200">
                Welcome Offer
              </p>
              <p className="mt-1 text-sm font-medium text-white">
                Use code <code className="rounded bg-white/15 px-1.5 py-0.5 font-mono font-bold">WELCOME10</code> at checkout for 10% off your first order.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
