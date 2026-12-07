import React from 'react';
import { BrowserRouter, Routes, Route, useParams } from 'react-router-dom';

// Layout & Shared UI
import RootLayout from './layouts/RootLayout';
import ErrorBoundary from './components/ErrorBoundary';
import type { InfoPageTab } from './pages/InfoPage';
import type { PolicyTab } from './pages/PoliciesPage';
import { RouteLoadingSkeleton } from './components/StorefrontSkeletons';
import HomePage from './pages/HomePage';

// Route-level code splitting for secondary routes so Home never eagerly downloads Admin, Staff, PDP, Checkout, or Celebrations bundles — while keeping Home eager for zero CLS and instant LCP.
const ProductDetailPage = React.lazy(() => import('./pages/ProductDetailPage'));
const ShopPage = React.lazy(() => import('./pages/ShopPage'));
const CheckoutPage = React.lazy(() => import('./pages/CheckoutPage'));
const OrderSuccessPage = React.lazy(() => import('./pages/OrderSuccessPage'));
const InfoPage = React.lazy(() => import('./pages/InfoPage'));
const FAQPage = React.lazy(() => import('./pages/FAQPage'));
const JournalPage = React.lazy(() => import('./pages/JournalPage'));
const CartPage = React.lazy(() => import('./pages/CartPage'));
const PoliciesPage = React.lazy(() => import('./pages/PoliciesPage'));
const AdminOrdersPage = React.lazy(() => import('./pages/AdminOrdersPage'));
const StaffOrdersWorkspace = React.lazy(() => import('./components/StaffOrdersWorkspace'));
const GiftRevealPage = React.lazy(() => import('./pages/GiftRevealPage'));
const OrderTrackingPage = React.lazy(() => import('./pages/OrderTrackingPage'));
const OfflinePage = React.lazy(() => import('./pages/OfflinePage'));
const PremiumHomePreviewPage = React.lazy(() => import('./pages/PremiumHomePreviewPage'));
const NotFoundPage = React.lazy(() => import('./pages/NotFoundPage'));
// Award redesign (owner-approved 6 Dec 2026): hidden noindex preview until the owner switches it live.
const AwardLayout = React.lazy(() => Promise.all([import('./award/AwardLayout'), import('./award/award.css')]).then(([module]) => module));
const AwardHome = React.lazy(() => import('./award/pages/AwardHome'));
const AwardShop = React.lazy(() => import('./award/pages/AwardShop'));
const AwardProduct = React.lazy(() => import('./award/pages/AwardProduct'));
const OccasionsIndexRoute = React.lazy(() => import('./pages/CelebrationsPages').then(m => ({ default: m.OccasionsIndexRoute })));
const OccasionRoute = React.lazy(() => import('./pages/CelebrationsPages').then(m => ({ default: m.OccasionRoute })));
const PackagingHubPage = React.lazy(() => import('./pages/CelebrationsPages').then(m => ({ default: m.PackagingHubPage })));
const PackagingFormatPage = React.lazy(() => import('./pages/CelebrationsPages').then(m => ({ default: m.PackagingFormatPage })));
const DesignPage = React.lazy(() => import('./pages/CelebrationsPages').then(m => ({ default: m.DesignPage })));

const PageLoadingFallback = () => (
  <RouteLoadingSkeleton pathname={typeof window !== 'undefined' ? window.location.pathname : '/'} />
);

function InfoPageRoute() {
  const { slug } = useParams<{ slug: string }>();
  return (
    <InfoPage
      asPage={true}
      initialTab={(slug as InfoPageTab) || 'our-story'}
    />
  );
}

function PoliciesPageRoute() {
  const { slug } = useParams<{ slug: string }>();
  return (
    <PoliciesPage
      asPage={true}
      initialTab={(slug as PolicyTab) || 'shipping'}
    />
  );
}

import LuxuryPreloader from './components/LuxuryPreloader';

/**
 * After the first page has fully loaded and the phone is idle, quietly fetch the code for the two pages a
 * shopper opens next (shop, product), so they open instantly. Skipped on Data Saver and 2G connections.
 */
function NextRoutePrefetch() {
  React.useEffect(() => {
    if (typeof window === 'undefined') return;
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
    if (connection?.saveData || /(^|-)2g$/.test(connection?.effectiveType || '')) return;
    let cancelled = false;
    let timer = 0;
    const run = () => {
      if (cancelled) return;
      void import('./pages/ShopPage').catch(() => {});
      void import('./pages/ProductDetailPage').catch(() => {});
    };
    const schedule = () => {
      timer = window.setTimeout(() => {
        const idle = (window as Window & { requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number }).requestIdleCallback;
        if (idle) idle(run, { timeout: 4000 }); else run();
      }, 2500);
    };
    if (document.readyState === 'complete') schedule(); else window.addEventListener('load', schedule, { once: true });
    return () => { cancelled = true; window.clearTimeout(timer); window.removeEventListener('load', schedule); };
  }, []);
  return null;
}

export default function App() {
  return (
    <ErrorBoundary>
      <LuxuryPreloader />
      <NextRoutePrefetch />
      <BrowserRouter>
        <React.Suspense fallback={<PageLoadingFallback />}>
          <Routes>
            <Route path="/" element={<RootLayout />}>
              <Route index element={<HomePage />} />
              <Route path="shop" element={<ShopPage />} />
              <Route path="shop/:category" element={<ShopPage />} />
              <Route path="category/:category" element={<ShopPage />} />
              <Route path="product/:id" element={<ProductDetailPage />} />
              <Route path="checkout" element={<CheckoutPage />} />
              <Route path="success" element={<OrderSuccessPage />} />
              <Route path="pages/:slug" element={<InfoPageRoute />} />
              <Route path="pages" element={<InfoPage asPage={true} initialTab="our-story" />} />
              <Route path="policies/:slug" element={<PoliciesPageRoute />} />
              <Route path="policies" element={<PoliciesPage asPage={true} initialTab="shipping" />} />
              <Route path="journal" element={<JournalPage />} />
              <Route path="journal/:slug" element={<JournalPage />} />
              <Route path="story" element={<InfoPage asPage={true} initialTab="our-story" />} />
              <Route path="contact" element={<InfoPage asPage={true} initialTab="contact" />} />
              <Route path="faq" element={<FAQPage />} />
              <Route path="wholesale" element={<ShopPage />} />
              <Route path="gifting" element={<ShopPage />} />
              <Route path="occasions" element={<OccasionsIndexRoute />} />
              <Route path="occasions/:occasion" element={<OccasionRoute />} />
              <Route path="packaging" element={<PackagingHubPage />} />
              <Route path="packaging/:format" element={<PackagingFormatPage />} />
              <Route path="designs/:design" element={<DesignPage />} />
              <Route path="cart" element={<CartPage />} />
              <Route path="admin/orders" element={<AdminOrdersPage />} />
              <Route path="staff/orders" element={<StaffOrdersWorkspace />} />
              <Route path="reveal/:token" element={<GiftRevealPage />} />
              <Route path="track" element={<OrderTrackingPage />} />
              <Route path="offline" element={<OfflinePage />} />
              <Route path="preview/premium-home" element={<PremiumHomePreviewPage />} />
              <Route path="preview/award" element={<AwardLayout />}>
                <Route index element={<AwardHome />} />
                <Route path="shop" element={<AwardShop />} />
                <Route path="shop/:category" element={<AwardShop />} />
                <Route path="product/:id" element={<AwardProduct />} />
              </Route>
              <Route path="*" element={<NotFoundPage />} />
            </Route>
          </Routes>
        </React.Suspense>
      </BrowserRouter>
    </ErrorBoundary>
  );
}
