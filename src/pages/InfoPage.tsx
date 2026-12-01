import SEO from '../components/SEO';
import { useLanguage } from '../contexts/LanguageContext';
import BarakahStoryPage from '../components/story/BarakahStoryPage';
import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { 
  X, 
  Sparkles, 
  ShieldCheck, 
  Award, 
  MapPin, 
  CheckCircle2, 
  BookOpen, 
  Leaf, 
  Wind, 
  Eye, 
  Clock, 
  MessageCircle, 
  ArrowRight,
  ChevronRight,
  Package
} from 'lucide-react';
import { AllBarkaCrestVector } from '../components/AllBarkaLogo';
import { acquireScrollLock } from '../utils/scrollLock';
import BoutiqueContactForm from '../components/BoutiqueContactForm';
import { buildHumanSupportWhatsAppUrl } from '../config/contacts';

export type InfoPageTab = 
  | 'our-story'
  | 'sourcing-policy'
  | 'orchard-provenance'
  | 'lahore-boutique'
  | 'blog-nutrition'
  | 'hand-sorting'
  | 'vacuum-sealing'
  | 'freshness-guarantee'
  | 'shipping'
  | 'contact';

export interface InfoPagesModalProps {
  isOpen?: boolean;
  onClose?: () => void;
  initialTab?: InfoPageTab;
  onExploreProducts?: () => void;
  asPage?: boolean;
}

interface PageData {
  id: InfoPageTab;
  category: 'discover' | 'information';
  categoryLabel: string;
  navTitle: string;
  badge: string;
  headline: string;
  content: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
  highlights: string[];
  quote?: string;
}

const PAGES: Record<InfoPageTab, PageData> = {
  'our-story': {
    id: 'our-story',
    category: 'discover',
    categoryLabel: '✦ Discover AllBarka',
    navTitle: 'Our Story',
    badge: "Our meaning",
    headline: "Barakah, to your table.",
    content: "AllBarka takes its name from al-barakah: the blessing Allah places in what is earned honestly and shared with care. We sort, pack and send dry fruits and gifts from Lahore. Our part is to do the work honestly: full weight, clean sorting, careful packing and a price you can read.",
    icon: Sparkles,
    highlights: [
      "Sorted by hand and packed in Lahore",
      "Clear weights and prices on every pack",
      "Delivery across Pakistan; free in Lahore from Rs. 3,000"
    ],
    quote: "Barakah is from Allah. Honesty is our part."
  },
  'sourcing-policy': {
    id: 'sourcing-policy',
    category: 'discover',
    categoryLabel: '✦ Discover AllBarka',
    navTitle: 'Sourcing Policy',
    badge: "Honest origins",
    headline: "Origins we can stand behind.",
    content: "Each product page names a growing region only when we know it. If a region is not listed, we do not know it well enough to claim it. Every batch is sorted by hand in Lahore before it is packed, and you can ask us about any batch on WhatsApp.",
    icon: Leaf,
    highlights: [
      "Origins shown per product, only when known",
      "Every batch sorted by hand in Lahore",
      "Questions about a batch? Ask us on WhatsApp"
    ],
    quote: "We name an origin only when we know it."
  },
  'lahore-boutique': {
    id: 'lahore-boutique',
    category: 'discover',
    categoryLabel: '✦ Discover AllBarka',
    navTitle: 'AllBarka Boutique',
    badge: "From Lahore",
    headline: "Packed in Lahore.",
    content: "AllBarka works from Allama Iqbal Town, Lahore. Orders are prepared here and dispatched Monday to Saturday, within Lahore and to the rest of Pakistan. Gift and corporate orders are planned with you on WhatsApp.",
    icon: MapPin,
    highlights: [
      "Based in Allama Iqbal Town, Lahore",
      "Dispatch Monday to Saturday",
      "Gift and corporate orders planned on WhatsApp"
    ],
    quote: "Lahore hospitality, packed with care."
  },
    'blog-nutrition': {
    id: 'blog-nutrition',
    category: 'discover',
    categoryLabel: 'The Journal',
    navTitle: 'Grading & Serving Notes',
    badge: "Serving & storage",
    headline: "How to serve and store each harvest",
    content: "A few simple habits keep dry fruits at their best:\n\n• Pistachios: serve in a shallow bowl with a small dish for shells.\n• Almonds: soak overnight for a softer bite, or keep whole for platters.\n• Walnuts: keep airtight in a cool place; they hold their sweetness best that way.\n• Cashews: a gift-tray favourite, lovely in kheer or as they are.\n• Dates: keep sealed and cool, and bring to room temperature before serving.\n\nOnce a pack is open, reseal it or move it to an airtight jar, away from heat and sunlight.",
    icon: BookOpen,
    highlights: [
      "Sorted by size and look in Lahore",
      "Store airtight, away from heat and sunlight",
      "Serving ideas for hosting and gifting"
    ],
    quote: "Keep it airtight, cool and out of the sun."
  },
  'hand-sorting': {
    id: 'hand-sorting',
    category: 'information',
    categoryLabel: '✦ Information & Craft',
    navTitle: 'Hand Sorting',
    badge: "Sorted by hand",
    headline: "Sorted by hand in Lahore.",
    content: "Every batch is sorted by hand in Lahore. We take out broken and discoloured pieces and keep sizes even, so what you open is what we would serve at home.",
    icon: Eye,
    highlights: [
      "Hand sorting in Lahore",
      "Broken and discoloured pieces removed",
      "Even sizes within each pack"
    ],
    quote: "What you open is what we would serve at home."
  },
  'vacuum-sealing': {
    id: 'vacuum-sealing',
    category: 'information',
    categoryLabel: '✦ Information & Craft',
    navTitle: 'Vacuum Freshness',
    badge: "Freshness",
    headline: "Sealed after sorting.",
    content: "Air, heat and humidity take the crunch out of nuts. We seal every pack after sorting. Once opened, reseal it or move it to an airtight jar and keep it cool and out of direct sunlight.",
    icon: Wind,
    highlights: [
      "Sealed after sorting",
      "Reseal or use an airtight jar after opening",
      "Keep cool and away from sunlight"
    ],
    quote: "Airtight, cool and out of the sun."
  },
  'freshness-guarantee': {
    id: 'freshness-guarantee',
    category: 'information',
    categoryLabel: '✦ Information & Craft',
    navTitle: 'Freshness Promise',
    badge: "48-hour promise",
    headline: "Our 48-hour freshness promise.",
    content: "If a batch reaches you below our standard of freshness, aroma or crunch, tell us on WhatsApp within 48 hours of delivery. We will send a replacement or refund you, as our refund policy sets out. There is no need to return opened food.",
    icon: ShieldCheck,
    highlights: [
      "Report within 48 hours of delivery",
      "Replacement or refund under our refund policy",
      "No need to return opened food"
    ],
    quote: "Tell us within 48 hours and we will make it right."
  },
  'shipping': {
    id: 'shipping',
    category: 'information',
    categoryLabel: '✦ Information & Craft',
    navTitle: 'Express Logistics',
    badge: "Delivery",
    headline: "Dispatch from Lahore, delivery across Pakistan.",
    content: "Orders confirmed before the daily cutoff shown at the top of the site leave the same day in Lahore, Monday to Saturday; later orders leave on the next working day. Delivery in Lahore is free on orders of Rs. 3,000 or more. Outside Lahore, the delivery charge depends on weight and is shown at checkout before you pay.",
    icon: Clock,
    highlights: [
      "Lahore dispatch Monday to Saturday",
      "Free Lahore delivery from Rs. 3,000",
      "Nationwide delivery priced by weight at checkout"
    ],
    quote: "Packed in Lahore, sent across Pakistan."
  },
  'contact': {
    id: 'contact',
    category: 'information',
    categoryLabel: 'Get in Touch',
    navTitle: 'Contact',
    badge: "Concierge",
    headline: "Talk to us",
    content: "For gift boxes, corporate orders or any question about an order, message us on WhatsApp. We are based in Allama Iqbal Town, Lahore.",
    icon: MessageCircle,
    highlights: [
      "Allama Iqbal Town, Lahore",
      "WhatsApp: 0316-0666083",
      "Gift and corporate orders welcome"
    ],
    quote: "Message us on WhatsApp."
  },
  'orchard-provenance': {
    id: 'orchard-provenance',
    category: 'discover',
    categoryLabel: 'The Journal',
    navTitle: 'Orchard Provenance',
    badge: "Origins",
    headline: "Origins, named honestly",
    content: "Where we know a product's growing region, we name it on the product page. Where we do not, we leave it out rather than guess. We do not sell blends as single-origin, and we are glad to answer questions about any batch on WhatsApp.",
    icon: Leaf,
    highlights: [
      "Origins shown per product, only when known",
      "No blends sold as single-origin",
      "Ask us on WhatsApp about any batch"
    ],
    quote: "If we are not sure of an origin, we do not claim it."
  }
};

export default function InfoPagesModal({
  isOpen,
  onClose,
  initialTab = 'our-story',
  onExploreProducts,
  asPage = false
}: InfoPagesModalProps) {
  const {t, language} = useLanguage();
  const [activeTab, setActiveTab] = useState<InfoPageTab>(initialTab);

  useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
    }
  }, [initialTab, isOpen]);

  // Scroll to top on page load or tab switch when rendered as a page
  useEffect(() => {
    if (asPage) {
      window.scrollTo(0, 0);
    }
  }, [asPage, activeTab]);

  // Lock background scroll only when open as modal
  useEffect(() => {
    if (asPage || !isOpen) return;
    const releaseLock = acquireScrollLock();
    return () => {
      releaseLock();
    };
  }, [isOpen, asPage]);

  if (!asPage && !isOpen) return null;

  const isValidTab = Boolean(PAGES[activeTab]);
  const current = isValidTab ? PAGES[activeTab] : null;

  const discoverTabs: InfoPageTab[] = ['our-story', 'sourcing-policy', 'orchard-provenance', 'blog-nutrition', 'lahore-boutique'];
  const infoTabs: InfoPageTab[] = ['hand-sorting', 'vacuum-sealing', 'freshness-guarantee', 'shipping', 'contact'];

  // ── UNKNOWN SLUG / TAB RECOVERY VIEW ──────────────────────────────────────
  if (!current) {
    return (
      <div className="w-full min-h-[70vh] bg-[var(--color-base,#F6F1EA)] pt-12 pb-24 px-4 sm:px-6 lg:px-8 flex items-center justify-center select-none">
        <div className="max-w-xl w-full bg-[var(--color-surface,#FFFCF7)] border border-[var(--color-gold,#C7982F)]/30 rounded-3xl p-8 sm:p-12 shadow-sm text-center">
          <div className="w-16 h-16 rounded-full bg-[var(--color-emerald,#042821)]/5 border border-[var(--color-gold,#C7982F)]/30 flex items-center justify-center mx-auto mb-5 text-[var(--color-gold,#C7982F)]">
            <BookOpen size={28} />
          </div>
          <span className="text-[10px] font-bold text-[var(--color-gold,#C7982F)] block mb-2">
            AllBarka Archives
          </span>
          <h2 className="text-2xl sm:text-3xl font-serif font-bold text-[var(--color-ink,#29231D)] mb-3">
            Article Not Found
          </h2>
          <p className="text-sm text-[var(--color-ink,#29231D)]/70 mb-8 leading-relaxed">
            The journal entry or information page you requested does not exist or has been relocated. Choose from our curated chronicles below:
          </p>

          <div className="grid grid-cols-2 gap-2 mb-8 text-left">
            {[...discoverTabs, ...infoTabs].slice(0, 6).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveTab(tab)}
                className="p-2.5 rounded-xl bg-[var(--color-base,#F6F1EA)] hover:bg-[var(--color-gold,#C7982F)]/10 border border-[var(--color-gold,#C7982F)]/20 text-left text-xs font-semibold text-[var(--color-ink,#29231D)] transition-colors flex items-center justify-between"
              >
                <span>{PAGES[tab].navTitle}</span>
                <ChevronRight size={13} className="text-[var(--color-gold,#C7982F)]" />
              </button>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => setActiveTab('our-story')}
              className="w-full sm:w-auto px-6 py-2.5 rounded-full bg-[var(--color-emerald,#042821)] text-[var(--color-surface,#FFFCF7)] text-xs font-bold hover:bg-[#03201A] transition-colors"
            >
              {language === 'ur' ? 'ہماری کہانی پڑھیں' : language === 'ar' ? 'اقرأ قصتنا' : 'Read our story'}
            </button>
            <Link
              to="/shop"
              className="w-full sm:w-auto px-6 py-2.5 rounded-full bg-white text-[var(--color-ink,#29231D)] text-xs font-bold border border-[var(--color-gold,#C7982F)]/30 hover:border-[var(--color-gold,#C7982F)] transition-colors"
            >
              Browse Shop
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // /story is the brand-meaning page (trilingual, truth-checked); other tabs keep the shared layout below.
  if (asPage && activeTab === 'our-story') return <BarakahStoryPage />;

  const IconComponent = current.icon;

  // ── IN-FLOW STANDALONE PAGE VARIANT (Full Route Page) ─────────────────────
  if (asPage) {
    return (
      <div className="w-full min-h-screen bg-[var(--color-base,#FDFCFA)] pt-6 sm:pt-10 pb-24 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto space-y-6 sm:space-y-8">
          {/* Top Header & Breadcrumb */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[var(--color-gold,#B8935F)]/25">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 shrink-0 flex items-center justify-center text-[var(--color-gold,#B8935F)]">
                <AllBarkaCrestVector />
              </div>
              <div>
                <span className="text-[10px] sm:text-[11px] font-black text-[var(--color-gold,#B8935F)] block leading-none">
                  AllBarka Boutique Journal & Heritage
                </span>
                <h1 className="text-2xl sm:text-3xl font-serif font-black text-[var(--color-ink,#1A1A1A)] tracking-tight mt-1">
                  {current.categoryLabel}
                </h1>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <Link
                to="/shop"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-bold bg-[var(--color-cream,#FAF9F5)] hover:bg-[var(--color-gold,#B8935F)] text-[var(--color-ink,#1A1A1A)] hover:text-white border border-[var(--color-gold,#B8935F)]/35 transition-all shadow-xs"
              >
                <span>Shop Gourmet</span>
                <ArrowRight size={13} />
              </Link>
            </div>
          </div>

          {/* Navigation Tabs Bar */}
          <div className="px-3 sm:px-5 py-2.5 bg-[var(--color-cream,#FAF9F5)] rounded-2xl border border-[var(--color-gold,#B8935F)]/25 flex items-center gap-2 overflow-x-auto no-scrollbar shadow-xs">
            <div className="flex items-center gap-1.5 shrink-0 pr-3 border-r border-[var(--color-gold,#B8935F)]/30">
              <span className="text-[10px] font-black text-[var(--color-gold,#B8935F)] px-2 py-1 rounded-md bg-[var(--color-surface,#FFFFFF)] border border-[var(--color-gold,#B8935F)]/30">
                Discover:
              </span>
              {discoverTabs.map((tab) => {
                const isActive = activeTab === tab;
                return (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setActiveTab(tab)}
                    className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                      isActive
                        ? 'bg-[var(--color-gold,#B8935F)] text-white shadow-xs border border-[var(--color-gold,#B8935F)]'
                        : 'text-[var(--color-ink,#1A1A1A)] hover:text-[var(--color-gold,#B8935F)] hover:bg-[var(--color-surface,#FFFFFF)]'
                    }`}
                  >
                    {PAGES[tab].navTitle}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-1.5 shrink-0 pl-1">
              <span className="text-[10px] font-black text-[var(--color-gold,#B8935F)] px-2 py-1 rounded-md bg-[var(--color-surface,#FFFFFF)] border border-[var(--color-gold,#B8935F)]/30">
                Information:
              </span>
              {infoTabs.map((tab) => {
                const isActive = activeTab === tab;
                return (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setActiveTab(tab)}
                    className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                      isActive
                        ? 'bg-[var(--color-gold,#B8935F)] text-white shadow-xs border border-[var(--color-gold,#B8935F)]'
                        : 'text-[var(--color-ink,#1A1A1A)] hover:text-[var(--color-gold,#B8935F)] hover:bg-[var(--color-surface,#FFFFFF)]'
                    }`}
                  >
                    {PAGES[tab].navTitle}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Main Card Content */}
          <div className="rounded-3xl border border-[var(--color-gold,#B8935F)]/30 bg-[var(--color-surface,#FFFFFF)] shadow-[0_10px_30px_rgba(0,0,0,0.04)] p-6 sm:p-10 space-y-7">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2 }}
                className="space-y-6"
              >
                {/* Badge & Category Header */}
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-full bg-[var(--color-cream,#FAF9F5)] text-[var(--color-gold,#B8935F)] flex items-center justify-center shrink-0 border border-[var(--color-gold,#B8935F)]/40 shadow-xs">
                    <IconComponent size={16} />
                  </div>
                  <span className="px-3 py-1 rounded-full text-[10.5px] font-black bg-[var(--color-cream,#FAF9F5)] text-[var(--color-gold,#B8935F)] border border-[var(--color-gold,#B8935F)]/40 shadow-xs">
                    {current.badge}
                  </span>
                  <span className="text-xs text-[var(--color-ink-muted,#5A5A5A)] font-semibold hidden sm:inline">
                    • AllBarka Luxury Standards
                  </span>
                </div>

                {/* Headline */}
                <div className="space-y-2 text-left">
                  <h2 className="text-2xl sm:text-3xl lg:text-4xl font-serif font-black text-[var(--color-ink,#1A1A1A)] leading-tight">
                    {current.headline}
                  </h2>
                  <div className="h-0.5 w-16 bg-[var(--color-gold,#B8935F)] rounded-full" />
                </div>

                {/* Verbatim Content Body */}
                <div className="p-5 sm:p-7 rounded-2xl bg-[var(--color-base,#FDFCFA)] border border-[var(--color-gold,#B8935F)]/25 shadow-xs text-left">
                  <p className="text-base sm:text-[17px] text-[var(--color-ink,#1A1A1A)] font-medium leading-relaxed sm:leading-loose whitespace-pre-line">
                    {current.content}
                  </p>
                </div>

                {/* Interactive Contact & Concierge Form if on Contact Tab */}
                {activeTab === 'contact' && (
                  <div className="pt-2">
                    <BoutiqueContactForm />
                  </div>
                )}

                {/* Highlights & Pillars Grid */}
                {activeTab !== 'contact' && (
                  <div className="space-y-3 text-left">
                    <h3 className="text-xs font-black text-[var(--color-ink,#1A1A1A)] flex items-center gap-1.5">
                      <Award size={14} className="text-[var(--color-gold,#B8935F)]" />
                      Core Quality Pillars
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                      {current.highlights.map((highlight, idx) => (
                        <div
                          key={idx}
                          className="p-4 rounded-2xl bg-[var(--color-cream,#FAF9F5)] border border-[var(--color-gold,#B8935F)]/30 flex items-start gap-2.5 shadow-xs"
                        >
                          <CheckCircle2 size={16} className="text-[var(--color-gold,#B8935F)] shrink-0 mt-0.5" />
                          <span className="text-xs font-semibold text-[var(--color-ink,#1A1A1A)] leading-snug">
                            {highlight}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Quote Banner */}
                {current.quote && (
                  <div className="p-4 sm:p-5 rounded-2xl bg-[var(--color-cream,#FAF9F5)] text-[var(--color-ink,#1A1A1A)] border border-[var(--color-gold,#B8935F)]/40 flex items-center justify-between gap-4 shadow-xs text-left">
                    <div className="flex items-center gap-3">
                      <div className="w-2 h-10 bg-[var(--color-gold,#B8935F)] rounded-full shrink-0" />
                      <div>
                        <span className="text-[10px] font-black text-[var(--color-gold,#B8935F)] block">
                          The AllBarka Guarantee
                        </span>
                        <p className="font-serif italic font-bold text-sm sm:text-base text-[var(--color-ink,#1A1A1A)]">
                          &ldquo;{current.quote}&rdquo;
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Footer Actions */}
          <div className="p-6 rounded-2xl sm:rounded-3xl bg-[var(--color-cream,#FAF9F5)] border border-[var(--color-gold,#B8935F)]/25 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-xs">
            <div className="flex items-center gap-2 text-xs font-semibold text-[var(--color-ink-muted,#5A5A5A)]">
              <ShieldCheck size={18} className="text-[var(--color-gold,#B8935F)] shrink-0" />
              <span>Authenticated Sourcing & Crop Freshness • Same-Day Lahore Dispatch</span>
            </div>

            <div className="flex items-center gap-2.5 w-full sm:w-auto">
              <a
                href={buildHumanSupportWhatsAppUrl()}
                target="_blank"
                rel="noreferrer"
                className="flex-1 sm:flex-none px-4 py-2.5 rounded-full border border-[var(--color-gold,#B8935F)]/40 bg-[var(--color-surface,#FFFFFF)] text-[var(--color-ink,#1A1A1A)] hover:bg-[var(--color-cream,#FAF9F5)] hover:text-[var(--color-gold,#B8935F)] text-xs font-bold flex items-center justify-center gap-2 transition-all shadow-xs"
              >
                <MessageCircle size={15} className="text-[var(--color-gold,#B8935F)]" />
                <span>WhatsApp Concierge</span>
              </a>

              <Link
                to="/shop"
                className="flex-1 sm:flex-none px-5 py-2.5 rounded-full bg-[var(--color-gold,#B8935F)] text-white hover:bg-[var(--color-gold-light,#D4B483)] text-xs font-bold flex items-center justify-center gap-2 transition-all border border-[var(--color-gold,#B8935F)] shadow-xs"
              >
                <span>Explore Boutique</span>
                <ArrowRight size={14} />
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ── MODAL VARIANT (Triggered Modal Overlay) ──────────────────────────────
  return (
    <div className="fixed inset-0 z-[10000] flex items-center justify-center p-3 sm:p-5 select-none">
      {/* Backdrop overlay */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="absolute inset-0 bg-black/40 backdrop-blur-sm"
      />

      {/* Main Luxury Modal Window */}
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        transition={{ type: 'spring', damping: 25, stiffness: 280 }}
        className="relative w-full max-w-4xl max-h-[90vh] flex flex-col rounded-3xl sm:rounded-[2rem] border-2 border-[var(--color-gold,#B8935F)]/35 bg-[var(--color-surface,#FFFFFF)] shadow-[0_25px_60px_-15px_rgba(0,0,0,0.15),0_0_35px_rgba(184,147,95,0.15)] overflow-hidden text-[var(--color-ink,#1A1A1A)]"
      >
        {/* ── Top Header Bar ────────────────────────────────────────── */}
        <div className="flex items-center justify-between px-5 sm:px-8 py-4 sm:py-5 border-b border-[var(--color-gold,#B8935F)]/25 bg-[var(--color-base,#FDFCFA)] text-[var(--color-ink,#1A1A1A)]">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 sm:w-9 sm:h-9 shrink-0 flex items-center justify-center text-[var(--color-gold,#B8935F)]">
              <AllBarkaCrestVector />
            </div>
            <div>
              <span className="text-[10px] sm:text-[11px] font-black text-[var(--color-gold,#B8935F)] block leading-none">
                AllBarka Boutique Journal
              </span>
              <h2 className="text-base sm:text-lg font-serif font-black text-[var(--color-ink,#1A1A1A)] mt-0.5">
                {current.categoryLabel}
              </h2>
            </div>
          </div>

          <button
            onClick={onClose}
            className="w-9 h-9 sm:w-10 sm:h-10 rounded-full border border-[var(--color-gold,#B8935F)]/35 bg-[var(--color-surface,#FFFFFF)] text-[var(--color-ink,#1A1A1A)] hover:bg-[var(--color-cream,#FAF9F5)] hover:text-[var(--color-gold,#B8935F)] flex items-center justify-center transition-all duration-200 active:scale-95 cursor-pointer shadow-xs"
            aria-label="Close modal"
          >
            <X size={18} />
          </button>
        </div>

        {/* ── Navigation Tabs Bar ── */}
        <div className="px-4 sm:px-8 py-3 bg-[var(--color-cream,#FAF9F5)] border-b border-[var(--color-gold,#B8935F)]/20 flex items-center gap-2 overflow-x-auto no-scrollbar">
          <div className="flex items-center gap-1.5 shrink-0 pr-2 border-r border-[var(--color-gold,#B8935F)]/30">
            <span className="text-[10px] font-black text-[var(--color-gold,#B8935F)] px-2 py-1 rounded-md bg-[var(--color-surface,#FFFFFF)] border border-[var(--color-gold,#B8935F)]/30">
              Discover:
            </span>
            {discoverTabs.map((tab) => {
              const isActive = activeTab === tab;
              return (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                    isActive
                      ? 'bg-[var(--color-gold,#B8935F)] text-white shadow-xs border border-[var(--color-gold,#B8935F)]'
                      : 'text-[var(--color-ink,#1A1A1A)] hover:text-[var(--color-gold,#B8935F)] hover:bg-[var(--color-surface,#FFFFFF)]'
                  }`}
                >
                  {PAGES[tab].navTitle}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1.5 shrink-0 pl-1">
            <span className="text-[10px] font-black text-[var(--color-gold,#B8935F)] px-2 py-1 rounded-md bg-[var(--color-surface,#FFFFFF)] border border-[var(--color-gold,#B8935F)]/30">
              Information:
            </span>
            {infoTabs.map((tab) => {
              const isActive = activeTab === tab;
              return (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                    isActive
                      ? 'bg-[var(--color-gold,#B8935F)] text-white shadow-xs border border-[var(--color-gold,#B8935F)]'
                      : 'text-[var(--color-ink,#1A1A1A)] hover:text-[var(--color-gold,#B8935F)] hover:bg-[var(--color-surface,#FFFFFF)]'
                  }`}
                >
                  {PAGES[tab].navTitle}
                </button>
              );
            })}
          </div>
        </div>

        {/* ── Scrollable Body Content ───────────────────────────────── */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-8 space-y-6 sm:space-y-7 bg-[var(--color-base,#FDFCFA)]">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
              className="space-y-6"
            >
              {/* Badge & Category Header */}
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-full bg-[var(--color-cream,#FAF9F5)] text-[var(--color-gold,#B8935F)] flex items-center justify-center shrink-0 border border-[var(--color-gold,#B8935F)]/40 shadow-xs">
                  <IconComponent size={16} />
                </div>
                <span className="px-3 py-1 rounded-full text-[10.5px] font-black bg-[var(--color-cream,#FAF9F5)] text-[var(--color-gold,#B8935F)] border border-[var(--color-gold,#B8935F)]/40 shadow-xs">
                  {current.badge}
                </span>
                <span className="text-xs text-[var(--color-ink-muted,#5A5A5A)] font-semibold hidden sm:inline">
                  • AllBarka Luxury Standards
                </span>
              </div>

              {/* Exact Headline */}
              <div className="space-y-2 text-left">
                <h3 className="text-xl sm:text-2xl lg:text-3xl font-serif font-black text-[var(--color-ink,#1A1A1A)] leading-tight">
                  {current.headline}
                </h3>
                <div className="h-0.5 w-16 bg-[var(--color-gold,#B8935F)] rounded-full" />
              </div>

              {/* Exact Verbatim Content Body */}
              <div className="p-5 sm:p-6 rounded-2xl sm:rounded-3xl bg-[var(--color-surface,#FFFFFF)] border border-[var(--color-gold,#B8935F)]/30 shadow-xs text-left">
                <p className="text-sm sm:text-base text-[var(--color-ink,#1A1A1A)] font-medium leading-relaxed sm:leading-loose">
                  {current.content}
                </p>
              </div>

              {/* Interactive Contact & Concierge Form if on Contact Tab */}
              {activeTab === 'contact' && (
                <div className="pt-2">
                  <BoutiqueContactForm />
                </div>
              )}

              {/* Highlights & Pillars Grid */}
              {activeTab !== 'contact' && (
                <div className="space-y-3 text-left">
                  <h4 className="text-xs font-black text-[var(--color-ink,#1A1A1A)] flex items-center gap-1.5">
                    <Award size={14} className="text-[var(--color-gold,#B8935F)]" />
                    Core Quality Pillars
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {current.highlights.map((highlight, idx) => (
                      <div
                        key={idx}
                        className="p-3.5 sm:p-4 rounded-2xl bg-[var(--color-cream,#FAF9F5)] border border-[var(--color-gold,#B8935F)]/30 flex items-start gap-2.5 shadow-xs"
                      >
                        <CheckCircle2 size={16} className="text-[var(--color-gold,#B8935F)] shrink-0 mt-0.5" />
                        <span className="text-xs font-semibold text-[var(--color-ink,#1A1A1A)] leading-snug">
                          {highlight}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Quote Banner */}
              {current.quote && (
                <div className="p-4 sm:p-5 rounded-2xl bg-[var(--color-surface,#FFFFFF)] text-[var(--color-ink,#1A1A1A)] border border-[var(--color-gold,#B8935F)]/40 flex items-center justify-between gap-4 shadow-xs text-left">
                  <div className="flex items-center gap-3">
                    <div className="w-2 h-10 bg-[var(--color-gold,#B8935F)] rounded-full shrink-0" />
                    <div>
                      <span className="text-[10px] font-black text-[var(--color-gold,#B8935F)] block">
                        The AllBarka Guarantee
                      </span>
                      <p className="font-serif italic font-bold text-sm sm:text-base text-[var(--color-ink,#1A1A1A)]">
                        &ldquo;{current.quote}&rdquo;
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* ── Footer Actions ────────────────────────────────────────── */}
        <div className="px-5 sm:px-8 py-4 bg-[var(--color-cream,#FAF9F5)] border-t border-[var(--color-gold,#B8935F)]/25 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-[var(--color-ink-muted,#5A5A5A)]">
            <ShieldCheck size={16} className="text-[var(--color-gold,#B8935F)]" />
            <span>Authenticated Sourcing & Crop Freshness</span>
          </div>

          <div className="flex items-center gap-2.5 w-full sm:w-auto">
            <a
              href={buildHumanSupportWhatsAppUrl()}
              target="_blank"
              rel="noreferrer"
              className="flex-1 sm:flex-none px-4 py-2.5 rounded-full border border-[var(--color-gold,#B8935F)]/40 bg-[var(--color-surface,#FFFFFF)] text-[var(--color-ink,#1A1A1A)] hover:bg-[var(--color-cream,#FAF9F5)] hover:text-[var(--color-gold,#B8935F)] text-xs font-bold flex items-center justify-center gap-2 transition-all active:scale-95 cursor-pointer shadow-xs"
            >
              <MessageCircle size={15} className="text-[var(--color-gold,#B8935F)]" />
              WhatsApp Help
            </a>

            <button
              onClick={() => {
                onClose();
                if (onExploreProducts) {
                  onExploreProducts();
                } else {
                  const el = document.getElementById('products');
                  el?.scrollIntoView({ behavior: 'smooth' });
                }
              }}
              className="flex-1 sm:flex-none px-5 py-2.5 rounded-full bg-[var(--color-gold,#B8935F)] text-white hover:bg-[var(--color-gold-light,#D4B483)] text-xs font-bold flex items-center justify-center gap-2 transition-all active:scale-95 border border-[var(--color-gold,#B8935F)] shadow-xs cursor-pointer"
            >
              <span>Explore Boutique</span>
              <ArrowRight size={14} />
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
