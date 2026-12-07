import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Gift, Home, Menu, ShoppingBag, Store, X } from 'lucide-react';
import { useLanguage, type LanguageCode } from '../contexts/LanguageContext';
import { useCart } from '../contexts/CartContext';
import { buildHumanSupportWhatsAppUrl } from '../config/contacts';
import { acquireScrollLock } from '../utils/scrollLock';
import { awardCopy } from './awardCopy';
import { ap } from './paths';

const LANGS: Array<{ code: LanguageCode; label: string }> = [
  { code: 'en', label: 'EN' },
  { code: 'ur', label: 'اردو' },
  { code: 'ar', label: 'عربي' },
];

function LanguageSwitch() {
  const { language, setLanguage } = useLanguage();
  const copy = awardCopy(language).nav;
  return (
    <div className="ab-lang" role="group" aria-label={copy.language}>
      {LANGS.map(l => (
        <button key={l.code} type="button" aria-pressed={language === l.code} onClick={() => setLanguage(l.code)} lang={l.code}>{l.label}</button>
      ))}
    </div>
  );
}

interface ChromeProps { onOpenAtelier: () => void; onOpenBag: () => void }
interface HeaderProps extends ChromeProps { tone?: 'light' | 'dark' }

export function AwardHeader({ onOpenAtelier, onOpenBag, tone = 'light' }: HeaderProps) {
  const { language } = useLanguage();
  const copy = awardCopy(language).nav;
  const { totalItemsCount } = useCart();
  const [hidden, setHidden] = useState(false);
  const [solid, setSolid] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    let last = window.scrollY;
    let frame = 0;
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const y = window.scrollY;
        setSolid(y > 40);
        setHidden(y > last && y > 160);
        last = y;
      });
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => { cancelAnimationFrame(frame); window.removeEventListener('scroll', onScroll); };
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const release = acquireScrollLock();
    closeButton.current?.focus();
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') setMenuOpen(false); };
    document.addEventListener('keydown', onKey);
    return () => { release(); document.removeEventListener('keydown', onKey); menuButton.current?.focus(); };
  }, [menuOpen]);

  const close = () => setMenuOpen(false);
  const links = [
    { key: 'shop', node: <Link to={ap('/shop')} onClick={close}>{copy.shop}</Link> },
    { key: 'atelier', node: <button type="button" onClick={() => { close(); onOpenAtelier(); }}>{copy.atelier}</button> },
    { key: 'occasions', node: <Link to="/occasions" onClick={close}>{copy.occasions}</Link> },
    { key: 'story', node: <Link to="/story" onClick={close}>{copy.story}</Link> },
  ];

  return (
    <>
      <header className="ab-header" data-tone={tone} data-hidden={hidden && !menuOpen ? 'true' : 'false'} data-solid={solid ? 'true' : 'false'}>
        <Link to={ap('/')} className="ab-brand" aria-label="AllBarka">
          <span className="ab-brand__word">AllBarka</span>
          <span className="ab-badge">{copy.preview}</span>
        </Link>
        <nav className="ab-nav" aria-label="AllBarka">
          {links.map(l => <React.Fragment key={l.key}>{l.node}</React.Fragment>)}
        </nav>
        <div className="ab-tools">
          <LanguageSwitch />
          <button type="button" className="ab-icon" onClick={onOpenBag} aria-label={`${copy.bag} (${totalItemsCount})`}>
            <ShoppingBag size={18} strokeWidth={1.6} aria-hidden="true" />
            {totalItemsCount > 0 && <span className="ab-count" aria-hidden="true">{totalItemsCount}</span>}
          </button>
          <button ref={menuButton} type="button" className="ab-icon ab-menu-btn" onClick={() => setMenuOpen(true)} aria-label={copy.menu} aria-expanded={menuOpen} aria-controls="ab-menu">
            <Menu size={18} strokeWidth={1.6} aria-hidden="true" />
          </button>
        </div>
      </header>
      {menuOpen && (
        <div id="ab-menu" className="ab-menu" role="dialog" aria-modal="true" aria-label={copy.menu}>
          <button ref={closeButton} type="button" className="ab-icon ab-menu__close" onClick={close} aria-label={copy.close}><X size={18} aria-hidden="true" /></button>
          <ul className="ab-menu__links">
            <li style={{ '--i': 0 } as React.CSSProperties}><Link to={ap('/')} onClick={close}>{copy.home}</Link></li>
            {links.map((l, i) => <li key={l.key} style={{ '--i': i + 1 } as React.CSSProperties}>{l.node}</li>)}
          </ul>
          <div className="ab-menu__foot">
            <LanguageSwitch />
            <a className="ab-link" href={buildHumanSupportWhatsAppUrl()} target="_blank" rel="noopener noreferrer">{awardCopy(language).footer.whatsapp}</a>
            <Link className="ab-link" to="/" onClick={close}>{copy.liveSite}</Link>
          </div>
        </div>
      )}
    </>
  );
}

export function AwardDock({ onOpenAtelier, onOpenBag }: ChromeProps) {
  const { language } = useLanguage();
  const copy = awardCopy(language).nav;
  const { totalItemsCount } = useCart();
  const { pathname } = useLocation();
  return (
    <nav className="ab-dock" aria-label={copy.menu}>
      <Link to={ap('/')} aria-current={pathname === ap('/') ? 'page' : undefined}><Home size={20} strokeWidth={1.5} aria-hidden="true" />{copy.home}</Link>
      <Link to={ap('/shop')} aria-current={pathname.startsWith(ap('/shop')) ? 'page' : undefined}><Store size={20} strokeWidth={1.5} aria-hidden="true" />{copy.shop}</Link>
      <button type="button" onClick={onOpenAtelier}><Gift size={20} strokeWidth={1.5} aria-hidden="true" />{copy.atelier}</button>
      <button type="button" onClick={onOpenBag} aria-label={`${copy.bag} (${totalItemsCount})`}>
        <ShoppingBag size={20} strokeWidth={1.5} aria-hidden="true" />{copy.bag}
        {totalItemsCount > 0 && <span className="ab-count" aria-hidden="true">{totalItemsCount}</span>}
      </button>
    </nav>
  );
}

export function AwardFooter({ onOpenAtelier }: Pick<ChromeProps, 'onOpenAtelier'>) {
  const { language } = useLanguage();
  const copy = awardCopy(language).footer;
  const year = new Date().getFullYear();
  return (
    <footer className="ab-footer">
      <div className="ab-footer__cols">
        <div className="ab-footer__intro">
          <p className="ab-footer__tag">{copy.tagline}</p>
          <a className="ab-btn" href={buildHumanSupportWhatsAppUrl()} target="_blank" rel="noopener noreferrer" style={{ justifySelf: 'start' }}>{copy.whatsapp}</a>
        </div>
        <div>
          <h2>{copy.shop}</h2>
          <ul>
            <li><Link to={ap('/shop')}>{copy.all}</Link></li>
            <li><Link to={ap('/shop/dry-fruits')}>{copy.nuts}</Link></li>
            <li><Link to="/gifting">{copy.gifts}</Link></li>
            <li><button type="button" onClick={onOpenAtelier}>{awardCopy(language).nav.atelier}</button></li>
          </ul>
        </div>
        <div>
          <h2>{copy.help}</h2>
          <ul>
            <li><Link to="/faq">{copy.faq}</Link></li>
            <li><Link to="/policies/shipping">{copy.shipping}</Link></li>
            <li><Link to="/track">{copy.track}</Link></li>
            <li><Link to="/contact">{copy.contact}</Link></li>
          </ul>
        </div>
        <div>
          <h2>{copy.house}</h2>
          <ul>
            <li><Link to="/story">{copy.story}</Link></li>
            <li><Link to="/journal">{copy.journal}</Link></li>
            <li><Link to="/occasions">{copy.occasions}</Link></li>
          </ul>
        </div>
      </div>
      <p className="ab-footer__word" aria-hidden="true">AllBarka</p>
      <div className="ab-footer__base">
        <span>© {year} AllBarka, Lahore. {copy.rights}</span>
        <Link to="/policies/privacy">Privacy</Link>
      </div>
    </footer>
  );
}
