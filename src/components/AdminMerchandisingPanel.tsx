import { useEffect, useState, useCallback } from 'react';
import { X, CheckCircle2, AlertCircle, Loader2, Sparkles, Send, RefreshCw, Layers, Gift, ArrowUp, ArrowDown, Plus, Trash2 } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { adminRequest } from '../lib/adminClient';
import type { GiftGameSettings, MerchandisingSettings, MerchandisingShowcaseTab } from '../types';
import { useCatalogProducts } from '../contexts/CatalogContext';
import { DEFAULT_GIFT_GAME, DEFAULT_MERCHANDISING } from '../config/merchandising';
import { giftGameVoucherOptions } from '../lib/catalogSchema';
import AdminProductPicker from './AdminProductPicker';

const inputClass = 'w-full min-h-9 rounded-lg border border-[var(--color-border)] bg-[var(--color-base)] px-2.5 py-1.5 text-xs focus-ring';
const slugify = (text: string) => text.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);

interface AdminMerchandisingPanelProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function AdminMerchandisingPanel({ isOpen, onClose }: AdminMerchandisingPanelProps) {
  const { currentUser } = useAuth();
  const products = useCatalogProducts();

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [conflict, setConflict] = useState(false);

  const [settings, setSettings] = useState<MerchandisingSettings>(DEFAULT_MERCHANDISING);
  const [featuredIdsInput, setFeaturedIdsInput] = useState('');
  const [liveRevision, setLiveRevision] = useState<number>(0);
  const [lastSavedSnapshot, setLastSavedSnapshot] = useState<string>('');
  const [newTabName, setNewTabName] = useState('');

  const computeSnapshot = (s: MerchandisingSettings, featuredText: string) => {
    return JSON.stringify({
      featured: featuredText.split(',').map(s => s.trim()).filter(Boolean).join(','),
      categoryVisibility: s.categoryVisibility || {},
      showcaseTabs: s.showcaseTabs || [],
      autoplay: s.autoplay,
      categoryOrder: s.categoryOrder || [],
      giftGame: s.giftGame || DEFAULT_GIFT_GAME,
    });
  };

  const hasUnsavedChanges = lastSavedSnapshot !== '' && computeSnapshot(settings, featuredIdsInput) !== lastSavedSnapshot;

  const fetchSettings = useCallback(() => {
    if (!currentUser) return;
    setLoading(true);
    setError(null);
    setConflict(false);
    adminRequest<{
      settings: MerchandisingSettings;
      draft?: MerchandisingSettings;
      live?: MerchandisingSettings;
      draftRevision?: number;
      liveRevision?: number;
    }>(
      () => currentUser.getIdToken(),
      '/api/admin/merchandising?preview=true'
    )
      .then(res => {
        const draft = res.draft || res.settings;
        if (draft) {
          setSettings(draft);
          const featStr = (draft.featuredProductIds || []).join(', ');
          setFeaturedIdsInput(featStr);
          setLastSavedSnapshot(computeSnapshot(draft, featStr));
          if (typeof res.liveRevision === 'number') {
            setLiveRevision(res.liveRevision);
          } else if (res.live?.revision !== undefined) {
            setLiveRevision(res.live.revision);
          }
        }
      })
      .catch(err => {
        setError(err.message || 'Failed to load merchandising settings.');
      })
      .finally(() => setLoading(false));
  }, [currentUser]);

  useEffect(() => {
    if (isOpen && currentUser) {
      fetchSettings();
    }
  }, [isOpen, currentUser, fetchSettings]);

  if (!isOpen) return null;

  const handleToggleCategory = (categoryKey: string) => {
    setSettings(prev => ({
      ...prev,
      categoryVisibility: {
        ...prev.categoryVisibility,
        [categoryKey]: !prev.categoryVisibility[categoryKey],
      },
    }));
  };

  const updateTab = (tabId: string, patch: Partial<MerchandisingShowcaseTab>) => {
    setSettings(prev => ({
      ...prev,
      showcaseTabs: (prev.showcaseTabs || []).map(tab => (tab.id === tabId ? { ...tab, ...patch } : tab)),
    }));
  };

  const moveTab = (index: number, delta: number) => {
    setSettings(prev => {
      const tabs = [...(prev.showcaseTabs || [])];
      const target = index + delta;
      if (target < 0 || target >= tabs.length) return prev;
      [tabs[index], tabs[target]] = [tabs[target], tabs[index]];
      return { ...prev, showcaseTabs: tabs };
    });
  };

  const removeTab = (tabId: string) => {
    setSettings(prev => ({ ...prev, showcaseTabs: (prev.showcaseTabs || []).filter(tab => tab.id !== tabId) }));
  };

  const addTab = () => {
    const name = newTabName.trim();
    const id = slugify(name);
    if (!id || (settings.showcaseTabs || []).some(tab => tab.id === id)) {
      setError(id ? `A tab with ID "${id}" already exists.` : 'Enter a tab name first.');
      return;
    }
    setError(null);
    setSettings(prev => ({
      ...prev,
      showcaseTabs: [...(prev.showcaseTabs || []), { id, label_en: name, label_ur: '', label_ar: '', destination: '/shop', visible: true, productIds: [] }],
    }));
    setNewTabName('');
  };

  const giftGame: GiftGameSettings = settings.giftGame || DEFAULT_GIFT_GAME;
  const updateGiftGame = (patch: Partial<GiftGameSettings>) => {
    setSettings(prev => ({ ...prev, giftGame: { ...(prev.giftGame || DEFAULT_GIFT_GAME), ...patch } }));
  };
  const voucherOptions = giftGameVoucherOptions();

  const handleSaveDraft = async () => {
    if (!currentUser) return;
    setSaving(true);
    setError(null);
    setSuccess(null);
    setConflict(false);

    const parsedFeatured = featuredIdsInput
      .split(',')
      .map(id => id.trim())
      .filter(id => id.length > 0);

    const payload = {
      ...settings,
      featuredProductIds: parsedFeatured,
      expectedRevision: settings.revision,
    };

    try {
      const res = await adminRequest<{ settings: MerchandisingSettings }>(
        () => currentUser.getIdToken(),
        '/api/admin/merchandising',
        {
          method: 'POST',
          body: payload as Record<string, unknown>,
        }
      );
      setSettings(res.settings);
      setLastSavedSnapshot(computeSnapshot(res.settings, featuredIdsInput));
      setSuccess('Draft merchandising settings saved successfully.');
    } catch (err: any) {
      if (err.status === 409 || err.code === 'CATALOG_REVISION_CONFLICT') {
        setConflict(true);
        setError('Revision Conflict: Merchandising settings were modified by another session. Please reload.');
      } else {
        setError(err.code || err.message || 'Failed to save draft settings.');
      }
    } finally {
      setSaving(false);
    }
  };

  const handlePublish = async () => {
    if (!currentUser) return;
    if (hasUnsavedChanges) {
      setError('Unsaved changes detected. Please save your draft before publishing live.');
      return;
    }
    setPublishing(true);
    setError(null);
    setSuccess(null);
    setConflict(false);

    try {
      const res = await adminRequest<{
        settings: MerchandisingSettings;
        draft: MerchandisingSettings;
        published: MerchandisingSettings;
        draftRevision: number;
        liveRevision: number;
      }>(
        () => currentUser.getIdToken(),
        '/api/admin/merchandising/publish',
        {
          method: 'POST',
          body: {
            expectedDraftRevision: settings.revision,
            expectedLiveRevision: liveRevision,
          },
        }
      );
      // Synchronize the UI with the resulting draft revision
      const newDraft = res.draft || res.settings;
      setSettings(newDraft);
      const featStr = (newDraft.featuredProductIds || []).join(', ');
      setFeaturedIdsInput(featStr);
      setLastSavedSnapshot(computeSnapshot(newDraft, featStr));
      if (typeof res.liveRevision === 'number') {
        setLiveRevision(res.liveRevision);
      }
      setSuccess(`Published live to storefront! (Live Rev ${res.liveRevision}, Draft Rev ${res.draftRevision})`);
    } catch (err: any) {
      if (err.status === 409 || err.code === 'CATALOG_REVISION_CONFLICT') {
        setConflict(true);
        setError('Revision Conflict: Merchandising draft or live settings were modified by another session. Please reload.');
      } else {
        setError(err.code || err.message || 'Failed to publish merchandising settings.');
      }
    } finally {
      setPublishing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm overflow-y-auto">
      <div className="relative w-full max-w-3xl rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 shadow-2xl text-[var(--color-text-primary)] my-8">
        <div className="flex items-center justify-between border-b border-[var(--color-border)] pb-4">
          <div>
            <div className="flex items-center gap-2">
              <Sparkles size={20} className="text-[#c7982f]" />
              <h3 className="font-serif text-2xl font-bold">Store Merchandising & Autoplay</h3>
            </div>
            <p className="text-xs text-[var(--color-text-secondary)] mt-0.5">
              Control showcase tabs, commercial collections, occasions, and carousel timings directly in Firestore.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-[var(--color-text-secondary)] hover:bg-[var(--color-base)] focus-ring"
            aria-label="Close"
          >
            <X size={20} />
          </button>
        </div>

        {conflict && (
          <div className="mt-4 flex items-center justify-between rounded-xl bg-amber-500/10 border border-amber-500/30 p-3 text-xs text-amber-900 dark:text-amber-200">
            <div className="flex items-center gap-2">
              <AlertCircle size={16} className="shrink-0" />
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={fetchSettings}
              className="inline-flex items-center gap-1 rounded bg-amber-600 text-white px-2.5 py-1 text-[11px] font-semibold hover:bg-amber-700"
            >
              <RefreshCw size={12} />
              <span>Reload Latest</span>
            </button>
          </div>
        )}

        {error && !conflict && (
          <div className="mt-4 flex items-center gap-2 rounded-xl bg-red-500/10 border border-red-500/30 p-3 text-xs text-red-600 dark:text-red-400">
            <AlertCircle size={16} className="shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div className="mt-4 flex items-center gap-2 rounded-xl bg-emerald-500/10 border border-emerald-500/30 p-3 text-xs text-emerald-600 dark:text-emerald-400">
            <CheckCircle2 size={16} className="shrink-0" />
            <span>{success}</span>
          </div>
        )}

        {loading ? (
          <div className="py-12 flex flex-col items-center justify-center text-[var(--color-text-secondary)] gap-2">
            <Loader2 size={24} className="animate-spin" />
            <span className="text-xs">Loading merchandising settings...</span>
          </div>
        ) : (
          <div className="mt-5 space-y-5 max-h-[70vh] overflow-y-auto pr-1">
            {/* Featured reserve: homepage showcase tabs (max 3 products each) */}
            <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-base)]/50 p-4 space-y-3">
              <div className="flex items-center gap-2">
                <Layers size={16} className="text-[#c7982f]" />
                <span className="text-xs font-semibold uppercase tracking-wider text-[var(--color-accent-text)]">
                  Featured Reserve (Homepage Showcase Tabs)
                </span>
              </div>
              <p className="text-[11px] text-[var(--color-text-secondary)]">
                Change these with the season. Each tab shows up to 3 products in this order; hidden, inactive or out-of-stock products are skipped and empty tabs are hidden automatically. Save a draft, preview, then publish.
              </p>
              <div className="space-y-3">
                {(settings.showcaseTabs || []).map((tab, index) => (
                  <div key={tab.id} className="space-y-3 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] p-3 text-xs">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold">{tab.label_en || tab.id}</span>
                      <span className="font-mono text-[10px] text-[var(--color-text-secondary)]">{tab.id}</span>
                      <label className="ml-auto flex min-h-9 items-center gap-1.5 font-semibold">
                        <input type="checkbox" checked={tab.visible !== false} onChange={e => updateTab(tab.id, { visible: e.target.checked })} className="accent-[#1e3a2b] dark:accent-[#c7982f]" />
                        Visible
                      </label>
                      <button type="button" onClick={() => moveTab(index, -1)} disabled={index === 0} aria-label={`Move ${tab.label_en} tab up`} className="flex h-9 w-9 items-center justify-center rounded-md hover:bg-[var(--color-base)] disabled:opacity-30"><ArrowUp size={14} /></button>
                      <button type="button" onClick={() => moveTab(index, 1)} disabled={index === (settings.showcaseTabs || []).length - 1} aria-label={`Move ${tab.label_en} tab down`} className="flex h-9 w-9 items-center justify-center rounded-md hover:bg-[var(--color-base)] disabled:opacity-30"><ArrowDown size={14} /></button>
                      <button type="button" onClick={() => { if (window.confirm(`Remove the "${tab.label_en || tab.id}" tab from the draft?`)) removeTab(tab.id); }} aria-label={`Remove ${tab.label_en} tab`} className="flex h-9 w-9 items-center justify-center rounded-md text-red-700 hover:bg-red-500/10 dark:text-red-400"><Trash2 size={14} /></button>
                    </div>
                    <div className="grid gap-2 sm:grid-cols-2">
                      <label className="block"><span className="mb-1 block text-[10px] font-semibold text-[var(--color-text-secondary)]">Tab name (English)</span>
                        <input className={inputClass} value={tab.label_en} onChange={e => updateTab(tab.id, { label_en: e.target.value })} /></label>
                      <label className="block"><span className="mb-1 block text-[10px] font-semibold text-[var(--color-text-secondary)]">Tab name (Urdu)</span>
                        <input dir="rtl" className={inputClass} value={tab.label_ur || ''} onChange={e => updateTab(tab.id, { label_ur: e.target.value })} /></label>
                      <label className="block"><span className="mb-1 block text-[10px] font-semibold text-[var(--color-text-secondary)]">Tab name (Arabic)</span>
                        <input dir="rtl" className={inputClass} value={tab.label_ar || ''} onChange={e => updateTab(tab.id, { label_ar: e.target.value })} /></label>
                      <label className="block"><span className="mb-1 block text-[10px] font-semibold text-[var(--color-text-secondary)]">"View all" link (blank = default)</span>
                        <input className={`${inputClass} font-mono`} value={tab.destination || ''} placeholder="/shop/dry-fruits" onChange={e => updateTab(tab.id, { destination: e.target.value })} /></label>
                    </div>
                    <AdminProductPicker
                      products={products}
                      value={tab.productIds || []}
                      onChange={ids => updateTab(tab.id, { productIds: ids })}
                      max={3}
                      label="Products in this tab"
                    />
                  </div>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <input className={`${inputClass} max-w-xs`} value={newTabName} placeholder="New tab name, e.g. Winter Warmers" onChange={e => setNewTabName(e.target.value)} />
                <button type="button" onClick={addTab} className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[var(--color-border)] px-3 text-xs font-semibold hover:bg-[var(--color-base)]"><Plus size={14} /> Add tab</button>
              </div>
            </div>

            {/* Featured products (used by other featured placements) */}
            <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-base)]/50 p-4">
              <AdminProductPicker
                products={products}
                value={featuredIdsInput.split(',').map(id => id.trim()).filter(Boolean)}
                onChange={ids => setFeaturedIdsInput(ids.join(', '))}
                label="Featured products (other featured placements)"
                hint={`Products loaded in store: ${products.length}.`}
              />
            </div>

            {/* Gift box game (side widget) */}
            <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-base)]/50 p-4 space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <Gift size={16} className="text-[#c7982f]" />
                <span className="text-xs font-semibold uppercase tracking-wider text-[var(--color-accent-text)]">Gift Box Game ("Try your luck")</span>
                <label className="ml-auto flex min-h-9 items-center gap-1.5 text-xs font-semibold">
                  <input type="checkbox" checked={giftGame.enabled} onChange={e => updateGiftGame({ enabled: e.target.checked })} className="accent-[#1e3a2b] dark:accent-[#c7982f]" />
                  Show on store
                </label>
              </div>
              <p className="text-[11px] text-[var(--color-text-secondary)]">
                A small gift box sits at the side of the homepage. The customer picks a budget, opens the box and gets deals that fit it, plus your upsell offers.
              </p>

              <div className="grid gap-2 sm:grid-cols-3">
                <label className="block"><span className="mb-1 block text-[10px] font-semibold text-[var(--color-text-secondary)]">Seasonal title (English, optional)</span>
                  <input className={inputClass} value={giftGame.title_en} placeholder="e.g. Eid luck box" onChange={e => updateGiftGame({ title_en: e.target.value })} /></label>
                <label className="block"><span className="mb-1 block text-[10px] font-semibold text-[var(--color-text-secondary)]">Title (Urdu)</span>
                  <input dir="rtl" className={inputClass} value={giftGame.title_ur} onChange={e => updateGiftGame({ title_ur: e.target.value })} /></label>
                <label className="block"><span className="mb-1 block text-[10px] font-semibold text-[var(--color-text-secondary)]">Title (Arabic)</span>
                  <input dir="rtl" className={inputClass} value={giftGame.title_ar} onChange={e => updateGiftGame({ title_ar: e.target.value })} /></label>
              </div>

              <div className="grid gap-2 sm:grid-cols-2">
                <label className="block"><span className="mb-1 block text-[10px] font-semibold text-[var(--color-text-secondary)]">Budgets in Rs. (1–4, comma-separated)</span>
                  <input className={`${inputClass} font-mono`} defaultValue={giftGame.budgets.join(', ')} key={giftGame.budgets.join(',')}
                    onBlur={e => {
                      const budgets = [...new Set(e.target.value.split(',').map(v => Math.round(Number(v.trim()))).filter(v => Number.isFinite(v) && v >= 100 && v <= 100000))].sort((a, b) => a - b).slice(0, 4);
                      if (budgets.length) updateGiftGame({ budgets });
                    }} /></label>
                <label className="block"><span className="mb-1 block text-[10px] font-semibold text-[var(--color-text-secondary)]">Deals revealed per opening</span>
                  <select className={inputClass} value={giftGame.picksPerOpen} onChange={e => updateGiftGame({ picksPerOpen: Number(e.target.value) })}>
                    {[1, 2, 3].map(n => <option key={n} value={n}>{n}</option>)}
                  </select></label>
              </div>

              <AdminProductPicker
                products={products}
                value={giftGame.dealProductIds}
                onChange={ids => updateGiftGame({ dealProductIds: ids })}
                label="Option 1: deal products in the box"
                preferCategory="deals"
                hint="Set each deal's lower price (and its 'Original price') in the product's Prices & availability editor. The box only reveals products whose cheapest available size fits the chosen budget. Leave empty to use the Deals collection and bundles automatically."
              />

              <div className="space-y-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] p-3">
                <label className="flex min-h-9 items-center gap-2 text-xs font-semibold">
                  <input type="checkbox" checked={giftGame.boxDiscount.enabled} onChange={e => updateGiftGame({ boxDiscount: { ...giftGame.boxDiscount, enabled: e.target.checked } })} className="accent-[#1e3a2b] dark:accent-[#c7982f]" />
                  Option 2: extra discount only for the customer who opened the box
                </label>
                <p className="text-[11px] text-[var(--color-text-secondary)]">The server issues a one-time pass when the box opens. It applies once, to one unit of each revealed deal, and cannot be combined with a promo code or patron reward. Needs the order database (Firestore) to be live.</p>
                <div className="grid gap-2 sm:grid-cols-3">
                  <label className="block"><span className="mb-1 block text-[10px] font-semibold text-[var(--color-text-secondary)]">Discount %</span>
                    <input type="number" min={1} max={50} className={inputClass} value={giftGame.boxDiscount.percent} onChange={e => updateGiftGame({ boxDiscount: { ...giftGame.boxDiscount, percent: Number(e.target.value) } })} /></label>
                  <label className="block"><span className="mb-1 block text-[10px] font-semibold text-[var(--color-text-secondary)]">Max discount per order (Rs., 0 = no cap)</span>
                    <input type="number" min={0} max={100000} className={inputClass} value={giftGame.boxDiscount.maxDiscount} onChange={e => updateGiftGame({ boxDiscount: { ...giftGame.boxDiscount, maxDiscount: Number(e.target.value) } })} /></label>
                  <label className="block"><span className="mb-1 block text-[10px] font-semibold text-[var(--color-text-secondary)]">Pass valid for (hours)</span>
                    <input type="number" min={1} max={168} className={inputClass} value={giftGame.boxDiscount.validHours} onChange={e => updateGiftGame({ boxDiscount: { ...giftGame.boxDiscount, validHours: Number(e.target.value) } })} /></label>
                </div>
              </div>

              <div className="space-y-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] p-3">
                <span className="block text-xs font-semibold">Option 3: upselling inside the box</span>
                <label className="flex min-h-9 items-center gap-2 text-xs">
                  <input type="checkbox" checked={giftGame.upsell.freeDeliveryNudge} onChange={e => updateGiftGame({ upsell: { ...giftGame.upsell, freeDeliveryNudge: e.target.checked } })} className="accent-[#1e3a2b] dark:accent-[#c7982f]" />
                  Show "add Rs. X more for free Lahore delivery" (uses the Rs. 3,000 rule)
                </label>
                <label className="flex min-h-9 items-center gap-2 text-xs">
                  <input type="checkbox" checked={giftGame.upsell.bundleButton} onChange={e => updateGiftGame({ upsell: { ...giftGame.upsell, bundleButton: e.target.checked } })} className="accent-[#1e3a2b] dark:accent-[#c7982f]" />
                  Show an "Add all to bag" button
                </label>
                <label className="block"><span className="mb-1 block text-[10px] font-semibold text-[var(--color-text-secondary)]">Voucher to reveal (existing active codes only)</span>
                  <select className={inputClass} value={giftGame.upsell.voucherCode || ''} onChange={e => updateGiftGame({ upsell: { ...giftGame.upsell, voucherCode: e.target.value || null } })}>
                    <option value="">No voucher</option>
                    {voucherOptions.map(option => (
                      <option key={option.code} value={option.code}>
                        {option.code} · {option.type}{option.value ? ` ${option.value}${option.type === 'percent' ? '%' : ''}` : ''}{option.minOrder ? ` · min Rs. ${option.minOrder}` : ''}
                      </option>
                    ))}
                  </select></label>
              </div>
            </div>

            {/* Category Visibility */}
            <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-base)]/50 p-4">
              <span className="block text-xs font-semibold uppercase tracking-wider text-[var(--color-accent-text)] mb-2">
                Category Visibility (Active Storefront Tabs)
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {Object.entries(settings.categoryVisibility).map(([catKey, isVisible]) => (
                  <label
                    key={catKey}
                    className={`flex items-center gap-2 rounded-lg border p-2 text-xs cursor-pointer select-none transition-colors ${
                      isVisible
                        ? 'border-[#1e3a2b] bg-[#1e3a2b]/10 dark:border-[#c7982f] dark:bg-[#c7982f]/10 font-semibold'
                        : 'border-[var(--color-border)] bg-[var(--color-base)] text-[var(--color-text-secondary)]'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={isVisible}
                      onChange={() => handleToggleCategory(catKey)}
                      className="rounded accent-[#1e3a2b] dark:accent-[#c7982f]"
                    />
                    <span>{catKey}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Autoplay Timings (Rule D5) */}
            <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-base)]/50 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-[var(--color-accent-text)]">
                  Autoplay & Motion Control (Rule D5)
                </span>
                <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settings.autoplay?.enabled ?? true}
                    onChange={e => setSettings(prev => ({
                      ...prev,
                      autoplay: { ...prev.autoplay, enabled: e.target.checked }
                    }))}
                    className="rounded accent-[#c7982f]"
                  />
                  <span>Autoplay Enabled</span>
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[var(--color-text-secondary)] mb-1">
                    Rotation Interval (ms) [Default: 6000ms]
                  </label>
                  <input
                    type="number"
                    min={1000}
                    max={60000}
                    step={500}
                    value={settings.autoplay?.intervalMs || settings.autoplayDurationMs || 6000}
                    onChange={e => {
                      const val = Number(e.target.value);
                      setSettings(prev => ({
                        ...prev,
                        autoplayDurationMs: val,
                        autoplay: { ...prev.autoplay, intervalMs: val },
                      }));
                    }}
                    className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-sm focus-ring font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[var(--color-text-secondary)] mb-1">
                    Resume Delay on Interaction (ms) [Default: 3000ms]
                  </label>
                  <input
                    type="number"
                    min={500}
                    max={30000}
                    step={500}
                    value={settings.autoplay?.resumeDelayMs || settings.autoplayResumeDelayMs || 3000}
                    onChange={e => {
                      const val = Number(e.target.value);
                      setSettings(prev => ({
                        ...prev,
                        autoplayResumeDelayMs: val,
                        autoplay: { ...prev.autoplay, resumeDelayMs: val },
                      }));
                    }}
                    className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-sm focus-ring font-mono"
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between text-xs text-[var(--color-text-secondary)] pt-2 border-t border-[var(--color-border)]">
              <div className="flex items-center gap-2">
                <span>Draft Rev: #{settings.revision} | Live Rev: #{liveRevision}</span>
                {hasUnsavedChanges && (
                  <span className="rounded bg-amber-500/10 border border-amber-500/30 px-2 py-0.5 text-[10px] font-semibold text-amber-600 dark:text-amber-400">
                    Unsaved draft edits
                  </span>
                )}
              </div>
              <span>Last updated: {new Date(settings.updatedAt).toLocaleTimeString()}</span>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-[var(--color-border)] px-4 py-2 text-xs font-semibold focus-ring"
              >
                Close
              </button>
              <button
                type="button"
                onClick={handleSaveDraft}
                disabled={saving || publishing}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-base)] px-4 py-2 text-xs font-semibold hover:bg-[var(--color-border)]/50 focus-ring disabled:opacity-50"
              >
                {saving && <Loader2 size={14} className="animate-spin" />}
                <span>Save Draft (Preview)</span>
              </button>
              <button
                type="button"
                onClick={handlePublish}
                disabled={saving || publishing || hasUnsavedChanges}
                title={hasUnsavedChanges ? "Please save draft before publishing live" : undefined}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#1e3a2b] text-[#fff8e9] dark:bg-[#c7982f] dark:text-[#1e3a2b] px-4 py-2 text-xs font-semibold hover:opacity-90 focus-ring disabled:opacity-50"
              >
                {publishing ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
                <span>Publish Live to Store</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
