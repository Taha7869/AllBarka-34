# AllBarka Components Inventory

## VOICE-02 continuation

Existing VoiceInputButton/voiceInput/voiceRouter/voiceTranscription and VoiceReadButton retain ownership; voiceLimits.ts shares public size/duration/text bounds without server credentials. Capture45s, bounded60s preparation, countdown/recovery and immediate drawer audio cancellation extend the existing components. No new component, dependency or catalog schema. See [implementation evidence](execution-2026-11-04/VOICE_02_IMPLEMENTATION_2026-11-05.md).

## VOICE-01

`VoiceInputButton` owns shared mic/cancel/review state for AIConcierge, AllBarkaHero and CategoryPLP. No existing component provided audio capture or transcript review. `voiceInput.ts` supplies the shared bounded WAV adapter/client; `voiceRouter.ts` and `voiceTranscription.ts` stay server-only behind the existing AI router guards. `VoiceReadButton` provides optional matching device-language output in AIConcierge. `voiceTranslations.ts` uses the existing LanguageContext. No application dependency or catalog schema change.

## Shared bundle contents summary

`BundleContentsSummary` is shared by ProductCard, CategoryPLP and ProductDetailPage; existing components had separate prose-only presentations. `merchandisingPresentation.ts` resolves declared net pack format and the available initial portion without changing catalog data. Unknown bundle ingredients remain explicitly unconfirmed. No dependency or schema change.

## M18 purchase continuation

CartPage and CartDrawer reuse current Catalog/Cart/ProductMedia contexts, CartTools and shared CartAddButton. New CartItemPersonalization renders the same saved hamper contents/recipient/message on cart, drawer and checkout; the inventory had no equivalent reusable read-only component. It invents no printing options or prices. CheckoutPage keeps its existing quote/order/retry handlers; guarded acceptedCheckoutReceipt adapts current quoted line prices for all normal checkout summaries. purchase.css scopes presentation and mobile summary/drawer behavior. No new dependency or data schema. See PREMIUM_PURCHASE.md.

## V4 gifting continuation

GiftsHampersDestination reuses ProductCard/media/cart acknowledgement and existing occasion routes. CustomHamperBuilderModal owns current-box/contents summary, unavailable selection recovery and existing-message preview; CartContext resolves the same current provider snapshot. No new component, dependency, printing style or data schema. Shared ProductCard price/Quick View row wraps at enlarged text. Source-controlled composition/copy remain outside M23 admin-editability; see PREMIUM_GIFTING.md.

This document is auto-generated and lists every component, page, context, hook, and utility with their usage.

## Premium V1

Existing AllBarkaHero owns the signature composition and separate discovery state. CategoryQuickPills has an editorial variant preserving routes. AdminContentPanel defaults follow hero copy/art. No new component/dependency. See PREMIUM_V1.md.

## Boutique interaction refinement

- `CartAddButton` reuses MagneticButton and observes the existing CartProvider; confirmation requires the matching committed line quantity to increase. Used by ProductCard, CategoryPLP and ProductDetailPage. Quick view retains its existing close/toast flow.
- The existing gallery, menus, motion helpers and ToastManager remain the presentation owners. No new application dependency.

## Admin expansion — Stage 5

- `AdminContentPanel` is the existing admin workspace's Storefront studio tab; `StorefrontBanner` renders the saved announcement.
- FINAL-20261103: Studio reuses HomePage, JournalPage and FAQPage inside its existing iframe, with shared BubbleMenu/Footer, actual 390/768/1440 viewports, synchronized language/theme and blocked commerce/navigation actions. Journal/FAQ preview mode suppresses host SEO/scroll effects; no duplicate storefront renderer or hidden assertion proxy. See `FINAL_VERIFICATION_20261103.md`.
- `StorefrontContentProvider` supplies only public live content; optional explicit `initialContent` supports an isolated private editor preview.
- `storefrontContent.ts` validates the bounded localized schema, `storefrontContentRouter.ts` owns draft/live revision and audit transactions, and `contentPresentation.ts` adapts existing navigation/journal models.
- Existing AllBarkaHero, HomePage, desktop/mobile navigation, FAQSection and JournalPage consume the published configuration. `premium-content.css` refines existing tokens without new application dependencies.

## Admin expansion — Stage 4

- `AdminStaffPanel` is the Team access tab in the existing admin workspace.
- `StaffOrdersWorkspace` owns `/staff/orders` and uses dedicated `staffContracts.ts` responses.
- `AdminWorkspaceDialog` extracts the existing portal/focus/scroll behavior for both admin and staff.
- `staffAccess.ts` mounts guarded role-management and read-only order routes; `staffTranslations.ts` and `staff.css` supply trilingual responsive styling. No new application dependency.

## Admin expansion — Stage 3

- `AdminProductCreateModal` and `AdminProductEditModal` retain their entry-point contracts and share `AdminItemForm` for product editing, preview and publication.
- `AdminItemField` supplies visible required/publish-required/optional markers; `AdminDelimitedInput` retains separators while editing gallery, keywords and taxonomy lists.
- `AdminCatalogConfiguration` manages revisioned category/collection/occasion entries, reusable templates and typed attribute definitions inside the existing admin workflow.
- `CustomWeightInput` remains the customer quantity component, now using configured units/ranges when present and retaining legacy gram controls otherwise.
- `adminItemForm.ts`, `productSeo.ts`, `productUploadClient.ts` and `productUploadRouter.ts` provide form payload/readiness, localized metadata and authenticated durable photo upload. No new application dependency was added.
- `adminExpansionTranslations.ts` integrates all new form labels with LanguageContext. `styles/admin-item.css` scopes responsive, token-based form styling.

| File Path | Name | Category | Props | Included By (Pages/Files) |
|-----------|------|----------|-------|--------------------------|
| `components/AIConcierge.tsx` | **AIConcierge** | Component | Has Props Interface | RootLayout.tsx |
| `components/AllBarkaDarkReviews.tsx` | **AllBarkaDarkReviews** | Component | - | *Unused* |
| `components/AllBarkaHero.tsx` | **AllBarkaHero** | Component | Has Props Interface | Hero.tsx |
| `components/AllBarkaLogo.tsx` | **AllBarkaCrestVector** | Component | Has Props Interface | Footer.tsx, HeroStampBadge.tsx, InfoPagesModal.tsx, MobileHeaderBrand.tsx, MobileMenu.tsx, InfoPage.tsx |
| `components/AllBarkaLogo.tsx` | **AllBarkaHeaderLogo** | Component | Has Props Interface | RootLayout.tsx |
| `components/AllBarkaLogo.tsx` | **AllBarkaFullLogo** | Component | Has Props Interface | AllBarkaHero.tsx |
| `components/AllBarkaMovingReviews.tsx` | **AllBarkaMovingReviews** | Component | - | HomePage.tsx |
| `components/AllBarkaNavbarDemo.tsx` | **NavbarDemo** | Component | Has Props Interface | *Unused* |
| `components/AllBarkaNavbarDemo.tsx` | **AllBarkaNavbarDemo** | Component | Has Props Interface | *Unused* |
| `components/AllBarkaNavbarDemo.tsx` | **Navbar** | Component | Has Props Interface | *Unused* |
| `components/AllBarkaSpecialMeteorCard.tsx` | **AllBarkaSpecialMeteorCard** | Component | Has Props Interface | *Unused* |
| `components/AllBarkaTracingReviews.tsx` | **AllBarkaTracingReviews** | Component | - | *Unused* |
| `components/AnimatedModalDemo.tsx` | **AnimatedModalDemo** | Component | Has Props Interface | *Unused* |
| `components/AuthModal.tsx` | **AuthModal** | Component | Has Props Interface | RootLayout.tsx |
| `components/BackToTop.tsx` | **BackToTop** | Component | Has Props Interface | RootLayout.tsx |
| `components/BoutiqueContactForm.tsx` | **BoutiqueContactForm** | Component | - | InfoPage.tsx |
| `components/Breadcrumbs.tsx` | **Breadcrumbs** | Component | Has Props Interface | RootLayout.tsx |
| `components/BubbleMenu.tsx` | **BubbleMenu** | Component | Has Props Interface | RootLayout.tsx |
| `components/CartDrawer.tsx` | **CartDrawer** | Component | Has Props Interface | RootLayout.tsx |
| `components/CategoryCarousel.tsx` | **CategoryCarousel** | Component | - | HomePage.tsx |
| `components/CategoryMobileDropdown.tsx` | **CategoryMobileDropdown** | Component | Has Props Interface | *Unused* |
| `components/CategoryParallax.tsx` | **CategoryParallax** | Component | - | *Unused* |
| `components/CategoryPLP.tsx` | **CategoryPLPSkeleton** | Component | Has Props Interface | *Unused* |
| `components/CategoryPLP.tsx` | **CategoryPLP** | Component | Has Props Interface | LanguageContext.tsx, ShopPage.tsx |
| `components/CategoryQuickPills.tsx` | **CATEGORY_PILLS** | Component | Has Props Interface | *Unused* |
| `components/CategoryQuickPills.tsx` | **CategoryQuickPills** | Component | Has Props Interface | AllBarkaHero.tsx |
| `components/CategoryScrollShowcase.tsx` | **CategoryScrollShowcase** | Component | - | *Unused* |
| `components/CheckoutAuthChoiceModal.tsx` | **CheckoutAuthChoiceModal** | Component | Has Props Interface | RootLayout.tsx |
| `components/ClickSpark.tsx` | **ClickSpark** | Component | Has Props Interface | *Unused* |
| `components/CompassScrollCue.tsx` | **CompassScrollCue** | Component | - | *Unused* |
| `components/CustomHamperBuilderModal.tsx` | **CustomHamperBuilderModal** | Component | Has Props Interface | RootLayout.tsx |
| `components/ErrorBoundary.tsx` | **ErrorBoundary** | Component | Has Props Interface | App.tsx, RootLayout.tsx |
| `components/FAQSection.tsx` | **FAQSection** | Component | - | FAQPage.tsx, HomePage.tsx |
| `components/Footer.tsx` | **Footer** | Component | - | AllBarkaDarkReviews.tsx, AllBarkaLogo.tsx, AnimatedModalDemo.tsx, CheckoutAuthChoiceModal.tsx, CustomHamperBuilderModal.tsx, FAQSection.tsx, InfoPagesModal.tsx, PolicyPagesModal.tsx, animated-modal.tsx, demo.tsx, footer-7.tsx, infinite-moving-cards.tsx, RootLayout.tsx, AdminOrdersPage.tsx, InfoPage.tsx, PoliciesPage.tsx |
| `components/GradientText.tsx` | **GradientText** | Component | Has Props Interface | *Unused* |
| `components/Hero.tsx` | **Hero** | Component | Has Props Interface | AllBarkaHero.tsx, AllBarkaLogo.tsx, HeroOrbit.tsx, HeroStampBadge.tsx, TheatricalSpotlight.tsx, HomePage.tsx, JournalPage.tsx |
| `components/HeroOrbit.tsx` | **HeroOrbit** | Component | Has Props Interface | *Unused* |
| `components/HeroStampBadge.tsx` | **HeroStampBadge** | Component | Has Props Interface | *Unused* |
| `components/InfoPagesModal.tsx` | **InfoPagesModal** | Component | Has Props Interface | InfoPagesModal.tsx, RootLayout.tsx, InfoPage.tsx |
| `components/Interactive3DBox.tsx` | **Interactive3DBox** | Component | Has Props Interface | *Unused* |
| `components/Iridescence.tsx` | **Iridescence** | Component | Has Props Interface | *Unused* |
| `components/LahoreExpressTimer.tsx` | **LahoreExpressTimer** | Component | Has Props Interface | RootLayout.tsx |
| `components/LineArtTrustBadges.tsx` | **LineArtTrustBadges** | Component | - | *Unused* |
| `components/LogoLoop.tsx` | **LogoLoop** | Component | Has Props Interface | *Unused* |
| `components/MetallicPaint.tsx` | **MetallicPaint** | Component | Has Props Interface | *Unused* |
| `components/MobileHeaderBrand.tsx` | **MobileHeaderBrand** | Component | Has Props Interface | RootLayout.tsx |
| `components/MobileMenu.tsx` | **MobileMenu** | Component | Has Props Interface | RootLayout.tsx |
| `components/PatronLoungeModal.tsx` | **PatronLoungeModal** | Component | Has Props Interface | RootLayout.tsx |
| `components/PolicyPagesModal.tsx` | **PolicyPagesModal** | Component | Has Props Interface | PolicyPagesModal.tsx, RootLayout.tsx, PoliciesPage.tsx |
| `components/ProductCard.tsx` | **ProductCard** | Component | Has Props Interface | ProductCardSkeleton.tsx, ProductSlider.tsx |
| `components/ProductCardSkeleton.tsx` | **ProductCardSkeleton** | Component | Has Props Interface | *Unused* |
| `components/ProductCardSkeleton.tsx` | **ProductGridSkeleton** | Component | Has Props Interface | *Unused* |
| `components/ProductDetailAccordion.tsx` | **ProductDetailAccordion** | Component | Has Props Interface | QuickViewModal.tsx, ProductDetailPage.tsx |
| `components/ProductSlider.tsx` | **ProductSlider** | Component | Has Props Interface | HomePage.tsx |
| `components/QuickViewModal.tsx` | **QuickViewModal** | Component | Has Props Interface | RootLayout.tsx |
| `components/ScrollImageGallery.tsx` | **ScrollImageGallery** | Component | Has Props Interface | *Unused* |
| `components/ScrollProgressBar.tsx` | **ScrollProgressBar** | Component | Has Props Interface | RootLayout.tsx |
| `components/SEO.tsx` | **SEO** | Component | Has Props Interface | CartPage.tsx, JournalPage.tsx, PoliciesPage.tsx, ProductDetailPage.tsx, ShopPage.tsx |
| `components/ShippingMethodSelector.tsx` | **SHIPPING_METHODS** | Component | Has Props Interface | CheckoutPage.tsx |
| `components/ShippingMethodSelector.tsx` | **calculateShippingFee** | Component | Has Props Interface | CheckoutPage.tsx |
| `components/ShippingMethodSelector.tsx` | **ShippingMethodSelector** | Component | Has Props Interface | CheckoutPage.tsx |
| `components/ShopControls.tsx` | **ShopControls** | Component | Has Props Interface | *Unused* |
| `components/StarBorder.tsx` | **StarBorder** | Component | Has Props Interface | *Unused* |
| `components/StickyCartBottomBar.tsx` | **StickyCartBottomBar** | Component | Has Props Interface | RootLayout.tsx |
| `components/TheatricalSpotlight.tsx` | **TheatricalSpotlight** | Component | Has Props Interface | *Unused* |
| `components/ThemeToggle.tsx` | **ThemeToggle** | Component | Has Props Interface | RootLayout.tsx |
| `components/ThreeDCard.tsx` | **ThreeDCard** | Component | Has Props Interface | *Unused* |
| `components/ToastManager.tsx` | **useToast** | Component | - | CartContext.tsx |
| `components/ToastManager.tsx` | **ToastManager** | Component | - | CartContext.tsx, RootLayout.tsx |
| `components/TrustBadges.tsx` | **TrustBadges** | Component | Has Props Interface | LineArtTrustBadges.tsx, footer-7.tsx, CartPage.tsx, ProductDetailPage.tsx |
| `components/ui/animated-modal.tsx` | **useModal** | Component | - | *Unused* |
| `components/ui/animated-modal.tsx` | **Modal** | Component | - | AllBarkaLogo.tsx, AnimatedModalDemo.tsx, AuthModal.tsx, CategoryPLP.tsx, CheckoutAuthChoiceModal.tsx, CustomHamperBuilderModal.tsx, InfoPagesModal.tsx, PatronLoungeModal.tsx, PolicyPagesModal.tsx, QuickViewModal.tsx, ScrollImageGallery.tsx, infinite-moving-cards.tsx, RootLayout.tsx, AdminOrdersPage.tsx, CheckoutPage.tsx, InfoPage.tsx, PoliciesPage.tsx, ShopPage.tsx |
| `components/ui/animated-modal.tsx` | **ModalTrigger** | Component | - | AnimatedModalDemo.tsx |
| `components/ui/animated-modal.tsx` | **ModalBody** | Component | - | AnimatedModalDemo.tsx |
| `components/ui/animated-modal.tsx` | **ModalContent** | Component | - | AnimatedModalDemo.tsx |
| `components/ui/animated-modal.tsx` | **ModalFooter** | Component | - | AnimatedModalDemo.tsx |
| `components/ui/border-beam.tsx` | **BorderBeam** | Component | Has Props Interface | AllBarkaHero.tsx |
| `components/ui/demo.tsx` | **DemoOne** | Component | - | *Unused* |
| `components/ui/footer-7.tsx` | **Footer7** | Component | Has Props Interface | demo.tsx |
| `components/ui/infinite-moving-cards.tsx` | **InfiniteMovingCards** | Component | - | AllBarkaMovingReviews.tsx |
| `components/ui/liquid-metal-button.tsx` | **LiquidMetalWrapper** | Component | Has Props Interface | AnimatedModalDemo.tsx |
| `components/ui/luxury-tilt-card.tsx` | **LuxuryTiltCard** | Component | Has Props Interface | *Unused* |
| `components/ui/meteors.tsx` | **Meteors** | Component | - | AllBarkaSpecialMeteorCard.tsx |
| `components/ui/navbar-menu.tsx` | **MenuItem** | Component | - | AllBarkaNavbarDemo.tsx, BubbleMenu.tsx |
| `components/ui/navbar-menu.tsx` | **Menu** | Component | - | AllBarkaNavbarDemo.tsx, BubbleMenu.tsx, MobileMenu.tsx, ShopControls.tsx, LanguageContext.tsx, RootLayout.tsx |
| `components/ui/navbar-menu.tsx` | **ProductItem** | Component | - | AllBarkaNavbarDemo.tsx |
| `components/ui/navbar-menu.tsx` | **HoveredLink** | Component | - | AllBarkaNavbarDemo.tsx |
| `components/ui/placeholders-and-vanish-input.tsx` | **PlaceholdersAndVanishInput** | Component | - | AllBarkaHero.tsx |
| `components/ui/tracing-beam.tsx` | **TracingBeam** | Component | - | AllBarkaDarkReviews.tsx, AllBarkaTracingReviews.tsx |
| `components/VelvetCanvas.tsx` | **VelvetCanvas** | Component | Has Props Interface | *Unused* |
| `contexts/AuthContext.tsx` | **useAuth** | Context | - | AIConcierge.tsx, AuthModal.tsx, MobileMenu.tsx, PatronLoungeModal.tsx, RootLayout.tsx, AdminOrdersPage.tsx, CheckoutPage.tsx |
| `contexts/AuthContext.tsx` | **AuthProvider** | Context | - | AuthModal.tsx, main.tsx |
| `contexts/CartContext.tsx` | **FREE_SHIPPING_THRESHOLD** | Context | - | CartDrawer.tsx, pricing.ts |
| `contexts/CartContext.tsx` | **parsePrice** | Context | - | CartDrawer.tsx, StickyCartBottomBar.tsx, CartPage.tsx, CheckoutPage.tsx |
| `contexts/CartContext.tsx` | **formatPrice** | Context | - | CartDrawer.tsx, CartPage.tsx, CheckoutPage.tsx |
| `contexts/CartContext.tsx` | **CartProvider** | Context | - | main.tsx |
| `contexts/CartContext.tsx` | **useCart** | Context | - | CartDrawer.tsx, CategoryPLP.tsx, ProductCard.tsx, QuickViewModal.tsx, StickyCartBottomBar.tsx, RootLayout.tsx, CartPage.tsx, CheckoutPage.tsx, JournalPage.tsx, ProductDetailPage.tsx |
| `contexts/LanguageContext.tsx` | **LanguageProvider** | Context | - | main.tsx |
| `contexts/LanguageContext.tsx` | **useLanguage** | Context | - | AllBarkaHero.tsx, AllBarkaMovingReviews.tsx, Breadcrumbs.tsx, BubbleMenu.tsx, CartDrawer.tsx, CategoryCarousel.tsx, CategoryPLP.tsx, MobileMenu.tsx, ProductCard.tsx, ProductDetailAccordion.tsx, QuickViewModal.tsx, TrustBadges.tsx, infinite-moving-cards.tsx, RootLayout.tsx, AdminOrdersPage.tsx, CartPage.tsx, CheckoutPage.tsx, JournalPage.tsx, NotFoundPage.tsx, OrderSuccessPage.tsx, ProductDetailPage.tsx |
| `contexts/ThemeContext.tsx` | **ThemeProvider** | Context | - | main.tsx |
| `contexts/ThemeContext.tsx` | **useTheme** | Context | - | MobileMenu.tsx, QuickViewModal.tsx, ThemeToggle.tsx |
| `hooks/useDragScroll.ts` | **useDragScroll** | Hook | - | AIConcierge.tsx, CategoryParallax.tsx, CategoryQuickPills.tsx, CategoryScrollShowcase.tsx, ProductSlider.tsx |
| `pages/AdminOrdersPage.tsx` | **AdminOrdersPage** | Page | - | App.tsx |
| `pages/CelebrationsPages.tsx` | **CelebrationsHubPage, OccasionRoute, PackagingHubPage, PackagingFormatPage, DesignPage** | Pages | - | App.tsx (`/occasions`, `/occasions/:occasion`, `/packaging`, `/packaging/:format`, `/designs/:design`); data from `config/celebrations.ts` |
| `pages/CartPage.tsx` | **CartPage** | Page | - | App.tsx, StickyCartBottomBar.tsx |
| `pages/CheckoutPage.tsx` | **CheckoutPage** | Page | Has Props Interface | App.tsx |
| `pages/FAQPage.tsx` | **FAQPage** | Page | - | App.tsx |
| `pages/HomePage.tsx` | **HomePage** | Page | - | App.tsx |
| `pages/InfoPage.tsx` | **InfoPagesModal** | Page | Has Props Interface | InfoPagesModal.tsx, RootLayout.tsx, InfoPage.tsx |
| `pages/JournalPage.tsx` | **JournalPage** | Page | - | App.tsx |
| `pages/NotFoundPage.tsx` | **NotFoundPage** | Page | - | App.tsx |
| `pages/OrderSuccessPage.tsx` | **OrderSuccessPage** | Page | - | App.tsx |
| `pages/PoliciesPage.tsx` | **normalizePolicyTab** | Page | Has Props Interface | *Unused* |
| `pages/PoliciesPage.tsx` | **PolicyPagesModal** | Page | Has Props Interface | PolicyPagesModal.tsx, RootLayout.tsx, PoliciesPage.tsx |
| `pages/ProductDetailPage.tsx` | **ProductDetailPage** | Page | - | App.tsx |
| `pages/ShopPage.tsx` | **ShopPage** | Page | - | App.tsx, LanguageContext.tsx |
| `utils/localize.ts` | **getLocalized** | Utility | - | Breadcrumbs.tsx, CartDrawer.tsx, CategoryPLP.tsx, ProductCard.tsx, ProductDetailAccordion.tsx, QuickViewModal.tsx, CartPage.tsx, CheckoutPage.tsx, JournalPage.tsx, ProductDetailPage.tsx |
| `utils/scrollLock.ts` | **acquireScrollLock** | Utility | - | CartDrawer.tsx, InfoPagesModal.tsx, MobileMenu.tsx, PolicyPagesModal.tsx, QuickViewModal.tsx, animated-modal.tsx, RootLayout.tsx, InfoPage.tsx, PoliciesPage.tsx |
| `utils/scrollLock.ts` | **resetScrollLock** | Utility | - | *Unused* |

## October 2026 additions

| File Path | Name | Category | Included By |
|-----------|------|----------|-------------|
| `components/AddressBook.tsx` | AddressBook | Component | CheckoutPage |
| `components/CartTools.tsx` | CartTools | Component | CartPage |
| `components/CatalogTools.tsx` | CatalogTools | Component | CategoryPLP |
| `hooks/useCatalogActivity.ts` | useCatalogActivity | Hook | CatalogTools, CategoryPLP, ProductDetailPage |
| `hooks/useOnlineStatus.ts` | useOnlineStatus | Hook | CheckoutPage |
| `hooks/useSavedProducts.ts` | useSavedProducts | Hook | Catalogue cards, QuickViewModal, ProductDetailPage |
| `lib/cartInput.ts` | Cart identity/quantity/portion/price resolution | Utility | CartContext |
| `lib/savedCarts.ts` | Validated saved/shared boxes | Utility | CartTools |
| `lib/catalogActivity.ts` | Compare/history/unit prices | Utility | Catalogue and product detail |
| `lib/catalogLinks.ts` | Catalogue sharing | Utility | Catalogue/cart tools |
| `lib/checkoutPreferences.ts` | Draft/address validation | Utility | CheckoutPage, AddressBook |
| `lib/conciergeFallback.ts` | Multilingual catalogue responses | Utility | server |
| `lib/consent.ts` | Consent policy version, GPC helper, payload validator, `STORAGE_INVENTORY` | Utility | ConsentContext, ConsentRouter, CookiePolicySection, demandTracking |
| `lib/consentRouter.ts` | Rate-limited `POST /api/consent` anonymous audit logger | Router | server.ts |
| `contexts/ConsentContext.tsx` | `ConsentProvider` & `useConsent()` hook | Context | main.tsx, RootLayout, CookieNotice, ConsentGate, Footer, CookiePolicySection |
| `components/ConsentGate.tsx` | `ConsentGate` & `loadConsentScriptOnce` script gate | Component | Optional analytics/marketing integrations |
| `components/CookieNotice.tsx` | Full trilingual Consent Manager (banner + preference modal) | Component | RootLayout |
| `components/CookiePolicySection.tsx` | Code-derived storage/cookie inventory table for `/policies/cookies` | Component | PoliciesPage |
| `hooks/useCarouselAutoSlide.ts` | Shared auto-slide controller (hover/touch pause, 4s auto-resume, visibility pause, reduced-motion disable) | Hook | CircularCarousel, CategoryCarousel, InfiniteMovingCards, Carousel |
| `lib/pwa.ts` | Standalone display-mode detector, iOS Safari detector, `shareProductLink` Web Share + copy fallback | Utility | PwaInstallBanner, StandaloneTabBar, ProductDetailPage |
| `pages/OfflinePage.tsx` | Offline page showing trilingual offline notice & previously viewed products | Page | App (`/offline`) |
| `components/OfflineStatusBar.tsx` | Slim offline connection banner linking to `/offline` | Component | RootLayout |
| `components/StandaloneTabBar.tsx` | Bottom tab bar (installed app, and phones/tablets in the browser): Home, Shop, Barkat (centre crest, opens the concierge), Gifting, Bag | Component | RootLayout |

GradientText is now used by AllBarkaHero. SquishSwitch is used by CategoryPLP.

`lib/checkoutAttempt.ts` handles safe retry intent recovery; `lib/checkoutReceipt.ts` keeps confirmation prices and totals authoritative. Both are used by CheckoutPage.

## Administration workspace

`pages/AdminOrdersPage.tsx` now hosts overview, order operations, accessible order details and packing previews. The storefront header stays shared; storefront footer and floating shopping controls are hidden on admin routes.

| File Path | Name | Category | Included By |
|-----------|------|----------|-------------|
| `components/AdminCatalogPanel.tsx` | AdminCatalogPanel | Component | AdminOrdersPage |
| `hooks/useAdminLanguage.ts` | useAdminLanguage | Hook | AdminOrdersPage, AdminCatalogPanel |
| `contexts/adminTranslations.ts` | Complete English/Urdu/Arabic admin dictionary | Data | useAdminLanguage (lazy admin route) |
| `lib/adminClient.ts` | Authenticated bounded requests | Utility | AdminOrdersPage |
| `lib/adminPresentation.ts` | Safe CSV/date/currency/phone formatting | Utility | AdminOrdersPage |
| `lib/adminCatalog.ts` | Canonical catalogue inspection and bounded image checks | Utility | AdminCatalogPanel |
| `lib/adminOperations.ts` | Server filtering, metrics, notes and payment audit transactions | Server utility | server.ts |

`styles/admin.css` defines responsive/dark administration surfaces, focus controls and print-only packing sheets. Verified admin accounts also receive a workspace link inside PatronLoungeModal.

## Research-informed storefront refinement — 3 October 2026

| File Path | Name | Category | Included By |
|-----------|------|----------|-------------|
| `components/SelectionGuide.tsx` | SelectionGuide | Lazy native dialog | AllBarkaHero |
| `lib/selectionGuide.ts` | Actual portions and budget matching | Utility | SelectionGuide |
| `contexts/trendTranslations.ts` | Editorial, guide and photo-viewer copy | Data | LanguageContext |
| `components/ProductPhotoViewer.tsx` | ProductPhotoViewer | Lazy fullscreen viewer | ProductDetailPage |
| `lib/productPhotoViewer.ts` | Bounded photo index/zoom/swipe state | Utility | ProductPhotoViewer |
| `components/CatalogFilterSheet.tsx` | CatalogFilterSheet | Mobile staged filters | CategoryPLP |
| `lib/catalogFilterDraft.ts` | Detached draft/apply/matching rules | Utility | CategoryPLP, CatalogFilterSheet |
| `hooks/useCatalogFilterLanguage.ts` | Localized filter sheet copy | Hook | CategoryPLP, CatalogFilterSheet |
| `contexts/catalogFilterTranslations.ts` | Filter labels in three languages | Data | useCatalogFilterLanguage |
| `lib/emailAuthentication.ts` | Email authentication and guest order recovery | Utility | AuthModal |
| `lib/serverAuthentication.ts` | Explicit token identity before session fallback | Server utility | server.ts |
| `contexts/authTranslations.ts` | Email/Google entry, sign-in/signup/reset copy | Data | LanguageContext |

Existing AuthModal now uses Firebase email/password and Google sign-in. Contact and delivery telephone fields retain their purpose. `styles/editorial.css` is home-scoped; guide/viewer styles load with their lazy components. `styles/catalog-filters.css` is imported in main.tsx for mobile catalogue controls.

AuthModal begins with separate Continue with email and Continue with Google buttons. Email sign-in, explicit account creation and password reset have their own form screens; method switching clears password fields. See [AUTHENTICATION.md](AUTHENTICATION.md).

`lib/pantryMotion.ts` bounds the existing CategoryCarousel's continuous looping pace and shallow circular projection. Swipe and arrows provide a temporary reading interval; keyboard focus and hover hold motion while reading. Hidden/offscreen rails and reduced-motion preferences disable automatic movement. The seven original collection links and layout order remain unchanged. Pantry, boutique and collection ribbon have no visible pause buttons. `tests/pantry-motion.test.tsx` is included in `test:refinements`.

`lib/googleAuthentication.ts` prepares the Firebase Google popup before a customer clicks, maps actionable provider errors and shares the existing profile/session/order recovery flow. Optional session and guest recovery requests have a bounded deadline. `tests/google-auth.test.ts` covers verified identity, configuration guards, cancellation/conflicts, recovery and language parity. No phone authentication or automatic redirect flow is exposed.

## Boutique motion, media and account updates — 3 October 2026

| File Path | Name | Category | Included By |
|-----------|------|----------|-------------|
| `components/CircularCarousel.tsx` | CircularCarousel | Interactive catalogue carousel | ProductSlider, Boutique Bestsellers only |
| `lib/circularCatalogue.ts` | Complete catalogue and bounded card projection | Utility | ProductSlider, CircularCarousel |
| `hooks/useCircularCarouselLanguage.ts` | Circular carousel language hook | Hook | CircularCarousel |
| `contexts/circularCarouselTranslations.ts` | Carousel controls in three languages | Data | useCircularCarouselLanguage |
| `components/CollectionLogoLoop.tsx` | CollectionLogoLoop | Linked collection ribbon | HomePage assurances strip; reuses LogoLoop |
| `hooks/useVisualRefinementLanguage.ts` | Header/gallery/ribbon language hook | Hook | MobileHeaderBrand, ProductImageGallery, CollectionLogoLoop |
| `contexts/visualRefinementTranslations.ts` | Header/gallery/ribbon copy | Data | useVisualRefinementLanguage |
| `contexts/ProductMediaContext.tsx` | ProductMediaProvider/useProductMedia/useProductMediaCover | Context | main.tsx, product galleries and catalogue cover consumers |
| `data/product-media.json` | All 32 product photo/video slots | Data | productMedia utility |
| `lib/productMedia.ts` | Manifest precedence and media validation | Utility | ProductMediaContext, media editor/router |
| `lib/productMediaRouter.ts` | Public overrides and revision-checked admin editor | Server utility | server.ts |
| `lib/productMediaClient.ts` | Authenticated bounded media requests | Utility | AdminProductMediaEditor |
| `components/AdminProductMediaEditor.tsx` | AdminProductMediaEditor | Per-product gallery/video editor | AdminCatalogPanel |
| `components/ProductVideo.tsx` | ProductVideo | Optional user-played product film | ProductDetailPage, QuickViewModal |
| `hooks/useProductMediaLanguage.ts` | Media editor/video language hook | Hook | AdminProductMediaEditor, ProductVideo |
| `contexts/productMediaTranslations.ts` | Media copy in three languages | Data | useProductMediaLanguage |
| `components/BellToggle.tsx` | BellToggle | Controlled accessible notification preference | StoreUpdatesDialog |
| `components/StoreUpdatesDialog.tsx` | StoreUpdatesDialog | Lazy account update inbox | RootLayout; menu/footer/patron entry points |
| `components/AdminUpdatesPanel.tsx` | AdminUpdatesPanel | Multilingual update publisher/history | AdminOrdersPage updates tab |
| `lib/storeUpdates.ts` | Validated updates, opt-in and read markers | Utility/server service | Updates dialogs and router |
| `lib/storeUpdatesRouter.ts` | Authenticated customer/admin update routes | Server utility | server.ts |
| `lib/updatesClient.ts` | Bounded account requests | Utility | StoreUpdatesDialog |
| `contexts/updateTranslations.ts` | Customer/admin update copy in three languages | Data | LanguageContext |

Existing ProductImageGallery uses a single numeric photo counter and retains arrows/swipe. MobileHeaderBrand keeps its crest and wordmark visible. `styles/visual-refinements.css`, `styles/circular-carousel.css` and `styles/store-updates.css` are imported in main.tsx. New motion uses existing libraries and respects reduced motion. Product media editing changes presentation only. Account updates remain account-only; external delivery through n8n/Gemini is a separate integration.

## Shipping, hampers and illuminated surfaces — 3 October 2026

- `lib/shippingPolicy.ts` shares canonical billing weights, destination validation and Lahore/national tariffs across the cart, quote API, order persistence and delivery calendar.
- `lib/hamperCatalog.ts` is the shared packaging/contents registry and configuration resolver. The existing CustomHamperBuilderModal emits this configuration; CartContext, server validation, admin packing and WhatsApp checkout preserve it.
- `contexts/shippingTranslations.ts` supplies destination, tariff and payment-confirmation copy in all three languages.
- `styles/luminous.css` adds non-interactive gold light and borders to existing surfaces, with a finite crest ripple and reduced-motion fallback. It is imported last in main.tsx.

### Admin finishing continuation — 25 October 2026

Reuse `AdminItemForm`, `AdminCatalogConfiguration` and `ItemField`: eight-section navigation and independent dirty/busy/error-focus contracts are implemented in those existing components. No new component or dependency was added. Configuration changes notify the parent synchronously; item save/publish waits for unsaved settings to be saved, and the settings revision swap follows catalog refresh. See `admin-expansion/ADMIN_FINISHING.md` before changing dismissal or save behavior.


## 26 October visual/motion revision

AllBarkaHero reuses AllBarkaCrestVector and existing state/providers; scoped CSS supplies the emerald/arch composition and finite motion. Existing CategoryCarousel keeps routes/merchant overrides while default badges follow destinations and Dates gets existing date imagery. HomePage repositions existing assurances after configurable sections. No new component/dependency. See PREMIUM_V1_REVISION.md.


## V2 product presentation — 27 October 2026

Reuse existing ProductCard (homepage), CategoryPLP (shop), ProductImageGallery, CartAddButton, CategoryCarousel and CatalogFilterSheet. Shared styling is scoped in editorial.css; no new component or dependency. CategoryPLP retains a bounded session-only history-entry map for position/loaded depth; ShopPage/RootLayout cooperate on POP navigation. ProductShowcase.tsx is not an existing component; follow actual HomePage consumers rather than creating that duplicate. See PREMIUM_V2.md.


## V3 product-detail pass — 27 October 2026

ProductDetailPage reuses ProductDetailAccordion (packaging default for packaging), ProductPhotoViewer, ProductVideo, CartAddButton, CustomWeightInput and existing catalog/media/cart contexts. The read-only selection summary is inline in the existing page and uses existing displayProductPrice state. Styles extend editorial.css; labels use shoppingQualityTranslations. No new component/dependency/schema. See PREMIUM_V3.md.


## M19 editorial pass — 27 October 2026

JournalPage reuses existing public contentJournal/StorefrontContentProvider, SEO and ProductCard (therefore CartAddButton, media, portion and MOQ behavior). Native contents links require no new component. Standalone InfoPage our-story branch reuses current PAGES copy, existing hero still-life, SEO and LanguageContext; other info/modal routes remain. Styles extend editorial.css; UI labels use shoppingQualityTranslations. No new component/dependency/settings model.

## M21 live motion preference — 28 October 2026

`hooks/usePrefersReducedMotion.ts` is the shared subscribed device preference for 35 existing UI consumers. It uses React useSyncExternalStore with SSR and legacy-listener fallback; no new component or dependency. ScrollReveal retains its wrapper/child state through live changes. See [MOTION_PREFERENCE.md](MOTION_PREFERENCE.md).

## M20-NAV1 — mobile navigation lifecycle

Reuse MobileMenu/RootLayout and existing CartDrawer. Menu owns one destination navigation; RootLayout no longer adds a competing mobile callback. Route and xl breakpoint effects clear modal state, brand uses a native button, and delayed focus yields to current menu focus. Existing social actions wrap for enlarged text. No new component. See [NAVIGATION_LIFECYCLE.md](NAVIGATION_LIFECYCLE.md).

## Home Concierge Doorway — 25 November 2026

`HomeConciergeSection` (`src/components/HomeConciergeSection.tsx`) adds the homepage "Barkat se poochiye" doorway directly after `PremiumHeroPrototype`, reusing `VoiceInputButton`, `LanguageContext`, and `lib/motion` with zero new dependencies. `src/lib/conciergeEvent.ts` shares the `'allbarka:open-concierge'` event contract (`{ message?, autoSend? }`) across `HomeConciergeSection`, lazy `RootLayout`, and `AIConcierge`. See [handoffs/20261125-home-concierge.md](handoffs/20261125-home-concierge.md).

## Cinematic home — 1 December 2026

Owner direction (30 Nov): the home page must open with motion, not a still. No new dependency (GSAP stays unused).
- **Opening curtain** — `index.html` `#ab-opening` (inline style + script, pre-JS). Home only, once per session (`sessionStorage.allbarka_opening_seen`), skipped for reduced motion, automation and background tabs; any key, tap, wheel or touch lifts it. The crest draws, the emerald lid parts on `allbarka:hero-ready` (at least 1.4 s after the first painted frame, at most 2.8 s), then dispatches `allbarka:opening-lift`. `<html data-opening="running|lifting|done">` is the contract; a CSS failsafe hides it at 4.6 s. QA: `/?opening=1` forces it.
- **`src/components/home/HeroFilm.tsx`** — the hero "film": real AllBarka photographs with Web Animations camera moves, crossfades, a gilt light sweep, scene ticks, a pause control (WCAG 2.2.2), off-screen auto-pause, lazy frames after idle, `hold` until the curtain lifts. Used by `PremiumHeroPrototype` (frames in `public/images/film-20261130/`, phone crop of frame 1 included).
- **`SignatureCollectionsSection`** — pantry gallery: pinned sideways travel under the header on desktop pointers (`data-gallery-mode="pinned"`), native scroll-snap rail on touch and under reduced motion. Same merchandising pipeline; curated shelves need at least two live products; live counts use `productMatchesCategory`.
- **`GiftingAtelierSection`** — occasion photo stage (one product photograph per occasion in `public/images/occasions-20261130/`, thumbnails on phones).
- **`src/styles/cinematic.css`** — film, headline reveal, sheen, gallery, occasion stage and their reduced-motion overrides.
- **Barakah chapter (1 Dec, Phase A)** — `src/components/home/BarakahStoryBand.tsx`: the word برکت (Noto Nastaliq Urdu outlines, OFL) draws itself, then the honest four-step journey; rendered after the first published home section. `src/components/story/BarakahStoryPage.tsx` is `/story` (trilingual; promises read live config).
- **Bottom tab bar** — `StandaloneTabBar` now also shows on phones/tablets in the browser (`mobileWeb`), hidden on product pages, cart and checkout; centre tab is Barkat (opens the concierge). The floating launcher hides while the bar is visible.
- **WhatsApp order** — `src/lib/whatsappOrder.ts` + PDP button and buy-bar icon; parse-on-arrival note in `n8n/whatsapp-order-ref-20261201/`.
- **1 Dec audit fixes** — Barkat is the centre tab (its crest rises from the same 19 px icon slot so all labels share one line); `BackToTop` shows from `lg` only; `PulseHeart` has `variant="icon"` (44 px round heart) used with a share icon on the PDP photo (`.pdp-photo-actions`, clicks never open the viewer, share result announced in a live region); menu grid ends with a Gift Boxes tile; "Add to Bag" / "بیگ میں شامل کریں" everywhere.
- **Try your luck gift box (3 Dec)** — `src/components/GiftLuckWidget.tsx` (homepage only, portal): a small 3D gift box levitates bottom-left (above the phone tab bar; hidden while the cookie notice is open). Tap opens a sheet: budget (`src/config/giftGame.ts`) → 3D box opens → deals from the live Deals collection and bundles at normal catalogue prices (`src/lib/giftBox.ts`) → Add to Bag, free-delivery nudge, Wrap it again. 3D: `src/components/gift-box/` (React Bits GiftBox, dependency `three`, lazy chunk loaded ~2.5 s after the page). No server, pricing or checkout change. Test: `tests/gift-luck.test.ts`.
- **Branded imagery + branded 3D box (3 Dec)** — 11 section covers, 5 occasion photos and the hero "hamper" frame now show AllBarka-branded boxes/pouches (replaced in place; ledger in `trash.md`, alt text EN/UR/AR updated; hamper frame focus `74% 50%`). The 3D GiftBox carries an ivory "AllBarka" gift tag on the lid (`brandTagTexture` in `src/components/gift-box/giftScene.ts`).
- **Branded product photos + story/journal/wholesale imagery (4 Dec)** — `BRANDED_PRODUCT_PHOTOS` in `src/data/products.ts` (14 products whose pack label matches) leads each gallery; the product's own photograph follows (single-cover additions keep one photo). Manifest, contract tests and `scripts/verify-catalog-assets.ts` updated. `src/config/brandedImagery.ts` feeds the /story journey photos, the home Barkat band photo, the /journal banner and the wholesale header (`DestinationHeader` `image` prop). Gift box: floating only at ≥1360px (80px, side margin); below that `GiftLuckInline` sits in `GiftingAtelierSection`.
- **Shahi Dastarkhwan home (4 Dec, branch `claude/20261204-shahi-dastarkhwan`)** — Display type Cormorant Garamond (Light + Italic). Hero: italic gold accent phrase, ivory gilded primary CTA (`.hero-cta-primary`) + frosted glass secondary (`.hero-cta-glass`), GSAP lid-lift entrance in `src/components/home/heroMotion.ts` (core `gsap` only, cleared after play, skipped for reduced motion). `src/components/home/PromiseMarquee.tsx`: the 3 owner-approved promises under the hero (no dispatch-time claim; RTL track has its own keyframes). `src/components/home/MehrabFrame.tsx`: pointed-arch mask + one 1px brushed-gold hairline; used **only** on the story photo and the occasion stage. `GiftingAtelierSection`: on phones/tablets the arch photo pins under the header, tap pills crossfade it, rows drive it while scrolling. `BarakahStoryBand`: برکت outline draws with scroll, then fills and locks.
- **PhotoTapHint (4 Dec)** — `src/components/home/PhotoTapHint.tsx`: one-time gold ripple + pill ("Tap to explore" / "Click to explore", "تفصیل دیکھیں", "اضغط للاستكشاف") on the first fully visible pantry card (cards 0–2 are candidates; one plays). Stored as `localStorage.allbarka_photo_hint_seen=1` when it plays; any tap/click/key on the card dismisses it. Absolute overlay (no layout shift), client-only render, reduced motion = still pill. Only on cards that really are links. Test: `tests/photo-tap-hint.test.tsx`.
- **4 Dec master photos + green glass bottle add-on** — 20 label-matched photos in `public/images/branded-20261204/` (kapra-style oils/jars, honeys, gur, murabba, corrected kishmish/pumpkin/figs, dates, apricots, chia, cardamom) via `BRANDED_PRODUCT_PHOTOS` (also brands Firestore-only draft ids). `getProductImages` shows a branded photo even when the database image is null and never puts a placeholder second. `SYSTEM_ADDONS` in `src/lib/addonsCatalog.ts`: `premium-green-glass-bottle` (oils, Rs. 1,000 per bottle, inactive by default, appended inactive to saved catalogues). Tests: `branded-draft-photos`, `green-glass-bottle`, `origin-alignment`.
