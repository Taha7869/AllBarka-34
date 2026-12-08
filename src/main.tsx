import './styles/premium-content.css';
import {StorefrontContentProvider} from './contexts/StorefrontContentContext';
import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import './styles/boutique.css';
import './styles/catalog-filters.css';
import './styles/visual-refinements.css';
import './styles/circular-carousel.css';
import './styles/store-updates.css';
import './styles/luminous.css';
import './styles/editorial.css';
import './styles/cinematic.css';
import './styles/purchase.css';
import './styles/selection-guide.css';
import './styles/interaction-polish.css';
import './components/AllBarkaHero.css';
import './styles/living-gallery-home.css';
import './styles/celebrations.css';
import './styles/shop.css';
import { ProductMediaProvider } from './contexts/ProductMediaContext';
import { AuthProvider } from './contexts/AuthContext';
import { ThemeProvider } from './contexts/ThemeContext';
import { LanguageProvider, readSavedLanguage } from './contexts/LanguageContext';
import { ensureLocale, getLocale } from './i18n/locales';
import { ConsentProvider } from './contexts/ConsentContext';
import { CurrencyProvider } from './contexts/CurrencyContext';
import { CartProvider } from './contexts/CartContext';
import { CatalogProvider } from './contexts/CatalogContext';
import { MerchandisingProvider } from './contexts/MerchandisingContext';

if (typeof window !== 'undefined') {
  window.addEventListener('vite:preloadError', (event) => {
    event.preventDefault();
    try {
      const reloadKey = 'allbarka_vite_preload_reload';
      if (window.sessionStorage.getItem(reloadKey) !== '1') {
        window.sessionStorage.setItem(reloadKey, '1');
        window.location.reload();
      }
    } catch {
      window.location.reload();
    }
  });

  // Register lightweight PWA Service Worker for static asset caching
  if ('serviceWorker' in navigator && process.env.NODE_ENV === 'production') {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/sw.js').catch(() => {
        // Safe offline fallback
      });
    });
  }
}

function renderApp() {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <ThemeProvider>
        <LanguageProvider>
          <ConsentProvider>
            <CurrencyProvider>
              <AuthProvider>
                <CatalogProvider><MerchandisingProvider><ProductMediaProvider><CartProvider>
                  <StorefrontContentProvider><App /></StorefrontContentProvider>
                </CartProvider></ProductMediaProvider></MerchandisingProvider></CatalogProvider>
              </AuthProvider>
            </CurrencyProvider>
          </ConsentProvider>
        </LanguageProvider>
      </ThemeProvider>
    </StrictMode>,
  );
}

// English renders at once. A visitor who chose Urdu or Arabic gets that dictionary (a separate chunk)
// before the first render, so the page never flashes English; if it fails, English renders.
const savedLanguage = readSavedLanguage();
if (getLocale(savedLanguage)) renderApp();
else ensureLocale(savedLanguage).then(renderApp, renderApp);
