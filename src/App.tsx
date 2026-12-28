import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ROOMS } from '../shared/rooms.mjs';
import { RUGS, STORE_INFO } from '../shared/rugs.mjs';
import { ARTICLES, CURATOR_LETTER, DYE_ATLAS, MOTIF_LEXICON } from '../shared/articles.mjs';
import type {
  BlogArticle,
  CuratorLetter,
  DyeEntry,
  Locale,
  MotifLexiconEntry,
  RoomItem,
  RugItem,
  TourMode,
  ViewTab,
} from './types';
import { tLocale } from './i18n';
import { Gallery3D } from './components/Gallery3D';
import { RugStudioModal } from './components/RugStudioModal';
import { RoomsDirectory } from './components/RoomsDirectory';
import { MagazineView } from './components/MagazineView';

function resolveCurrentScheme(): 'light' | 'dark' {
  const meta = document.querySelector('meta[name="color-scheme"]')?.getAttribute('content');
  if (meta === 'light' || meta === 'dark') return meta;
  return 'dark'; // Option A default: rich historic han Night Tour
}

function applyScheme(scheme: 'light' | 'dark'): TourMode {
  const meta = document.querySelector('meta[name="color-scheme"]');
  if (meta) {
    meta.setAttribute('content', scheme);
  }
  const tour: TourMode = scheme === 'dark' ? 'night' : 'day';
  document.documentElement.dataset.tour = tour;
  return tour;
}

export function App() {
  const [locale, setLocale] = useState<Locale>(() => {
    try {
      const saved = localStorage.getItem('enjoy-locale');
      return saved === 'en' ? 'en' : 'tr';
    } catch {
      return 'tr';
    }
  });
  const [tourMode, setTourMode] = useState<TourMode>(() =>
    resolveCurrentScheme() === 'dark' ? 'night' : 'day'
  );
  const [view, setView] = useState<ViewTab>('gallery');
  const [activeRoomId, setActiveRoomId] = useState<string>((ROOMS as RoomItem[])[0].id);
  const [activeRugId, setActiveRugId] = useState<string | null>(null);
  const [focusRugId, setFocusRugId] = useState<string | null>(null);
  const [isMobileViewport, setIsMobileViewport] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(max-width: 768px)').matches
  );
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [contactOpen, setContactOpen] = useState(false);
  const mobileMenuRef = useRef<HTMLDivElement>(null);
  const contactPopoverRef = useRef<HTMLDivElement>(null);

  const rooms = ROOMS as RoomItem[];
  const rugs = RUGS as RugItem[];
  const articles = ARTICLES as BlogArticle[];
  const curatorLetter = CURATOR_LETTER as CuratorLetter;
  const dyeAtlas = DYE_ATLAS as DyeEntry[];
  const motifLexicon = MOTIF_LEXICON as MotifLexiconEntry[];
  const t = tLocale(locale);

  useEffect(() => {
    document.documentElement.lang = locale;
    try {
      localStorage.setItem('enjoy-locale', locale);
    } catch {
      // ignore storage errors
    }
  }, [locale]);

  useEffect(() => {
    // Sync explicit color-scheme changes across tabs
    const onStorage = (e: StorageEvent) => {
      if (e.key === 'color-scheme') {
        const val = e.newValue === 'light' || e.newValue === 'dark' ? e.newValue : 'dark';
        setTourMode(applyScheme(val));
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  // Conditional Popover polyfill only when unsupported
  useEffect(() => {
    if (!Object.hasOwn(HTMLElement.prototype, 'popover')) {
      const polyfillUrl = 'https://unpkg.com/@oddbird/popover-polyfill@latest/dist/popover.min.js';
      void import(/* @vite-ignore */ polyfillUrl);
    }
  }, []);

  useLayoutEffect(() => {
    const menuEl = mobileMenuRef.current;
    if (!menuEl) return;

    const mql = window.matchMedia('(max-width: 768px)');
    const syncPopoverMode = () => {
      setIsMobileViewport(mql.matches);
      if (mql.matches) {
        if (!menuEl.hasAttribute('popover')) {
          menuEl.setAttribute('popover', 'auto');
        }
      } else {
        if (menuEl.matches(':popover-open') && typeof menuEl.hidePopover === 'function') {
          menuEl.hidePopover();
        }
        menuEl.removeAttribute('popover');
        setMobileMenuOpen(false);
      }
    };

    syncPopoverMode();
    mql.addEventListener('change', syncPopoverMode);
    return () => mql.removeEventListener('change', syncPopoverMode);
  }, []);

  useEffect(() => {
    const menuEl = mobileMenuRef.current;
    const contactEl = contactPopoverRef.current;
    const onMenuToggle = (e: Event) => {
      const state = (e as Event & { newState?: string }).newState;
      setMobileMenuOpen(state ? state === 'open' : Boolean(menuEl?.matches(':popover-open')));
    };
    const onContactToggle = (e: Event) => {
      const state = (e as Event & { newState?: string }).newState;
      setContactOpen(state ? state === 'open' : Boolean(contactEl?.matches(':popover-open')));
    };
    menuEl?.addEventListener('toggle', onMenuToggle);
    contactEl?.addEventListener('toggle', onContactToggle);
    return () => {
      menuEl?.removeEventListener('toggle', onMenuToggle);
      contactEl?.removeEventListener('toggle', onContactToggle);
    };
  }, []);

  const closeMobileMenu = useCallback(() => {
    const menuEl = mobileMenuRef.current;
    if (menuEl && menuEl.matches(':popover-open') && typeof menuEl.hidePopover === 'function') {
      menuEl.hidePopover();
    }
  }, []);

  const handleMobileContactClick = useCallback(() => {
    closeMobileMenu();
    const contactEl = contactPopoverRef.current;
    if (contactEl && typeof contactEl.showPopover === 'function') {
      contactEl.showPopover();
    }
  }, [closeMobileMenu]);

  // Modern Web Guidance two-state toggle semantics: Gece Turu (default) <-> Gündüz Turu
  const toggleTourMode = useCallback(() => {
    const currentlyDark = resolveCurrentScheme() === 'dark';
    const target: 'light' | 'dark' = currentlyDark ? 'light' : 'dark';
    try {
      localStorage.setItem('color-scheme', target);
    } catch {
      // ignore storage errors
    }
    setTourMode(applyScheme(target));
  }, []);

  const handleEnterRoom = useCallback((roomId: string) => {
    setFocusRugId(null);
    setActiveRugId(null);
    setActiveRoomId(roomId);
    setView('gallery');
    window.scrollTo({ top: 0 });
  }, []);

  const handleVisitInGallery = useCallback(
    (rugId: string) => {
      const rug = rugs.find((r) => r.id === rugId);
      setActiveRugId(null);
      if (rug) setActiveRoomId(rug.roomId);
      setView('gallery');
      setFocusRugId(rugId);
      window.scrollTo({ top: 0 });
    },
    [rugs]
  );

  const handleInspectRug = useCallback((rugId: string) => {
    setActiveRugId(rugId);
  }, []);

  const activeRug = rugs.find((r) => r.id === activeRugId) ?? null;

  return (
    <div className="app-shell">
      <header className="museum-header">
        <button
          type="button"
          className="brand-mark"
          onClick={() => {
            setView('gallery');
            closeMobileMenu();
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        >
          <span className="brand-wordmark">Enjoy Istanbul</span>
          <span className="brand-sub">{t.brandSub}</span>
        </button>

        <button
          type="button"
          className="menu-toggle"
          aria-label={mobileMenuOpen ? t.closeMenu : t.openMenu}
          aria-expanded={mobileMenuOpen}
          aria-controls="mobile-nav-menu"
          {...({
            popovertarget: 'mobile-nav-menu',
            popovertargetaction: 'toggle',
          } as Record<string, string>)}
        >
          {mobileMenuOpen ? (
            <svg
              className="menu-toggle-icon"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              aria-hidden="true"
            >
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          ) : (
            <svg
              className="menu-toggle-icon"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              aria-hidden="true"
            >
              <path d="M4 7h16M4 12h16M4 17h16" />
            </svg>
          )}
        </button>

        <div id="mobile-nav-menu" ref={mobileMenuRef} className="header-menu">
          <nav className="header-nav" aria-label="Main navigation">
            <button
              type="button"
              className="nav-link"
              aria-current={view === 'gallery' ? 'page' : undefined}
              onClick={() => {
                setView('gallery');
                closeMobileMenu();
              }}
            >
              {t.navGallery}
            </button>
            <button
              type="button"
              className="nav-link"
              aria-current={view === 'rooms' ? 'page' : undefined}
              onClick={() => {
                setView('rooms');
                closeMobileMenu();
                window.scrollTo({ top: 0 });
              }}
            >
              {t.navRooms}
            </button>
            <button
              type="button"
              className="nav-link"
              aria-current={view === 'magazine' ? 'page' : undefined}
              onClick={() => {
                setView('magazine');
                closeMobileMenu();
                window.scrollTo({ top: 0 });
              }}
            >
              {t.navMagazine}
            </button>
          </nav>

          <div className="header-controls">
            <button
              type="button"
              className="tour-toggle"
              onClick={toggleTourMode}
              aria-label={tourMode === 'day' ? t.switchToNight : t.switchToDay}
              title={tourMode === 'day' ? t.switchToNight : t.switchToDay}
            >
              {tourMode === 'day' ? (
                <svg
                  className="tour-icon"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  aria-hidden="true"
                >
                  <circle cx="12" cy="12" r="4.5" />
                  <path d="M12 2v2.2M12 19.8V22M4.9 4.9l1.6 1.6M17.5 17.5l1.6 1.6M2 12h2.2M19.8 12H22M4.9 19.1l1.6-1.6M17.5 6.5l1.6-1.6" />
                </svg>
              ) : (
                <svg
                  className="tour-icon"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  aria-hidden="true"
                >
                  <path d="M20.5 14.5A8.5 8.5 0 1 1 9.5 3.5a7 7 0 0 0 11 11z" />
                </svg>
              )}
              <span className="tour-label">{tourMode === 'day' ? t.tourDay : t.tourNight}</span>
            </button>

            <div className="locale-toggle" role="group" aria-label="Language">
              <button
                type="button"
                className="locale-btn"
                aria-pressed={locale === 'tr'}
                onClick={() => setLocale('tr')}
              >
                TR
              </button>
              <button
                type="button"
                className="locale-btn"
                aria-pressed={locale === 'en'}
                onClick={() => setLocale('en')}
              >
                EN
              </button>
            </div>

            <button
              type="button"
              className="contact-pill"
              aria-controls="sirkeci-contact"
              aria-expanded={contactOpen}
              {...(isMobileViewport
                ? { onClick: handleMobileContactClick }
                : ({ popovertarget: 'sirkeci-contact' } as Record<string, string>))}
            >
              {t.contactButton}
            </button>
          </div>
        </div>
      </header>

      <div
        id="sirkeci-contact"
        ref={contactPopoverRef}
        className="contact-popover"
        {...({ popover: 'auto' } as Record<string, string>)}
      >
        <h2>{t.contactTitle}</h2>
        <p>{t.contactDesc}</p>
        <div className="contact-detail-list">
          <span>{STORE_INFO.owner}</span>
          <span>{STORE_INFO.address}</span>
          <a href={`mailto:${STORE_INFO.email}`}>{STORE_INFO.email}</a>
          <span>{STORE_INFO.whatsappDisplay}</span>
        </div>
        <div className="contact-actions">
          <a
            href={`https://wa.me/${STORE_INFO.whatsappNumber}`}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-primary-brass"
          >
            {t.escalateWhatsApp} ↗
          </a>
          <a
            href={STORE_INFO.website}
            target="_blank"
            rel="noopener noreferrer"
            className="escalate-btn"
          >
            enjoyistanbul.com ↗
          </a>
        </div>
      </div>

      <main style={{ flex: 1 }}>
        {view === 'gallery' && (
          <Gallery3D
            rooms={rooms}
            activeRoomId={activeRoomId}
            onChangeRoom={setActiveRoomId}
            rugs={rugs}
            locale={locale}
            tourMode={tourMode}
            focusRugId={focusRugId}
            paused={Boolean(activeRugId)}
            onFocusHandled={() => setFocusRugId(null)}
            onInspectRug={handleInspectRug}
          />
        )}

        {view === 'rooms' && (
          <RoomsDirectory
            rooms={rooms}
            rugs={rugs}
            locale={locale}
            onEnterRoom={handleEnterRoom}
            onVisitInGallery={handleVisitInGallery}
            onInspectRug={handleInspectRug}
          />
        )}

        {view === 'magazine' && (
          <MagazineView
            articles={articles}
            curatorLetter={curatorLetter}
            dyeAtlas={dyeAtlas}
            motifLexicon={motifLexicon}
            rugs={rugs}
            locale={locale}
            onVisitInGallery={handleVisitInGallery}
            onInspectRug={handleInspectRug}
          />
        )}
      </main>

      {view !== 'gallery' && (
        <footer className="museum-footer">
          <div className="footer-inner">
            <div>
              <div className="footer-brand">Enjoy Istanbul</div>
              <p className="footer-meta">
                {STORE_INFO.owner} · {STORE_INFO.address}
                <br />
                {STORE_INFO.whatsappDisplay} · {STORE_INFO.email} · © 2026 {t.footerRights}
              </p>
            </div>
            <div className="footer-links">
              <a href={STORE_INFO.website} target="_blank" rel="noopener noreferrer">
                enjoyistanbul.com ↗
              </a>
              <a
                href={`https://wa.me/${STORE_INFO.whatsappNumber}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                WhatsApp ↗
              </a>
              <a href={`mailto:${STORE_INFO.email}`}>{STORE_INFO.email}</a>
            </div>
          </div>
        </footer>
      )}

      <RugStudioModal
        rug={activeRug}
        allRugs={rugs}
        locale={locale}
        tourMode={tourMode}
        onClose={() => setActiveRugId(null)}
        onSelectRug={handleInspectRug}
      />
    </div>
  );
}
