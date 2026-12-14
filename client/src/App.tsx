import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { MainLayout } from './components/layout';
import { ErrorBoundary, Skeleton } from './components/ui';
import { AppProviders } from './context';

const HomePage = lazy(() =>
  import('./pages/HomePage').then((m) => ({ default: m.HomePage }))
);
const CatalogPage = lazy(() =>
  import('./pages/CatalogPage').then((m) => ({ default: m.CatalogPage }))
);
const ProductDetailPage = lazy(() =>
  import('./pages/ProductDetailPage').then((m) => ({ default: m.ProductDetailPage }))
);
const CheckoutPage = lazy(() =>
  import('./pages/CheckoutPage').then((m) => ({ default: m.CheckoutPage }))
);
const OrderConfirmationPage = lazy(() =>
  import('./pages/OrderConfirmationPage').then((m) => ({ default: m.OrderConfirmationPage }))
);
const OrderTrackingPage = lazy(() =>
  import('./pages/OrderTrackingPage').then((m) => ({ default: m.OrderTrackingPage }))
);
const LoginPage = lazy(() =>
  import('./pages/LoginPage').then((m) => ({ default: m.LoginPage }))
);
const RegisterPage = lazy(() =>
  import('./pages/RegisterPage').then((m) => ({ default: m.RegisterPage }))
);
const AccountPage = lazy(() =>
  import('./pages/AccountPage').then((m) => ({ default: m.AccountPage }))
);
const AdminPage = lazy(() =>
  import('./pages/AdminPage').then((m) => ({ default: m.AdminPage }))
);
const LoyaltyPage = lazy(() =>
  import('./pages/LoyaltyPage').then((m) => ({ default: m.LoyaltyPage }))
);
const SupportPage = lazy(() =>
  import('./pages/SupportPage').then((m) => ({ default: m.SupportPage }))
);
const VendorsPage = lazy(() =>
  import('./pages/VendorsPage').then((m) => ({ default: m.VendorsPage }))
);
const VendorStorePage = lazy(() =>
  import('./pages/VendorStorePage').then((m) => ({ default: m.VendorStorePage }))
);
const NotFoundPage = lazy(() =>
  import('./pages/NotFoundPage').then((m) => ({ default: m.NotFoundPage }))
);

function RouteFallback(): React.ReactElement {
  return (
    <div className="mx-auto max-w-7xl px-4 py-12 space-y-6">
      <Skeleton className="h-10 w-1/3" />
      <Skeleton className="h-64 w-full rounded-2xl" />
    </div>
  );
}

export function AppRoutes(): React.ReactElement {
  return (
    <Suspense fallback={<RouteFallback />}>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/catalog" element={<CatalogPage />} />
        <Route path="/product/:slug" element={<ProductDetailPage />} />
        <Route path="/checkout" element={<CheckoutPage />} />
        <Route path="/order-confirmation/:id" element={<OrderConfirmationPage />} />
        <Route path="/orders/:id/track" element={<OrderTrackingPage />} />
        <Route path="/orders/track" element={<OrderTrackingPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/account" element={<AccountPage />} />
        <Route path="/admin" element={<AdminPage />} />
        <Route path="/loyalty" element={<LoyaltyPage />} />
        <Route path="/support" element={<SupportPage />} />
        <Route path="/vendors" element={<VendorsPage />} />
        <Route path="/vendors/:slug" element={<VendorStorePage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
  );
}

export function App(): React.ReactElement {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <AppProviders>
          <MainLayout>
            <AppRoutes />
          </MainLayout>
        </AppProviders>
      </BrowserRouter>
    </ErrorBoundary>
  );
}

export default App;
