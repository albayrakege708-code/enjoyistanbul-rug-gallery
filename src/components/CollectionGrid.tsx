import { useState } from 'react';
import type { Locale, RugItem } from '../types';
import { tLocale } from '../i18n';

interface Props {
  rugs: RugItem[];
  locale: Locale;
  onVisitInGallery: (rugId: string) => void;
  onInspectRug: (rugId: string) => void;
}

export function CollectionGrid({ rugs, locale, onVisitInGallery, onInspectRug }: Props) {
  const t = tLocale(locale);
  const [filter, setFilter] = useState<'all' | 'carpet' | 'kilim'>('all');

  const visible = filter === 'all' ? rugs : rugs.filter((r) => r.category === filter);

  return (
    <section className="page-section">
      <div className="page-hero">
        <p className="page-eyebrow">{t.galleryWelcome}</p>
        <h1 className="page-title">{t.collectionTitle}</h1>
        <p className="page-lead">{t.collectionLead}</p>
      </div>

      <div className="filter-row" role="group" aria-label="Category filter">
        <button
          type="button"
          className="filter-tab"
          aria-pressed={filter === 'all'}
          onClick={() => setFilter('all')}
        >
          {t.filterAll}
        </button>
        <button
          type="button"
          className="filter-tab"
          aria-pressed={filter === 'carpet'}
          onClick={() => setFilter('carpet')}
        >
          {t.filterCarpet}
        </button>
        <button
          type="button"
          className="filter-tab"
          aria-pressed={filter === 'kilim'}
          onClick={() => setFilter('kilim')}
        >
          {t.filterKilim}
        </button>
      </div>

      <div className="collection-grid">
        {visible.map((rug) => (
          <article key={rug.id} className="catalog-card">
            <button
              type="button"
              className="catalog-img-btn"
              onClick={() => onInspectRug(rug.id)}
              aria-label={`${t.openStudio}: ${rug.title[locale]}`}
            >
              <img src={rug.image} alt={rug.title[locale]} loading="lazy" />
            </button>
            <div className="catalog-meta-top">
              <span>{rug.region[locale]}</span>
              <span>#{rug.sku}</span>
            </div>
            <h2 className="catalog-title">{rug.title[locale]}</h2>
            <p className="catalog-size">
              {rug.sizeLabel} · ${rug.priceUsd.toLocaleString('en-US')} USD
            </p>
            <div className="catalog-actions">
              <button
                type="button"
                className="text-action-btn"
                onClick={() => onVisitInGallery(rug.id)}
              >
                {t.goToGallery} →
              </button>
              <button
                type="button"
                className="text-action-btn"
                onClick={() => onInspectRug(rug.id)}
              >
                {t.openStudio}
              </button>
              <a
                href={rug.productUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-action-btn"
                style={{ marginLeft: 'auto', opacity: 0.78 }}
              >
                ↗
              </a>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
