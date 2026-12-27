import { useEffect, useState } from 'react';
import type {
  BlogArticle,
  CuratorLetter,
  DyeEntry,
  Locale,
  MotifLexiconEntry,
  MotifSvgKey,
  RugItem,
} from '../types';
import { tLocale } from '../i18n';

interface Props {
  articles: BlogArticle[];
  curatorLetter: CuratorLetter;
  dyeAtlas: DyeEntry[];
  motifLexicon: MotifLexiconEntry[];
  rugs: RugItem[];
  locale: Locale;
  onVisitInGallery: (rugId: string) => void;
  onInspectRug: (rugId: string) => void;
}

/** Crisp geometric inline SVG emblems modeled on classic Anatolian woven knots */
function MotifEmblemSvg({ svgKey }: { svgKey: MotifSvgKey }) {
  const stroke = 'currentColor';
  switch (svgKey) {
    case 'elibelinde':
      return (
        <svg viewBox="0 0 80 80" fill="none" stroke={stroke} strokeWidth="2.4" aria-hidden="true">
          <polygon points="40,12 49,21 40,30 31,21" />
          <path d="M40 30v14M22 24h-6v20l14 6M58 24h6v20l-14 6" />
          <polygon points="40,42 56,64 24,64" />
          <path d="M22 34h10M48 34h10" />
        </svg>
      );
    case 'kocboynuzu':
      return (
        <svg viewBox="0 0 80 80" fill="none" stroke={stroke} strokeWidth="2.4" aria-hidden="true">
          <path d="M40 66V38" />
          <path d="M40 42C24 42 14 34 14 22c0-7 6-10 12-10 6 0 10 5 10 11 0 5-4 8-8 8" />
          <path d="M40 42c16 0 26-8 26-20 0-7-6-10-12-10-6 0-10 5-10 11 0 5 4 8 8 8" />
          <polygon points="40,18 46,24 40,30 34,24" />
        </svg>
      );
    case 'goz':
      return (
        <svg viewBox="0 0 80 80" fill="none" stroke={stroke} strokeWidth="2.4" aria-hidden="true">
          <polygon points="40,12 70,40 40,68 10,40" />
          <polygon points="40,22 58,40 40,58 22,40" />
          <polygon points="40,32 48,40 40,48 32,40" fill="currentColor" opacity="0.25" />
          <path d="M10 40H4M76 40h-6" />
        </svg>
      );
    case 'yasamagaci':
      return (
        <svg viewBox="0 0 80 80" fill="none" stroke={stroke} strokeWidth="2.4" aria-hidden="true">
          <path d="M40 12v54M24 66h32" />
          <path d="M40 24L26 14M40 24l14-10" />
          <path d="M40 38L20 26M40 38l20-12" />
          <path d="M40 52L22 42M40 52l18-10" />
          <polygon points="40,8 44,12 40,16 36,12" />
        </svg>
      );
    case 'yildiz':
      return (
        <svg viewBox="0 0 80 80" fill="none" stroke={stroke} strokeWidth="2.4" aria-hidden="true">
          <rect x="21" y="21" width="38" height="38" />
          <rect x="21" y="21" width="38" height="38" transform="rotate(45 40 40)" />
          <polygon points="40,30 50,40 40,50 30,40" fill="currentColor" opacity="0.22" />
        </svg>
      );
    case 'ejder':
    default:
      return (
        <svg viewBox="0 0 80 80" fill="none" stroke={stroke} strokeWidth="2.4" aria-hidden="true">
          <path d="M16 58h14V38h20V22h14" />
          <path d="M16 46h10M54 34h10" />
          <polygon points="16,58 10,58 10,52" />
          <polygon points="64,22 70,22 70,28" />
          <path d="M24 22l12 12M44 46l12 12" strokeDasharray="3 3" />
        </svg>
      );
  }
}

export function MagazineView({
  articles,
  curatorLetter,
  dyeAtlas,
  motifLexicon,
  rugs,
  locale,
  onVisitInGallery,
  onInspectRug,
}: Props) {
  const t = tLocale(locale);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [activeDyeId, setActiveDyeId] = useState<string>(dyeAtlas[0]?.id ?? 'madder');

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [selectedId]);

  const activeArticle = articles.find((a) => a.id === selectedId) ?? null;
  const activeDye = dyeAtlas.find((d) => d.id === activeDyeId) ?? dyeAtlas[0];

  if (activeArticle) {
    const linkedRugs = activeArticle.linkedRugIds
      .map((id) => rugs.find((r) => r.id === id))
      .filter((r): r is RugItem => Boolean(r));

    return (
      <section className="page-section" aria-label={activeArticle.title[locale]}>
        <article className="essay-reader">
          <button
            type="button"
            className="essay-back-btn"
            onClick={() => {
              setSelectedId(null);
              window.scrollTo(0, 0);
            }}
          >
            ← {t.backToMagazine}
          </button>

          <p className="page-eyebrow">
            {activeArticle.category[locale]} · {activeArticle.readingMinutes} {t.minRead}
          </p>
          <h1 className="page-title" style={{ marginTop: '0.5rem' }}>
            {activeArticle.title[locale]}
          </h1>
          <p className="page-lead">{activeArticle.dek[locale]}</p>

          <img
            src={activeArticle.coverImage}
            alt={activeArticle.title[locale]}
            className="essay-hero-img"
          />

          <blockquote className="essay-pullquote">{activeArticle.pullQuote[locale]}</blockquote>

          {activeArticle.sections.map((section, sIdx) => (
            <div key={section.heading.en} className="essay-section">
              <h2>{section.heading[locale]}</h2>
              {section.paragraphs[locale].map((para, i) => (
                <p key={i} className={sIdx === 0 && i === 0 ? 'drop-cap-para' : undefined}>
                  {para}
                </p>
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
                      style={{ textAlign: 'left' }}
                    >
                      <img src={rug.image} alt={rug.title[locale]} loading="lazy" />
                    </button>
                    <div className="catalog-meta-top">
                      <span>{rug.region[locale].split('·')[0].trim()}</span>
                      <span>#{rug.sku}</span>
                    </div>
                    <strong style={{ fontFamily: 'var(--font-serif)', fontSize: '1.18rem' }}>
                      {rug.title[locale]}
                    </strong>
                    <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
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

  const [featuredEssay, ...otherEssays] = articles;
  const dyeRugs = activeDye
    ? activeDye.rugIds
        .map((id) => rugs.find((r) => r.id === id))
        .filter((r): r is RugItem => Boolean(r))
    : [];

  return (
    <div className="magazine-shell">
      {/* Section A: Full-Bleed Issue 01 Cover */}
      <section className="mag-cover" aria-label={t.magazineTitle}>
        <img
          src="/editorial/cover-atelier.jpg"
          alt="Enjoy Istanbul Sultanahmet carpet gallery interior"
          className="mag-cover-img"
        />
        <div className="mag-cover-scrim" aria-hidden="true" />
        <div className="mag-cover-content">
          <p className="mag-masthead-line">{t.magazineMasthead}</p>
          <h1 className="mag-cover-title">{t.magazineTitle}</h1>
          <p className="mag-cover-sub">{t.magazineSubtitle}</p>
          <nav className="mag-jump-nav" aria-label="Journal sections">
            <a href="#mag-curator">{t.jumpCurator}</a>
            <a href="#mag-rules">{t.jumpRules}</a>
            <a href="#mag-dyes">{t.jumpDyes}</a>
            <a href="#mag-motifs">{t.jumpMotifs}</a>
            <a href="#mag-essays">{t.jumpEssays}</a>
          </nav>
        </div>
      </section>

      <div className="mag-container">
        {/* Section B1: Curator's Letter from Hakan Albayrak */}
        <section id="mag-curator" className="mag-section mag-curator-spread">
          <div className="mag-curator-media">
            <img src={curatorLetter.image} alt="Enjoy Istanbul Sirkeci salon" loading="lazy" />
          </div>
          <div className="mag-curator-text">
            <p className="page-eyebrow">{curatorLetter.eyebrow[locale]}</p>
            <h2 className="mag-section-title">{curatorLetter.title[locale]}</h2>
            {curatorLetter.paragraphs[locale].map((p, i) => (
              <p key={i} className={i === 0 ? 'drop-cap-para mag-body-p' : 'mag-body-p'}>
                {p}
              </p>
            ))}
            <div className="mag-signature">
              <span className="mag-signature-name">{curatorLetter.signature}</span>
              <span className="mag-signature-role">{curatorLetter.signatureRole[locale]}</span>
            </div>
          </div>
        </section>

        {/* Section B2: 5 Golden Rules */}
        <section id="mag-rules" className="mag-section">
          <p className="page-eyebrow">{t.jumpRules}</p>
          <h2 className="mag-section-title">{curatorLetter.goldenRulesHeading[locale]}</h2>
          <div className="mag-rules-grid">
            {curatorLetter.goldenRules.map((rule) => (
              <article key={rule.num} className="mag-rule-item">
                <span className="mag-rule-num">{rule.num}</span>
                <h3 className="mag-rule-title">{rule.title[locale]}</h3>
                <p className="mag-rule-body">{rule.body[locale]}</p>
                <button
                  type="button"
                  className="text-action-btn"
                  onClick={() => onVisitInGallery(rule.rugId)}
                >
                  {t.motifInspectRug} →
                </button>
              </article>
            ))}
          </div>
        </section>

        {/* Section C: Interactive Root-Dye & Natural Pigment Atlas */}
        <section id="mag-dyes" className="mag-section mag-dye-section">
          <div className="mag-dye-header">
            <div>
              <p className="page-eyebrow">{t.dyeAtlasEyebrow}</p>
              <h2 className="mag-section-title">{t.dyeAtlasTitle}</h2>
              <p className="page-lead">{t.dyeAtlasLead}</p>
            </div>
            <div className="mag-dye-photo">
              <img
                src="/editorial/root-dyes.jpg"
                alt="Natural madder root, walnut husk, indigo and saffron dye ingredients"
                loading="lazy"
              />
            </div>
          </div>

          <div className="dye-swatch-bar" role="tablist" aria-label={t.dyeAtlasTitle}>
            {dyeAtlas.map((dye) => (
              <button
                key={dye.id}
                type="button"
                role="tab"
                aria-selected={dye.id === activeDye.id}
                className="dye-swatch-btn"
                onClick={() => setActiveDyeId(dye.id)}
              >
                <span
                  className="dye-disc"
                  style={{ backgroundColor: dye.hex }}
                  aria-hidden="true"
                />
                <span className="dye-swatch-name">{dye.name[locale]}</span>
              </button>
            ))}
          </div>

          {activeDye && (
            <div className="dye-detail-panel" role="tabpanel">
              <div className="dye-detail-copy">
                <div className="dye-detail-head">
                  <span
                    className="dye-disc-lg"
                    style={{ backgroundColor: activeDye.hex }}
                    aria-hidden="true"
                  />
                  <div>
                    <h3>{activeDye.name[locale]}</h3>
                    <span className="dye-latin">{activeDye.latin}</span>
                  </div>
                </div>
                <p className="dye-source-line">
                  <strong>{t.dyeSourceLabel}:</strong> {activeDye.source[locale]}
                </p>
                <p className="mag-body-p">{activeDye.story[locale]}</p>
              </div>

              <div className="dye-linked-wrap">
                <span className="room-detail-label">{t.dyeLinkedLabel}</span>
                <div className="dye-linked-rugs">
                  {dyeRugs.map((rug) => (
                    <button
                      key={rug.id}
                      type="button"
                      className="dye-rug-chip"
                      onClick={() => onVisitInGallery(rug.id)}
                    >
                      <img src={rug.image} alt={rug.title[locale]} loading="lazy" />
                      <span>
                        <strong>{rug.title[locale]}</strong>
                        <small>#{rug.sku} · {t.seeInRoom} →</small>
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </section>

        {/* Section D: Visual Anatolian Motif Lexicon */}
        <section id="mag-motifs" className="mag-section">
          <div className="page-hero" style={{ marginBottom: '2rem' }}>
            <p className="page-eyebrow">{t.motifLexiconEyebrow}</p>
            <h2 className="mag-section-title">{t.motifLexiconTitle}</h2>
            <p className="page-lead">{t.motifLexiconLead}</p>
          </div>
          <div className="motif-lexicon-grid">
            {motifLexicon.map((entry) => (
              <article key={entry.id} className="motif-lexicon-card">
                <div className="motif-svg-frame">
                  <MotifEmblemSvg svgKey={entry.svgKey} />
                </div>
                <span className="motif-archetype">{entry.archetype[locale]}</span>
                <h3 className="motif-card-title">{entry.name[locale]}</h3>
                <p className="motif-card-desc">{entry.meaning[locale]}</p>
                <button
                  type="button"
                  className="text-action-btn"
                  style={{ marginTop: 'auto', alignSelf: 'flex-start' }}
                  onClick={() => onVisitInGallery(entry.rugId)}
                >
                  {t.motifInspectRug} →
                </button>
              </article>
            ))}
          </div>
        </section>

        {/* Section E: Editorial Essays Spread + Grid */}
        <section id="mag-essays" className="mag-section">
          <p className="page-eyebrow">{t.essaysEyebrow}</p>
          <h2 className="mag-section-title">{t.essaysTitle}</h2>

          {featuredEssay && (
            <button
              type="button"
              className="mag-featured-essay"
              onClick={() => {
                setSelectedId(featuredEssay.id);
                window.scrollTo(0, 0);
              }}
            >
              <div className="mag-featured-img">
                <img
                  src={featuredEssay.coverImage}
                  alt={featuredEssay.title[locale]}
                  loading="lazy"
                />
              </div>
              <div className="mag-featured-copy">
                <div className="article-meta">
                  <span>{featuredEssay.category[locale]}</span>
                  <span>
                    {featuredEssay.readingMinutes} {t.minRead}
                  </span>
                </div>
                <h3>{featuredEssay.title[locale]}</h3>
                <p>{featuredEssay.dek[locale]}</p>
                <span className="text-action-btn">{t.readEssay} →</span>
              </div>
            </button>
          )}

          <div className="blog-grid" style={{ marginTop: '3rem' }}>
            {otherEssays.map((article) => (
              <button
                key={article.id}
                type="button"
                className="article-card"
                onClick={() => {
                  setSelectedId(article.id);
                  window.scrollTo(0, 0);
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
                <h3 className="article-card-title">{article.title[locale]}</h3>
                <p className="article-card-dek">{article.dek[locale]}</p>
                <span className="text-action-btn" style={{ alignSelf: 'flex-start' }}>
                  {t.readEssay} →
                </span>
              </button>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
