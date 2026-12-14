import React from 'react';
import { CartDrawer } from '../cart';
import { Footer } from './Footer';
import { Navbar } from './Navbar';

export interface MainLayoutProps {
  children: React.ReactNode;
  searchSlot?: React.ReactNode;
  cartDrawer?: React.ReactNode;
}

export function MainLayout({
  children,
  searchSlot,
  cartDrawer,
}: MainLayoutProps): React.ReactElement {
  return (
    <div className="flex min-h-screen flex-col bg-gray-50 text-gray-900">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-brand-600 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        Skip to main content
      </a>

      <Navbar searchSlot={searchSlot} />

      <main id="main-content" tabIndex={-1} className="flex-1 focus:outline-none">
        {children}
      </main>

      <Footer />
      {cartDrawer !== undefined ? cartDrawer : <CartDrawer />}
    </div>
  );
}
