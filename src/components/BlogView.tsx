import { useState } from 'react';
import type { BlogArticle, Locale, RugItem } from '../types';
import { tLocale } from '../i18n';

interface Props {
  articles: BlogArticle[];
  rugs: RugItem[];
  locale: Locale;
  onVisitInGallery: (rugId: string) => void;
  onInspectRug: (rugId: string) => void;
}

export function BlogView({ articles, rugs, locale, onVisitInGallery, onInspectRug }: Props) {
  const t = tLocale(locale);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const active = articles.find((a) => a.id === selectedId) ?? null;

  if (active) {
    const linkedRugs = active.linkedRugIds
      .map((id) => rugs.find((r) => r.id === id))
      .filter((r): r is RugItem => Boolean(r));

    return (
      <section className="page-section">
        <article className="essay-reader">
          <button
            type="button"
            className="essay-back-btn"
            onClick={() => setSelectedId(null)}
          >
            ← {t.backToBlog}
          </button>

          <div className="article-meta">
            <span>{active.category[locale]}</span>
            <span>
              {active.readingMinutes} {t.minRead}
            </span>
          </div>
          <h1 className="page-title" style={{ marginTop: '0.6rem' }}>
            {active.title[locale]}
          </h1>
          <p className="page-lead">{active.dek[locale]}</p>

          <img src={active.coverImage} alt={active.title[locale]} className="essay-hero-img" />

          <blockquote className="essay-pullquote">{active.pullQuote[locale]}</blockquote>

          {active.sections.map((section, idx) => (
            <div key={idx} className="essay-section">
              <h2>{section.heading[locale]}</h2>
              {section.paragraphs[locale].map((p, pi) => (
                <p key={pi}>{p}</p>
              ))}
            </div>
          ))}

          {linkedRugs.length > 0 && (
            <div className="linked-rugs-block">
              <h3>{t.linkedRugsHeading}</h3>
              <div className="linked-rugs-grid">
                {linkedRugs.map((rug) => (
                  <div key={rug.id} className="linked-rug-card">
                    <button
                      type="button"
                      onClick={() => onInspectRug(rug.id)}
                      style={{ textAlign: 'left', padding: 0 }}
                    >
                      <img src={rug.image} alt={rug.title[locale]} loading="lazy" />
                    </button>
                    <div className="catalog-meta-top">
                      <span>{rug.region[locale].split(',')[0]}</span>
                      <span>#{rug.sku}</span>
                    </div>
                    <strong
                      style={{
                        fontFamily: 'var(--font-serif)',
                        fontSize: '1.22rem',
                        fontWeight: 500,
                      }}
                    >
                      {rug.title[locale]}
                    </strong>
                    <div style={{ display: 'flex', gap: '0.8rem', flexWrap: 'wrap' }}>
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
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </article>
      </section>
    );
  }

  return (
    <section className="page-section">
      <div className="page-hero">
        <p className="page-eyebrow">{t.galleryWelcome}</p>
        <h1 className="page-title">{t.blogTitle}</h1>
        <p className="page-lead">{t.blogLead}</p>
      </div>

      <div className="blog-grid">
        {articles.map((article) => (
          <button
            key={article.id}
            type="button"
            className="article-card"
            onClick={() => {
              setSelectedId(article.id);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          >
            <div className="article-cover-wrap">
              <img src={article.coverImage} alt={article.title[locale]} loading="lazy" />
            </div>
            <div className="article-meta">
              <span>{article.category[locale]}</span>
              <span>
                {article.readingMinutes} {t.minRead}
              </span>
            </div>
            <h2 className="article-card-title">{article.title[locale]}</h2>
            <p className="article-card-dek">{article.dek[locale]}</p>
            <span className="text-action-btn" style={{ alignSelf: 'flex-start' }}>
              {t.readEssay} →
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}
