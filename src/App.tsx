import { useCallback, useEffect, useState } from 'react';
import { RUGS, STORE_INFO } from '../shared/rugs.mjs';
import { ARTICLES } from '../shared/articles.mjs';
import type { BlogArticle, Locale, RugItem, TourMode, ViewTab } from './types';
import { tLocale } from './i18n';
import { Gallery3D } from './components/Gallery3D';
import { RugStudioModal } from './components/RugStudioModal';
import { CollectionGrid } from './components/CollectionGrid';
import { BlogView } from './components/BlogView';

function resolveCurrentScheme(): 'light' | 'dark' {
  const meta = document.querySelector('meta[name="color-scheme"]')?.getAttribute('content');
  if (meta === 'light' || meta === 'dark') return meta;
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function applyScheme(scheme: 'light' | 'dark' | null): TourMode {
  const meta = document.querySelector('meta[name="color-scheme"]');
  if (meta) {
    meta.setAttribute('content', scheme ?? 'light dark');
  }
  const resolved = scheme ?? (window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  const tour: TourMode = resolved === 'dark' ? 'night' : 'day';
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
  const [activeRugId, setActiveRugId] = useState<string | null>(null);
  const [focusRugId, setFocusRugId] = useState<string | null>(null);

  const rugs = RUGS as RugItem[];
  const articles = ARTICLES as BlogArticle[];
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
    // Sync color-scheme changes across browser tabs & OS changes when following system
    const onStorage = (e: StorageEvent) => {
      if (e.key === 'color-scheme') {
        const val = e.newValue === 'light' || e.newValue === 'dark' ? e.newValue : null;
        setTourMode(applyScheme(val));
      }
    };
    const mq = window.matchMedia?.('(prefers-color-scheme: dark)');
    const onMedia = () => {
      const metaVal = document.querySelector('meta[name="color-scheme"]')?.getAttribute('content');
      if (metaVal === 'light dark') {
        setTourMode(applyScheme(null));
      }
    };
    window.addEventListener('storage', onStorage);
    mq?.addEventListener?.('change', onMedia);
    return () => {
      window.removeEventListener('storage', onStorage);
      mq?.removeEventListener?.('change', onMedia);
    };
  }, []);

  // Conditional Popover polyfill only when unsupported
  useEffect(() => {
    if (!Object.hasOwn(HTMLElement.prototype, 'popover')) {
      const polyfillUrl = 'https://unpkg.com/@oddbird/popover-polyfill@latest/dist/popover.min.js';
      void import(/* @vite-ignore */ polyfillUrl);
    }
  }, []);

  // Modern Web Guidance two-state toggle semantics: Day Tour / Night Tour
  const toggleTourMode = useCallback(() => {
    const currentlyDark = resolveCurrentScheme() === 'dark';
    const target: 'light' | 'dark' = currentlyDark ? 'light' : 'dark';
    const sysPref: 'light' | 'dark' = window.matchMedia?.('(prefers-color-scheme: dark)').matches
      ? 'dark'
      : 'light';

    try {
      if (target === sysPref) {
        localStorage.removeItem('color-scheme');
        setTourMode(applyScheme(null));
      } else {
        localStorage.setItem('color-scheme', target);
        setTourMode(applyScheme(target));
      }
    } catch {
      setTourMode(applyScheme(target));
    }
  }, []);

  const handleVisitInGallery = useCallback((rugId: string) => {
    setActiveRugId(null);
    setView('gallery');
    setFocusRugId(rugId);
  }, []);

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
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        >
          <span className="brand-wordmark">Enjoy Istanbul</span>
          <span className="brand-sub">{t.brandSub}</span>
        </button>

        <nav className="header-nav" aria-label="Main navigation">
          <button
            type="button"
            className="nav-link"
            aria-current={view === 'gallery' ? 'page' : undefined}
            onClick={() => setView('gallery')}
          >
            {t.navGallery}
          </button>
          <button
            type="button"
            className="nav-link"
            aria-current={view === 'collection' ? 'page' : undefined}
            onClick={() => {
              setView('collection');
              window.scrollTo({ top: 0 });
            }}
          >
            {t.navCollection}
          </button>
          <button
            type="button"
            className="nav-link"
            aria-current={view === 'blog' ? 'page' : undefined}
            onClick={() => {
              setView('blog');
              window.scrollTo({ top: 0 });
            }}
          >
            {t.navBlog}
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
              <svg className="tour-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
                <circle cx="12" cy="12" r="4.5" />
                <path d="M12 2v2.2M12 19.8V22M4.9 4.9l1.6 1.6M17.5 17.5l1.6 1.6M2 12h2.2M19.8 12H22M4.9 19.1l1.6-1.6M17.5 6.5l1.6-1.6" />
              </svg>
            ) : (
              <svg className="tour-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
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
            {...({ popovertarget: 'sirkeci-contact' } as Record<string, string>)}
          >
            {t.contactButton}
          </button>
        </div>
      </header>

      <div
        id="sirkeci-contact"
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
            rugs={rugs}
            locale={locale}
            tourMode={tourMode}
            focusRugId={focusRugId}
            paused={Boolean(activeRugId)}
            onFocusHandled={() => setFocusRugId(null)}
            onInspectRug={handleInspectRug}
          />
        )}

        {view === 'collection' && (
          <CollectionGrid
            rugs={rugs}
            locale={locale}
            onVisitInGallery={handleVisitInGallery}
            onInspectRug={handleInspectRug}
          />
        )}

        {view === 'blog' && (
          <BlogView
            articles={articles}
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
