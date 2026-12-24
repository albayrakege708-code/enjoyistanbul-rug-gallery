import { useEffect, useRef, useState } from 'react';
import type { Locale, RugItem, TourMode } from '../types';
import { tLocale } from '../i18n';
import { RugLoupeMotifView } from './RugLoupeMotifView';
import { RugSingle3DView } from './RugSingle3DView';
import { RugRoomPreview } from './RugRoomPreview';
import { CuratorChat } from './CuratorChat';

interface Props {
  rug: RugItem | null;
  allRugs: RugItem[];
  locale: Locale;
  tourMode: TourMode;
  onClose: () => void;
  onSelectRug: (rugId: string) => void;
}

type StageTab = 'loupe' | 'single3d' | 'room';
type SidebarTab = 'story' | 'curator';

export function RugStudioModal({
  rug,
  allRugs,
  locale,
  tourMode,
  onClose,
  onSelectRug,
}: Props) {
  const t = tLocale(locale);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [stageTab, setStageTab] = useState<StageTab>('loupe');
  const [sidebarTab, setSidebarTab] = useState<SidebarTab>('story');

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (rug && !dialog.open) {
      setStageTab('loupe');
      dialog.showModal();
    } else if (!rug && dialog.open) {
      dialog.close();
    }
  }, [rug]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => {
      dialog.returnValue = '';
      onClose();
    };
    dialog.addEventListener('close', handleClose);

    // Fallback light dismiss for browsers without closedBy on HTMLDialogElement
    let cleanupFallback = () => {};
    if (!('closedBy' in HTMLDialogElement.prototype)) {
      let pressedOutside = false;
      const outside = (e: PointerEvent) => {
        const r = dialog.getBoundingClientRect();
        return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
      };
      const onDown = (e: PointerEvent) => {
        pressedOutside = outside(e);
      };
      const onUp = (e: PointerEvent) => {
        if (pressedOutside && outside(e) && dialog.open) {
          dialog.close();
        }
      };
      dialog.addEventListener('pointerdown', onDown);
      dialog.addEventListener('pointerup', onUp);
      cleanupFallback = () => {
        dialog.removeEventListener('pointerdown', onDown);
        dialog.removeEventListener('pointerup', onUp);
      };
    }

    return () => {
      dialog.removeEventListener('close', handleClose);
      cleanupFallback();
    };
  }, [onClose]);

  const currentIdx = rug ? allRugs.findIndex((r) => r.id === rug.id) : -1;
  const prevRug = currentIdx >= 0 ? allRugs[(currentIdx - 1 + allRugs.length) % allRugs.length] : null;
  const nextRug = currentIdx >= 0 ? allRugs[(currentIdx + 1) % allRugs.length] : null;

  return (
    <dialog
      ref={dialogRef}
      className="studio-dialog"
      aria-labelledby="studio-rug-title"
      {...({ closedby: 'any' } as Record<string, string>)}
    >
      {rug && (
        <>
          <div className="studio-topbar">
            <div className="studio-mode-tabs" role="tablist" aria-label="Inspection modes">
              <button
                type="button"
                role="tab"
                className="studio-mode-tab"
                aria-selected={stageTab === 'loupe'}
                onClick={() => setStageTab('loupe')}
              >
                {t.tabLoupe}
              </button>
              <button
                type="button"
                role="tab"
                className="studio-mode-tab"
                aria-selected={stageTab === 'single3d'}
                onClick={() => setStageTab('single3d')}
              >
                {t.tabSingle3D}
              </button>
              <button
                type="button"
                role="tab"
                className="studio-mode-tab"
                aria-selected={stageTab === 'room'}
                onClick={() => setStageTab('room')}
              >
                {t.tabRoom}
              </button>
            </div>

            <div className="studio-top-right">
              {prevRug && (
                <button
                  type="button"
                  className="icon-square-btn"
                  title={t.prevRug}
                  aria-label={`${t.prevRug}: ${prevRug.title[locale]}`}
                  onClick={() => onSelectRug(prevRug.id)}
                >
                  ‹
                </button>
              )}
              {nextRug && (
                <button
                  type="button"
                  className="icon-square-btn"
                  title={t.nextRug}
                  aria-label={`${t.nextRug}: ${nextRug.title[locale]}`}
                  onClick={() => onSelectRug(nextRug.id)}
                >
                  ›
                </button>
              )}
              <button
                type="button"
                className="icon-square-btn"
                title={t.closeModal}
                aria-label={t.closeModal}
                onClick={() => dialogRef.current?.close()}
              >
                ×
              </button>
            </div>
          </div>

          <div className="studio-body">
            <div className="studio-stage">
              {stageTab === 'loupe' && (
                <RugLoupeMotifView key={rug.id} rug={rug} locale={locale} />
              )}
              {stageTab === 'single3d' && (
                <RugSingle3DView key={rug.id} rug={rug} locale={locale} tourMode={tourMode} />
              )}
              {stageTab === 'room' && (
                <RugRoomPreview key={rug.id} rug={rug} locale={locale} tourMode={tourMode} />
              )}
            </div>

            <aside className="studio-sidebar">
              <div className="dossier-head">
                <div className="dossier-kicker">
                  <span>{rug.region[locale]}</span>
                  <span>#{rug.sku}</span>
                </div>
                <h1 id="studio-rug-title" className="dossier-title">
                  {rug.title[locale]}
                </h1>
                <p className="dossier-subtitle">{rug.subtitle[locale]}</p>
              </div>

              <div className="sidebar-tabs" role="tablist">
                <button
                  type="button"
                  role="tab"
                  className="sidebar-tab"
                  aria-selected={sidebarTab === 'story'}
                  onClick={() => setSidebarTab('story')}
                >
                  {t.tabStory}
                </button>
                <button
                  type="button"
                  role="tab"
                  className="sidebar-tab"
                  aria-selected={sidebarTab === 'curator'}
                  onClick={() => setSidebarTab('curator')}
                >
                  {t.tabCurator}
                </button>
              </div>

              {sidebarTab === 'story' ? (
                <div className="sidebar-scroll">
                  <div className="story-paragraphs">
                    {rug.story[locale].map((p, i) => (
                      <p key={i}>{p}</p>
                    ))}
                  </div>

                  <dl className="spec-table" style={{ margin: '0 0 1rem' }}>
                    <div className="spec-row">
                      <dt className="spec-label">{t.specEra}</dt>
                      <dd className="spec-value" style={{ margin: 0 }}>{rug.era[locale]}</dd>
                    </div>
                    <div className="spec-row">
                      <dt className="spec-label">{t.specSize}</dt>
                      <dd className="spec-value" style={{ margin: 0 }}>{rug.sizeLabel}</dd>
                    </div>
                    <div className="spec-row">
                      <dt className="spec-label">{t.specWeave}</dt>
                      <dd className="spec-value" style={{ margin: 0 }}>{rug.weaveType[locale]}</dd>
                    </div>
                    <div className="spec-row">
                      <dt className="spec-label">{t.specMaterial}</dt>
                      <dd className="spec-value" style={{ margin: 0 }}>{rug.material[locale]}</dd>
                    </div>
                    <div className="spec-row">
                      <dt className="spec-label">{t.specDensity}</dt>
                      <dd className="spec-value" style={{ margin: 0 }}>{rug.knotDensity[locale]}</dd>
                    </div>
                    <div className="spec-row">
                      <dt className="spec-label">{t.specDyes}</dt>
                      <dd className="spec-value" style={{ margin: 0 }}>
                        <span className="palette-swatches" aria-hidden="true">
                          {rug.palette.map((hex) => (
                            <span key={hex} className="palette-dot" style={{ backgroundColor: hex }} />
                          ))}
                        </span>
                      </dd>
                    </div>
                  </dl>

                  <div className="note-block">
                    <h3>{t.roomHeading}</h3>
                    <p>{rug.roomAdvice[locale]}</p>
                  </div>

                  <div className="note-block">
                    <h3>{t.careHeading}</h3>
                    <p>{rug.careTips[locale]}</p>
                  </div>
                </div>
              ) : (
                <CuratorChat rug={rug} locale={locale} />
              )}

              <div className="dossier-footer-cta">
                <div className="price-block">
                  <span className="price-label">{t.uniqueBadge}</span>
                  <span className="price-value">${rug.priceUsd.toLocaleString('en-US')} USD</span>
                </div>
                <a
                  href={rug.productUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-primary-brass"
                >
                  {t.buyExternal} ↗
                </a>
              </div>
            </aside>
          </div>
        </>
      )}
    </dialog>
  );
}
