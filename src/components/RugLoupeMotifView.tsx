import { useRef, useState } from 'react';
import type { Locale, RugItem } from '../types';
import { tLocale } from '../i18n';

interface Props {
  rug: RugItem;
  locale: Locale;
}

const ZOOM = 2.8;

export function RugLoupeMotifView({ rug, locale }: Props) {
  const t = tLocale(locale);
  const [loupeEnabled, setLoupeEnabled] = useState(true);
  const [showDetail, setShowDetail] = useState(false);
  const [selectedMotifId, setSelectedMotifId] = useState<string>(rug.motifs[0]?.id ?? '');
  const [pointer, setPointer] = useState<{ active: boolean; x: number; y: number; pctX: number; pctY: number }>({
    active: false,
    x: 0,
    y: 0,
    pctX: 50,
    pctY: 50,
  });

  const frameRef = useRef<HTMLDivElement>(null);
  const hasSeparateDetail = rug.detailImage && rug.detailImage !== rug.image;
  const activeImg = showDetail && hasSeparateDetail ? rug.detailImage : rug.image;
  const activeMotif = rug.motifs.find((m) => m.id === selectedMotifId) ?? rug.motifs[0];

  function updatePointer(clientX: number, clientY: number) {
    const el = frameRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = Math.max(0, Math.min(rect.width, clientX - rect.left));
    const y = Math.max(0, Math.min(rect.height, clientY - rect.top));
    const pctX = rect.width ? (x / rect.width) * 100 : 50;
    const pctY = rect.height ? (y / rect.height) * 100 : 50;
    setPointer({ active: true, x, y, pctX, pctY });
  }

  return (
    <>
      <div className="stage-toolbar">
        <div className="stage-chip-group">
          <button
            type="button"
            className="stage-chip"
            aria-pressed={loupeEnabled}
            onClick={() => setLoupeEnabled((v) => !v)}
          >
            {loupeEnabled ? t.loupeToggleOn : t.loupeToggleOff}
          </button>
          {hasSeparateDetail && (
            <>
              <button
                type="button"
                className="stage-chip"
                aria-pressed={!showDetail}
                onClick={() => setShowDetail(false)}
              >
                {t.viewFull}
              </button>
              <button
                type="button"
                className="stage-chip"
                aria-pressed={showDetail}
                onClick={() => setShowDetail(true)}
              >
                {t.viewDetail}
              </button>
            </>
          )}
        </div>
        <span style={{ fontSize: '0.67rem', color: 'var(--ink-secondary)', letterSpacing: '0.06em' }}>
          {t.motifHint}
        </span>
      </div>

      <div className="loupe-canvas-area">
        <div
          ref={frameRef}
          className={`loupe-rug-frame ${loupeEnabled ? 'is-loupe' : ''}`}
          onPointerMove={(e) => {
            if (!loupeEnabled) return;
            updatePointer(e.clientX, e.clientY);
          }}
          onPointerEnter={(e) => {
            if (!loupeEnabled) return;
            updatePointer(e.clientX, e.clientY);
          }}
          onPointerLeave={() => setPointer((p) => ({ ...p, active: false }))}
        >
          <img
            src={activeImg}
            alt={rug.title[locale]}
            className="loupe-rug-img"
            draggable={false}
          />

          {!showDetail &&
            rug.motifs.map((motif, idx) => (
              <button
                key={motif.id}
                type="button"
                className="motif-pin"
                style={{ left: `${motif.x * 100}%`, top: `${motif.y * 100}%` }}
                aria-pressed={selectedMotifId === motif.id}
                aria-label={`${idx + 1}. ${motif.name[locale]}`}
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedMotifId(motif.id);
                }}
              >
                {idx + 1}
              </button>
            ))}

          {loupeEnabled && pointer.active && (
            <div
              className="loupe-lens"
              aria-hidden="true"
              style={{
                left: `${pointer.x}px`,
                top: `${pointer.y}px`,
                backgroundImage: `url(${activeImg})`,
                backgroundSize: `${(frameRef.current?.clientWidth || 300) * ZOOM}px ${(frameRef.current?.clientHeight || 400) * ZOOM}px`,
                backgroundPosition: `${pointer.pctX}% ${pointer.pctY}%`,
              }}
            />
          )}
        </div>
      </div>

      {activeMotif && (
        <div className="motif-detail-bar" aria-live="polite">
          <div className="motif-detail-head">
            <span className="motif-detail-name">
              {rug.motifs.findIndex((m) => m.id === activeMotif.id) + 1}. {activeMotif.name[locale]}
            </span>
            <span className="motif-detail-symbol">{activeMotif.symbol[locale]}</span>
          </div>
          <p className="motif-detail-text">{activeMotif.meaning[locale]}</p>
        </div>
      )}
    </>
  );
}
